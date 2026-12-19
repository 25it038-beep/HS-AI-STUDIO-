import * as THREE from 'three'
import {
  buildProceduralEnvironment,
  createBannerTexture,
  createBillboardTexture,
  createBuildingTexture,
  createCurbTexture,
  createGroundTexture,
  createRoadTextures,
  type BuildingTheme,
  type RoadTextureSet,
} from './textures'

export type Weather = 'clear' | 'rain' | 'fog' | 'sunset'
export type TrackId =
  | 'tokyo'
  | 'monaco'
  | 'dubai'
  | 'new-york'
  | 'paris'
  | 'neon-city'
  | 'coastal-highway'
  | 'mountain-pass'
  | 'desert-circuit'
  | 'grand-prix'

export type TrackDefinition = {
  id: TrackId
  name: string
  subtitle: string
  region?: string
  category: 'city' | 'circuit'
  accent: string
  surface: 'asphalt' | 'wet' | 'gravel' | 'sand'
  laps: number
  points: THREE.Vector3[]
}

const v = (x: number, z: number) => new THREE.Vector3(x, 0, z)

export const TRACKS: TrackDefinition[] = [
  {
    id: 'tokyo',
    name: 'TOKYO',
    subtitle: 'Shuto Expressway / Shibuya',
    region: 'JAPAN',
    category: 'city',
    accent: '#ff48a8',
    surface: 'wet',
    laps: 3,
    points: [
      v(-48, 8),
      v(-34, -22),
      v(-12, -38),
      v(14, -34),
      v(24, -14),
      v(48, -16),
      v(52, 12),
      v(34, 34),
      v(6, 30),
      v(-18, 40),
      v(-44, 28),
    ],
  },
  {
    id: 'monaco',
    name: 'MONACO',
    subtitle: 'Monte Carlo Harbor GP',
    region: 'MONACO',
    category: 'city',
    accent: '#e84057',
    surface: 'asphalt',
    laps: 3,
    points: [
      v(-46, 12),
      v(-40, -18),
      v(-16, -30),
      v(-4, -16),
      v(16, -32),
      v(42, -24),
      v(48, 2),
      v(30, 14),
      v(20, 34),
      v(-8, 32),
      v(-34, 26),
    ],
  },
  {
    id: 'dubai',
    name: 'DUBAI',
    subtitle: 'Downtown / Marina Dusk',
    region: 'UAE',
    category: 'city',
    accent: '#f4c860',
    surface: 'asphalt',
    laps: 3,
    points: [
      v(-50, 2),
      v(-32, -30),
      v(0, -40),
      v(34, -32),
      v(52, -4),
      v(42, 24),
      v(16, 38),
      v(-14, 28),
      v(-36, 36),
      v(-52, 18),
    ],
  },
  {
    id: 'new-york',
    name: 'NEW YORK',
    subtitle: 'Manhattan / Times Square',
    region: 'USA',
    category: 'city',
    accent: '#ffd24c',
    surface: 'wet',
    laps: 3,
    points: [
      v(-46, 20),
      v(-46, -24),
      v(-18, -36),
      v(20, -36),
      v(46, -24),
      v(46, 18),
      v(18, 34),
      v(0, 18),
      v(-18, 34),
    ],
  },
  {
    id: 'paris',
    name: 'PARIS',
    subtitle: 'Champs-Élysées Twilight',
    region: 'FRANCE',
    category: 'city',
    accent: '#7ec8ff',
    surface: 'asphalt',
    laps: 3,
    points: [
      v(-48, 0),
      v(-34, -22),
      v(-2, -26),
      v(34, -26),
      v(48, -4),
      v(34, 24),
      v(0, 26),
      v(-28, 32),
      v(-48, 22),
    ],
  },
  {
    id: 'neon-city',
    name: 'NEON CITY',
    subtitle: 'Midnight / Sector 07',
    category: 'circuit',
    accent: '#48e9ff',
    surface: 'wet',
    laps: 3,
    points: [v(-42, 4), v(-32, -26), v(-4, -41), v(27, -35), v(48, -12), v(41, 17), v(19, 35), v(-13, 39), v(-41, 26), v(-49, 8)],
  },
  {
    id: 'coastal-highway',
    name: 'COASTAL HIGHWAY',
    subtitle: 'Pacific Divide / 06:12',
    category: 'circuit',
    accent: '#ffba6b',
    surface: 'asphalt',
    laps: 2,
    points: [v(-45, 8), v(-28, -22), v(2, -32), v(30, -26), v(48, -3), v(39, 24), v(13, 36), v(-17, 31), v(-42, 22)],
  },
  {
    id: 'mountain-pass',
    name: 'MOUNTAIN PASS',
    subtitle: 'Kuro Ridge / Elevation 1800',
    category: 'circuit',
    accent: '#c7a4ff',
    surface: 'gravel',
    laps: 2,
    points: [v(-36, 12), v(-28, -12), v(-8, -31), v(17, -37), v(36, -19), v(44, 7), v(26, 26), v(2, 36), v(-21, 29), v(-43, 17)],
  },
  {
    id: 'desert-circuit',
    name: 'DESERT CIRCUIT',
    subtitle: 'Red Basin / 42°C',
    category: 'circuit',
    accent: '#f08b54',
    surface: 'sand',
    laps: 2,
    points: [v(-43, 1), v(-27, -27), v(4, -38), v(35, -27), v(47, 0), v(28, 29), v(-2, 39), v(-31, 27)],
  },
  {
    id: 'grand-prix',
    name: 'GRAND PRIX',
    subtitle: 'Apex International / GP-01',
    category: 'circuit',
    accent: '#f2e56d',
    surface: 'asphalt',
    laps: 3,
    points: [v(-46, 4), v(-35, -24), v(-4, -31), v(7, -14), v(36, -22), v(47, -2), v(35, 19), v(12, 13), v(2, 35), v(-24, 32), v(-38, 19)],
  },
]

export type TrackPose = { position: THREE.Vector3; tangent: THREE.Vector3; normal: THREE.Vector3; distance: number }

export class TrackWorld {
  readonly scene = new THREE.Scene()
  readonly definition: TrackDefinition
  readonly curve: THREE.CatmullRomCurve3
  readonly length: number
  readonly checkpointDistances: number[]
  readonly spawn = new THREE.Vector3()
  readonly roadWidth = 10.6
  readonly mapPoints: Array<{ x: number; z: number }> = []
  private readonly rain?: THREE.Points
  private readonly animatedSigns: THREE.Mesh[] = []
  private readonly startLights: THREE.MeshStandardMaterial[] = []
  private readonly texturesToDispose: THREE.Texture[] = []
  private readonly roadTextures: RoadTextureSet
  private readonly envTarget?: THREE.WebGLRenderTarget
  private readonly sunLight: THREE.DirectionalLight
  private readonly hemiLight: THREE.HemisphereLight
  private readonly skyMat: THREE.ShaderMaterial
  private time = 0

