import * as THREE from "three";
import type { Square } from "chess.js";
import {
  BOARD_HALF_SPAN,
  BOARD_SQUARE_SIZE,
  FILES,
  squareToWorld,
} from "../types";
import {
  createBannerShaderMaterial,
  createTileSigilMaterial,
  type BattleMaterialLibrary,
} from "./materials";
import type { ProceduralTexturePack } from "./textures";

export interface BattlefieldArena {
  group: THREE.Group;
  squareHitboxes: THREE.Mesh[];
  tileHighlights: Map<Square, THREE.Mesh>;
  selectRing: THREE.Mesh;
  checkRing: THREE.Mesh;
  lastMoveFrom: THREE.Mesh;
  lastMoveTo: THREE.Mesh;
  bannerMaterials: THREE.ShaderMaterial[];
  sigilMaterials: THREE.ShaderMaterial[];
  brazierLights: THREE.PointLight[];
  emberPoints: THREE.Points;
  emberUniforms: { uTime: { value: number } };
  setHighlightSquares: (
    selected: Square | null,
    targets: Square[],
    captureSet: Set<Square>,
    lastMove: { from: Square; to: Square } | null,
    checkSquare: Square | null
  ) => void;
  setQuality: (quality: "low" | "medium" | "high") => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

export function createBattlefieldArena(
  materials: BattleMaterialLibrary,
  textures: ProceduralTexturePack
): BattlefieldArena {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const bannerMaterials: THREE.ShaderMaterial[] = [];
  const sigilMaterials: THREE.ShaderMaterial[] = [];
  const brazierLights: THREE.PointLight[] = [];

  // 1. Beveled individual 64 chessboard squares
  const squareGeo = new THREE.BoxGeometry(0.985, 0.18, 0.985);
  disposables.push(squareGeo);

  const hitboxGeo = new THREE.PlaneGeometry(BOARD_SQUARE_SIZE, BOARD_SQUARE_SIZE);
  const hitboxMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  disposables.push(hitboxGeo, hitboxMat);

  const squareHitboxes: THREE.Mesh[] = [];
  const tileHighlights = new Map<Square, THREE.Mesh>();

  const moveRingMat = createTileSigilMaterial("#38bdf8", 0.95);
  const captureRingMat = createTileSigilMaterial("#ef4444", 1.15);
  sigilMaterials.push(moveRingMat, captureRingMat);
  disposables.push(moveRingMat, captureRingMat);

  const hlGeo = new THREE.PlaneGeometry(0.92, 0.92);
  disposables.push(hlGeo);

  for (let rank = 1; rank <= 8; rank++) {
    for (let fileIdx = 0; fileIdx < 8; fileIdx++) {
      const sq = `${FILES[fileIdx]}${rank}` as Square;
      const { x, z } = squareToWorld(sq);
      const isLight = (fileIdx + rank) % 2 === 1;

      const tile = new THREE.Mesh(
        squareGeo,
        isLight ? materials.squareLight : materials.squareDark
      );
      tile.position.set(x, -0.09, z);
      tile.receiveShadow = true;
      tile.castShadow = false;
      group.add(tile);

      // Raycasting proxy mesh on dedicated click layer
      const hitbox = new THREE.Mesh(hitboxGeo, hitboxMat);
      hitbox.rotation.x = -Math.PI / 2;
      hitbox.position.set(x, 0.012, z);
      hitbox.userData.square = sq;
      hitbox.layers.set(1);
      group.add(hitbox);
      squareHitboxes.push(hitbox);

      // Subtle legal move / capture sigil overlay
      const hl = new THREE.Mesh(hlGeo, moveRingMat);
      hl.rotation.x = -Math.PI / 2;
      hl.position.set(x, 0.014, z);
      hl.visible = false;
      group.add(hl);
      tileHighlights.set(sq, hl);
    }
  }

  // Dedicated selection, last-move, and check rings
  const selectMat = createTileSigilMaterial("#f5c26b", 1.2);
  const lastMoveMat = createTileSigilMaterial("#94a3b8", 0.55);
  const checkMat = createTileSigilMaterial("#ff3b30", 1.4);
  sigilMaterials.push(selectMat, lastMoveMat, checkMat);
  disposables.push(selectMat, lastMoveMat, checkMat);

  const selectRing = new THREE.Mesh(hlGeo, selectMat);
  selectRing.rotation.x = -Math.PI / 2;
  selectRing.position.y = 0.016;
  selectRing.visible = false;
  group.add(selectRing);

  const lastMoveFrom = new THREE.Mesh(hlGeo, lastMoveMat);
  lastMoveFrom.rotation.x = -Math.PI / 2;
  lastMoveFrom.position.y = 0.011;
  lastMoveFrom.visible = false;
  group.add(lastMoveFrom);

  const lastMoveTo = new THREE.Mesh(hlGeo, lastMoveMat);
  lastMoveTo.rotation.x = -Math.PI / 2;
  lastMoveTo.position.y = 0.011;
  lastMoveTo.visible = false;
  group.add(lastMoveTo);

  const checkRing = new THREE.Mesh(hlGeo, checkMat);
  checkRing.rotation.x = -Math.PI / 2;
  checkRing.position.y = 0.018;
  checkRing.visible = false;
  group.add(checkRing);

  // 2. Carved Walnut & Royal Gold Chess Table Frame
  const frameOuter = BOARD_HALF_SPAN * 2 + 1.1;
  const frameRimGeo = new THREE.BoxGeometry(frameOuter, 0.36, 0.55);
  const frameSideGeo = new THREE.BoxGeometry(0.55, 0.36, frameOuter - 1.1);
  disposables.push(frameRimGeo, frameSideGeo);

  const rimN = new THREE.Mesh(frameRimGeo, materials.boardWood);
  rimN.position.set(0, -0.17, -BOARD_HALF_SPAN - 0.275);
  rimN.receiveShadow = true;
  rimN.castShadow = true;
  group.add(rimN);

  const rimS = rimN.clone();
  rimS.position.z = BOARD_HALF_SPAN + 0.275;
  group.add(rimS);

  const rimW = new THREE.Mesh(frameSideGeo, materials.boardWood);
  rimW.position.set(-BOARD_HALF_SPAN - 0.275, -0.17, 0);
  rimW.receiveShadow = true;
  rimW.castShadow = true;
  group.add(rimW);

  const rimE = rimW.clone();
  rimE.position.x = BOARD_HALF_SPAN + 0.275;
  group.add(rimE);

  // Inner inlaid gold border rails
  const innerGoldH = new THREE.BoxGeometry(BOARD_HALF_SPAN * 2 + 0.14, 0.05, 0.07);
  const innerGoldV = new THREE.BoxGeometry(0.07, 0.05, BOARD_HALF_SPAN * 2 + 0.14);
  disposables.push(innerGoldH, innerGoldV);

  for (const s of [-1, 1]) {
    const gh = new THREE.Mesh(innerGoldH, materials.boardGoldTrim);
    gh.position.set(0, 0.005, s * (BOARD_HALF_SPAN + 0.035));
    group.add(gh);

    const gv = new THREE.Mesh(innerGoldV, materials.boardGoldTrim);
    gv.position.set(s * (BOARD_HALF_SPAN + 0.035), 0.005, 0);
    group.add(gv);
  }

  // Carved stone plinth beneath board frame
  const plinthGeo = new THREE.BoxGeometry(frameOuter + 0.9, 0.72, frameOuter + 0.9);
  disposables.push(plinthGeo);
  const tablePlinth = new THREE.Mesh(plinthGeo, materials.ruinStone);
  tablePlinth.position.set(0, -0.71, 0);
  tablePlinth.receiveShadow = true;
  group.add(tablePlinth);

  // Crisp rank & file coordinate decals on wooden frame
  const coordGeo = new THREE.PlaneGeometry(0.32, 0.32);
  disposables.push(coordGeo);
  FILES.forEach((f, idx) => {
    const tex = textures.coordinateTex(f.toUpperCase());
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    disposables.push(mat);
    const x = (idx - 3.5) * BOARD_SQUARE_SIZE;
    for (const dir of [-1, 1]) {
      const m = new THREE.Mesh(coordGeo, mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.015, dir * (BOARD_HALF_SPAN + 0.3));
      group.add(m);
    }
  });
  for (let r = 1; r <= 8; r++) {
    const tex = textures.coordinateTex(String(r));
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    disposables.push(mat);
    const z = (4.5 - r) * BOARD_SQUARE_SIZE;
    for (const dir of [-1, 1]) {
      const m = new THREE.Mesh(coordGeo, mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(dir * (BOARD_HALF_SPAN + 0.3), 0.015, z);
      group.add(m);
    }
  }

  // 3. Expansive Medieval Courtyard Ground extending to fog horizon
  const floorGeo = new THREE.CircleGeometry(68, 48);
  disposables.push(floorGeo);
  const floor = new THREE.Mesh(floorGeo, materials.arenaStone);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.07;
  floor.receiveShadow = true;
  group.add(floor);

  // Outer carved circular dais ring
  const daisGeo = new THREE.TorusGeometry(9.6, 0.45, 8, 48);
  disposables.push(daisGeo);
  const dais = new THREE.Mesh(daisGeo, materials.ruinStone);
  dais.rotation.x = Math.PI / 2;
  dais.position.y = -0.98;
  dais.receiveShadow = true;
  group.add(dais);

  // 4. Corner Iron Braziers with flickering fire cones & warm lights
  const brazierCorners: [number, number][] = [
    [-5.35, -5.35],
    [5.35, -5.35],
    [-5.35, 5.35],
    [5.35, 5.35],
  ];
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa442 });
  disposables.push(flameMat);

