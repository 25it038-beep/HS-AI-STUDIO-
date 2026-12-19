import * as THREE from 'three'
import type { Audio } from '../engine/audio'
import type { Input } from '../engine/input'
import type { Renderer } from '../engine/renderer'
import type { Quality } from '../engine/save'
import { RaceFx } from './fx'
import {
  animateCarVisual,
  applyUpgrades,
  createCarVisual,
  DEFAULT_UPGRADES,
  type CarVisual,
  type UpgradeLevels,
  VEHICLES,
  type VehicleSpec,
} from './vehicles'
import { TrackWorld, type TrackId, type TrackPose, type Weather } from './track'

export type Mode = 'attract' | 'playing' | 'paused' | 'ended'
export type RaceMode = 'quick' | 'career' | 'drift' | 'time' | 'free'

export type MapDot = { x: number; z: number; heading: number }

export type RaceTelemetry = {
  speed: number
  rpm: number
  gear: number
  lap: number
  laps: number
  position: number
  opponents: number
  time: number
  bestLap: number | null
  boost: number
  boosting: boolean
  damage: number
  driftScore: number
  driftAngle: number
  countdown: number
  phase: 'grid' | 'countdown' | 'racing' | 'finished'
  track: string
  trackSubtitle: string
  car: string
  carClass: string
  surface: string
  weather: Weather
  camera: string
  mapPoints: Array<{ x: number; z: number }>
  playerDot: MapDot
  opponentDots: MapDot[]
}

export type RaceResult = RaceTelemetry & {
  completed: boolean
  score: number
  raceMode: RaceMode
  reward: number
}

export type GameHooks = {
  end(result: RaceResult): void
  status(text: string): void
}

type Controls = { steer: number; throttle: number; brake: number; handbrake: boolean; boost: boolean }

class RaceCar {
  readonly visual: CarVisual
  readonly root: THREE.Group
  distance = 0
  lateral = 0
  speed = 0
  rpm = 1000
  gear = 1
  boost = 100
  damage = 0
  driftAngle = 0
  driftScore = 0
  hitWall = false
  boosting = false
  throttle = 0
  heading = 0
  private wheelSpin = 0
  private suspensionOffset = 0
  private pitch = 0
  private roll = 0
  private wasBraking = false
  private readonly wheelBase = 2.8

  constructor(
    readonly track: TrackWorld,
    public spec: VehicleSpec,
    readonly ai = false,
    readonly aiOffset = 0,
    hypercarModel?: THREE.Group | null
  ) {
    this.visual = createCarVisual(spec, hypercarModel, !ai)
    this.root = this.visual.root
    this.reset(aiOffset)
  }

  reset(distance = 0): void {
    this.distance = distance
    this.lateral = this.ai ? this.aiOffset : 0
    this.speed = 0
    this.rpm = 1000
    this.gear = 1
    this.boost = 100
    this.damage = 0
    this.driftAngle = 0
    this.driftScore = 0
    this.hitWall = false
    this.boosting = false
    this.throttle = 0
    this.pitch = 0
    this.roll = 0
    this.place(0)
  }