  constructor(id: TrackId, shadowMapSize: number, gl?: THREE.WebGLRenderer) {
    this.definition = TRACKS.find((t) => t.id === id) ?? TRACKS[0]
    this.curve = new THREE.CatmullRomCurve3(this.definition.points, true, 'catmullrom', 0.44)
    this.length = this.curve.getLength()
    this.checkpointDistances = [0.18, 0.38, 0.6, 0.82].map((val) => val * this.length)

    // Precompute normalized minimap outline points once
    const samples = 96
    for (let i = 0; i < samples; i += 1) {
      const pt = this.curve.getPointAt(i / samples)
      this.mapPoints.push({ x: pt.x, z: pt.z })
    }

    const trackId = this.definition.id
    const isNight = trackId === 'neon-city' || trackId === 'tokyo' || trackId === 'new-york'
    const bgHex =
      trackId === 'tokyo'
        ? '#09091e'
        : trackId === 'new-york'
          ? '#0b1426'
          : trackId === 'dubai'
            ? '#3b242c'
            : trackId === 'paris'
              ? '#24233b'
              : trackId === 'monaco'
                ? '#609ad1'
                : isNight
                  ? '#050916'
                  : trackId === 'desert-circuit'
                    ? '#3b241b'
                    : trackId === 'coastal-highway'
                      ? '#24354d'
                      : trackId === 'mountain-pass'
                        ? '#182436'
                        : '#1b2638'

    this.scene.background = new THREE.Color(bgHex)
    this.scene.fog = new THREE.FogExp2(bgHex, isNight ? 0.0078 : trackId === 'monaco' ? 0.0034 : 0.0048)
    this.spawn.copy(this.pose(1.5).position).addScaledVector(this.pose(1.5).normal, -1.2)

    if (gl) {
      try {
        this.envTarget = buildProceduralEnvironment(gl, this.definition)
        this.scene.environment = this.envTarget.texture
        this.scene.environmentIntensity = isNight ? 1.18 : trackId === 'dubai' ? 1.12 : 0.96
      } catch {
        this.envTarget = undefined
      }
    }

    const { sky, material } = this.makeSkyDome()
    this.skyMat = material
    this.scene.add(sky)
    if (isNight || trackId === 'mountain-pass' || trackId === 'paris' || trackId === 'dubai') {
      this.scene.add(this.buildStars())
    }

    this.hemiLight = new THREE.HemisphereLight(
      trackId === 'monaco' ? '#eef6ff' : trackId === 'dubai' ? '#ffc999' : trackId === 'paris' ? '#d8b4cc' : isNight ? '#82b9ff' : '#d6e7ff',
      isNight ? '#101528' : '#3a2d24',
      trackId === 'monaco' ? 1.35 : isNight ? 0.98 : 1.15
    )
    this.scene.add(this.hemiLight)

    this.sunLight = new THREE.DirectionalLight(
      trackId === 'tokyo'
        ? '#b8a8ff'
        : trackId === 'new-york'
          ? '#ffd89e'
          : trackId === 'dubai'
            ? '#ffb56c'
            : trackId === 'paris'
              ? '#ffc0a8'
              : trackId === 'monaco'
                ? '#fff5df'
                : isNight
                  ? '#8ebcff'
                  : trackId === 'desert-circuit'
                    ? '#ffc58a'
                    : '#ffe6c2',
      trackId === 'monaco' ? 2.65 : isNight ? 1.48 : 2.35
    )
    this.sunLight.position.set(-48, 62, 34)
    this.sunLight.castShadow = true
    this.sunLight.shadow.mapSize.set(shadowMapSize, shadowMapSize)
    this.sunLight.shadow.camera.left = -74
    this.sunLight.shadow.camera.right = 74
    this.sunLight.shadow.camera.top = 74
    this.sunLight.shadow.camera.bottom = -74
    this.sunLight.shadow.camera.near = 5
    this.sunLight.shadow.camera.far = 180
    this.sunLight.shadow.bias = -0.0003
    this.sunLight.shadow.normalBias = 0.04
    this.scene.add(this.sunLight, this.sunLight.target)

    // Subtle cool/magenta rim light to give car bodywork dramatic studio silhouette
    const fill = new THREE.DirectionalLight(
      trackId === 'tokyo' ? '#ff48a8' : trackId === 'dubai' ? '#58a8ff' : isNight ? '#ff4dc8' : '#8cbcff',
      isNight ? 0.72 : 0.55
    )
    fill.position.set(55, 22, -45)
    this.scene.add(fill)

    this.roadTextures = createRoadTextures(this.definition, Math.round(this.length / 10))
    this.buildGround()
    this.buildContinuousRoadAndCurbs()
    this.buildGuardrails()
    this.buildScenery()
    this.buildStartGate()
    this.rain = this.buildRain()
  }

  pose(distance: number, lateral = 0): TrackPose {
    const d = ((distance % this.length) + this.length) % this.length
    const t = d / this.length
    const position = this.curve.getPointAt(t)
    const before = this.curve.getPointAt((t - 0.001 + 1) % 1)
    const after = this.curve.getPointAt((t + 0.001) % 1)
    const tangent = after.sub(before).normalize()
    const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize()
    position.addScaledVector(normal, lateral)
    return { position, tangent, normal, distance: d }
  }

  nearestDistance(position: THREE.Vector3): { distance: number; lateral: number } {
    let bestD = Infinity
    let bestDistance = 0
    const samples = 160
    for (let i = 0; i < samples; i += 1) {
      const d = (i / samples) * this.length
      const p = this.pose(d).position
      const sq = p.distanceToSquared(position)
      if (sq < bestD) {
        bestD = sq
        bestDistance = d
      }
    }
    const pose = this.pose(bestDistance)
    return { distance: bestDistance, lateral: position.clone().sub(pose.position).dot(pose.normal) }
  }

  updateStartLights(countdown: number, racing: boolean): void {
    if (this.startLights.length === 0) return
    this.startLights.forEach((mat, i) => {
      if (racing && countdown <= 0) {
        mat.color.set('#3dff9e')
        mat.emissive.set('#22ff88')
        mat.emissiveIntensity = 5.5
      } else if (countdown > 0 && countdown <= 3.0) {
        const litCount = Math.min(5, Math.ceil((3.0 - countdown) / 0.55))
        if (i < litCount) {
          mat.color.set('#ff2e44')
          mat.emissive.set('#ff142c')
          mat.emissiveIntensity = 6
        } else {
          mat.color.set('#201014')
          mat.emissive.set('#200004')
          mat.emissiveIntensity = 0.2
        }
      } else {
        mat.color.set('#201014')
        mat.emissive.set('#200004')
        mat.emissiveIntensity = 0.2
      }
    })
  }