  const postGeo = new THREE.CylinderGeometry(0.14, 0.24, 1.55, 8);
  const bowlGeo = new THREE.CylinderGeometry(0.36, 0.16, 0.28, 8);
  const flameGeo = new THREE.ConeGeometry(0.18, 0.46, 6);
  disposables.push(postGeo, bowlGeo, flameGeo);

  const flameMeshes: THREE.Mesh[] = [];
  brazierCorners.forEach(([bx, bz]) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(bx, -1.07, bz);

    const base = new THREE.Mesh(postGeo, materials.iron);
    base.position.y = 0.775;
    base.castShadow = true;
    bGroup.add(base);

    const bowl = new THREE.Mesh(bowlGeo, materials.iron);
    bowl.position.y = 1.62;
    bGroup.add(bowl);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.y = 1.9;
    bGroup.add(flame);
    flameMeshes.push(flame);

    const light = new THREE.PointLight(0xff8c38, 8.5, 16, 1.6);
    light.position.set(bx, 1.25, bz);
    group.add(light);
    brazierLights.push(light);

    group.add(bGroup);
  });

  // 5. Fluttering Royal War Banners behind both armies
  const poleGeo = new THREE.CylinderGeometry(0.06, 0.08, 6.2, 8);
  const crossbarGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.55, 8);
  const bannerGeo = new THREE.PlaneGeometry(1.38, 2.75, 10, 14);
  bannerGeo.translate(0, -1.375, 0);
  disposables.push(poleGeo, crossbarGeo, bannerGeo);

  const whiteBannerMat = createBannerShaderMaterial(textures.bannerWhiteTex);
  const blackBannerMat = createBannerShaderMaterial(textures.bannerBlackTex);
  bannerMaterials.push(whiteBannerMat, blackBannerMat);
  disposables.push(whiteBannerMat, blackBannerMat);

  const bannerSpots: Array<{ x: number; z: number; isWhite: boolean }> = [
    { x: -3.2, z: 7.4, isWhite: true },
    { x: 3.2, z: 7.4, isWhite: true },
    { x: -3.2, z: -7.4, isWhite: false },
    { x: 3.2, z: -7.4, isWhite: false },
  ];

  bannerSpots.forEach(({ x, z, isWhite }) => {
    const bg = new THREE.Group();
    bg.position.set(x, -1.07, z);
    if (!isWhite) bg.rotation.y = Math.PI;

    const pole = new THREE.Mesh(poleGeo, materials.iron);
    pole.position.y = 3.1;
    pole.castShadow = true;
    bg.add(pole);

    const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), materials.boardGoldTrim);
    finial.position.y = 6.28;
    bg.add(finial);

    const crossbar = new THREE.Mesh(crossbarGeo, materials.boardGoldTrim);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, 5.75, 0.08);
    bg.add(crossbar);

    const cloth = new THREE.Mesh(bannerGeo, isWhite ? whiteBannerMat : blackBannerMat);
    cloth.position.set(0, 5.74, 0.09);
    bg.add(cloth);

    group.add(bg);
  });

  // 6. Ruined castle stone pillars & outer battlements + natural mountain horizon ring
  const arenaProps = new THREE.Group();
  group.add(arenaProps);

  const pillarGeo = new THREE.BoxGeometry(1.1, 4.6, 1.1);
  const capGeo = new THREE.BoxGeometry(1.38, 0.35, 1.38);
  disposables.push(pillarGeo, capGeo);

  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const dist = 12.2;
    const pGroup = new THREE.Group();
    pGroup.position.set(Math.cos(angle) * dist, -1.07, Math.sin(angle) * dist);
    pGroup.rotation.y = -angle;

    const hScale = 0.72 + (i % 3) * 0.25;
    const p = new THREE.Mesh(pillarGeo, materials.ruinStone);
    p.scale.y = hScale;
    p.position.y = (4.6 * hScale) / 2;
    p.castShadow = false;
    p.receiveShadow = true;
    pGroup.add(p);

    if (i % 2 === 0) {
      const cap = new THREE.Mesh(capGeo, materials.ruinStone);
      cap.position.y = 4.6 * hScale + 0.15;
      pGroup.add(cap);
    }
    arenaProps.add(pGroup);
  }

  // Natural jagged mountain silhouettes encircling horizon
  const ridgeGeo = new THREE.ConeGeometry(9, 14, 5);
  disposables.push(ridgeGeo);
  const ridgeCount = 24;
  const ridgeMesh = new THREE.InstancedMesh(ridgeGeo, materials.ruinStone, ridgeCount);
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  for (let i = 0; i < ridgeCount; i++) {
    const a = (i / ridgeCount) * Math.PI * 2;
    const r = 36 + (i % 4) * 5.2;
    const s = 0.8 + ((i * 7) % 10) * 0.12;
    dummy.position.set(Math.cos(a) * r, -1.5 + s * 2.2, Math.sin(a) * r);
    dummy.rotation.set(0, a * 1.7, 0);
    dummy.scale.set(s * 1.4, s * 1.25, s);
    dummy.updateMatrix();
    ridgeMesh.setMatrixAt(i, dummy.matrix);
    const tint = 0.78 + (i % 5) * 0.08;
    cTmp.setRGB(tint * 0.14, tint * 0.16, tint * 0.22);
    ridgeMesh.setColorAt(i, cTmp);
  }
  ridgeMesh.computeBoundingSphere();
  arenaProps.add(ridgeMesh);

  // Instanced scattered battlefield stones around perimeter
  const stoneGeo = new THREE.DodecahedronGeometry(0.28, 0);
  disposables.push(stoneGeo);
  const stoneCount = 48;
  const stoneMesh = new THREE.InstancedMesh(stoneGeo, materials.ruinStone, stoneCount);
  for (let i = 0; i < stoneCount; i++) {
    const a = (i / stoneCount) * Math.PI * 2 + (i % 3) * 0.11;
    const dist = 6.2 + ((i * 19) % 100) * 0.08;
    const s = 0.5 + ((i * 13) % 10) * 0.14;
    dummy.position.set(Math.cos(a) * dist, -1.03, Math.sin(a) * dist);
    dummy.rotation.set(i * 0.4, i * 1.1, i * 0.7);
    dummy.scale.set(s, s * 0.65, s * 1.1);
    dummy.updateMatrix();
    stoneMesh.setMatrixAt(i, dummy.matrix);
  }
  stoneMesh.computeBoundingSphere();
  arenaProps.add(stoneMesh);

  // 7. Atmospheric Floating Embers & Dust Motes (Custom Shader Points)
  const emberCount = 160;
  const emberPos = new Float32Array(emberCount * 3);
  const emberSpeed = new Float32Array(emberCount);
  const emberPhase = new Float32Array(emberCount);
  for (let i = 0; i < emberCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const rad = 3.2 + Math.random() * 11;
    emberPos[i * 3] = Math.cos(angle) * rad;
    emberPos[i * 3 + 1] = -0.6 + Math.random() * 6.5;
    emberPos[i * 3 + 2] = Math.sin(angle) * rad;
    emberSpeed[i] = 0.25 + Math.random() * 0.55;
    emberPhase[i] = Math.random() * Math.PI * 2;
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute("position", new THREE.BufferAttribute(emberPos, 3));
  emberGeo.setAttribute("aSpeed", new THREE.BufferAttribute(emberSpeed, 1));
  emberGeo.setAttribute("aPhase", new THREE.BufferAttribute(emberPhase, 1));
  const emberUniforms = { uTime: { value: 0 } };
  const emberMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: emberUniforms.uTime,
      uMap: { value: textures.emberTex },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aSpeed;
      attribute float aPhase;
      uniform float uTime;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        float t = uTime * aSpeed + aPhase;
        p.y = mod(p.y + t * 0.55 + 0.6, 7.0) - 0.6;
        p.x += sin(t * 1.1) * 0.35;
        p.z += cos(t * 0.9) * 0.35;
        vAlpha = smoothstep(-0.6, 0.4, p.y) * smoothstep(6.4, 3.8, p.y);
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(24.0 / -mvPos.z, 2.0, 9.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying float vAlpha;
      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        gl_FragColor = vec4(tex.rgb, tex.a * vAlpha * 0.78);
      }
    `,
  });
  const emberPoints = new THREE.Points(emberGeo, emberMat);
  emberPoints.frustumCulled = false;
  group.add(emberPoints);
  disposables.push(emberGeo, emberMat);

  const setHighlightSquares = (
    selected: Square | null,
    targets: Square[],
    captureSet: Set<Square>,
    lastMove: { from: Square; to: Square } | null,
    checkSquare: Square | null
  ) => {
    tileHighlights.forEach((mesh) => {
      mesh.visible = false;
    });

    if (selected) {
      const { x, z } = squareToWorld(selected);
      selectRing.position.set(x, 0.016, z);
      selectRing.visible = true;
    } else {
      selectRing.visible = false;
    }

    targets.forEach((sq) => {
      const mesh = tileHighlights.get(sq);
      if (!mesh) return;
      mesh.material = captureSet.has(sq) ? captureRingMat : moveRingMat;
      mesh.visible = true;
    });

    if (lastMove) {
      const fromW = squareToWorld(lastMove.from);
      const toW = squareToWorld(lastMove.to);
      lastMoveFrom.position.set(fromW.x, 0.011, fromW.z);
      lastMoveTo.position.set(toW.x, 0.011, toW.z);
      lastMoveFrom.visible = true;
      lastMoveTo.visible = true;
    } else {
      lastMoveFrom.visible = false;
      lastMoveTo.visible = false;
    }

    if (checkSquare) {
      const cw = squareToWorld(checkSquare);
      checkRing.position.set(cw.x, 0.018, cw.z);
      checkRing.visible = true;
    } else {
      checkRing.visible = false;
    }
  };

  const setQuality = (quality: "low" | "medium" | "high") => {
    emberPoints.visible = quality !== "low";
    arenaProps.visible = quality !== "low";
    brazierLights.forEach((l) => {
      l.intensity = quality === "low" ? 0 : quality === "medium" ? 6.0 : 8.5;
    });
  };

  const update = (elapsed: number) => {
    emberUniforms.uTime.value = elapsed;
    bannerMaterials.forEach((m) => {
      m.uniforms.uTime.value = elapsed;
    });
    sigilMaterials.forEach((m) => {
      m.uniforms.uTime.value = elapsed;
    });
    flameMeshes.forEach((f, idx) => {
      const s = 0.88 + 0.16 * Math.sin(elapsed * 9.0 + idx * 1.9);
      f.scale.set(0.95 + 0.08 * Math.cos(elapsed * 11 + idx), s, 0.95);
    });
    brazierLights.forEach((l, idx) => {
      if (l.intensity > 0.1) {
        const base = l.intensity > 7 ? 8.5 : 6.0;
        l.intensity = base + Math.sin(elapsed * 7.5 + idx * 2.1) * 1.4;
      }
    });
  };

  return {
    group,
    squareHitboxes,
    tileHighlights,
    selectRing,
    checkRing,
    lastMoveFrom,
    lastMoveTo,
    bannerMaterials,
    sigilMaterials,
    brazierLights,
    emberPoints,
    emberUniforms,
    setHighlightSquares,
    setQuality,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
