import * as THREE from "three";
import type { GraphicsQuality, TrackDefinition, WeatherType } from "../types";
import type { TrackMath } from "../utils/trackMath";
import type { RacingTexturePack } from "./textures";

export interface BuiltTrackEnvironment {
  group: THREE.Group;
  roadMaterial: THREE.MeshStandardMaterial;
  gantryLights: THREE.MeshStandardMaterial[];
  oceanMesh: THREE.Mesh | null;
  setWeatherSurface: (weather: WeatherType) => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

function buildRibbonGeometry(
  track: TrackMath,
  offsetLeft: number,
  offsetRight: number,
  yOffset: number,
  uvRepeatLen: number
): THREE.BufferGeometry {
  const n = track.sampleCount;
  const positions = new Float32Array((n + 1) * 2 * 3);
  const uvs = new Float32Array((n + 1) * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i <= n; i++) {
    const s = track.samples[i % n];
    const v = (i / n) * (track.totalLength / uvRepeatLen);
    const lx = s.point.x + s.right.x * offsetLeft;
    const ly = s.point.y + yOffset;
    const lz = s.point.z + s.right.z * offsetLeft;
    const rx = s.point.x + s.right.x * offsetRight;
    const ry = s.point.y + yOffset;
    const rz = s.point.z + s.right.z * offsetRight;

    const vi = i * 6;
    positions[vi] = lx;
    positions[vi + 1] = ly;
    positions[vi + 2] = lz;
    positions[vi + 3] = rx;
    positions[vi + 4] = ry;
    positions[vi + 5] = rz;

    const ti = i * 4;
    uvs[ti] = 0;
    uvs[ti + 1] = v;
    uvs[ti + 2] = 1;
    uvs[ti + 3] = v;

    if (i < n) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildBarrierWall(
  track: TrackMath,
  sideOffset: number,
  height: number,
  thickness: number
): THREE.BufferGeometry {
  const n = track.sampleCount;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= n; i++) {
    const s = track.samples[i % n];
    const inOff = sideOffset - thickness * 0.5 * Math.sign(sideOffset);
    const x = s.point.x + s.right.x * inOff;
    const y = s.point.y;
    const z = s.point.z + s.right.z * inOff;
    positions.push(x, y, z, x, y + height, z);
    const u = (i / n) * 24;
    uvs.push(u, 0, u, 1);
    if (i < n) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildTrackEnvironment(
  track: TrackMath,
  textures: RacingTexturePack,
  quality: GraphicsQuality
): BuiltTrackEnvironment {
  const def: TrackDefinition = track.def;
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const register = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  // Compute track center & bounding radius for horizon terrain
  const center = new THREE.Vector3();
  for (const s of track.samples) center.add(s.point);
  center.divideScalar(track.sampleCount);

  // 1. Vast Horizon Ground Plane (never a floating box!)
  const groundTex =
    def.environmentType === "city"
      ? textures.cityGroundMap
      : def.environmentType === "desert"
      ? textures.sandMap
      : def.environmentType === "coastal"
      ? textures.sandMap
      : textures.grassMap;

  const groundGeo = register(new THREE.PlaneGeometry(1800, 1800, 1, 1));
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = register(
    new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: def.environmentType === "city" ? 0.65 : 0.92,
      metalness: def.environmentType === "city" ? 0.15 : 0.02,
    })
  );
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.set(center.x, -0.35, center.z);
  ground.receiveShadow = true;
  group.add(ground);

  // 2. Main Road Asphalt Ribbon
  const roadGeo = register(
    buildRibbonGeometry(track, -track.halfWidth, track.halfWidth, 0.04, 18)
  );
  const roadMaterial = register(
    new THREE.MeshStandardMaterial({
      map: textures.asphaltMap,
      roughnessMap: textures.asphaltRoughness,
      bumpMap: textures.asphaltBump,
      bumpScale: 0.04,
      roughness: 0.85,
      metalness: 0.08,
    })
  );
  const roadMesh = new THREE.Mesh(roadGeo, roadMaterial);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // 3. Road Shoulder Runoff Strips
  const shoulderGeo = register(
    buildRibbonGeometry(track, -track.halfWidth - 6.6, track.halfWidth + 6.6, -0.04, 24)
  );
  const shoulderMat = register(
    new THREE.MeshStandardMaterial({
      map:
        def.offroadSurface === "sand"
          ? textures.sandMap
          : def.offroadSurface === "grass"
          ? textures.grassMap
          : textures.gravelMap,
      roughness: 0.95,
      metalness: 0.02,
    })
  );
  const shoulderMesh = new THREE.Mesh(shoulderGeo, shoulderMat);
  shoulderMesh.receiveShadow = true;
  group.add(shoulderMesh);

  // 4. Outer Guardrails / Barriers
  const railMat = register(
    new THREE.MeshStandardMaterial({
      color: def.environmentType === "city" ? 0x1e293b : 0xb8c0cc,
      emissive: def.environmentType === "city" ? 0x06b6d4 : 0x000000,
      emissiveIntensity: def.environmentType === "city" ? 0.28 : 0,
      metalness: 0.65,
      roughness: 0.4,
      side: THREE.DoubleSide,
    })
  );
  const railL = new THREE.Mesh(
    register(buildBarrierWall(track, -(track.barrierHalfWidth + 0.4), 1.15, 0.3)),
    railMat
  );
  const railR = new THREE.Mesh(
    register(buildBarrierWall(track, track.barrierHalfWidth + 0.4, 1.15, 0.3)),
    railMat
  );
  group.add(railL, railR);

  // 5. Alternating Red/White Apex Kerb Blocks via InstancedMesh
  const kerbCount = 120;
  const kerbGeo = register(new THREE.BoxGeometry(0.95, 0.14, 3.8));
  const kerbMat = register(
    new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.05 })
  );
  const kerbs = new THREE.InstancedMesh(kerbGeo, kerbMat, kerbCount * 2);
  const dummy = new THREE.Object3D();
  const cRed = new THREE.Color(def.environmentType === "city" ? "#06b6d4" : "#dc2626");
  const cWhite = new THREE.Color("#f1f5f9");
  let ki = 0;
  for (let i = 0; i < kerbCount; i++) {
    const t = i / kerbCount;
    const s = track.sampleAt(t);
    const yaw = Math.atan2(s.tangent.x, s.tangent.z);
    for (const side of [-1, 1]) {
      dummy.position.set(
        s.point.x + s.right.x * side * (track.halfWidth + 0.18),
        s.point.y + 0.04,
        s.point.z + s.right.z * side * (track.halfWidth + 0.18)
      );
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      kerbs.setMatrixAt(ki, dummy.matrix);
      kerbs.setColorAt(ki, i % 2 === 0 ? cRed : cWhite);
      ki++;
    }
  }
  kerbs.instanceMatrix.needsUpdate = true;
  if (kerbs.instanceColor) kerbs.instanceColor.needsUpdate = true;
  kerbs.computeBoundingSphere();
  group.add(kerbs);