  step(dt: number, controls: Controls, weather: Weather, difficulty = 1): void {
    const surfaceGrip =
      this.track.definition.surface === 'wet' || weather === 'rain'
        ? 0.84
        : this.track.definition.surface === 'gravel'
          ? 0.74
          : this.track.definition.surface === 'sand'
            ? 0.62
            : 1
    const max = this.spec.maxSpeed * (this.ai ? 0.79 + difficulty * 0.055 : 1)
    const throttle = THREE.MathUtils.clamp(controls.throttle, 0, 1)
    const brake = THREE.MathUtils.clamp(controls.brake, 0, 1)
    const handbrake = controls.handbrake
    const boostUse = controls.boost && this.boost > 1 && throttle > 0.1 && !this.ai
    this.boosting = boostUse
    this.throttle = throttle

    const engineForce = throttle * this.spec.acceleration * (boostUse ? 1.32 : 1)
    const aeroDrag = this.spec.drag * this.speed * this.speed
    const rolling = this.speed * 0.055
    const brakeForce = brake * this.spec.brake * (this.speed > 2 ? 1 : 0.45)
    const longitudinal = engineForce - aeroDrag - rolling - brakeForce
    this.speed += longitudinal * dt
    if (controls.brake > 0.1 && this.speed < 2 && !this.ai) {
      this.speed = Math.max(-10, this.speed - brake * 9 * dt)
    }
    this.speed = THREE.MathUtils.clamp(this.speed, -10, max * (1 + this.spec.downforce * this.speed))
    if (boostUse) this.boost = Math.max(0, this.boost - dt * 24)
    else this.boost = Math.min(100, this.boost + dt * (this.speed < max * 0.84 ? 6.5 : 3))

    const speedFactor = THREE.MathUtils.clamp(Math.abs(this.speed) / 36, 0, 1.25)
    const steerAuthority = (0.12 + speedFactor * 0.25) * this.spec.steering * surfaceGrip
    const slip = controls.steer * steerAuthority * (handbrake ? 1.85 : 1)
    const lateralForce = slip * Math.abs(this.speed) * dt * (handbrake ? 0.56 : 0.24)
    const stability = Math.min(1, dt * (handbrake ? 0.92 : 3.4) * this.spec.grip * surfaceGrip)
    this.lateral += lateralForce
    this.lateral *= 1 - stability

    const maxLateral = Math.max(3.8, this.track.roadWidth * 0.5 - 0.85)
    this.hitWall = Math.abs(this.lateral) > maxLateral && Math.abs(this.speed) > 10
    if (this.hitWall && !this.ai) {
      this.damage = Math.min(100, this.damage + Math.abs(this.speed) * 0.05)
      this.speed *= 0.97
    }
    this.lateral = THREE.MathUtils.clamp(this.lateral, -maxLateral, maxLateral)

    const slipAngle = Math.atan2(this.lateral, Math.max(0.1, Math.abs(this.speed) * this.wheelBase))
    this.driftAngle = THREE.MathUtils.radToDeg(Math.abs(slipAngle)) + (handbrake ? Math.abs(controls.steer) * 14 : 0)
    if (handbrake && Math.abs(this.speed) > 12 && Math.abs(controls.steer) > 0.2) {
      this.driftScore += Math.abs(this.speed) * (1 + this.driftAngle / 42) * dt
    }

    this.distance += this.speed * Math.max(0.2, 1 - Math.min(0.42, Math.abs(this.lateral) / 14)) * dt
    if (this.distance < 0) this.distance += this.track.length
    const pose = this.track.pose(this.distance, this.lateral)

    // Unity-like physical suspension squat, nose dive & cornering body roll
    const targetPitch = (brake > 0.1 ? 0.032 : 0) - (throttle * 0.018 + (boostUse ? 0.018 : 0))
    const targetRoll = -controls.steer * Math.min(0.055, Math.abs(this.speed) * 0.00095) * (handbrake ? 1.4 : 1)
    const onCurb = Math.abs(this.lateral) > maxLateral - 0.45 && Math.abs(this.speed) > 12
    const curbBump = onCurb ? Math.sin(this.distance * 3.8) * 0.014 : 0

    this.pitch = THREE.MathUtils.damp(this.pitch, targetPitch, 9, dt)
    this.roll = THREE.MathUtils.damp(this.roll, targetRoll, 9, dt)
    this.suspensionOffset = THREE.MathUtils.damp(
      this.suspensionOffset,
      -Math.abs(this.speed) * 0.0007 + curbBump,
      12,
      dt
    )

    const gearSpan = Math.max(10, max / this.spec.gears.length)
    this.gear = Math.min(this.spec.gears.length, Math.max(1, Math.floor(Math.abs(this.speed) / gearSpan) + 1))
    const gearProgress = (Math.abs(this.speed) % gearSpan) / gearSpan
    this.rpm = THREE.MathUtils.clamp(
      1400 + gearProgress * 6400 + throttle * 650 + (boostUse ? 450 : 0),
      950,
      8600
    )
    this.wheelSpin = this.speed / 0.38
    this.wasBraking = brake > 0.1 || handbrake
    this.place(pose)
    animateCarVisual(
      this.visual,
      {
        steer: controls.steer,
        wheelSpin: this.wheelSpin,
        suspensionOffset: this.suspensionOffset,
        pitch: this.pitch,
        roll: this.roll,
        braking: this.wasBraking,
        throttle,
        boost: boostUse,
      },
      dt
    )
  }

