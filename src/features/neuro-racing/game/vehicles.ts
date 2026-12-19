import * as THREE from 'three'
import { createSoftGlowTexture } from './textures'

export type VehicleClass = 'street' | 'sports' | 'supercar' | 'hypercar' | 'racing'
export type UpgradeKey = 'engine' | 'turbo' | 'brakes' | 'tyres' | 'suspension' | 'transmission' | 'aero'
export type UpgradeLevels = Record<UpgradeKey, number>

export type VehicleSpec = {
  id: string
  name: string
  class: VehicleClass
  tagline: string
  color: string
  accent: string
  maxSpeed: number
  acceleration: number
  mass: number
  torque: number
  grip: number
  brake: number
  steering: number
  drag: number
  downforce: number
  gears: number[]
}

export const VEHICLES: VehicleSpec[] = [
  { id: 'specter', name: 'SPECTER X', class: 'hypercar', tagline: 'The limit is a suggestion.', color: '#d8dde7', accent: '#40e8ff', maxSpeed: 96, acceleration: 30, mass: 1420, torque: 920, grip: 1.34, brake: 25, steering: 1.16, drag: 0.0022, downforce: 0.0008, gears: [3.2, 2.1, 1.55, 1.18, 0.92, 0.72, 0.58] },
  { id: 'vanta', name: 'VANTA GT', class: 'supercar', tagline: 'Blacktop, made personal.', color: '#191d2c', accent: '#ff9c38', maxSpeed: 88, acceleration: 27, mass: 1510, torque: 760, grip: 1.26, brake: 23, steering: 1.08, drag: 0.0024, downforce: 0.00072, gears: [3.1, 2.05, 1.5, 1.14, 0.9, 0.7] },
  { id: 'pulse', name: 'PULSE RS', class: 'racing', tagline: 'Brake late. Leave early.', color: '#ef405b', accent: '#ffe56a', maxSpeed: 83, acceleration: 29, mass: 1190, torque: 690, grip: 1.42, brake: 28, steering: 1.24, drag: 0.0027, downforce: 0.0011, gears: [3.4, 2.2, 1.62, 1.25, 0.98, 0.78] },
  { id: 'sable', name: 'SABLE S', class: 'sports', tagline: 'Everyday escape velocity.', color: '#2c7fd8', accent: '#b7e9ff', maxSpeed: 75, acceleration: 22, mass: 1540, torque: 540, grip: 1.12, brake: 20, steering: 1.0, drag: 0.0029, downforce: 0.0004, gears: [3.3, 2.1, 1.48, 1.1, 0.86, 0.68] },
  { id: 'circuit', name: 'CIRCUIT 4', class: 'street', tagline: 'Your first clean line.', color: '#f4f3ef', accent: '#a678ff', maxSpeed: 63, acceleration: 18, mass: 1610, torque: 430, grip: 1.0, brake: 18, steering: 0.94, drag: 0.0032, downforce: 0.0002, gears: [3.5, 2.25, 1.55, 1.14, 0.9, 0.7] },
]

export const DEFAULT_UPGRADES: UpgradeLevels = {
  engine: 0,
  turbo: 0,
  brakes: 0,
  tyres: 0,
  suspension: 0,
  transmission: 0,
  aero: 0,
}

export function applyUpgrades(spec: VehicleSpec, levels: UpgradeLevels): VehicleSpec {
  const e = 1 + levels.engine * 0.045
  const t = 1 + levels.turbo * 0.055
  const b = 1 + levels.brakes * 0.06
  const ty = 1 + levels.tyres * 0.045
  const s = 1 + levels.suspension * 0.035
  const tr = 1 + levels.transmission * 0.025
  const a = 1 + levels.aero * 0.06
  return {
    ...spec,
    maxSpeed: spec.maxSpeed * (1 + levels.engine * 0.014 + levels.transmission * 0.01),
    acceleration: spec.acceleration * e * t,
    torque: spec.torque * e * t,
    brake: spec.brake * b,
    grip: spec.grip * ty * s,
    steering: spec.steering * s,
    drag: spec.drag / tr,
    downforce: spec.downforce * a,
  }
}

export type CarVisual = {
  root: THREE.Group
  body: THREE.Object3D
  baseBodyY: number
  wheels: THREE.Group[]
  frontWheels: THREE.Group[]
  brakeLights: THREE.MeshStandardMaterial[]
  headlights: THREE.MeshStandardMaterial[]
  exhaust: THREE.MeshStandardMaterial
  boostFlames: THREE.Mesh[]
  accent: THREE.MeshStandardMaterial
}

let sharedShadowTex: THREE.CanvasTexture | null = null
function getContactShadowTexture(): THREE.CanvasTexture {
  if (!sharedShadowTex) {
    sharedShadowTex = createSoftGlowTexture('rgba(0,0,0,0.86)', 'rgba(0,0,0,0.34)')
  }
  return sharedShadowTex
}

function mat(color: string, roughness = 0.35, metalness = 0.45): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness })
}

function clearcoatPaint(color: string): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.22,
    metalness: 0.78,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    reflectivity: 1.0,
  })
}

