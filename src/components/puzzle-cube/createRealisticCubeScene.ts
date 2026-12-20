import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";

type AxisKey = "x" | "y" | "z";
type LayerIndex = -1 | 0 | 1;

interface MoveSpec {
  axis: AxisKey;
  layer: LayerIndex;
  dir: 1 | -1;
}

interface CubieRecord {
  group: THREE.Group;
  grid: THREE.Vector3;
}

const CUBIE_SIZE = 0.96;
const CUBIE_SPACING = 1.02;
const TILE_THICKNESS = 0.036;
const TILE_OFFSET = CUBIE_SIZE * 0.5 - 0.008;

const FACE_COLORS = {
  px: "#c81e2f", // Right - deep crimson red
  nx: "#e85d04", // Left - rich tangerine orange
  py: "#f3f5f8", // Up - pearl white
  ny: "#f0b90b", // Down - warm golden yellow
  pz: "#0b8a55", // Front - emerald green
  nz: "#1559c7", // Back - sapphire blue
} as const;

const AXIS_VECTORS: Record<AxisKey, THREE.Vector3> = {
  x: new THREE.Vector3(1, 0, 0),
  y: new THREE.Vector3(0, 1, 0),
  z: new THREE.Vector3(0, 0, 1),
};

// Reusable scratch objects (zero per-frame GC)
const _turnQuat = new THREE.Quaternion();
const _snapQuat = new THREE.Quaternion();
const _snapEuler = new THREE.Euler();
const _worldPos = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  const probeCanvas = document.createElement("canvas");
  const gl = probeCanvas.getContext("webgl2") || probeCanvas.getContext("webgl");
  if (!gl) return true;
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function createMicroGrainTexture(
  size: number,
  base: number,
  spread: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const img = ctx.createImageData(size, size);
  const data = img.data;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.max(0, Math.min(255, Math.round(base + (rand() - 0.5) * spread)));
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function createTileTexture(hex: string, maxAnisotropy: number, emblem = false): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = hex;
  ctx.fillRect(0, 0, size, size);

  // Subtle recessed vignette inside each sticker/tile for depth
  const grad = ctx.createRadialGradient(
    size * 0.45,
    size * 0.42,
    size * 0.12,
    size * 0.5,
    size * 0.5,
    size * 0.72,
  );
  grad.addColorStop(0, "rgba(255,255,255,0.14)");
  grad.addColorStop(0.7, "rgba(255,255,255,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Very subtle satin hairline border
  ctx.strokeStyle = "rgba(255,255,255,0.08)";
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  if (emblem) {
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.fillStyle = "rgba(10, 14, 22, 0.85)";
    ctx.font = "700 44px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("HS", 0, -4);
    ctx.fillStyle = "rgba(16, 138, 85, 0.85)";
    ctx.font = "600 13px ui-monospace, monospace";
    ctx.fillText("AI SOLUTIONS", 0, 26);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(0,0,0,0.72)");
  grad.addColorStop(0.42, "rgba(0,0,0,0.38)");
  grad.addColorStop(0.75, "rgba(0,0,0,0.1)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStageRingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, size, size);
  ctx.translate(size / 2, size / 2);

  // Outer faint studio guide rings
  for (const r of [150, 195, 238]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = r === 195 ? "rgba(56,189,248,0.18)" : "rgba(255,255,255,0.06)";
    ctx.lineWidth = r === 195 ? 1.5 : 1;
    ctx.stroke();
  }

  // Subtle compass tick marks
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const major = i % 9 === 0;
    const r0 = major ? 186 : 191;
    const r1 = major ? 204 : 199;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.strokeStyle = major ? "rgba(52,211,153,0.4)" : "rgba(255,255,255,0.12)";
    ctx.lineWidth = major ? 1.6 : 1;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createRoundedTileGeometry(): THREE.ExtrudeGeometry {
  const half = 0.415;
  const radius = 0.088;
  const shape = new THREE.Shape();
  shape.moveTo(-half + radius, -half);
  shape.lineTo(half - radius, -half);
  shape.quadraticCurveTo(half, -half, half, -half + radius);
  shape.lineTo(half, half - radius);
  shape.quadraticCurveTo(half, half, half - radius, half);
  shape.lineTo(-half + radius, half);
  shape.quadraticCurveTo(-half, half, -half, half - radius);
  shape.lineTo(-half, -half + radius);
  shape.quadraticCurveTo(-half, -half, -half + radius, -half);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: TILE_THICKNESS,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 4,
    curveSegments: 8,
  });
  geo.center();

  // Normalize UVs cleanly to [0, 1] across the front face so textures map evenly
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  const span = (half + 0.018) * 2;
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, pos.getX(i) / span + 0.5, pos.getY(i) / span + 0.5);
  }
  uv.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

function buildScrambleSequence(count: number, seedStart: number): MoveSpec[] {
  const axes: AxisKey[] = ["x", "y", "z"];
  const layers: LayerIndex[] = [-1, 1];
  const moves: MoveSpec[] = [];
  let s = seedStart;
  const rand = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  let prevAxis: AxisKey | null = null;
  for (let i = 0; i < count; i++) {
    let axis = axes[Math.floor(rand() * axes.length)];
    if (axis === prevAxis) {
      axis = axes[(axes.indexOf(axis) + 1) % axes.length];
    }
    prevAxis = axis;
    const layer = layers[Math.floor(rand() * layers.length)];
    const dir: 1 | -1 = rand() > 0.5 ? 1 : -1;
    moves.push({ axis, layer, dir });
  }
  return moves;
}

function easeMagneticTurn(t: number): number {
  // Smooth cubic ease-in-out with a tiny crisp magnetic detent at the end
  if (t < 0.88) {
    const u = t / 0.88;
    const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    return ease * 1.018;
  }
  const u = (t - 0.88) / 0.12;
  const settle = 1 - Math.pow(1 - u, 3);
  return 1.018 - 0.018 * settle;
}

export function createRealisticCubeScene(container: HTMLElement): () => void {
  const isSoftwareGl = detectSoftwareGl();
  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 280);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.setAttribute("aria-label", "Interactive realistic 3D puzzle cube");
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#060a12");
  scene.fog = new THREE.FogExp2("#060a12", 0.055);

  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 45);
  camera.position.set(5.4, 4.15, 6.2);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.autoRotate = !isSoftwareGl;
  controls.autoRotateSpeed = 0.85;
  controls.minPolarAngle = Math.PI * 0.18;
  controls.maxPolarAngle = Math.PI * 0.62;
  controls.target.set(0, 0.05, 0);
  controls.update();

  // Studio environment reflections (mandatory for clearcoat & brushed metal realism)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  pmrem.dispose();

  // Balanced warm/cool 3-point lighting rig
  const hemi = new THREE.HemisphereLight("#c4dcff", "#101622", 0.75);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight("#fff2de", 2.8);
  keyLight.position.set(5.5, 8.2, 5.4);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -4.5;
    keyLight.shadow.camera.right = 4.5;
    keyLight.shadow.camera.top = 4.5;
    keyLight.shadow.camera.bottom = -4.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  scene.add(keyLight);

  const rimCyan = new THREE.DirectionalLight("#5eead4", 1.15);
  rimCyan.position.set(-6.0, 2.5, -5.5);
  scene.add(rimCyan);

  const rimBlue = new THREE.DirectionalLight("#60a5fa", 0.9);
  rimBlue.position.set(4.5, -2.5, -6.0);
  scene.add(rimBlue);

  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    const softboxTop = new THREE.RectAreaLight("#ffffff", 4.5, 5.5, 3.2);
    softboxTop.position.set(0, 6.4, 2.2);
    softboxTop.lookAt(0, 0, 0);
    scene.add(softboxTop);

    const softboxSide = new THREE.RectAreaLight("#bae6fd", 2.4, 4.0, 2.8);
    softboxSide.position.set(-5.8, 3.2, 3.0);
    softboxSide.lookAt(0, 0, 0);
    scene.add(softboxSide);
  }

  // Textures & PBR materials
  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const absBump = createMicroGrainTexture(128, 128, 38, maxAnisotropy);
  const absRough = createMicroGrainTexture(128, 112, 26, maxAnisotropy);
  const disposables: Array<{ dispose: () => void }> = [absBump, absRough, envTexture];

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: "#11151d",
    roughness: 0.44,
    roughnessMap: absRough,
    bumpMap: absBump,
    bumpScale: 0.004,
    metalness: 0.08,
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
  });
  disposables.push(shellMat);

  const coreMetalMat = new THREE.MeshPhysicalMaterial({
    color: "#7f8ea3",
    metalness: 0.92,
    roughness: 0.22,
    anisotropy: 0.75,
    clearcoat: 0.4,
  });
  disposables.push(coreMetalMat);

  const bezelMat = new THREE.MeshStandardMaterial({
    color: "#1b2330",
    metalness: 0.85,
    roughness: 0.25,
  });
  disposables.push(bezelMat);

  const tileMats: Record<keyof typeof FACE_COLORS, THREE.MeshPhysicalMaterial> = {} as Record<
    keyof typeof FACE_COLORS,
    THREE.MeshPhysicalMaterial
  >;
  let whiteCenterMat: THREE.MeshPhysicalMaterial | null = null;

  (Object.keys(FACE_COLORS) as Array<keyof typeof FACE_COLORS>).forEach((key) => {
    const tex = createTileTexture(FACE_COLORS[key], maxAnisotropy, false);
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.14,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.055,
      reflectivity: 0.9,
      bumpMap: absBump,
      bumpScale: 0.0012,
    });
    tileMats[key] = mat;
    disposables.push(tex, mat);
  });

  const whiteEmblemTex = createTileTexture(FACE_COLORS.py, maxAnisotropy, true);
  whiteCenterMat = new THREE.MeshPhysicalMaterial({
    map: whiteEmblemTex,
    roughness: 0.13,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 0.92,
  });
  disposables.push(whiteEmblemTex, whiteCenterMat);

  // Shared geometries
  const shellGeo = new RoundedBoxGeometry(CUBIE_SIZE, CUBIE_SIZE, CUBIE_SIZE, 4, 0.095);
  const tileGeo = createRoundedTileGeometry();
  const coreGeo = new THREE.SphereGeometry(0.92, 24, 24);
  const centerRingGeo = new THREE.RingGeometry(0.425, 0.458, 32);
  disposables.push(shellGeo, tileGeo, coreGeo, centerRingGeo);

  // Root cube assembly
  const floatGroup = new THREE.Group();
  floatGroup.position.y = 0.25;
  scene.add(floatGroup);

  const cubeGroup = new THREE.Group();
  floatGroup.add(cubeGroup);

  // Inner metallic magnetic core visible through chamfered seam gaps during turns
  const coreMesh = new THREE.Mesh(coreGeo, coreMetalMat);
  cubeGroup.add(coreMesh);

  const pivotGroup = new THREE.Group();
  cubeGroup.add(pivotGroup);

  const cubies: CubieRecord[] = [];
  const facePlacements: Array<{
    key: keyof typeof FACE_COLORS;
    cond: (x: number, y: number, z: number) => boolean;
    pos: [number, number, number];
    rot: [number, number, number];
  }> = [
    { key: "px", cond: (x) => x === 1, pos: [TILE_OFFSET, 0, 0], rot: [0, Math.PI / 2, 0] },
    { key: "nx", cond: (x) => x === -1, pos: [-TILE_OFFSET, 0, 0], rot: [0, -Math.PI / 2, 0] },
    { key: "py", cond: (_x, y) => y === 1, pos: [0, TILE_OFFSET, 0], rot: [-Math.PI / 2, 0, 0] },
    { key: "ny", cond: (_x, y) => y === -1, pos: [0, -TILE_OFFSET, 0], rot: [Math.PI / 2, 0, 0] },
    { key: "pz", cond: (_x, _y, z) => z === 1, pos: [0, 0, TILE_OFFSET], rot: [0, 0, 0] },
    { key: "nz", cond: (_x, _y, z) => z === -1, pos: [0, 0, -TILE_OFFSET], rot: [0, Math.PI, 0] },
  ];

  for (let x = -1; x <= 1; x++) {
    for (let y = -1; y <= 1; y++) {
      for (let z = -1; z <= 1; z++) {
        if (x === 0 && y === 0 && z === 0) continue;

        const g = new THREE.Group();
        g.position.set(x * CUBIE_SPACING, y * CUBIE_SPACING, z * CUBIE_SPACING);

        const body = new THREE.Mesh(shellGeo, shellMat);
        body.castShadow = !isSoftwareGl;
        body.receiveShadow = !isSoftwareGl;
        g.add(body);

        const isCenter = Math.abs(x) + Math.abs(y) + Math.abs(z) === 1;

        for (const f of facePlacements) {
          if (!f.cond(x, y, z)) continue;
          const mat =
            f.key === "py" && isCenter && whiteCenterMat ? whiteCenterMat : tileMats[f.key];
          const tile = new THREE.Mesh(tileGeo, mat);
          tile.position.set(f.pos[0], f.pos[1], f.pos[2]);
          tile.rotation.set(f.rot[0], f.rot[1], f.rot[2]);
          tile.castShadow = !isSoftwareGl;
          tile.receiveShadow = !isSoftwareGl;
          g.add(tile);

          if (isCenter) {
            const ring = new THREE.Mesh(centerRingGeo, bezelMat);
            ring.position.set(
              f.pos[0] * 1.01,
              f.pos[1] * 1.01,
              f.pos[2] * 1.01,
            );
            ring.rotation.set(f.rot[0], f.rot[1], f.rot[2]);
            g.add(ring);
          }
        }

        cubeGroup.add(g);
        cubies.push({ group: g, grid: new THREE.Vector3(x, y, z) });
      }
    }
  }

  // Grounding studio floor, subtle radial ring decal & soft contact shadow
  const floorY = -2.35;
  const floorGeo = new THREE.CircleGeometry(14, 64);
  const floorMat = new THREE.MeshStandardMaterial({
    color: "#090e18",
    roughness: 0.72,
    metalness: 0.28,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = floorY;
  floorMesh.receiveShadow = !isSoftwareGl;
  scene.add(floorMesh);
  disposables.push(floorGeo, floorMat);

  const ringTex = createStageRingTexture(maxAnisotropy);
  const stageRingGeo = new THREE.PlaneGeometry(7.2, 7.2);
  const stageRingMat = new THREE.MeshBasicMaterial({
    map: ringTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const stageRing = new THREE.Mesh(stageRingGeo, stageRingMat);
  stageRing.rotation.x = -Math.PI / 2;
  stageRing.position.y = floorY + 0.015;
  scene.add(stageRing);
  disposables.push(ringTex, stageRingGeo, stageRingMat);

  const shadowTex = createContactShadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = floorY + 0.025;
  scene.add(shadowPlane);
  disposables.push(shadowTex, shadowGeo, shadowMat);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Scramble -> pause -> reverse-solve -> pause state machine
  let cycleSeed = 42;
  let queue: MoveSpec[] = [];
  let activeMove: MoveSpec | null = null;
  let activeCubies: CubieRecord[] = [];
  let moveElapsed = 0;
  let pauseTimer = 0.65;
  const moveDuration = 0.56;

  function enqueueNextCycle() {
    const scramble = buildScrambleSequence(10, cycleSeed);
    cycleSeed += 73;
    const solve = [...scramble].reverse().map((m) => ({
      axis: m.axis,
      layer: m.layer,
      dir: (m.dir === 1 ? -1 : 1) as 1 | -1,
    }));
    // Insert a tiny sentinel pause by scheduling via counter
    scrambleLen = scramble.length;
    queue = [...scramble, ...solve];
    executedInCycle = 0;
  }

  let scrambleLen = 10;
  let executedInCycle = 0;
  enqueueNextCycle();

  function startMove(move: MoveSpec) {
    activeMove = move;
    moveElapsed = 0;
    pivotGroup.quaternion.identity();
    pivotGroup.position.set(0, 0, 0);
    activeCubies = [];
    for (const c of cubies) {
      if (Math.round(c.grid[move.axis]) === move.layer) {
        activeCubies.push(c);
        pivotGroup.attach(c.group);
      }
    }
  }

  function finishMove() {
    if (!activeMove) return;
    const targetAngle = activeMove.dir * (Math.PI / 2);
    _turnQuat.setFromAxisAngle(AXIS_VECTORS[activeMove.axis], targetAngle);
    pivotGroup.quaternion.copy(_turnQuat);
    pivotGroup.updateMatrixWorld(true);

    for (const c of activeCubies) {
      cubeGroup.attach(c.group);
      // Snap positions to exact integer grid coords so drift never accumulates
      c.group.getWorldPosition(_worldPos);
      cubeGroup.worldToLocal(_worldPos);
      const gx = Math.round(_worldPos.x / CUBIE_SPACING);
      const gy = Math.round(_worldPos.y / CUBIE_SPACING);
      const gz = Math.round(_worldPos.z / CUBIE_SPACING);
      c.grid.set(gx, gy, gz);
      c.group.position.set(gx * CUBIE_SPACING, gy * CUBIE_SPACING, gz * CUBIE_SPACING);

      // Snap rotation to nearest exact 90-degree multiple
      _snapEuler.setFromQuaternion(c.group.quaternion, "XYZ");
      const snap = (a: number) => Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
      _snapEuler.set(snap(_snapEuler.x), snap(_snapEuler.y), snap(_snapEuler.z));
      _snapQuat.setFromEuler(_snapEuler);
      c.group.quaternion.copy(_snapQuat);
    }

    pivotGroup.quaternion.identity();
    activeMove = null;
    activeCubies = [];
    executedInCycle += 1;

    if (executedInCycle === scrambleLen) {
      pauseTimer = 0.85;
    } else if (queue.length === 0) {
      pauseTimer = 1.6;
      enqueueNextCycle();
    } else {
      pauseTimer = 0.08;
    }
  }

  // Start with a tasteful half-scrambled hero look right on first frame
  const initialPreview = buildScrambleSequence(4, 19);
  for (const m of initialPreview) {
    startMove(m);
    finishMove();
  }
  const reversePreview = [...initialPreview].reverse().map((m) => ({
    axis: m.axis,
    layer: m.layer,
    dir: (m.dir === 1 ? -1 : 1) as 1 | -1,
  }));
  scrambleLen = 0;
  executedInCycle = 0;
  queue = reversePreview;
  pauseTimer = 0.55;

  // Animation loop with IntersectionObserver pause & software-WebGL afterDraw pacing
  let disposed = false;
  let visible = true;
  let frameId = 0;
  let lastTime = performance.now();
  let bobTime = 0;

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function stepSimulation(dt: number) {
    bobTime += dt;
    const bob = Math.sin(bobTime * 1.15) * 0.14;
    floatGroup.position.y = 0.25 + bob;
    cubeGroup.rotation.z = Math.sin(bobTime * 0.55) * 0.035;
    stageRing.rotation.z += dt * 0.08;

    // Grounded contact shadow reacts physically to bob height
    const shadowScale = 1 - bob * 0.42;
    shadowPlane.scale.set(shadowScale, shadowScale, 1);
    shadowMat.opacity = 0.65 - bob * 0.55;

    if (activeMove) {
      moveElapsed += dt;
      const t = Math.min(1, moveElapsed / moveDuration);
      const angle = activeMove.dir * (Math.PI / 2) * easeMagneticTurn(t);
      _turnQuat.setFromAxisAngle(AXIS_VECTORS[activeMove.axis], angle);
      pivotGroup.quaternion.copy(_turnQuat);
      if (t >= 1) {
        finishMove();
      }
    } else if (pauseTimer > 0) {
      pauseTimer -= dt;
    } else if (queue.length > 0) {
      const next = queue.shift()!;
      startMove(next);
    }

    controls.update();
  }

  function tick() {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (visible) {
      stepSimulation(dt);
      renderer.render(scene, camera);
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  // Initial synchronous frame so the cube appears immediately on mount
  stepSimulation(0.016);
  renderer.render(scene, camera);

  if (isSoftwareGl) {
    afterDraw(tick);
  } else {
    frameId = requestAnimationFrame(tick);
  }

  const resizeObserver = new ResizeObserver((entries) => {
    const entry = entries[0];
    if (!entry) return;
    const w = Math.max(1, Math.floor(entry.contentRect.width));
    const h = Math.max(1, Math.floor(entry.contentRect.height));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  resizeObserver.observe(container);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      visible = entries[0]?.isIntersecting ?? true;
    },
    { rootMargin: "120px" },
  );
  intersectionObserver.observe(container);

  return () => {
    disposed = true;
    cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    controls.dispose();
    for (const item of disposables) {
      item.dispose();
    }
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };
}