  private place(poseOrTime: TrackPose | number): void {
    const pose = typeof poseOrTime === 'number' ? this.track.pose(this.distance, this.lateral) : poseOrTime
    this.root.position.copy(pose.position)
    this.root.position.y += 0.01
    this.heading = Math.atan2(pose.tangent.x, pose.tangent.z)
    this.root.rotation.set(0, this.heading, 0)
  }
}

export class Game {
  mode: Mode = 'attract'
  raceMode: RaceMode = 'quick'
  reducedMotion = false
  showroom = false
  private readonly cameraObject = new THREE.PerspectiveCamera(62, 1, 0.1, 700)
  private track: TrackWorld
  private fx: RaceFx
  private player: RaceCar
  private opponents: RaceCar[] = []
  private hypercarModel: THREE.Group | null = null
  private selectedTrack: TrackId = 'neon-city'
  private selectedVehicle = VEHICLES[0]
  private upgrades: UpgradeLevels = { ...DEFAULT_UPGRADES }
  private weather: Weather = 'rain'
  private cameraIndex = 0
  private elapsed = 0
  private countdown = 3.4
  private lastLap = 1
  private lastGear = 1
  private bestLap: number | null = null
  private lapStartedAt = 0
  private passedCheckpoints = new Set<number>()
  private result?: RaceResult
  private time = 0
  private readonly cameraNames = ['CHASE', 'CLOSE', 'HOOD', 'COCKPIT', 'REPLAY']

  constructor(
    private readonly renderer: Renderer,
    private readonly input: Input,
    private readonly audio: Audio,
    private readonly hooks: GameHooks
  ) {
    this.track = new TrackWorld(this.selectedTrack, renderer.shadowMapSize, renderer.gl)
    this.fx = new RaceFx()
    this.track.scene.add(this.fx.group)
    this.player = new RaceCar(this.track, this.selectedVehicle)
    this.buildOpponents()
    this.track.scene.add(this.player.root, ...this.opponents.map((c) => c.root))
    this.cameraObject.position.set(0, 4, 10)
  }

  get camera(): THREE.PerspectiveCamera {
    return this.cameraObject
  }

  get currentTrackId(): TrackId {
    return this.selectedTrack
  }

  get currentVehicle(): VehicleSpec {
    return this.selectedVehicle
  }

  setShowroom(active: boolean): void {
    this.showroom = active
  }

  setHypercarModel(model: THREE.Group | null): void {
    this.hypercarModel = model
    if (!model) return
    if (this.selectedVehicle.id === 'specter') {
      const prev = this.player
      this.track.scene.remove(prev.root)
      const next = new RaceCar(this.track, applyUpgrades(this.selectedVehicle, this.upgrades), false, 0, model)
      next.distance = prev.distance
      next.lateral = prev.lateral
      next.speed = prev.speed
      next.rpm = prev.rpm
      next.gear = prev.gear
      next.boost = prev.boost
      next.damage = prev.damage
      next.driftAngle = prev.driftAngle
      next.driftScore = prev.driftScore
      next.heading = prev.heading
      next.root.position.copy(prev.root.position)
      next.root.rotation.copy(prev.root.rotation)
      this.player = next
      this.track.scene.add(next.root)
    }
  }

  start(mode: RaceMode = 'quick'): void {
    this.showroom = false
    this.raceMode = mode
    this.mode = 'playing'
    this.elapsed = 0
    this.countdown = mode === 'free' ? 0 : 3.4
    this.lastLap = 1
    this.lastGear = 1
    this.bestLap = null
    this.lapStartedAt = 0
    this.passedCheckpoints.clear()
    this.result = undefined
    this.player.spec = applyUpgrades(this.selectedVehicle, this.upgrades)
    this.player.reset(0)
    this.opponents.forEach((car, i) => {
      car.spec = VEHICLES[(i + 1) % VEHICLES.length]
      car.reset(-5.5 - i * 4.5)
      car.speed = 0
    })
    this.input.endFrame()
    this.input.takeLook()
    this.audio.unlock()
    this.audio.startMusic()
    this.audio.playEngineStart()
    this.hooks.status(mode === 'free' ? 'FREE DRIVE' : 'GRID READY')
  }

  pause(): void {
    if (this.mode === 'playing') {
      this.mode = 'paused'
      this.audio.setSkidding(false)
      this.audio.updateEngine(1000, 0, false, false)
    }
  }

  resume(): void {
    if (this.mode === 'paused') {
      this.mode = 'playing'
      this.input.endFrame()
    }
  }

