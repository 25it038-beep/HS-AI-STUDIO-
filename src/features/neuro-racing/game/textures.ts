import * as THREE from 'three'
import type { TrackDefinition } from './track'

export type RoadTextureSet = {
  map: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
  bumpMap: THREE.CanvasTexture
  dispose(): void
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  return [canvas, ctx]
}

function configureTexture(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, isColor = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeatX, repeatY)
  tex.anisotropy = 8
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.needsUpdate = true
  return tex
}

function seededRand(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createRoadTextures(def: TrackDefinition, repeatLength: number): RoadTextureSet {
  const w = 512
  const h = 512
  const rand = seededRand(def.id.length * 919 + 42)
  const [albedoC, aCtx] = makeCanvas(w, h)
  const [roughC, rCtx] = makeCanvas(w, h)
  const [bumpC, bCtx] = makeCanvas(w, h)

  const baseColor =
    def.surface === 'wet'
      ? '#161d2b'
      : def.surface === 'sand'
        ? '#5b4331'
        : def.surface === 'gravel'
          ? '#2e3338'
          : '#232831'

  aCtx.fillStyle = baseColor
  aCtx.fillRect(0, 0, w, h)

  const baseRough = def.surface === 'wet' ? '#585858' : def.surface === 'asphalt' ? '#bcbcbc' : '#dcdcdc'
  rCtx.fillStyle = baseRough
  rCtx.fillRect(0, 0, w, h)

  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, w, h)

  // Asphalt aggregate speckle + micro-grain
  for (let i = 0; i < 6500; i += 1) {
    const x = rand() * w
    const y = rand() * h
    const s = 1 + rand() * 2.2
    const v = rand()
    const shade = def.surface === 'sand' ? Math.floor(70 + v * 65) : Math.floor(18 + v * 48)
    aCtx.fillStyle =
      def.surface === 'sand'
        ? `rgba(${shade + 45}, ${shade + 18}, ${shade - 8}, 0.36)`
        : `rgba(${shade}, ${shade + 4}, ${shade + 10}, 0.35)`
    aCtx.fillRect(x, y, s, s)

    const bVal = Math.floor(90 + v * 80)
    bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`
    bCtx.fillRect(x, y, s, s)
  }

  // Dark rubber tire racing grooves
  for (const laneX of [0.28, 0.72]) {
    const gx = laneX * w
    const grad = aCtx.createLinearGradient(gx - 42, 0, gx + 42, 0)
    grad.addColorStop(0, 'rgba(0,0,0,0)')
    grad.addColorStop(0.5, def.surface === 'wet' ? 'rgba(6,10,18,0.48)' : 'rgba(10,12,16,0.34)')
    grad.addColorStop(1, 'rgba(0,0,0,0)')
    aCtx.fillStyle = grad
    aCtx.fillRect(gx - 42, 0, 84, h)

    // Polished rubber grooves are slightly smoother / shinier
    const rGrad = rCtx.createLinearGradient(gx - 38, 0, gx + 38, 0)
    rGrad.addColorStop(0, 'rgba(255,255,255,0)')
    rGrad.addColorStop(0.5, def.surface === 'wet' ? 'rgba(18,18,18,0.85)' : 'rgba(110,110,110,0.42)')
    rGrad.addColorStop(1, 'rgba(255,255,255,0)')
    rCtx.fillStyle = rGrad
    rCtx.fillRect(gx - 38, 0, 76, h)
  }

  // Wet puddle reflections on wet tracks (creates HDRP-style mirror sheen patches)
  if (def.surface === 'wet') {
    for (let i = 0; i < 20; i += 1) {
      const px = rand() * w
      const py = rand() * h
      const rx = 28 + rand() * 74
      const ry = 35 + rand() * 95
      const pGrad = rCtx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry))
      pGrad.addColorStop(0, 'rgba(8,8,8,0.92)')
      pGrad.addColorStop(0.65, 'rgba(24,24,24,0.6)')
      pGrad.addColorStop(1, 'rgba(90,90,90,0)')
      rCtx.fillStyle = pGrad
      rCtx.beginPath()
      rCtx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2)
      rCtx.fill()
    }
  }

  // Crisp edge track boundary lines
  aCtx.fillStyle = def.id === 'neon-city' ? 'rgba(72, 233, 255, 0.78)' : 'rgba(242, 246, 255, 0.85)'
  aCtx.fillRect(16, 0, 10, h)
  aCtx.fillRect(w - 26, 0, 10, h)

  // Painted center dashed line
  aCtx.fillStyle = def.id === 'neon-city' ? 'rgba(72, 233, 255, 0.55)' : 'rgba(255, 224, 130, 0.82)'
  aCtx.fillRect(w / 2 - 5, 28, 10, 165)
  aCtx.fillRect(w / 2 - 5, 284, 10, 165)

  // Subtle asphalt seam cracks on shoulder
  aCtx.strokeStyle = 'rgba(0,0,0,0.22)'
  aCtx.lineWidth = 2
  for (let i = 0; i < 6; i += 1) {
    aCtx.beginPath()
    const sx = rand() * w
    const sy = rand() * h
    aCtx.moveTo(sx, sy)
    aCtx.lineTo(sx + (rand() - 0.5) * 32, sy + 20 + rand() * 35)
    aCtx.stroke()
  }

  const map = configureTexture(albedoC, 1, repeatLength, true)
  const roughnessMap = configureTexture(roughC, 1, repeatLength, false)
  const bumpMap = configureTexture(bumpC, 1, repeatLength, false)

  return {
    map,
    roughnessMap,
    bumpMap,
    dispose: () => {
      map.dispose()
      roughnessMap.dispose()
      bumpMap.dispose()
    },
  }
}

export function createCurbTexture(def: TrackDefinition, repeatLength: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 256)
  const primary = def.id === 'neon-city' ? '#3be7ff' : '#e83848'
  const secondary = def.id === 'neon-city' ? '#10182a' : '#f2f5fa'
  ctx.fillStyle = primary
  ctx.fillRect(0, 0, 64, 128)
  ctx.fillStyle = secondary
  ctx.fillRect(0, 128, 64, 128)
  // subtle edge bevel
  ctx.fillStyle = 'rgba(0,0,0,0.22)'
  ctx.fillRect(0, 0, 8, 256)
  ctx.fillRect(56, 0, 8, 256)
  return configureTexture(c, 1, repeatLength, true)
}

export function createGroundTexture(def: TrackDefinition): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256)
  const rand = seededRand(def.id.length * 313 + 7)
  const base =
    def.id === 'desert-circuit'
      ? '#7c472b'
      : def.id === 'mountain-pass'
        ? '#1a3329'
        : def.id === 'grand-prix'
          ? '#203224'
          : def.id === 'coastal-highway'
            ? '#2c3d2d'
            : '#0a0f1d'
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 3200; i += 1) {
    const x = rand() * 256
    const y = rand() * 256
    const v = rand()
    const alpha = 0.08 + v * 0.14
    ctx.fillStyle = v > 0.5 ? `rgba(255,255,255,${alpha * 0.35})` : `rgba(0,0,0,${alpha})`
    ctx.fillRect(x, y, 2 + rand() * 4, 2 + rand() * 4)
  }
  if (def.id === 'neon-city') {
    ctx.strokeStyle = 'rgba(72, 233, 255, 0.08)'
    ctx.lineWidth = 2
    ctx.strokeRect(1, 1, 254, 254)
    ctx.strokeRect(128, 0, 1, 256)
    ctx.strokeRect(0, 128, 256, 1)
  }
  return configureTexture(c, 34, 34, true)
}

export function createBuildingTexture(isNeon: boolean, seed: number): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
  const rand = seededRand(seed)
  const [albedoC, aCtx] = makeCanvas(256, 512)
  const [emissiveC, eCtx] = makeCanvas(256, 512)

  aCtx.fillStyle = isNeon ? '#0f162a' : '#263042'
  aCtx.fillRect(0, 0, 256, 512)
  eCtx.fillStyle = '#000000'
  eCtx.fillRect(0, 0, 256, 512)

  const palette = isNeon
    ? ['#4fe8ff', '#ff58c7', '#9df4ff', '#ffd57e']
    : ['#ffdca8', '#cfe4ff', '#ffeec8', '#9ec5ff']

  const cols = 8
  const rows = 24
  const padX = 6
  const padY = 5
  const cellW = 256 / cols
  const cellH = 512 / rows
  for (let r = 1; r < rows - 1; r += 1) {
    for (let col = 0; col < cols; col += 1) {
      const lit = rand() > (isNeon ? 0.56 : 0.65)
      if (!lit) continue
      const color = palette[Math.floor(rand() * palette.length)]
      const brightness = 0.55 + rand() * 0.45
      aCtx.fillStyle = color
      aCtx.globalAlpha = brightness * 0.85
      aCtx.fillRect(col * cellW + padX, r * cellH + padY, cellW - padX * 2, cellH - padY * 2)
      eCtx.fillStyle = color
      eCtx.globalAlpha = brightness
      eCtx.fillRect(col * cellW + padX, r * cellH + padY, cellW - padX * 2, cellH - padY * 2)
    }
  }
  aCtx.globalAlpha = 1
  eCtx.globalAlpha = 1

  return {
    map: configureTexture(albedoC, 1, 1, true),
    emissiveMap: configureTexture(emissiveC, 1, 1, true),
  }
}

export function createSoftGlowTexture(inner: string, outer: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 128)
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 60)
  g.addColorStop(0, inner)
  g.addColorStop(0.5, outer)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function createBannerTexture(title: string, accent: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 128)
  ctx.fillStyle = '#070b14'
  ctx.fillRect(0, 0, 512, 128)
  ctx.fillStyle = accent
  ctx.fillRect(0, 0, 512, 8)
  ctx.fillRect(0, 120, 512, 8)
  ctx.fillStyle = '#f2f7ff'
  ctx.font = '800 44px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(title, 256, 66)
  ctx.fillStyle = accent
  ctx.font = '700 14px system-ui, sans-serif'
  ctx.fillText('HS AI SOLUTIONS  //  APEX SECTOR', 256, 102)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Generates an HDRI-like procedural environment map for clearcoat paint,
 * glass canopies, metallic rims, and wet asphalt reflections (Unity HDRP look).
 */
export function buildProceduralEnvironment(
  gl: THREE.WebGLRenderer,
  def: TrackDefinition
): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(gl)
  pmrem.compileEquirectangularShader()
  const envScene = new THREE.Scene()

  const isNight = def.id === 'neon-city'
  const isSunset = def.id === 'desert-circuit' || def.id === 'coastal-highway'
  const topColor = isNight ? '#0a1938' : isSunset ? '#253969' : '#1b3563'
  const midColor = isNight ? '#0d264d' : isSunset ? '#d1784a' : '#7ba0cc'
  const bottomColor = isNight ? '#05080f' : '#1f232b'

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uTop: { value: new THREE.Color(topColor) },
        uMid: { value: new THREE.Color(midColor) },
        uBot: { value: new THREE.Color(bottomColor) },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uMid;
        uniform vec3 uBot;
        varying vec3 vPos;
        void main() {
          float h = normalize(vPos).y;
          vec3 col = h >= 0.0 ? mix(uMid, uTop, pow(h, 0.65)) : mix(uMid, uBot, pow(-h, 0.5));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  )
  envScene.add(dome)

  // Bright overhead studio/street light strips for realistic car clearcoat specular streaks
  const stripColors = isNight ? ['#52eeff', '#ff44c8', '#ffffff', '#ffb050'] : ['#fff6e0', '#ffd194', '#c5e4ff', '#ffffff']
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(8, 1.4),
      new THREE.MeshBasicMaterial({ color: stripColors[i % stripColors.length], side: THREE.DoubleSide })
    )
    strip.position.set(Math.cos(angle) * 11, 5.5 + (i % 2) * 3, Math.sin(angle) * 11)
    strip.lookAt(0, 0, 0)
    envScene.add(strip)
  }

  const target = pmrem.fromScene(envScene, 0.03)
  dome.geometry.dispose()
  ;(dome.material as THREE.Material).dispose()
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh && obj !== dome) {
      obj.geometry.dispose()
      ;(obj.material as THREE.Material).dispose()
    }
  })
  pmrem.dispose()
  return target
}