  // 6. Start/Finish Checkered Line & Branded HS AI Overhead Gantry
  const startSample = track.sampleAt(0);
  const startYaw = Math.atan2(startSample.tangent.x, startSample.tangent.z);
  const gantry = new THREE.Group();
  gantry.position.copy(startSample.point);
  gantry.rotation.y = startYaw;

  const lineGeo = register(new THREE.PlaneGeometry(track.def.roadWidth, 3.2));
  lineGeo.rotateX(-Math.PI / 2);
  const lineCanvas = document.createElement("canvas");
  lineCanvas.width = 256;
  lineCanvas.height = 64;
  const lctx = lineCanvas.getContext("2d")!;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 16; c++) {
      lctx.fillStyle = (r + c) % 2 === 0 ? "#f8fafc" : "#11151d";
      lctx.fillRect(c * 16, r * 16, 16, 16);
    }
  }
  const lineTex = register(new THREE.CanvasTexture(lineCanvas));
  lineTex.colorSpace = THREE.SRGBColorSpace;
  const lineMat = register(
    new THREE.MeshBasicMaterial({
      map: lineTex,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    })
  );
  const lineMesh = new THREE.Mesh(lineGeo, lineMat);
  lineMesh.position.y = 0.08;
  gantry.add(lineMesh);

  const pillarGeo = register(new THREE.BoxGeometry(1.1, 8.8, 1.1));
  const pillarMat = register(
    new THREE.MeshStandardMaterial({ color: 0x1e2430, metalness: 0.72, roughness: 0.35 })
  );
  const pL = new THREE.Mesh(pillarGeo, pillarMat);
  pL.position.set(-(track.halfWidth + 2.2), 4.4, 0);
  const pR = pL.clone();
  pR.position.x = track.halfWidth + 2.2;
  gantry.add(pL, pR);

  const bannerGeo = register(new THREE.BoxGeometry(track.def.roadWidth + 5.2, 2.5, 0.9));
  const bannerMat = register(
    new THREE.MeshStandardMaterial({
      map: textures.startBannerMap,
      emissiveMap: textures.startBannerMap,
      emissive: 0xffffff,
      emissiveIntensity: 0.42,
      roughness: 0.35,
      metalness: 0.35,
    })
  );
  const bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
  bannerMesh.position.set(0, 8.2, 0);
  gantry.add(bannerMesh);

  // Starting grid countdown signal pods
  const gantryLights: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 3; i++) {
    const lm = register(
      new THREE.MeshStandardMaterial({
        color: 0x222222,
        emissive: 0x000000,
        emissiveIntensity: 2.2,
      })
    );
    const bulb = new THREE.Mesh(register(new THREE.SphereGeometry(0.45, 12, 12)), lm);
    bulb.position.set((i - 1) * 1.9, 6.45, -0.52);
    gantry.add(bulb);
    gantryLights.push(lm);
  }
  group.add(gantry);

  // 7. Environment-Specific Instanced Props & Landmarks
  const density = quality === "low" ? 0.55 : quality === "medium" ? 0.8 : 1.0;
  let oceanMesh: THREE.Mesh | null = null;

  const isNearTrack = (x: number, z: number, minDist: number) => {
    for (let i = 0; i < track.sampleCount; i += 6) {
      const p = track.samples[i].point;
      const dx = x - p.x;
      const dz = z - p.z;
      if (dx * dx + dz * dz < minDist * minDist) return true;
    }
    return false;
  };

  if (def.environmentType === "city") {
    // Illuminated skyscraper skyline + glowing neon road arches
    const bCount = Math.round(95 * density);
    const bGeo = register(new THREE.BoxGeometry(1, 1, 1));
    const bMat = register(
      new THREE.MeshStandardMaterial({
        map: textures.buildingFacadeMap,
        emissiveMap: textures.buildingEmissiveMap,
        emissive: 0xffffff,
        emissiveIntensity: 0.95,
        roughness: 0.35,
        metalness: 0.55,
      })
    );
    const buildings = new THREE.InstancedMesh(bGeo, bMat, bCount);
    let placed = 0;
    let guard = 0;
    while (placed < bCount && guard < 1200) {
      guard++;
      const angle = Math.random() * Math.PI * 2;
      const rad = 45 + Math.random() * 260;
      const x = center.x + Math.cos(angle) * rad;
      const z = center.z + Math.sin(angle) * rad;
      if (isNearTrack(x, z, track.barrierHalfWidth + 16)) continue;
      const w = 14 + Math.random() * 22;
      const h = 38 + Math.random() * 115;
      dummy.position.set(x, h * 0.5 - 0.5, z);
      dummy.rotation.set(0, Math.random() * Math.PI, 0);
      dummy.scale.set(w, h, w * (0.7 + Math.random() * 0.6));
      dummy.updateMatrix();
      buildings.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    buildings.count = placed;
    buildings.instanceMatrix.needsUpdate = true;
    buildings.computeBoundingSphere();
    group.add(buildings);

    // Neon glowing track arches
    const archGeo = register(
      new THREE.TorusGeometry(track.halfWidth + 2.4, 0.32, 8, 28, Math.PI)
    );
    const archColors = [0x06b6d4, 0xa855f7, 0xf59e0b];
    for (let i = 0; i < 12; i++) {
      const s = track.sampleAt((i + 0.5) / 12);
      const am = register(
        new THREE.MeshBasicMaterial({ color: archColors[i % archColors.length] })
      );
      const arch = new THREE.Mesh(archGeo, am);
      arch.position.copy(s.point);
      arch.rotation.y = Math.atan2(s.tangent.x, s.tangent.z);
      group.add(arch);
    }
  } else if (def.environmentType === "coastal") {
    // Ocean horizon with custom wave shimmer shader
    const oGeo = register(new THREE.PlaneGeometry(2400, 2400, 32, 32));
    oGeo.rotateX(-Math.PI / 2);
    const oMat = register(
      new THREE.MeshPhysicalMaterial({
        color: 0x0b4b6f,
        roughness: 0.14,
        metalness: 0.25,
        clearcoat: 1.0,
        envMapIntensity: 1.4,
      })
    );
    oceanMesh = new THREE.Mesh(oGeo, oMat);
    oceanMesh.position.set(center.x + 420, -2.5, center.z);
    group.add(oceanMesh);

    // Coastal palms / pine clusters
    const tCount = Math.round(140 * density);
    const coneGeo = register(new THREE.ConeGeometry(2.6, 8.5, 7));
    const coneMat = register(new THREE.MeshStandardMaterial({ roughness: 0.85 }));
    const trees = new THREE.InstancedMesh(coneGeo, coneMat, tCount);
    const greens = [new THREE.Color("#1f5e3b"), new THREE.Color("#2f7045"), new THREE.Color("#3b7a4f")];
    let placed = 0;
    let guard = 0;
    while (placed < tCount && guard < 1200) {
      guard++;
      const angle = Math.random() * Math.PI * 2;
      const rad = 30 + Math.random() * 290;
      const x = center.x + Math.cos(angle) * rad;
      const z = center.z + Math.sin(angle) * rad;
      if (isNearTrack(x, z, track.barrierHalfWidth + 8)) continue;
      const sc = 0.8 + Math.random() * 1.1;
      dummy.position.set(x, 3.8 * sc, z);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
      dummy.scale.set(sc, sc * 1.15, sc);
      dummy.updateMatrix();
      trees.setMatrixAt(placed, dummy.matrix);
      trees.setColorAt(placed, greens[placed % greens.length]);
      placed++;
    }
    trees.count = placed;
    trees.instanceMatrix.needsUpdate = true;
    if (trees.instanceColor) trees.instanceColor.needsUpdate = true;
    trees.computeBoundingSphere();
    group.add(trees);
  } else if (def.environmentType === "mountain") {
    // Dense alpine pine forest + jagged rock cliffs
    const pCount = Math.round(220 * density);
    const pGeo = register(new THREE.ConeGeometry(2.8, 10.5, 7));
    const pMat = register(new THREE.MeshStandardMaterial({ roughness: 0.9 }));
    const pines = new THREE.InstancedMesh(pGeo, pMat, pCount);
    const pineColors = [new THREE.Color("#1b4332"), new THREE.Color("#2d6a4f"), new THREE.Color("#234e3e")];
    let placed = 0;
    let guard = 0;
    while (placed < pCount && guard < 1600) {
      guard++;
      const angle = Math.random() * Math.PI * 2;
      const rad = 25 + Math.random() * 290;
      const x = center.x + Math.cos(angle) * rad;
      const z = center.z + Math.sin(angle) * rad;
      if (isNearTrack(x, z, track.barrierHalfWidth + 9)) continue;
      const sc = 0.85 + Math.random() * 1.3;
      dummy.position.set(x, 4.8 * sc, z);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      pines.setMatrixAt(placed, dummy.matrix);
      pines.setColorAt(placed, pineColors[placed % pineColors.length]);
      placed++;
    }
    pines.count = placed;
    pines.instanceMatrix.needsUpdate = true;
    if (pines.instanceColor) pines.instanceColor.needsUpdate = true;
    pines.computeBoundingSphere();
    group.add(pines);
  } else if (def.environmentType === "desert") {
    // Sandstone mesas & boulders
    const rCount = Math.round(90 * density);
    const rGeo = register(new THREE.DodecahedronGeometry(8, 0));
    const rMat = register(
      new THREE.MeshStandardMaterial({ color: 0xb67a4c, roughness: 0.92, metalness: 0.04 })
    );
    const rocks = new THREE.InstancedMesh(rGeo, rMat, rCount);
    let placed = 0;
    let guard = 0;
    while (placed < rCount && guard < 900) {
      guard++;
      const angle = Math.random() * Math.PI * 2;
      const rad = 50 + Math.random() * 320;
      const x = center.x + Math.cos(angle) * rad;
      const z = center.z + Math.sin(angle) * rad;
      if (isNearTrack(x, z, track.barrierHalfWidth + 16)) continue;
      const sx = 1.1 + Math.random() * 3.2;
      const sy = 0.6 + Math.random() * 3.6;
      dummy.position.set(x, sy * 3.2, z);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
      dummy.scale.set(sx, sy, sx * 0.85);
      dummy.updateMatrix();
      rocks.setMatrixAt(placed, dummy.matrix);
      placed++;
    }
    rocks.count = placed;
    rocks.instanceMatrix.needsUpdate = true;
    rocks.computeBoundingSphere();
    group.add(rocks);
  } else {
    // Grand Prix: Pit building, tiered grandstands & instanced spectator crowd
    const standMat = register(
      new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.68, metalness: 0.2 })
    );
    const roofMat = register(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.45 })
    );

    const pit = new THREE.Mesh(register(new THREE.BoxGeometry(10, 7.5, 68)), standMat);
    pit.position.set(-track.halfWidth - 18, 3.75, 22);
    const pitRoof = new THREE.Mesh(register(new THREE.BoxGeometry(14, 0.8, 72)), roofMat);
    pitRoof.position.set(-track.halfWidth - 17, 7.9, 22);
    group.add(pit, pitRoof);

    const stand = new THREE.Mesh(register(new THREE.BoxGeometry(14, 12, 84)), standMat);
    stand.position.set(track.halfWidth + 20, 6, 18);
    const standRoof = new THREE.Mesh(register(new THREE.BoxGeometry(18, 0.7, 88)), roofMat);
    standRoof.position.set(track.halfWidth + 18, 13.5, 18);
    group.add(stand, standRoof);

    // Instanced colorful spectator dots along grandstand
    const cCount = Math.round(180 * density);
    const cGeo = register(new THREE.BoxGeometry(0.9, 1.4, 0.9));
    const cMat = register(new THREE.MeshStandardMaterial({ roughness: 0.8 }));
    const crowd = new THREE.InstancedMesh(cGeo, cMat, cCount);
    const shirtColors = [
      new THREE.Color("#ef4444"),
      new THREE.Color("#06b6d4"),
      new THREE.Color("#f59e0b"),
      new THREE.Color("#f8fafc"),
      new THREE.Color("#3b82f6"),
    ];
    for (let i = 0; i < cCount; i++) {
      const row = i % 5;
      const col = Math.floor(i / 5);
      dummy.position.set(
        track.halfWidth + 12.6 + row * 1.4,
        1.4 + row * 1.9,
        -22 + col * 2.2
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      crowd.setMatrixAt(i, dummy.matrix);
      crowd.setColorAt(i, shirtColors[i % shirtColors.length]);
    }
    crowd.instanceMatrix.needsUpdate = true;
    if (crowd.instanceColor) crowd.instanceColor.needsUpdate = true;
    crowd.computeBoundingSphere();
    group.add(crowd);
  }

  // Distant mountain / skyline ring for natural horizon depth on every track
  const ringCount = 24;
  const ridgeGeo = register(new THREE.ConeGeometry(55, 85, 5));
  const ridgeMat = register(
    new THREE.MeshStandardMaterial({
      color:
        def.environmentType === "desert"
          ? 0x9c6139
          : def.environmentType === "city"
          ? 0x111827
          : 0x374151,
      roughness: 0.95,
    })
  );
  const ridges = new THREE.InstancedMesh(ridgeGeo, ridgeMat, ringCount);
  for (let i = 0; i < ringCount; i++) {
    const a = (i / ringCount) * Math.PI * 2;
    const rad = 520 + (i % 3) * 65;
    const sy = 0.7 + ((i * 19) % 10) * 0.14;
    dummy.position.set(
      center.x + Math.cos(a) * rad,
      sy * 34 - 8,
      center.z + Math.sin(a) * rad
    );
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(1.6 + (i % 2) * 0.5, sy, 1.4);
    dummy.updateMatrix();
    ridges.setMatrixAt(i, dummy.matrix);
  }
  ridges.instanceMatrix.needsUpdate = true;
  ridges.computeBoundingSphere();
  group.add(ridges);

  // Subtle floodlight poles around the track
  const poleCount = 24;
  const poleGeo = register(new THREE.CylinderGeometry(0.18, 0.24, 9, 6));
  const poleMat = register(
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.45 })
  );
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, poleCount);
  for (let i = 0; i < poleCount; i++) {
    const s = track.sampleAt(i / poleCount);
    const side = i % 2 === 0 ? -1 : 1;
    dummy.position.set(
      s.point.x + s.right.x * side * (track.barrierHalfWidth + 1.4),
      s.point.y + 4.4,
      s.point.z + s.right.z * side * (track.barrierHalfWidth + 1.4)
    );
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
  }
  poles.instanceMatrix.needsUpdate = true;
  poles.computeBoundingSphere();
  group.add(poles);

  const setWeatherSurface = (weather: WeatherType) => {
    const wet = weather === "rain" || weather === "heavy_rain";
    roadMaterial.roughnessMap = wet
      ? textures.wetAsphaltRoughness
      : textures.asphaltRoughness;
    roadMaterial.roughness = wet ? 0.34 : 0.85;
    roadMaterial.metalness = wet ? 0.32 : 0.08;
    roadMaterial.needsUpdate = true;
  };

  const update = (elapsed: number) => {
    if (oceanMesh) {
      oceanMesh.position.y = -2.5 + Math.sin(elapsed * 0.9) * 0.35;
    }
  };

  return {
    group,
    roadMaterial,
    gantryLights,
    oceanMesh,
    setWeatherSurface,
    update,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