  toTitle(): void {
    this.mode = 'attract'
    this.showroom = false
    this.result = undefined
    this.audio.stopMusic()
  }

  setQuality(quality: Quality): void {
    this.renderer.applyQuality(quality)
  }

  setTrack(id: TrackId): void {
    if (this.mode === 'playing') return
    this.fx.dispose()
    this.track.dispose()
    this.selectedTrack = id
    this.track = new TrackWorld(id, this.renderer.shadowMapSize, this.renderer.gl)
    this.fx = new RaceFx()
    this.track.scene.add(this.fx.group)
    this.player = new RaceCar(
      this.track,
      applyUpgrades(this.selectedVehicle, this.upgrades),
      false,
      0,
      this.hypercarModel
    )
    this.buildOpponents()
    this.track.scene.add(this.player.root, ...this.opponents.map((c) => c.root))
  }

  setVehicle(id: string): void {
    const spec = VEHICLES.find((v) => v.id === id)
    if (!spec || this.mode === 'playing') return
    this.selectedVehicle = spec
    this.track.scene.remove(this.player.root)
    this.player = new RaceCar(this.track, applyUpgrades(spec, this.upgrades), false, 0, this.hypercarModel)
    this.track.scene.add(this.player.root)
  }

  setWeather(weather: Weather): void {
    this.weather = weather
  }

  upgrade(key: keyof UpgradeLevels): void {
    if (this.upgrades[key] < 3) this.upgrades[key] += 1
  }

  cycleCamera(): void {
    this.cameraIndex = (this.cameraIndex + 1) % this.cameraNames.length
  }

  resetVehicle(): void {
    this.player.reset(Math.max(0, this.player.distance - 2))
    this.audio.playCollision()
  }

  step(dt: number): void {
    this.time += dt
    if (this.input.consume('camera')) this.cycleCamera()
    if (this.input.consume('interact')) this.resetVehicle()
    if (this.mode !== 'playing') {
      this.audio.updateEngine(1000, 0, false, false)
      return
    }
    this.track.updateStartLights(this.countdown, true)
    if (this.countdown > 0) {
      this.countdown = Math.max(0, this.countdown - dt)
      this.audio.updateEngine(2200 + Math.sin(this.time * 12) * 350, 0.35, true, false)
      return
    }
    this.elapsed += dt
    const move = this.input.move
    const controls: Controls = {
      steer: move.x,
      throttle: Math.max(0, move.y),
      brake: Math.max(0, -move.y),
      handbrake: this.input.held('jump'),
      boost: this.input.held('sprint'),
    }
    this.player.step(dt, controls, this.weather)
    this.audio.updateEngine(this.player.rpm, this.player.throttle, true, this.player.boosting)

    if (this.player.gear !== this.lastGear) {
      if (this.player.gear > this.lastGear && Math.abs(this.player.speed) > 8) {
        this.audio.playGearShift()
      }
      this.lastGear = this.player.gear
    }

    const pose = this.track.pose(this.player.distance, this.player.lateral)
    const backDir = pose.tangent.clone().multiplyScalar(-1)
    const leftRear = this.player.root.position.clone().addScaledVector(pose.normal, -0.95).addScaledVector(pose.tangent, -1.5)
    const rightRear = this.player.root.position.clone().addScaledVector(pose.normal, 0.95).addScaledVector(pose.tangent, -1.5)

    const skidding = controls.handbrake && Math.abs(this.player.speed) > 12 && Math.abs(controls.steer) > 0.15
    this.audio.setSkidding(skidding)

    if (skidding) {
      this.fx.emitSmoke(leftRear, backDir, this.player.speed, 1)
      this.fx.emitSmoke(rightRear, backDir, this.player.speed, 1)
      this.fx.emitSparks(this.player.lateral >= 0 ? rightRear : leftRear, backDir, 2)
    } else if ((this.weather === 'rain' || this.track.definition.surface === 'wet') && Math.abs(this.player.speed) > 22) {
      this.fx.emitSmoke(leftRear, backDir, this.player.speed, 1)
      this.fx.emitSmoke(rightRear, backDir, this.player.speed, 1)
    }

    if (this.player.hitWall) {
      this.audio.playCollision()
      const sideOrigin = this.player.lateral > 0 ? rightRear : leftRear
      this.fx.emitSparks(sideOrigin, backDir, 5)
    }

    // Competitive pack AI with smooth lane weaving and subtle rubber-banding
    const difficulty = this.raceMode === 'career' ? 1.15 : 1.0
    for (const [i, car] of this.opponents.entries()) {
      const gap = this.player.distance - car.distance
      const catchup = THREE.MathUtils.clamp(gap * 0.004, -0.1, 0.14)
      const desired = 0.78 + i * 0.015 + catchup
      const target = this.player.spec.maxSpeed * desired
      const laneTarget = Math.sin(this.elapsed * 0.48 + i * 1.4) * 2.4
      const steerToLane = THREE.MathUtils.clamp((laneTarget - car.lateral) * 0.18, -0.45, 0.45)
      const aiControls: Controls = {
        steer: steerToLane,
        throttle: car.speed < target ? 0.94 : 0.2,
        brake: car.speed > target * 1.06 ? 0.28 : 0,
        handbrake: false,
        boost: false,
      }
      car.step(dt, aiControls, this.weather, difficulty)
    }

    this.fx.update(dt)
    this.updateLapState()
    if (this.raceMode !== 'free' && this.player.distance >= this.track.length * this.track.definition.laps) {
      this.finish(true)
    }
  }

