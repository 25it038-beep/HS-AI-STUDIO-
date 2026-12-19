import * as THREE from 'three'
import { createSoftGlowTexture } from './textures'

type Particle = {
  active: boolean
  life: number
  maxLife: number
  vx: number
  vy: number
  vz: number
  size: number
}

/**
 * Lightweight GPU-friendly pooled particle system for Unity-style racing VFX:
 * - Tire smoke & rain spray behind rear wheels
 * - Drift / barrier sparks
 * - Plasma boost flames behind exhaust
 */
export class RaceFx {
  readonly group = new THREE.Group()
  private readonly smokeGeo: THREE.BufferGeometry
  private readonly sparkGeo: THREE.BufferGeometry
  private readonly smokePoints: THREE.Points
  private readonly sparkPoints: THREE.Points
  private readonly smokeTex: THREE.CanvasTexture
  private readonly sparkTex: THREE.CanvasTexture
  private readonly smokePos: Float32Array
  private readonly sparkPos: Float32Array
  private readonly smokePool: Particle[] = []
  private readonly sparkPool: Particle[] = []
  private smokeCursor = 0
  private sparkCursor = 0
  private readonly maxSmoke = 140
  private readonly maxSparks = 110

  constructor() {
    this.smokeTex = createSoftGlowTexture('rgba(220,235,255,0.65)', 'rgba(130,155,190,0.22)')
    this.sparkTex = createSoftGlowTexture('rgba(255,244,180,1)', 'rgba(255,130,30,0.45)')

    this.smokePos = new Float32Array(this.maxSmoke * 3)
    this.smokeGeo = new THREE.BufferGeometry()
    this.smokeGeo.setAttribute('position', new THREE.BufferAttribute(this.smokePos, 3))
    this.smokePoints = new THREE.Points(
      this.smokeGeo,
      new THREE.PointsMaterial({
        map: this.smokeTex,
        size: 1.45,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
        blending: THREE.NormalBlending,
      })
    )
    this.smokePoints.frustumCulled = false

    this.sparkPos = new Float32Array(this.maxSparks * 3)
    this.sparkGeo = new THREE.BufferGeometry()
    this.sparkGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPos, 3))
    this.sparkPoints = new THREE.Points(
      this.sparkGeo,
      new THREE.PointsMaterial({
        map: this.sparkTex,
        size: 0.45,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
    this.sparkPoints.frustumCulled = false

    for (let i = 0; i < this.maxSmoke; i += 1) {
      this.smokePos[i * 3 + 1] = -999
      this.smokePool.push({ active: false, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, size: 1 })
    }
    for (let i = 0; i < this.maxSparks; i += 1) {
      this.sparkPos[i * 3 + 1] = -999
      this.sparkPool.push({ active: false, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, size: 1 })
    }

    this.group.add(this.smokePoints, this.sparkPoints)
  }

  emitSmoke(origin: THREE.Vector3, backDir: THREE.Vector3, speed: number, count = 2): void {
    for (let n = 0; n < count; n += 1) {
      const i = this.smokeCursor
      this.smokeCursor = (this.smokeCursor + 1) % this.maxSmoke
      const p = this.smokePool[i]
      p.active = true
      p.life = 0
      p.maxLife = 0.42 + Math.random() * 0.35
      p.vx = backDir.x * (speed * 0.08 + Math.random() * 1.4) + (Math.random() - 0.5) * 1.4
      p.vy = 0.8 + Math.random() * 1.1
      p.vz = backDir.z * (speed * 0.08 + Math.random() * 1.4) + (Math.random() - 0.5) * 1.4
      this.smokePos[i * 3] = origin.x + (Math.random() - 0.5) * 0.35
      this.smokePos[i * 3 + 1] = origin.y + 0.14
      this.smokePos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.35
    }
  }

  emitSparks(origin: THREE.Vector3, backDir: THREE.Vector3, count = 4): void {
    for (let n = 0; n < count; n += 1) {
      const i = this.sparkCursor
      this.sparkCursor = (this.sparkCursor + 1) % this.maxSparks
      const p = this.sparkPool[i]
      p.active = true
      p.life = 0
      p.maxLife = 0.18 + Math.random() * 0.24
      p.vx = backDir.x * (3 + Math.random() * 8) + (Math.random() - 0.5) * 5
      p.vy = 1.6 + Math.random() * 3.8
      p.vz = backDir.z * (3 + Math.random() * 8) + (Math.random() - 0.5) * 5
      this.sparkPos[i * 3] = origin.x + (Math.random() - 0.5) * 0.15
      this.sparkPos[i * 3 + 1] = origin.y + 0.22
      this.sparkPos[i * 3 + 2] = origin.z + (Math.random() - 0.5) * 0.15
    }
  }

  update(dt: number): void {
    for (let i = 0; i < this.maxSmoke; i += 1) {
      const p = this.smokePool[i]
      if (!p.active) continue
      p.life += dt
      if (p.life >= p.maxLife) {
        p.active = false
        this.smokePos[i * 3 + 1] = -999
        continue
      }
      this.smokePos[i * 3] += p.vx * dt
      this.smokePos[i * 3 + 1] += p.vy * dt
      this.smokePos[i * 3 + 2] += p.vz * dt
      p.vx *= 0.94
      p.vz *= 0.94
    }
    this.smokeGeo.attributes.position.needsUpdate = true

    for (let i = 0; i < this.maxSparks; i += 1) {
      const p = this.sparkPool[i]
      if (!p.active) continue
      p.life += dt
      if (p.life >= p.maxLife) {
        p.active = false
        this.sparkPos[i * 3 + 1] = -999
        continue
      }
      p.vy -= 14 * dt
      this.sparkPos[i * 3] += p.vx * dt
      this.sparkPos[i * 3 + 1] += p.vy * dt
      this.sparkPos[i * 3 + 2] += p.vz * dt
      if (this.sparkPos[i * 3 + 1] < 0.04) {
        this.sparkPos[i * 3 + 1] = 0.04
        p.vy *= -0.35
      }
    }
    this.sparkGeo.attributes.position.needsUpdate = true
  }

  dispose(): void {
    this.smokeGeo.dispose()
    this.sparkGeo.dispose()
    ;(this.smokePoints.material as THREE.Material).dispose()
    ;(this.sparkPoints.material as THREE.Material).dispose()
    this.smokeTex.dispose()
    this.sparkTex.dispose()
  }
}