  update(dt: number, weather: Weather, focusPos?: THREE.Vector3): void {
    this.time += dt
    for (const sign of this.animatedSigns) {
      const material = sign.material as THREE.MeshStandardMaterial
      material.emissiveIntensity = 2.0 + Math.sin(this.time * 3.4 + sign.position.x * 0.4) * 0.7
    }

    if (this.rain) {
      const isRainyCity = this.definition.id === 'neon-city' || this.definition.id === 'tokyo' || this.definition.id === 'new-york'
      const showRain = weather === 'rain' || (isRainyCity && weather !== 'clear' && weather !== 'sunset')
      this.rain.visible = showRain
      if (showRain) {
        if (focusPos) {
          this.rain.position.x = focusPos.x
          this.rain.position.z = focusPos.z
        }
        const pos = this.rain.geometry.attributes.position as THREE.BufferAttribute
        for (let i = 0; i < pos.count; i += 1) {
          let y = pos.getY(i) - dt * (weather === 'rain' ? 32 : 20)
          if (y < 0) y = 18 + (i % 15) * 0.9
          pos.setY(i, y)
        }
        pos.needsUpdate = true
      }
    }

    const fog = this.scene.fog as THREE.FogExp2 | null
    if (fog) {
      const baseFog =
        this.definition.id === 'monaco'
          ? 0.0034
          : this.definition.id === 'neon-city' || this.definition.id === 'tokyo' || this.definition.id === 'new-york'
            ? 0.0076
            : 0.0046
      const targetDensity = weather === 'fog' ? 0.022 : weather === 'rain' ? 0.011 : baseFog
      fog.density = THREE.MathUtils.damp(fog.density, targetDensity, 4, dt)
    }

    const isSunset = weather === 'sunset'
    if (isSunset) {
      this.skyMat.uniforms.uMid.value.lerp(new THREE.Color('#e07e4a'), dt * 2)
      this.sunLight.color.lerp(new THREE.Color('#ffaf6b'), dt * 2)
    }
  }