  render(_alpha: number, frameSeconds: number): void {
    this.time += frameSeconds
    this.track.update(frameSeconds, this.weather, this.player.root.position)
    if (this.showroom) this.renderShowroom()
    else if (this.mode === 'attract') this.renderAttract()
    else this.renderRaceCamera(frameSeconds)
    this.renderer.render(this.track.scene, this.cameraObject)
  }

  telemetry(): RaceTelemetry {
    const position = 1 + this.opponents.filter((o) => o.distance > this.player.distance).length
    const phase =
      this.mode === 'ended' ? 'finished' : this.countdown > 0 ? (this.countdown > 3 ? 'grid' : 'countdown') : 'racing'
    return {
      speed: Math.round(Math.abs(this.player.speed) * 3.6),
      rpm: Math.round(this.player.rpm),
      gear: this.player.gear,
      lap: Math.min(this.track.definition.laps, Math.floor(this.player.distance / this.track.length) + 1),
      laps: this.track.definition.laps,
      position,
      opponents: this.opponents.length + 1,
      time: this.elapsed,
      bestLap: this.bestLap,
      boost: Math.round(this.player.boost),
      boosting: this.player.boosting,
      damage: Math.round(this.player.damage),
      driftScore: Math.round(this.player.driftScore),
      driftAngle: Math.round(this.player.driftAngle),
      countdown: Math.max(0, this.countdown),
      phase,
      track: this.track.definition.name,
      trackSubtitle: this.track.definition.subtitle,
      car: this.selectedVehicle.name,
      carClass: this.selectedVehicle.class.toUpperCase(),
      surface: this.track.definition.surface.toUpperCase(),
      weather: this.weather,
      camera: this.cameraNames[this.cameraIndex],
      mapPoints: this.track.mapPoints,
      playerDot: { x: this.player.root.position.x, z: this.player.root.position.z, heading: this.player.heading },
      opponentDots: this.opponents.map((o) => ({ x: o.root.position.x, z: o.root.position.z, heading: o.heading })),
    }
  }

  dispose(): void {
    this.audio.setSkidding(false)
    this.audio.updateEngine(1000, 0, false, false)
    this.fx.dispose()
    this.track.dispose()
  }

  private finish(completed: boolean): void {
    if (this.mode === 'ended') return
    this.mode = 'ended'
    this.audio.setSkidding(false)
    this.audio.updateEngine(1000, 0, false, false)
    const t = this.telemetry()
    const score = Math.max(
      0,
      Math.round(2500 + (t.position === 1 ? 1500 : 0) + this.player.driftScore * 4 - this.player.damage * 8)
    )
    this.result = { ...t, completed, score, raceMode: this.raceMode, reward: Math.round(score * 0.18) }
    this.audio.play(completed ? 'win' : 'lose')
    this.hooks.end(this.result)
  }

