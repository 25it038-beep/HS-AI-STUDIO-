import * as THREE from "three";

export interface RacingTexturePack {
  asphaltMap: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  wetAsphaltRoughness: THREE.CanvasTexture;
  sandMap: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  gravelMap: THREE.CanvasTexture;
  cityGroundMap: THREE.CanvasTexture;
  buildingFacadeMap: THREE.CanvasTexture;
  buildingEmissiveMap: THREE.CanvasTexture;
  carbonMap: THREE.CanvasTexture;
  startBannerMap: THREE.CanvasTexture;
  garageFloorMap: THREE.CanvasTexture;
  garageFloorRoughness: THREE.CanvasTexture;
  contactShadowTex: THREE.CanvasTexture;
  smokeTex: THREE.CanvasTexture;
  dashboardTex: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  return [c, ctx];
}

function finishTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  aniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, aniso);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export function createRacingTexturePack(maxAniso: number): RacingTexturePack {
  const created: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    created.push(t);
    return t;
  };

  // 1. Asphalt Albedo (road U = width 0..1, V = length repeating)
  const [ac, actx] = makeCanvas(512, 512);
  actx.fillStyle = "#26282e";
  actx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 30 + Math.floor(Math.random() * 28);
    actx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    actx.fillRect(x, y, 2, 2);
  }
  // Darker racing groove rubber tracks
  const groove = actx.createLinearGradient(0, 0, 512, 0);
  groove.addColorStop(0.0, "rgba(0,0,0,0)");
  groove.addColorStop(0.24, "rgba(8,8,10,0.34)");
  groove.addColorStop(0.35, "rgba(0,0,0,0)");
  groove.addColorStop(0.65, "rgba(0,0,0,0)");
  groove.addColorStop(0.76, "rgba(8,8,10,0.34)");
  groove.addColorStop(1.0, "rgba(0,0,0,0)");
  actx.fillStyle = groove;
  actx.fillRect(0, 0, 512, 512);
  // Crisp outer solid white edge lines
  actx.fillStyle = "#e8eaee";
  actx.fillRect(18, 0, 10, 512);
  actx.fillRect(484, 0, 10, 512);
  // Center dashed line
  actx.fillStyle = "#f2c14e";
  for (let y = 16; y < 512; y += 96) {
    actx.fillRect(252, y, 8, 52);
  }
  const asphaltMap = track(finishTex(ac, true, maxAniso, 1, 1));
  asphaltMap.wrapS = THREE.ClampToEdgeWrapping;
  asphaltMap.wrapT = THREE.RepeatWrapping;

  // 2. Asphalt Roughness (dry) & Wet Roughness (with mirror puddles)
  const [arc, arctx] = makeCanvas(512, 512);
  arctx.fillStyle = "#c8c8c8";
  arctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const v = 165 + Math.floor(Math.random() * 65);
    arctx.fillStyle = `rgb(${v},${v},${v})`;
    arctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
  }
  const asphaltRoughness = track(finishTex(arc, false, maxAniso));
  asphaltRoughness.wrapS = THREE.ClampToEdgeWrapping;
  asphaltRoughness.wrapT = THREE.RepeatWrapping;

  const [wrc, wrctx] = makeCanvas(512, 512);
  wrctx.fillStyle = "#626262";
  wrctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 28; i++) {
    const gx = Math.random() * 512;
    const gy = Math.random() * 512;
    const r = 35 + Math.random() * 75;
    const g = wrctx.createRadialGradient(gx, gy, 4, gx, gy, r);
    g.addColorStop(0, "rgba(18,18,18,0.95)");
    g.addColorStop(1, "rgba(98,98,98,0)");
    wrctx.fillStyle = g;
    wrctx.beginPath();
    wrctx.arc(gx, gy, r, 0, Math.PI * 2);
    wrctx.fill();
  }
  const wetAsphaltRoughness = track(finishTex(wrc, false, maxAniso));
  wetAsphaltRoughness.wrapS = THREE.ClampToEdgeWrapping;
  wetAsphaltRoughness.wrapT = THREE.RepeatWrapping;

  // 3. Asphalt Bump
  const [abc, abctx] = makeCanvas(256, 256);
  abctx.fillStyle = "#808080";
  abctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const v = 90 + Math.floor(Math.random() * 75);
    abctx.fillStyle = `rgb(${v},${v},${v})`;
    abctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphaltBump = track(finishTex(abc, false, maxAniso));
  asphaltBump.wrapS = THREE.RepeatWrapping;
  asphaltBump.wrapT = THREE.RepeatWrapping;

  // 4. Terrain Textures (Sand, Grass, Gravel, City Concrete)
  const makeTerrain = (base: string, d1: string, d2: string, repeat: number) => {
    const [tc, tctx] = makeCanvas(256, 256);
    tctx.fillStyle = base;
    tctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) {
      tctx.fillStyle = i % 2 === 0 ? d1 : d2;
      tctx.fillRect(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 3, 2 + Math.random() * 2);
    }
    return track(finishTex(tc, true, maxAniso, repeat, repeat));
  };
  const sandMap = makeTerrain("#c69e68", "rgba(170,126,72,0.38)", "rgba(222,190,136,0.35)", 48);
  const grassMap = makeTerrain("#344e2b", "rgba(38,62,31,0.45)", "rgba(74,104,50,0.35)", 52);
  const gravelMap = makeTerrain("#52514e", "rgba(62,60,57,0.45)", "rgba(104,102,96,0.35)", 44);
  const cityGroundMap = makeTerrain("#1b1f29", "rgba(18,22,30,0.5)", "rgba(42,48,62,0.38)", 44);

  // 5. Skyscraper Lit Window Facade (Albedo + Emissive)
  const [bc, bctx] = makeCanvas(256, 512);
  const [bec, bectx] = makeCanvas(256, 512);
  bctx.fillStyle = "#111520";
  bctx.fillRect(0, 0, 256, 512);
  bectx.fillStyle = "#000000";
  bectx.fillRect(0, 0, 256, 512);
  const neonPalette = ["#22d3ee", "#f59e0b", "#60a5fa", "#f8fafc", "#a855f7"];
  for (let y = 10; y < 504; y += 16) {
    for (let x = 8; x < 248; x += 18) {
      const lit = Math.random() < 0.42;
      if (lit) {
        const col = neonPalette[Math.floor(Math.random() * neonPalette.length)];
        const alpha = 0.45 + Math.random() * 0.55;
        bctx.fillStyle = col;
        bctx.globalAlpha = alpha * 0.85;
        bctx.fillRect(x, y, 12, 9);
        bectx.fillStyle = col;
        bectx.globalAlpha = alpha;
        bectx.fillRect(x, y, 12, 9);
      } else {
        bctx.globalAlpha = 1;
        bctx.fillStyle = "#1c2333";
        bctx.fillRect(x, y, 12, 9);
      }
    }
  }
  bctx.globalAlpha = 1;
  bectx.globalAlpha = 1;
  const buildingFacadeMap = track(finishTex(bc, true, maxAniso, 1, 2));
  const buildingEmissiveMap = track(finishTex(bec, true, maxAniso, 1, 2));

  // 6. Carbon Fiber Weave
  const [cc, cctx] = makeCanvas(64, 64);
  cctx.fillStyle = "#14161a";
  cctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      cctx.fillStyle = alt ? "#262b33" : "#111318";
      cctx.fillRect(x, y, 8, 4);
      cctx.fillStyle = alt ? "#12151a" : "#22272f";
      cctx.fillRect(x, y + 4, 8, 4);
    }
  }
  const carbonMap = track(finishTex(cc, true, maxAniso, 8, 8));

  // 7. Start/Finish Gantry Banner
  const [sc, sctx] = makeCanvas(1024, 192);
  sctx.fillStyle = "#0a0d14";
  sctx.fillRect(0, 0, 1024, 192);
  // Subtle checkered flanks
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 5; col++) {
      sctx.fillStyle = (row + col) % 2 === 0 ? "#f8fafc" : "#111622";
      sctx.fillRect(col * 28, row * 32, 28, 32);
      sctx.fillRect(1024 - (col + 1) * 28, row * 32, 28, 32);
    }
  }
  sctx.fillStyle = "#06b6d4";
  sctx.fillRect(140, 14, 744, 6);
  sctx.fillRect(140, 172, 744, 6);
  sctx.fillStyle = "#f8fafc";
  sctx.font = "bold 76px system-ui, sans-serif";
  sctx.textAlign = "center";
  sctx.textBaseline = "middle";
  sctx.fillText("NEURO RACING", 512, 84);
  sctx.fillStyle = "#f59e0b";
  sctx.font = "600 26px system-ui, sans-serif";
  sctx.fillText("HS AI SOLUTIONS  •  BEYOND THE LIMIT", 512, 138);
  const startBannerMap = track(finishTex(sc, true, maxAniso));

  // 8. Garage Polished Concrete Floor
  const [gfc, gfctx] = makeCanvas(512, 512);
  gfctx.fillStyle = "#191c22";
  gfctx.fillRect(0, 0, 512, 512);
  gfctx.strokeStyle = "rgba(255,255,255,0.06)";
  gfctx.lineWidth = 3;
  gfctx.strokeRect(2, 2, 508, 508);
  gfctx.strokeStyle = "rgba(6,182,212,0.12)";
  gfctx.lineWidth = 1;
  gfctx.beginPath();
  gfctx.moveTo(256, 0);
  gfctx.lineTo(256, 512);
  gfctx.moveTo(0, 256);
  gfctx.lineTo(512, 256);
  gfctx.stroke();
  for (let i = 0; i < 4200; i++) {
    const v = 22 + Math.floor(Math.random() * 18);
    gfctx.fillStyle = `rgba(${v},${v + 2},${v + 6},0.45)`;
    gfctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
  }
  const garageFloorMap = track(finishTex(gfc, true, maxAniso, 8, 8));

  const [grc, grctx] = makeCanvas(256, 256);
  grctx.fillStyle = "#484848";
  grctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2000; i++) {
    const v = 30 + Math.floor(Math.random() * 68);
    grctx.fillStyle = `rgb(${v},${v},${v})`;
    grctx.fillRect(Math.random() * 256, Math.random() * 256, 6, 6);
  }
  const garageFloorRoughness = track(finishTex(grc, false, maxAniso, 8, 8));

  // 9. Contact Shadow
  const [shc, shctx] = makeCanvas(256, 256);
  const shg = shctx.createRadialGradient(128, 128, 22, 128, 128, 122);
  shg.addColorStop(0, "rgba(0,0,0,0.88)");
  shg.addColorStop(0.55, "rgba(0,0,0,0.42)");
  shg.addColorStop(1, "rgba(0,0,0,0)");
  shctx.fillStyle = shg;
  shctx.fillRect(0, 0, 256, 256);
  const contactShadowTex = track(finishTex(shc, false, 1));

  // 10. Smoke / Dust Sprite
  const [smc, smctx] = makeCanvas(128, 128);
  const smg = smctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  smg.addColorStop(0, "rgba(255,255,255,0.75)");
  smg.addColorStop(0.55, "rgba(235,240,248,0.28)");
  smg.addColorStop(1, "rgba(255,255,255,0)");
  smctx.fillStyle = smg;
  smctx.fillRect(0, 0, 128, 128);
  const smokeTex = track(finishTex(smc, true, 1));

  // 11. Cockpit Digital Dashboard Texture
  const [dbc, dbctx] = makeCanvas(512, 160);
  dbctx.fillStyle = "#060910";
  dbctx.fillRect(0, 0, 512, 160);
  dbctx.strokeStyle = "#06b6d4";
  dbctx.lineWidth = 4;
  dbctx.strokeRect(6, 6, 500, 148);
  // RPM bar segments
  for (let i = 0; i < 16; i++) {
    dbctx.fillStyle = i < 10 ? "#06b6d4" : i < 13 ? "#f59e0b" : "#ef4444";
    dbctx.fillRect(28 + i * 28, 28, 20, 26);
  }
  dbctx.fillStyle = "#e2e8f0";
  dbctx.font = "bold 46px monospace";
  dbctx.textAlign = "center";
  dbctx.fillText("NEURO TELEMETRY", 256, 108);
  dbctx.fillStyle = "#06b6d4";
  dbctx.font = "600 18px monospace";
  dbctx.fillText("ABS  •  TCS  •  AERO ACTIVE", 256, 138);
  const dashboardTex = track(finishTex(dbc, true, maxAniso));

  return {
    asphaltMap,
    asphaltRoughness,
    asphaltBump,
    wetAsphaltRoughness,
    sandMap,
    grassMap,
    gravelMap,
    cityGroundMap,
    buildingFacadeMap,
    buildingEmissiveMap,
    carbonMap,
    startBannerMap,
    garageFloorMap,
    garageFloorRoughness,
    contactShadowTex,
    smokeTex,
    dashboardTex,
    dispose: () => {
      for (const t of created) t.dispose();
    },
  };
}