  dispose(): void {
    this.roadTextures.dispose()
    for (const tex of this.texturesToDispose) tex.dispose()
    this.envTarget?.dispose()
    this.scene.environment = null
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
        obj.geometry.dispose()
        if (Array.isArray(obj.material)) {
          for (const m of obj.material) m.dispose()
        } else {
          obj.material.dispose()
        }
      }
    })
  }

  private buildGround(): void {
    const groundTex = createGroundTexture(this.definition)
    this.texturesToDispose.push(groundTex)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(460, 460),
      new THREE.MeshStandardMaterial({
        map: groundTex,
        roughness: this.definition.id === 'neon-city' || this.definition.id === 'tokyo' ? 0.55 : 0.9,
        metalness: this.definition.id === 'neon-city' || this.definition.id === 'tokyo' ? 0.22 : 0.04,
      })
    )
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.14
    ground.receiveShadow = true
    this.scene.add(ground)
  }

  /**
   * Builds a smooth, continuous ribbon BufferGeometry road + curbs so there are zero
   * overlapping BoxGeometry seams or z-fighting around tight corners.
   */
  private buildContinuousRoadAndCurbs(): void {
    const segs = 260
    const halfW = this.roadWidth * 0.5
    const curbW = 0.65

    const makeRibbon = (offsetA: number, offsetB: number, yA: number, yB: number, uScale = 1): THREE.BufferGeometry => {
      const positions: number[] = []
      const uvs: number[] = []
      const indices: number[] = []
      for (let i = 0; i <= segs; i += 1) {
        const d = (i / segs) * this.length
        const p = this.pose(d)
        const vCoord = i / segs
        const left = p.position.clone().addScaledVector(p.normal, offsetA)
        const right = p.position.clone().addScaledVector(p.normal, offsetB)
        positions.push(left.x, yA, left.z, right.x, yB, right.z)
        uvs.push(0, vCoord * uScale, 1, vCoord * uScale)
        if (i < segs) {
          const base = i * 2
          indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
        }
      }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
      geo.setIndex(indices)
      geo.computeVertexNormals()
      return geo
    }

    const roadGeo = makeRibbon(-halfW, halfW, 0.0, 0.0, 1)
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.roadTextures.map,
      roughnessMap: this.roadTextures.roughnessMap,
      bumpMap: this.roadTextures.bumpMap,
      bumpScale: this.definition.surface === 'gravel' ? 0.08 : 0.035,
      roughness: this.definition.surface === 'wet' ? 0.42 : 0.88,
      metalness: this.definition.surface === 'wet' ? 0.32 : 0.08,
    })
    const roadMesh = new THREE.Mesh(roadGeo, roadMat)
    roadMesh.receiveShadow = true
    this.scene.add(roadMesh)

    const curbTex = createCurbTexture(this.definition, Math.round(this.length / 4))
    this.texturesToDispose.push(curbTex)
    const curbMat = new THREE.MeshStandardMaterial({
      map: curbTex,
      roughness: 0.45,
      metalness: 0.12,
    })
    const leftCurb = new THREE.Mesh(makeRibbon(-halfW - curbW, -halfW, 0.04, 0.0, 1), curbMat)
    const rightCurb = new THREE.Mesh(makeRibbon(halfW, halfW + curbW, 0.0, 0.04, 1), curbMat)
    leftCurb.receiveShadow = true
    rightCurb.receiveShadow = true
    this.scene.add(leftCurb, rightCurb)

    // Subtle paved asphalt shoulder apron outside curbs
    const apronMat = new THREE.MeshStandardMaterial({
      color: this.definition.id === 'desert-circuit' ? '#5e3b28' : '#1b202b',
      roughness: 0.9,
      metalness: 0.04,
    })
    const leftApron = new THREE.Mesh(makeRibbon(-halfW - curbW - 2.4, -halfW - curbW, -0.1, 0.02, 1), apronMat)
    const rightApron = new THREE.Mesh(makeRibbon(halfW + curbW, halfW + curbW + 2.4, 0.02, -0.1, 1), apronMat)
    leftApron.receiveShadow = true
    rightApron.receiveShadow = true
    this.scene.add(leftApron, rightApron)
  }

  private buildGuardrails(): void {
    const segs = 130
    const offset = this.roadWidth * 0.5 + 1.35
    const railMat = new THREE.MeshStandardMaterial({
      color: this.definition.id === 'neon-city' ? '#3a4a68' : '#c6cfdc',
      metalness: 0.78,
      roughness: 0.28,
    })
    const stripMat = new THREE.MeshStandardMaterial({
      color: this.definition.accent,
      emissive: this.definition.accent,
      emissiveIntensity:
        this.definition.id === 'neon-city' || this.definition.id === 'tokyo' ? 2.6 : 0.85,
      roughness: 0.2,
    })
    const postGeo = new THREE.BoxGeometry(0.14, 0.85, 0.14)
    const postMat = new THREE.MeshStandardMaterial({ color: '#2b3342', metalness: 0.7, roughness: 0.4 })

    const makeRailStrip = (side: -1 | 1, yCenter: number, height: number, mat: THREE.Material) => {
      const positions: number[] = []
      const indices: number[] = []
      const xOff = side * offset
      for (let i = 0; i <= segs; i += 1) {
        const p = this.pose((i / segs) * this.length, xOff)
        positions.push(p.position.x, yCenter - height * 0.5, p.position.z, p.position.x, yCenter + height * 0.5, p.position.z)
        if (i < segs) {
          const b = i * 2
          if (side === 1) indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
          else indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3)
        }
      }
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      geo.setIndex(indices)
      geo.computeVertexNormals()
      const mesh = new THREE.Mesh(geo, mat)
      mesh.castShadow = true
      this.scene.add(mesh)
    }

    for (const side of [-1, 1] as const) {
      makeRailStrip(side, 0.58, 0.34, railMat)
      if (
        this.definition.id === 'neon-city' ||
        this.definition.id === 'tokyo' ||
        this.definition.id === 'dubai' ||
        this.definition.id === 'grand-prix'
      ) {
        makeRailStrip(side, 0.82, 0.08, stripMat)
      }
    }

    // Stanchion posts via InstancedMesh for silky-smooth frame rates
    const postCount = segs * 2
    const posts = new THREE.InstancedMesh(postGeo, postMat, postCount)
    const dummy = new THREE.Object3D()
    let idx = 0
    for (let i = 0; i < segs; i += 1) {
      const d = (i / segs) * this.length
      for (const side of [-1, 1] as const) {
        const p = this.pose(d, side * (offset + 0.08))
        dummy.position.set(p.position.x, 0.35, p.position.z)
        dummy.rotation.set(0, Math.atan2(p.tangent.x, p.tangent.z), 0)
        dummy.updateMatrix()
        posts.setMatrixAt(idx, dummy.matrix)
        idx += 1
      }
    }
    posts.instanceMatrix.needsUpdate = true
    this.scene.add(posts)
  }

  private buildScenery(): void {
    const id = this.definition.id
    const random = mulberry(1701 + id.length * 37)
    const isNeon = id === 'neon-city'
    const isTokyo = id === 'tokyo'
    const isMonaco = id === 'monaco'
    const isDubai = id === 'dubai'
    const isNY = id === 'new-york'
    const isParis = id === 'paris'
    const isDesert = id === 'desert-circuit'
    const isMountain = id === 'mountain-pass'
    const isCoastal = id === 'coastal-highway'
    const isGP = id === 'grand-prix'
    const hasBuildings = isNeon || isTokyo || isMonaco || isDubai || isNY || isParis || isGP || isCoastal

    // 1. Real-world themed city skylines
    if (hasBuildings) {
      const theme: BuildingTheme = isTokyo
        ? 'tokyo'
        : isMonaco
          ? 'monaco'
          : isDubai
            ? 'dubai'
            : isNY
              ? 'new-york'
              : isParis
                ? 'paris'
                : isNeon
                  ? 'neon'
                  : 'classic'

      const bTexA = createBuildingTexture(theme, 101 + id.length)
      const bTexB = createBuildingTexture(theme, 202 + id.length * 3)
      this.texturesToDispose.push(bTexA.map, bTexA.emissiveMap, bTexB.map, bTexB.emissiveMap)
      const emissivePower = isTokyo ? 2.0 : isNeon ? 1.85 : isNY ? 1.55 : isDubai ? 1.35 : isParis ? 1.05 : isMonaco ? 0.0 : 0.75
      const matA = new THREE.MeshStandardMaterial({
        map: bTexA.map,
        emissiveMap: bTexA.emissiveMap,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: emissivePower,
        roughness: isDubai ? 0.16 : isParis || isMonaco ? 0.72 : 0.34,
        metalness: isDubai ? 0.85 : isParis || isMonaco ? 0.08 : 0.62,
      })
      const matB = new THREE.MeshStandardMaterial({
        map: bTexB.map,
        emissiveMap: bTexB.emissiveMap,
        emissive: new THREE.Color('#ffffff'),
        emissiveIntensity: emissivePower * 0.9,
        roughness: isDubai ? 0.2 : isParis || isMonaco ? 0.78 : 0.38,
        metalness: isDubai ? 0.8 : isParis || isMonaco ? 0.06 : 0.56,
      })

      const count = isTokyo || isNY ? 72 : isDubai || isNeon ? 62 : isParis ? 48 : isMonaco ? 40 : 28
      for (let i = 0; i < count; i += 1) {
        const angle = random() * Math.PI * 2
        const minR = isMonaco ? 66 : 62
        const radius = minR + random() * 68
        const x = Math.cos(angle) * radius
        const z = Math.sin(angle) * radius
        // Leave Monaco harbor open on the north (-Z) side
        if (isMonaco && z < -46) continue
        // Leave Paris Seine corridor clear
        if (isParis && z < -54) continue
        // Leave center clear for Tokyo / Dubai hero towers
        if (Math.hypot(x, z) < 26) continue

        const height = isDubai
          ? 24 + random() * 54
          : isNY || isTokyo
            ? 20 + random() * 48
            : isParis
              ? 12 + random() * 11
              : isMonaco
                ? 10 + random() * 14
                : isNeon
                  ? 18 + random() * 44
                  : 10 + random() * 20
        const w = isParis ? 9 + random() * 6 : 6 + random() * 9
        const building = new THREE.Mesh(new THREE.BoxGeometry(w, height, w), i % 2 === 0 ? matA : matB)
        building.position.set(x, height / 2 - 0.14, z)
        this.scene.add(building)

        // Glowing billboards for Tokyo (Shibuya) & New York (Times Square) & Dubai
        if ((isTokyo || isNY || isDubai) && i % 5 === 0) {
          const bbTex = createBillboardTexture(isTokyo ? 'tokyo' : isNY ? 'new-york' : 'dubai', i * 71 + 9)
          this.texturesToDispose.push(bbTex)
          const bb = new THREE.Mesh(
            new THREE.PlaneGeometry(w * 0.92, w * 0.46),
            new THREE.MeshBasicMaterial({ map: bbTex })
          )
          bb.position.set(x, Math.min(height * 0.55, 16), z)
          bb.lookAt(0, bb.position.y, 0)
          bb.translateZ(w * 0.52)
          this.scene.add(bb)
        } else if (isNeon && i % 3 === 0) {
          const signMat = new THREE.MeshStandardMaterial({
            color: i % 6 === 0 ? '#ff44c8' : '#42ecff',
            emissive: i % 6 === 0 ? '#ff2cb8' : '#24e2ff',
            emissiveIntensity: 3.6,
            roughness: 0.2,
          })
          const sign = new THREE.Mesh(new THREE.BoxGeometry(w * 0.76, 0.38, 0.18), signMat)
          sign.position.set(x, height * 0.68, z - w / 2 - 0.12)
          this.scene.add(sign)
          this.animatedSigns.push(sign)
        }
      }
    }

    // 2. Iconic Real-World 3D Landmarks
    if (isTokyo) this.buildTokyoLandmarks()
    if (isMonaco) this.buildMonacoLandmarks()
    if (isDubai) this.buildDubaiLandmarks()
    if (isNY) this.buildNewYorkLandmarks()
    if (isParis) this.buildParisLandmarks()

    // 3. Overhead glowing arches (Neon City, Tokyo, Dubai, Grand Prix)
    if (isNeon || isTokyo || isDubai || isGP) {
      const archCount = isNeon || isTokyo ? 6 : 3
      for (let i = 1; i <= archCount; i += 1) {
        const d = (i / (archCount + 1)) * this.length
        const p = this.pose(d)
        const arch = new THREE.Group()
        arch.position.copy(p.position)
        arch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.tangent)
        const steel = new THREE.MeshStandardMaterial({ color: '#242c3c', metalness: 0.85, roughness: 0.25 })
        const color = isTokyo
          ? i % 2 === 0
            ? '#ff48a8'
            : '#42ebff'
          : isNeon
            ? i % 2 === 0
              ? '#ff42c4'
              : '#42ebff'
            : this.definition.accent
        const glow = new THREE.MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: isNeon || isTokyo ? 4.2 : 2.2,
          roughness: 0.2,
        })
        const lPillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 6.2, 0.32), steel)
        lPillar.position.set(-6.7, 3.1, 0)
        const rPillar = lPillar.clone()
        rPillar.position.x = 6.7
        const topBeam = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.36, 0.42), steel)
        topBeam.position.set(0, 6.2, 0)
        const led = new THREE.Mesh(new THREE.BoxGeometry(13.1, 0.14, 0.48), glow)
        led.position.set(0, 6.02, 0)
        arch.add(lPillar, rPillar, topBeam, led)
        this.scene.add(arch)
        this.animatedSigns.push(led)
      }
    }

    // 4. Tiered Grandstands beside Grand Prix & Monaco start straight
    if (isGP || isMonaco) {
      const p = this.pose(14, -14.5)
      const stand = new THREE.Group()
      stand.position.copy(p.position)
      stand.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.tangent)
      const concrete = new THREE.MeshStandardMaterial({ color: isMonaco ? '#dfd5c5' : '#3b4352', roughness: 0.85 })
      const canopy = new THREE.MeshStandardMaterial({ color: isMonaco ? '#e8e2d8' : '#1b2434', metalness: 0.55, roughness: 0.3 })
      const seatColors = isMonaco ? ['#e84057', '#f7f7f7', '#e84057'] : ['#e84057', '#48e9ff', '#f2e56d']
      for (let tier = 0; tier < 4; tier += 1) {
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(2.2, 1.0, 28),
          new THREE.MeshStandardMaterial({ color: seatColors[tier % seatColors.length], roughness: 0.65 })
        )
        step.position.set(-tier * 1.9, 0.5 + tier * 0.9, 0)
        step.receiveShadow = true
        stand.add(step)
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.35, 30), canopy)
      roof.position.set(-3.2, 6.8, 0)
      roof.rotation.z = 0.08
      stand.add(roof)
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6.8, 28), concrete)
      back.position.set(-7.5, 3.4, 0)
      stand.add(back)
      this.scene.add(stand)
    }

    // 5. Layered Mountain Ring / Desert Red-Rock Mesas / Distant Mount Fuji for Tokyo
    if (isMountain || isDesert || isCoastal || isMonaco) {
      const peakColor = isDesert ? '#9c5234' : isMountain ? '#2c3d4f' : isMonaco ? '#5a6e64' : '#2a424d'
      const peakMat = new THREE.MeshStandardMaterial({ color: peakColor, roughness: 0.95, metalness: 0.02 })
      for (let i = 0; i < 24; i += 1) {
        const angle = (i / 24) * Math.PI * 2 + random() * 0.16
        const radius = 112 + random() * 48
        const z = Math.sin(angle) * radius
        if (isMonaco && z < -40) continue
        const h = isDesert ? 12 + random() * 18 : 24 + random() * 34
        const r = isDesert ? 16 + random() * 14 : 20 + random() * 16
        const geo = isDesert ? new THREE.CylinderGeometry(r * 0.62, r, h, 7) : new THREE.ConeGeometry(r, h, 6)
        const mesh = new THREE.Mesh(geo, peakMat)
        mesh.position.set(Math.cos(angle) * radius, h * 0.48 - 1, z)
        mesh.rotation.y = random() * Math.PI
        this.scene.add(mesh)
      }
    }

    // 6. Trackside light poles, pine trees, rocks, cacti
    const propCount = isDesert ? 28 : 42
    for (let i = 0; i < propCount; i += 1) {
      const d = (i / propCount) * this.length
      const side = i % 2 === 0 ? 1 : -1
      const p = this.pose(d, side * (this.roadWidth * 0.5 + 3.2 + random() * 2.5))
      if (isMountain) {
        if (i % 2 === 0) this.addPineTree(p.position, 0.85 + random() * 0.7)
        else this.addRock(p.position, 0.7 + random() * 1.4, random)
      } else if (isDesert) {
        this.addCactus(p.position, 0.8 + random() * 1.3)
      } else {
        this.addLightPole(p.position, p.normal, side, i)
      }
    }

    // 7. Shimmering ocean / harbor / river water
    if (isCoastal || isMonaco || isDubai || isParis) {
      const sea = new THREE.Mesh(
        new THREE.PlaneGeometry(460, 260),
        new THREE.MeshStandardMaterial({
          color: isMonaco ? '#0d7fa8' : isDubai ? '#0c4e6b' : isParis ? '#1b3556' : '#0e5c7c',
          roughness: 0.1,
          metalness: 0.78,
          emissive: isParis ? '#0d1b36' : '#072a40',
          emissiveIntensity: 0.38,
        })
      )
      sea.rotation.x = -Math.PI / 2
      sea.position.set(0, -0.05, isParis ? -175 : -135)
      this.scene.add(sea)
    }
  }

  private buildTokyoLandmarks(): void {
    // Iconic Tokyo Tower (red & white tapered lattice spire) at center-north of the loop
    const tower = new THREE.Group()
    tower.position.set(-4, 0, -2)
    const redMat = new THREE.MeshStandardMaterial({ color: '#e8382c', emissive: '#ff3d2e', emissiveIntensity: 0.55, roughness: 0.35, metalness: 0.4 })
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f6f8ff', emissive: '#ffdca8', emissiveIntensity: 0.65, roughness: 0.35 })
    const segments = [
      { y: 12, rTop: 6.2, rBot: 11, h: 24, mat: redMat },
      { y: 31, rTop: 4.1, rBot: 6.2, h: 14, mat: whiteMat },
      { y: 45, rTop: 2.3, rBot: 4.1, h: 14, mat: redMat },
      { y: 57, rTop: 1.3, rBot: 2.3, h: 10, mat: whiteMat },
      { y: 69, rTop: 0.3, rBot: 1.3, h: 14, mat: redMat },
    ]
    for (const s of segments) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(s.rTop, s.rBot, s.h, 4), s.mat)
      m.position.y = s.y
      m.rotation.y = Math.PI / 4
      tower.add(m)
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(11.5, 3.2, 11.5), whiteMat)
    deck.position.y = 24
    const deckGlow = new THREE.Mesh(
      new THREE.BoxGeometry(12, 1.2, 12),
      new THREE.MeshBasicMaterial({ color: '#ffe59c' })
    )
    deckGlow.position.y = 24.4
    const upperDeck = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.4, 6.2), whiteMat)
    upperDeck.position.y = 50
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#ff2e4c' })
    )
    beacon.position.y = 77
    tower.add(deck, deckGlow, upperDeck, beacon)
    this.scene.add(tower)

    // Distant snow-capped Mount Fuji silhouette
    const fuji = new THREE.Group()
    fuji.position.set(110, -2, -165)
    const base = new THREE.Mesh(
      new THREE.ConeGeometry(78, 52, 16),
      new THREE.MeshStandardMaterial({ color: '#1e2845', roughness: 0.95 })
    )
    base.position.y = 24
    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(28, 19, 16),
      new THREE.MeshStandardMaterial({ color: '#e6eeff', roughness: 0.85, emissive: '#3a4a7a', emissiveIntensity: 0.25 })
    )
    cap.position.y = 41
    fuji.add(base, cap)
    this.scene.add(fuji)
  }

  private buildMonacoLandmarks(): void {
    // Casino de Monte-Carlo Belle Époque palace
    const casino = new THREE.Group()
    casino.position.set(0, 0, -2)
    const stone = new THREE.MeshStandardMaterial({ color: '#ede3d1', roughness: 0.72 })
    const copper = new THREE.MeshStandardMaterial({ color: '#4c8f7d', roughness: 0.4, metalness: 0.45 })
    const gold = new THREE.MeshStandardMaterial({ color: '#d8b25c', roughness: 0.3, metalness: 0.75 })
    const body = new THREE.Mesh(new THREE.BoxGeometry(22, 9, 12), stone)
    body.position.y = 4.5
    const mainDome = new THREE.Mesh(new THREE.SphereGeometry(4.6, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), copper)
    mainDome.position.set(0, 9, 0)
    const lTower = new THREE.Mesh(new THREE.BoxGeometry(4.2, 13, 4.2), stone)
    lTower.position.set(-9.5, 6.5, 3.6)
    const rTower = lTower.clone()
    rTower.position.x = 9.5
    const lCap = new THREE.Mesh(new THREE.ConeGeometry(2.8, 3.4, 8), copper)
    lCap.position.set(-9.5, 14.7, 3.6)
    const rCap = lCap.clone()
    rCap.position.x = 9.5
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), gold)
    finial.position.set(0, 14, 0)
    casino.add(body, mainDome, lTower, rTower, lCap, rCap, finial)
    this.scene.add(casino)

    // Luxury moored superyachts in Monte Carlo Harbor
    const hullMat = new THREE.MeshStandardMaterial({ color: '#f8fbff', roughness: 0.25, metalness: 0.1 })
    const glassMat = new THREE.MeshStandardMaterial({ color: '#1b354f', roughness: 0.12, metalness: 0.85 })
    for (let i = 0; i < 6; i += 1) {
      const yacht = new THREE.Group()
      yacht.position.set(-38 + i * 16, 0.25, -62 - (i % 2) * 14)
      yacht.rotation.y = Math.PI * 0.08 * (i % 2 === 0 ? 1 : -1)
      const hull = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.4, 2.8), hullMat)
      hull.position.y = 0.7
      const deck1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.1, 2.2), hullMat)
      deck1.position.set(-0.6, 1.9, 0)
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.95, 1.8), glassMat)
      bridge.position.set(-1.1, 2.9, 0)
      yacht.add(hull, deck1, bridge)
      this.scene.add(yacht)
    }
  }

  private buildDubaiLandmarks(): void {
    // Burj Khalifa soaring multi-tiered glass spire
    const burj = new THREE.Group()
    burj.position.set(0, 0, -4)
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#9ad0ff',
      roughness: 0.1,
      metalness: 0.92,
      emissive: '#ffd58c',
      emissiveIntensity: 0.28,
    })
    const tiers = [
      { r: 9.5, h: 16, y: 8 },
      { r: 7.4, h: 18, y: 24 },
      { r: 5.5, h: 18, y: 40 },
      { r: 3.9, h: 18, y: 56 },
      { r: 2.5, h: 16, y: 72 },
      { r: 1.3, h: 14, y: 86 },
      { r: 0.45, h: 22, y: 102 },
    ]
    tiers.forEach((t, i) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(t.r * 0.78, t.r, t.h, 3), glassMat)
      m.position.y = t.y
      m.rotation.y = i * 0.42
      burj.add(m)
      // Golden architectural light rings
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(t.r * 0.86, t.r * 0.86, 0.45, 12),
        new THREE.MeshBasicMaterial({ color: '#ffe18f' })
      )
      ring.position.y = t.y + t.h * 0.48
      burj.add(ring)
    })
    this.scene.add(burj)

    // Burj Al Arab sail-shaped hotel silhouette standing offshore
    const sail = new THREE.Group()
    sail.position.set(42, 0, -78)
    const sailWhite = new THREE.MeshStandardMaterial({ color: '#f5f7fc', roughness: 0.22, metalness: 0.35 })
    const sailBlue = new THREE.MeshStandardMaterial({ color: '#39a7ff', emissive: '#1e88ff', emissiveIntensity: 0.65, roughness: 0.15 })
    const body = new THREE.Mesh(new THREE.ConeGeometry(12, 46, 4), sailWhite)
    body.scale.set(0.55, 1, 1.3)
    body.position.y = 22
    const spine = new THREE.Mesh(new THREE.BoxGeometry(1.8, 52, 2.2), sailBlue)
    spine.position.set(0, 25, 6)
    const helipad = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.5, 16), sailWhite)
    helipad.position.set(0, 32, -8.5)
    sail.add(body, spine, helipad)
    this.scene.add(sail)
  }

  private buildNewYorkLandmarks(): void {
    // Empire State Building (Art Deco limestone setbacks + glowing spire)
    const esb = new THREE.Group()
    esb.position.set(-2, 0, -4)
    const limestone = new THREE.MeshStandardMaterial({ color: '#b7bcc7', roughness: 0.62, metalness: 0.22 })
    const spireGlow = new THREE.MeshStandardMaterial({ color: '#ffe599', emissive: '#ffd24c', emissiveIntensity: 2.8 })
    const base = new THREE.Mesh(new THREE.BoxGeometry(16, 12, 12), limestone)
    base.position.y = 6
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(11, 36, 9), limestone)
    shaft.position.y = 30
    const crown1 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 14, 6.4), limestone)
    crown1.position.y = 55
    const crown2 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 10, 4.2), limestone)
    crown2.position.y = 67
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 1.6, 18, 8), spireGlow)
    spire.position.y = 80
    esb.add(base, shaft, crown1, crown2, spire)
    this.scene.add(esb)

    // Suspension bridge twin gothic stone towers spanning the horizon
    const bridge = new THREE.Group()
    bridge.position.set(0, 0, -82)
    const towerStone = new THREE.MeshStandardMaterial({ color: '#6b6761', roughness: 0.85 })
    const cableGlow = new THREE.MeshBasicMaterial({ color: '#ffdf9a' })
    for (const bx of [-28, 28]) {
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 34, 6.4), towerStone)
      p1.position.set(bx, 17, 0)
      const cap = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.2, 7.6), towerStone)
      cap.position.set(bx, 34.5, 0)
      bridge.add(p1, cap)
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(110, 1.4, 8), new THREE.MeshStandardMaterial({ color: '#2b323e', roughness: 0.7 }))
    deck.position.y = 12
    const cable = new THREE.Mesh(new THREE.BoxGeometry(56, 0.35, 0.35), cableGlow)
    cable.position.set(0, 32, 3.2)
    bridge.add(deck, cable)
    this.scene.add(bridge)
  }

  private buildParisLandmarks(): void {
    // Eiffel Tower with warm champagne illumination
    const eiffel = new THREE.Group()
    eiffel.position.set(0, 0, -2)
    const bronze = new THREE.MeshStandardMaterial({
      color: '#9c7853',
      emissive: '#f5be6a',
      emissiveIntensity: 0.42,
      roughness: 0.38,
      metalness: 0.65,
    })
    const lightRing = new THREE.MeshBasicMaterial({ color: '#ffe6a8' })
    // 4 splayed legs converging to the first observation deck
    const legGeo = new THREE.BoxGeometry(2.6, 22, 2.6)
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, bronze)
        leg.position.set(sx * 6.5, 10, sz * 6.5)
        leg.rotation.z = sx * 0.24
        leg.rotation.x = -sz * 0.24
        eiffel.add(leg)
      }
    }
    const midShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 6.2, 24, 4), bronze)
    midShaft.position.y = 31
    midShaft.rotation.y = Math.PI / 4
    const topShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.8, 28, 4), bronze)
    topShaft.position.y = 56
    topShaft.rotation.y = Math.PI / 4
    const deck1 = new THREE.Mesh(new THREE.BoxGeometry(11, 1.5, 11), bronze)
    deck1.position.y = 20
    const deck2 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.2, 6.8), bronze)
    deck2.position.y = 42
    const band1 = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.55, 11.6), lightRing)
    band1.position.y = 20.5
    const band2 = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.45, 7.2), lightRing)
    band2.position.y = 42.3
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff3c4' }))
    beacon.position.y = 72
    eiffel.add(midShaft, topShaft, deck1, deck2, band1, band2, beacon)
    this.scene.add(eiffel)

    // Arc de Triomphe straddling the back straight
    const pArc = this.pose(this.length * 0.52)
    const arc = new THREE.Group()
    arc.position.copy(pArc.position)
    arc.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pArc.tangent)
    const limestone = new THREE.MeshStandardMaterial({ color: '#dfd2bc', roughness: 0.78 })
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 15, 6.4), limestone)
    leftPillar.position.set(-9.8, 7.5, 0)
    const rightPillar = leftPillar.clone()
    rightPillar.position.x = 9.8
    const entablature = new THREE.Mesh(new THREE.BoxGeometry(23.8, 5.2, 6.8), limestone)
    entablature.position.set(0, 15.6, 0)
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(24.6, 0.9, 7.2), new THREE.MeshStandardMaterial({ color: '#c4b49a', roughness: 0.7 }))
    frieze.position.set(0, 18.2, 0)
    arc.add(leftPillar, rightPillar, entablature, frieze)
    this.scene.add(arc)
  }

  private addLightPole(position: THREE.Vector3, normal: THREE.Vector3, side: number, index: number): void {
    const pole = new THREE.Group()
    pole.position.copy(position)
    const metal = new THREE.MeshStandardMaterial({ color: '#3b465c', metalness: 0.85, roughness: 0.25 })
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.4, 8), metal)
    post.position.y = 2.2
    post.castShadow = false
    pole.add(post)
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.07, 0.09), metal)
    arm.position.set(-side * 0.45, 4.35, 0)
    pole.add(arm)
    const glowColor =
      this.definition.id === 'tokyo'
        ? index % 2 === 0
          ? '#ff48a8'
          : '#48e9ff'
        : this.definition.id === 'neon-city'
          ? index % 2 === 0
            ? '#48e9ff'
            : '#ff48c4'
          : this.definition.id === 'paris'
            ? '#ffcf86'
            : '#ffd79a'
    const glow = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: glowColor,
      emissiveIntensity: this.definition.id === 'monaco' ? 0.6 : 4.5,
      roughness: 0.2,
    })
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.18), glow)
    lamp.position.set(-side * 0.8, 4.28, 0)
    pole.add(lamp)
    pole.rotation.y = Math.atan2(normal.x, normal.z)
    this.scene.add(pole)
  }

  private addPineTree(position: THREE.Vector3, scale: number): void {
    const tree = new THREE.Group()
    tree.position.copy(position)
    tree.scale.setScalar(scale)
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.2, 1.5, 6),
      new THREE.MeshStandardMaterial({ color: '#4d3626', roughness: 0.92 })
    )
    trunk.position.y = 0.75
    const foliageMat = new THREE.MeshStandardMaterial({ color: '#1b4730', roughness: 0.88 })
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.8, 7), foliageMat)
    c1.position.y = 2.4
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.2, 7), foliageMat)
    c2.position.y = 3.8
    tree.add(trunk, c1, c2)
    this.scene.add(tree)
  }

  private addRock(position: THREE.Vector3, scale: number, random: () => number): void {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(scale, 1),
      new THREE.MeshStandardMaterial({ color: '#435156', roughness: 0.94, metalness: 0.04 })
    )
    rock.position.copy(position)
    rock.position.y = scale * 0.5
    rock.scale.y = 0.75 + random() * 0.7
    rock.rotation.set(random(), random(), random())
    this.scene.add(rock)
  }

  private addCactus(position: THREE.Vector3, scale: number): void {
    const material = new THREE.MeshStandardMaterial({ color: '#456a42', roughness: 0.9 })
    const cactus = new THREE.Group()
    cactus.position.copy(position)
    cactus.scale.setScalar(scale)
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.9, 8), material)
    stem.position.y = 0.95
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.78, 8), material)
    arm.position.set(0.36, 1.1, 0)
    arm.rotation.z = Math.PI / 2
    cactus.add(stem, arm)
    this.scene.add(cactus)
  }

  private buildStartGate(): void {
    const p = this.pose(0)
    const gate = new THREE.Group()
    gate.position.copy(p.position)
    gate.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), p.tangent)
    const steel = new THREE.MeshStandardMaterial({ color: '#394152', metalness: 0.88, roughness: 0.2 })
    const bannerTex = createBannerTexture(this.definition.name, this.definition.accent)
    this.texturesToDispose.push(bannerTex)
    const bannerMat = new THREE.MeshStandardMaterial({
      map: bannerTex,
      emissiveMap: bannerTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.95,
      roughness: 0.28,
    })

    const left = new THREE.Mesh(new THREE.BoxGeometry(0.38, 6.2, 0.45), steel)
    left.position.set(-6.1, 3.1, 0)
    const right = left.clone()
    right.position.x = 6.1
    const beam = new THREE.Mesh(new THREE.BoxGeometry(12.6, 1.1, 0.55), bannerMat)
    beam.position.set(0, 5.75, 0)
    gate.add(left, right, beam)

    // F1-style 5 starting gantry lights directly under the overhead banner
    this.startLights.length = 0
    for (let i = 0; i < 5; i += 1) {
      const mat = new THREE.MeshStandardMaterial({
        color: '#201014',
        emissive: '#ff142c',
        emissiveIntensity: 0.2,
        roughness: 0.15,
      })
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), mat)
      bulb.position.set((i - 2) * 0.9, 4.95, -0.3)
      const backBulb = bulb.clone()
      backBulb.position.z = 0.3
      gate.add(bulb, backBulb)
      this.startLights.push(mat)
    }

    this.scene.add(gate)

    // Crisp checkered start/finish line painted right on y = 0.018
    for (let row = 0; row < 2; row += 1) {
      for (let i = -5; i <= 5; i += 1) {
        const isWhite = (i + row + 5) % 2 === 0
        const tile = new THREE.Mesh(
          new THREE.PlaneGeometry(0.92, 0.72),
          new THREE.MeshStandardMaterial({
            color: isWhite ? '#f2f6ff' : '#121620',
            roughness: 0.5,
          })
        )
        tile.rotation.x = -Math.PI / 2
        const pos = p.position
          .clone()
          .addScaledVector(p.normal, i * 0.92)
          .addScaledVector(p.tangent, (row - 0.5) * 0.72)
        tile.position.set(pos.x, 0.018, pos.z)
        tile.rotation.z = -Math.atan2(p.tangent.x, p.tangent.z)
        this.scene.add(tile)
      }
    }
  }

  private buildRain(): THREE.Points {
    const count = 750
    const positions = new Float32Array(count * 3)
    const random = mulberry(41)
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (random() - 0.5) * 70
      positions[i * 3 + 1] = random() * 20
      positions[i * 3 + 2] = (random() - 0.5) * 70
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    const points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: '#9de2ff', transparent: true, opacity: 0.48, size: 0.14, sizeAttenuation: true })
    )
    points.frustumCulled = false
    points.position.y = 0.5
    this.scene.add(points)
    return points
  }

  private buildStars(): THREE.Points {
    const count = 420
    const positions = new Float32Array(count * 3)
    const random = mulberry(77)
    for (let i = 0; i < count; i += 1) {
      const theta = random() * Math.PI * 2
      const phi = 0.08 + random() * (Math.PI * 0.42)
      const r = 215
      positions[i * 3] = Math.cos(theta) * Math.cos(phi) * r
      positions[i * 3 + 1] = Math.sin(phi) * r
      positions[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * r
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: '#d8e8ff', size: 0.75, transparent: true, opacity: 0.85, fog: false })
    )
  }

  private makeSkyDome(): { sky: THREE.Mesh; material: THREE.ShaderMaterial } {
    const id = this.definition.id
    const isNight = id === 'neon-city' || id === 'tokyo' || id === 'new-york'
    const isDesert = id === 'desert-circuit'
    const isCoastal = id === 'coastal-highway'

    const top =
      id === 'tokyo'
        ? '#0a0720'
        : id === 'new-york'
          ? '#070f22'
          : id === 'dubai'
            ? '#241842'
            : id === 'paris'
              ? '#1a244f'
              : id === 'monaco'
                ? '#1a60b0'
                : isNight
                  ? '#040814'
                  : isDesert
                    ? '#2c4170'
                    : isCoastal
                      ? '#1d3969'
                      : '#182f59'
    const mid =
      id === 'tokyo'
        ? '#281345'
        : id === 'new-york'
          ? '#1a2c4f'
          : id === 'dubai'
            ? '#e5884a'
            : id === 'paris'
              ? '#cc7f75'
              : id === 'monaco'
                ? '#8ec9f0'
                : isNight
                  ? '#0e2447'
                  : isDesert
                    ? '#e08952'
                    : isCoastal
                      ? '#e39660'
                      : '#5882b8'
    const bot =
      id === 'tokyo'
        ? '#0f081e'
        : id === 'dubai'
          ? '#4b2a1e'
          : id === 'monaco'
            ? '#255070'
            : isNight
              ? '#080e1f'
              : isDesert
                ? '#5c311f'
                : '#1b2636'
    const sunCol =
      id === 'tokyo'
        ? '#ff58b5'
        : id === 'dubai'
          ? '#ffc470'
          : id === 'paris'
            ? '#ffbf9c'
            : id === 'monaco'
              ? '#fff6dc'
              : isNight
                ? '#4be8ff'
                : isDesert
                  ? '#ffbe6e'
                  : '#ffe4b5'

    const material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(top) },
        uMid: { value: new THREE.Color(mid) },
        uBot: { value: new THREE.Color(bot) },
        uSunCol: { value: new THREE.Color(sunCol) },
        uSunDir: { value: new THREE.Vector3(-0.65, isNight ? 0.42 : 0.24, 0.52).normalize() },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uBot;
        uniform vec3 uSunCol;
        uniform vec3 uSunDir;
        varying vec3 vDir;
        void main() {
          float h = vDir.y;
          vec3 col = h >= 0.0 ? mix(uMid, uTop, pow(clamp(h, 0.0, 1.0), 0.58)) : mix(uMid, uBot, pow(clamp(-h, 0.0, 1.0), 0.5));
          float sunDot = max(dot(vDir, uSunDir), 0.0);
          col += uSunCol * pow(sunDot, 14.0) * 0.35;
          col += uSunCol * smoothstep(0.996, 0.9992, sunDot) * 1.4;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
    const sky = new THREE.Mesh(new THREE.SphereGeometry(240, 28, 18), material)
    sky.renderOrder = -1
    return { sky, material }
  }
}

function mulberry(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