function addBox(
  group: THREE.Group,
  size: [number, number, number],
  position: [number, number, number],
  material: THREE.Material,
  cast = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material)
  mesh.position.set(...position)
  mesh.castShadow = cast
  mesh.receiveShadow = true
  group.add(mesh)
  return mesh
}

function addSharedAttachments(
  root: THREE.Group,
  spec: VehicleSpec,
  brake: THREE.MeshStandardMaterial,
  headlight: THREE.MeshStandardMaterial,
  exhaust: THREE.MeshStandardMaterial,
  isPlayer: boolean
): THREE.Mesh[] {
  // Soft dark contact shadow decal so every car feels firmly planted on the road
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.85, 5.2),
    new THREE.MeshBasicMaterial({
      map: getContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
    })
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.015
  root.add(shadow)

  // Subtle ground underglow reflection matching vehicle accent
  const underglow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 4.1),
    new THREE.MeshBasicMaterial({
      color: spec.accent,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  underglow.rotation.x = -Math.PI / 2
  underglow.position.y = 0.022
  root.add(underglow)

  // Twin volumetric nitro flame cones behind rear exhaust (-Z)
  const flameMat = new THREE.MeshBasicMaterial({
    color: '#4deeff',
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const boostFlames: THREE.Mesh[] = []
  for (const xOff of [-0.32, 0.32]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.35, 10), flameMat)
    cone.rotation.x = -Math.PI / 2
    cone.position.set(xOff, 0.32, -2.75)
    root.add(cone)
    boostFlames.push(cone)
  }

  // Forward soft headlight light-pool beams on the asphalt for the player car
  if (isPlayer) {
    const beamTex = createSoftGlowTexture('rgba(205,244,255,0.42)', 'rgba(130,220,255,0.12)')
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    for (const xOff of [-0.66, 0.66]) {
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 13.5), beamMat)
      pool.rotation.x = -Math.PI / 2
      pool.position.set(xOff, 0.032, 8.8)
      root.add(pool)
    }

    const spot = new THREE.SpotLight('#d8f4ff', 22, 38, Math.PI / 5.5, 0.65, 1.4)
    spot.position.set(0, 0.85, 1.8)
    spot.target.position.set(0, 0.0, 14)
    root.add(spot, spot.target)
  }

  void brake
  void headlight
  void exhaust
  return boostFlames
}

