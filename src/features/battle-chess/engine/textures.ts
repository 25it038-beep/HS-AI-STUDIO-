import * as THREE from "three";

export interface ProceduralTexturePack {
  ivoryMarbleAlbedo: THREE.CanvasTexture;
  obsidianMarbleAlbedo: THREE.CanvasTexture;
  marbleRoughness: THREE.CanvasTexture;
  walnutWoodAlbedo: THREE.CanvasTexture;
  walnutWoodRoughness: THREE.CanvasTexture;
  stoneFloorAlbedo: THREE.CanvasTexture;
  stoneFloorBump: THREE.CanvasTexture;
  bannerWhiteTex: THREE.CanvasTexture;
  bannerBlackTex: THREE.CanvasTexture;
  contactShadowTex: THREE.CanvasTexture;
  emberTex: THREE.CanvasTexture;
  coordinateTex: (label: string) => THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createMarbleTexture(
  baseHex: string,
  veinHex: string,
  fleckHex: string,
  seed: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rand = seededRand(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Layered soft mineral blotches
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 40 + rand() * 140;
    const grad = ctx.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(0, fleckHex);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Organic flowing marble veins
  ctx.strokeStyle = veinHex;
  ctx.lineCap = "round";
  for (let v = 0; v < 14; v++) {
    let x = rand() * size;
    let y = rand() * size;
    const angleBase = rand() * Math.PI * 2;
    ctx.lineWidth = 0.6 + rand() * 2.2;
    ctx.globalAlpha = 0.16 + rand() * 0.28;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const steps = 18 + Math.floor(rand() * 20);
    for (let s = 0; s < steps; s++) {
      const a = angleBase + Math.sin(s * 0.45 + v) * 0.9 + (rand() - 0.5) * 0.4;
      x += Math.cos(a) * 18;
      y += Math.sin(a) * 18;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Fine mineral grain
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.05)";
    ctx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createMarbleRoughness(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rand = seededRand(909);

  ctx.fillStyle = "rgb(72,72,72)";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 16 + rand() * 56;
    const val = Math.floor(38 + rand() * 68);
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, `rgba(${val},${val},${val},0.45)`);
    grad.addColorStop(1, "rgba(72,72,72,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createWalnutWoodTextures(): {
  albedo: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;
  const aCanvas = document.createElement("canvas");
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext("2d")!;

  const rCanvas = document.createElement("canvas");
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext("2d")!;

  aCtx.fillStyle = "#3a2216";
  aCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = "rgb(145,145,145)";
  rCtx.fillRect(0, 0, size, size);

  const rand = seededRand(441);
  for (let y = 0; y < size; y += 2) {
    const wave = Math.sin(y * 0.045) * 14 + Math.cos(y * 0.14) * 5;
    const shade = 0.5 + 0.5 * Math.sin((y + wave) * 0.09);
    const r = Math.floor(42 + shade * 42 + rand() * 10);
    const g = Math.floor(24 + shade * 24 + rand() * 6);
    const b = Math.floor(14 + shade * 12 + rand() * 4);
    aCtx.fillStyle = `rgb(${r},${g},${b})`;
    aCtx.fillRect(0, y, size, 2);

    const rv = Math.floor(110 + shade * 55 + rand() * 16);
    rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
    rCtx.fillRect(0, y, size, 2);
  }

  // Subtle dark wood pores
  aCtx.strokeStyle = "rgba(18,8,4,0.35)";
  for (let i = 0; i < 80; i++) {
    const y = rand() * size;
    const x = rand() * size;
    aCtx.lineWidth = 1;
    aCtx.beginPath();
    aCtx.moveTo(x, y);
    aCtx.lineTo(x + 28 + rand() * 80, y + (rand() - 0.5) * 4);
    aCtx.stroke();
  }

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;

  const roughness = new THREE.CanvasTexture(rCanvas);
  roughness.colorSpace = THREE.NoColorSpace;
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.RepeatWrapping;

  return { albedo, roughness };
}

function createStoneFloorTextures(): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const aCanvas = document.createElement("canvas");
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext("2d")!;

  const bCanvas = document.createElement("canvas");
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext("2d")!;

  aCtx.fillStyle = "#191c24";
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "rgb(80,80,80)";
  bCtx.fillRect(0, 0, size, size);

  const rand = seededRand(777);
  const rows = 4;
  const cols = 4;
  const tileH = size / rows;
  const tileW = size / cols;

  for (let r = 0; r < rows; r++) {
    const offsetX = r % 2 === 0 ? 0 : tileW / 2;
    for (let c = -1; c <= cols; c++) {
      const x = c * tileW + offsetX;
      const y = r * tileH;
      const v = Math.floor(28 + rand() * 20);
      aCtx.fillStyle = `rgb(${v},${v + 2},${v + 7})`;
      aCtx.fillRect(x + 3, y + 3, tileW - 6, tileH - 6);

      const bv = Math.floor(155 + rand() * 45);
      bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bCtx.fillRect(x + 3, y + 3, tileW - 6, tileH - 6);
    }
  }

  // Grit & weathering
  for (let i = 0; i < 3200; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const dark = rand() > 0.45;
    aCtx.fillStyle = dark ? "rgba(0,0,0,0.22)" : "rgba(180,190,210,0.06)";
    aCtx.fillRect(gx, gy, 2, 2);
    bCtx.fillStyle = dark ? "rgba(60,60,60,0.35)" : "rgba(220,220,220,0.25)";
    bCtx.fillRect(gx, gy, 2, 2);
  }

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(9, 9);

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.colorSpace = THREE.NoColorSpace;
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(9, 9);

  return { albedo, bump };
}

function createBannerTexture(isWhite: boolean): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (isWhite) {
    grad.addColorStop(0, "#1c3252");
    grad.addColorStop(0.55, "#112138");
    grad.addColorStop(1, "#0b1525");
  } else {
    grad.addColorStop(0, "#4c141d");
    grad.addColorStop(0.55, "#2d0b11");
    grad.addColorStop(1, "#18060a");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Ornamental metallic border
  ctx.strokeStyle = isWhite ? "#d6b267" : "#c78962";
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, w - 52, h - 52);

  // Heraldic crest emblem
  ctx.save();
  ctx.translate(w / 2, h * 0.44);
  ctx.fillStyle = isWhite ? "#e8cb84" : "#d89b72";
  ctx.beginPath();
  ctx.moveTo(0, -68);
  ctx.lineTo(44, -20);
  ctx.lineTo(0, 74);
  ctx.lineTo(-44, -20);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = isWhite ? "#13243b" : "#2e0b12";
  ctx.beginPath();
  ctx.moveTo(0, -44);
  ctx.lineTo(24, -14);
  ctx.lineTo(0, 44);
  ctx.lineTo(-24, -14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = isWhite ? "#f4e1a8" : "#f08a64";
  ctx.font = "bold 28px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(isWhite ? "HS" : "SR", 0, -4);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(0,0,0,0.68)");
  grad.addColorStop(0.55, "rgba(0,0,0,0.28)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEmberTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,250,220,1)");
  grad.addColorStop(0.3, "rgba(255,168,68,0.9)");
  grad.addColorStop(0.7, "rgba(255,90,20,0.25)");
  grad.addColorStop(1, "rgba(255,60,0,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createProceduralTexturePack(
  maxAnisotropy: number
): ProceduralTexturePack {
  const ivoryMarbleAlbedo = createMarbleTexture(
    "#dcd4c4",
    "#8e8372",
    "rgba(255,252,245,0.22)",
    101
  );
  const obsidianMarbleAlbedo = createMarbleTexture(
    "#202530",
    "#4b5568",
    "rgba(12,15,22,0.45)",
    202
  );
  const marbleRoughness = createMarbleRoughness();
  const walnut = createWalnutWoodTextures();
  const stone = createStoneFloorTextures();
  const bannerWhiteTex = createBannerTexture(true);
  const bannerBlackTex = createBannerTexture(false);
  const contactShadowTex = createContactShadowTexture();
  const emberTex = createEmberTexture();

  const coordCache = new Map<string, THREE.CanvasTexture>();
  const allAniso = [
    ivoryMarbleAlbedo,
    obsidianMarbleAlbedo,
    marbleRoughness,
    walnut.albedo,
    walnut.roughness,
    stone.albedo,
    stone.bump,
    bannerWhiteTex,
    bannerBlackTex,
  ];
  for (const t of allAniso) {
    t.anisotropy = maxAnisotropy;
  }

  const coordinateTex = (label: string) => {
    const existing = coordCache.get(label);
    if (existing) return existing;
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, 64, 64);
    ctx.fillStyle = "#d9bc7a";
    ctx.font = "600 32px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 32, 34);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    coordCache.set(label, tex);
    return tex;
  };

  return {
    ivoryMarbleAlbedo,
    obsidianMarbleAlbedo,
    marbleRoughness,
    walnutWoodAlbedo: walnut.albedo,
    walnutWoodRoughness: walnut.roughness,
    stoneFloorAlbedo: stone.albedo,
    stoneFloorBump: stone.bump,
    bannerWhiteTex,
    bannerBlackTex,
    contactShadowTex,
    emberTex,
    coordinateTex,
    dispose: () => {
      for (const t of allAniso) t.dispose();
      contactShadowTex.dispose();
      emberTex.dispose();
      coordCache.forEach((t) => t.dispose());
      coordCache.clear();
    },
  };
}