  private updateLapState(): void {
    const lap = Math.floor(this.player.distance / this.track.length) + 1
    const within = ((this.player.distance % this.track.length) + this.track.length) % this.track.length
    this.track.checkpointDistances.forEach((d, i) => {
      if (within >= d - 1.5 && within <= d + 1.5) this.passedCheckpoints.add(i)
    })
    if (lap > this.lastLap) {
      if (this.passedCheckpoints.size >= this.track.checkpointDistances.length) {
        const lapTime = this.elapsed - this.lapStartedAt
        if (!this.bestLap || lapTime < this.bestLap) this.bestLap = lapTime
      }
      this.passedCheckpoints.clear()
      this.lapStartedAt = this.elapsed
      this.lastLap = lap
    }
  }

  private buildOpponents(): void {
    this.opponents = Array.from(
      { length: 5 },
      (_, i) => new RaceCar(this.track, VEHICLES[(i + 1) % VEHICLES.length], true, i % 2 ? 2.4 : -2.4)
    )
  }

  private renderAttract(): void {
    const p = this.player.root.position
    const t = this.time * 0.22
    this.cameraObject.position.set(p.x + Math.sin(t) * 7.8, 2.35 + Math.sin(t * 0.5) * 0.25, p.z + Math.cos(t) * 7.8)
    this.cameraObject.lookAt(p.x, 0.72, p.z)
    this.cameraObject.fov = 52
    this.cameraObject.updateProjectionMatrix()
  }

  private renderShowroom(): void {
    const p = this.player.root.position
    const t = this.time * 0.45
    this.cameraObject.position.set(p.x + Math.sin(t) * 5.8, 1.75, p.z + Math.cos(t) * 5.8)
    this.cameraObject.lookAt(p.x, 0.65, p.z)
    this.cameraObject.fov = 46
    this.cameraObject.updateProjectionMatrix()
  }

  private renderRaceCamera(dt: number): void {
    const pose = this.track.pose(this.player.distance, this.player.lateral)
    const pos = this.player.root.position.clone()
    const tangent = pose.tangent
    const normal = pose.normal
    let wanted = new THREE.Vector3()
    const target = pos.clone()
    target.y += 0.72

    const boostPull = this.player.boosting ? 1.15 : 0
    const driftSwing = this.input.move.x * Math.min(0.85, this.player.driftAngle * 0.025)

    if (this.cameraIndex === 0) {
      wanted = pos
        .clone()
        .addScaledVector(tangent, -(7.6 + boostPull))
        .addScaledVector(normal, -driftSwing)
      wanted.y += 2.95
      target.addScaledVector(tangent, 5.5)
      target.y += 0.35
    } else if (this.cameraIndex === 1) {
      wanted = pos
        .clone()
        .addScaledVector(tangent, -(4.5 + boostPull * 0.5))
        .addScaledVector(normal, -driftSwing * 0.5)
      wanted.y += 1.95
      target.addScaledVector(tangent, 5.5)
      target.y += 0.4
    } else if (this.cameraIndex === 2) {
      wanted = pos.clone().addScaledVector(tangent, 0.15)
      wanted.y += 1.15
      target.addScaledVector(tangent, 14)
      target.y += 0.12
    } else if (this.cameraIndex === 3) {
      wanted = pos.clone().addScaledVector(tangent, 0.45)
      wanted.y += 0.92
      target.addScaledVector(tangent, 18)
      target.y += 0.38
    } else {
      const replay = this.track.pose(this.player.distance - 16)
      wanted = replay.position.clone().addScaledVector(replay.normal, 5.2)
      wanted.y += 2.8
      target.copy(pos)
      target.y += 0.38
    }

    const k = 1 - Math.exp(-dt * (this.cameraIndex >= 2 ? 16 : 8.5))
    this.cameraObject.position.lerp(wanted, k)
    this.cameraObject.lookAt(target)

    const shake = this.reducedMotion
      ? 0
      : Math.min(0.08, Math.abs(this.player.speed) * 0.0005 + (this.player.boosting ? 0.025 : 0) + (this.player.hitWall ? 0.07 : 0))
    if (shake > 0) {
      this.cameraObject.position.x += Math.sin(this.time * 42) * shake
      this.cameraObject.position.y += Math.cos(this.time * 34) * shake * 0.6
    }

    const targetFov =
      (this.cameraIndex === 2 || this.cameraIndex === 3 ? 72 : 60) +
      Math.min(14, Math.abs(this.player.speed) * 0.12) +
      (this.player.boosting ? 7 : 0)
    this.cameraObject.fov = THREE.MathUtils.damp(this.cameraObject.fov, targetFov, 7, dt)
    this.cameraObject.updateProjectionMatrix()
  }
}