export function createCarVisual(
  spec: VehicleSpec,
  hypercarModel?: THREE.Group | null,
  isPlayer = false
): CarVisual {
  const root = new THREE.Group()
  root.name = `${spec.id}-vehicle`

  const accent = mat(spec.accent, 0.2, 0.8)
  const headlight = mat('#e8fbff', 0.12, 0.25)
  headlight.emissive.set('#b8f8ff')
  headlight.emissiveIntensity = 6.5
  const brake = mat('#ff263e', 0.2, 0.2)
  brake.emissive.set('#ff1430')
  brake.emissiveIntensity = 2.2
  const exhaust = mat('#74efff', 0.22, 0.4)
  exhaust.emissive.set('#28e2ff')
  exhaust.emissiveIntensity = 2.0

  const boostFlames = addSharedAttachments(root, spec, brake, headlight, exhaust, isPlayer)

  // Verified neuro-hypercar.glb for SPECTER X hero vehicle
  if (spec.id === 'specter' && hypercarModel) {
    const modelGroup = hypercarModel.clone(true)
    root.add(modelGroup)

    const rearStrip = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.07, 0.06), brake)
    rearStrip.position.set(0, 0.64, -2.14)
    root.add(rearStrip)

    const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.06, 0.06), headlight)
    frontStrip.position.set(0, 0.42, 2.12)
    root.add(frontStrip)

    const exhaustGlowL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.14, 12), exhaust)
    exhaustGlowL.rotation.x = Math.PI / 2
    exhaustGlowL.position.set(-0.32, 0.3, -2.16)
    const exhaustGlowR = exhaustGlowL.clone()
    exhaustGlowR.position.x = 0.32
    root.add(exhaustGlowL, exhaustGlowR)

    return {
      root,
      body: modelGroup,
      baseBodyY: 0,
      wheels: [],
      frontWheels: [],
      brakeLights: [brake],
      headlights: [headlight],
      exhaust,
      boostFlames,
      accent,
    }
  }

  // Automotive clearcoat procedural chassis rotated so nose faces +Z
  const oriented = new THREE.Group()
  oriented.rotation.y = Math.PI
  root.add(oriented)

  const shell = clearcoatPaint(spec.color)
  const carbon = mat('#111622', 0.34, 0.52)
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#07111e',
    roughness: 0.06,
    metalness: 0.28,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.92,
  })
  const black = mat('#06080d', 0.84, 0.06)
  const chrome = mat('#c8d4e4', 0.15, 0.96)
  const caliper = new THREE.MeshStandardMaterial({
    color: spec.accent,
    emissive: spec.accent,
    emissiveIntensity: 0.5,
    roughness: 0.3,
    metalness: 0.6,
  })

  const chassis = new THREE.Group()
  chassis.position.y = 0.44
  // Lower aero tub + side skirts + wide front splitter
  addBox(chassis, [2.04, 0.12, 4.34], [0, -0.11, 0], carbon)
  addBox(chassis, [1.96, 0.34, 4.18], [0, 0.05, 0], shell)
  addBox(chassis, [1.72, 0.12, 2.9], [0, 0.22, -0.26], accent, false)
  addBox(chassis, [1.68, 0.2, 2.2], [0, 0.31, 0.18], carbon)

  // Sculpted teardrop canopy
  const canopy = new THREE.Mesh(new THREE.CapsuleGeometry(0.62, 1.24, 8, 18), glass)
  canopy.scale.set(1.0, 0.45, 1.18)
  canopy.rotation.x = Math.PI / 2
  canopy.position.set(0, 0.72, 0.14)
  canopy.castShadow = true
  chassis.add(canopy)

  // Front hood intake & rear diffuser + aggressive GT wing
  addBox(chassis, [1.28, 0.06, 0.75], [0, 0.26, -1.52], carbon, false)
  addBox(chassis, [1.82, 0.15, 0.45], [0, 0.38, 1.72], accent)
  addBox(chassis, [2.36, 0.07, 0.24], [0, 0.88, 1.88], carbon)
  addBox(chassis, [2.38, 0.04, 0.26], [0, 0.91, 1.89], accent, false)
  addBox(chassis, [0.07, 0.36, 0.42], [-1.15, 0.82, 1.88], carbon)
  addBox(chassis, [0.07, 0.36, 0.42], [1.15, 0.82, 1.88], carbon)
  addBox(chassis, [0.09, 0.36, 0.24], [-0.55, 0.66, 1.82], carbon)
  addBox(chassis, [0.09, 0.36, 0.24], [0.55, 0.66, 1.82], carbon)
  oriented.add(chassis)

  const wheels: THREE.Group[] = []
  const frontWheels: THREE.Group[] = []
  const positions: Array<[number, number, boolean]> = [
    [-1.0, -1.36, true],
    [1.0, -1.36, true],
    [-1.0, 1.36, false],
    [1.0, 1.36, false],
  ]
  for (const [x, z, isFront] of positions) {
    const steer = new THREE.Group()
    steer.position.set(x, 0.42, z)
    const wheel = new THREE.Group()
    wheel.rotation.z = Math.PI / 2
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.27, 22), black)
    tire.castShadow = true
    tire.receiveShadow = true
    wheel.add(tire)
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.285, 16), chrome)
    wheel.add(rim)
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.3, 10), caliper)
    wheel.add(hub)
    steer.add(wheel)
    oriented.add(steer)
    wheels.push(wheel)
    if (isFront) frontWheels.push(steer)
  }

  const frontL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.08), headlight)
  frontL.position.set(-0.56, 0.52, -2.09)
  const frontR = frontL.clone()
  frontR.position.x = 0.56
  oriented.add(frontL, frontR)

  const rearBar = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.09, 0.09), brake)
  rearBar.position.set(0, 0.58, 2.09)
  oriented.add(rearBar)

  for (const xOff of [-0.32, 0.32]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.18, 12), exhaust)
    pipe.rotation.x = Math.PI / 2
    pipe.position.set(xOff, 0.34, 2.12)
    oriented.add(pipe)
  }

  return {
    root,
    body: chassis,
    baseBodyY: 0.44,
    wheels,
    frontWheels,
    brakeLights: [brake],
    headlights: [headlight],
    exhaust,
    boostFlames,
    accent,
  }
}

export function animateCarVisual(
  car: CarVisual,
  input: {
    steer: number
    wheelSpin: number
    suspensionOffset: number
    pitch?: number
    roll?: number
    braking: boolean
    throttle: number
    boost: boolean
  },
  dt: number
): void {
  for (const wheel of car.wheels) wheel.rotation.x -= input.wheelSpin * dt
  for (const wheel of car.frontWheels) wheel.rotation.y = input.steer * 0.36
  car.body.position.y = car.baseBodyY + input.suspensionOffset
  car.body.rotation.x = input.pitch ?? 0
  car.body.rotation.z = input.roll ?? 0
  for (const light of car.brakeLights) light.emissiveIntensity = input.braking ? 7.5 : 1.5
  car.exhaust.emissiveIntensity = input.boost ? 12 : 1.5 + input.throttle * 2.4

  const flameScale = input.boost ? 0.85 + Math.random() * 0.65 : input.throttle > 0.85 ? 0.2 : 0.01
  for (const flame of car.boostFlames) {
    const mat = flame.material as THREE.MeshBasicMaterial
    mat.opacity = input.boost ? 0.88 : 0.0
    flame.scale.set(input.boost ? 1.1 : 0.5, flameScale, input.boost ? 1.1 : 0.5)
  }
}

export function classLabel(value: VehicleClass): string {
  return value === 'hypercar' ? 'HYPERCAR' : value.toUpperCase()
}
