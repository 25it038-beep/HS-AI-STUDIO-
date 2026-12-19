import * as THREE from "three";
import type { ProceduralTexturePack } from "./textures";

export interface FactionMaterials {
  armor: THREE.MeshPhysicalMaterial;
  armorDark: THREE.MeshStandardMaterial;
  trim: THREE.MeshPhysicalMaterial;
  cloth: THREE.MeshStandardMaterial;
  skin: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  steelBlade: THREE.MeshPhysicalMaterial;
  horseCoat: THREE.MeshStandardMaterial;
  plinth: THREE.MeshStandardMaterial;
  plinthTrim: THREE.MeshPhysicalMaterial;
  magicOrb: THREE.ShaderMaterial;
  visorGlow: THREE.MeshBasicMaterial;
}

export interface BattleMaterialLibrary {
  white: FactionMaterials;
  black: FactionMaterials;
  squareLight: THREE.MeshPhysicalMaterial;
  squareDark: THREE.MeshPhysicalMaterial;
  boardWood: THREE.MeshStandardMaterial;
  boardGoldTrim: THREE.MeshPhysicalMaterial;
  arenaStone: THREE.MeshStandardMaterial;
  ruinStone: THREE.MeshStandardMaterial;
  iron: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function createMagicOrbShader(coreHex: string, rimHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uCore: { value: new THREE.Color(coreHex) },
      uRim: { value: new THREE.Color(rimHex) },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uCore;
      uniform vec3 uRim;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float fresnel = pow(1.0 - max(dot(vNormal, vViewDir), 0.0), 2.2);
        float pulse = 0.8 + 0.2 * sin(uTime * 3.8);
        vec3 col = mix(uCore, uRim, fresnel) * (1.25 * pulse);
        gl_FragColor = vec4(col, 0.96);
      }
    `,
  });
}

export function createBannerShaderMaterial(
  texture: THREE.CanvasTexture
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMap: { value: texture },
    },
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float pinned = clamp(1.0 - uv.y, 0.0, 1.0);
        float wave = sin(p.y * 2.4 + uTime * 2.6 + p.x * 1.4) * 0.14 * pinned;
        wave += cos(p.y * 4.5 - uTime * 3.4) * 0.045 * pinned * pinned;
        p.z += wave;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying vec2 vUv;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        float foldShade = 0.86 + 0.14 * sin(vUv.y * 12.0);
        gl_FragColor = vec4(tex.rgb * foldShade, 1.0);
      }
    `,
  });
}

export function createTileSigilMaterial(
  colorHex: string,
  intensity = 1.0
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c);
        float dotCenter = smoothstep(0.16, 0.12, r) * 0.65;
        float ring = smoothstep(0.43, 0.39, r) * smoothstep(0.29, 0.33, r);
        float outer = smoothstep(0.49, 0.46, r) * smoothstep(0.43, 0.46, r) * 0.65;
        float fill = smoothstep(0.38, 0.0, r) * 0.24;
        float pulse = 0.85 + 0.15 * sin(uTime * 3.4);
        float alpha = (ring + outer + fill + dotCenter) * pulse * uIntensity;
        if (alpha < 0.02) discard;
        gl_FragColor = vec4(uColor * (1.05 + ring * 0.35), clamp(alpha, 0.0, 0.88));
      }
    `,
  });
}

export function createShockwaveMaterial(colorHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c);
        float radius = mix(0.05, 0.48, uProgress);
        float thickness = mix(0.09, 0.025, uProgress);
        float ring = smoothstep(radius + thickness, radius, r) * smoothstep(radius - thickness, radius, r);
        float fade = (1.0 - uProgress);
        float alpha = ring * fade * fade * 1.15;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(uColor * 1.8, alpha);
      }
    `,
  });
}

export function createBattleMaterialLibrary(
  tex: ProceduralTexturePack
): BattleMaterialLibrary {
  const white: FactionMaterials = {
    armor: new THREE.MeshPhysicalMaterial({
      color: 0xe6e1d5,
      metalness: 0.72,
      roughness: 0.28,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
    }),
    armorDark: new THREE.MeshStandardMaterial({
      color: 0x7b818c,
      metalness: 0.65,
      roughness: 0.48,
    }),
    trim: new THREE.MeshPhysicalMaterial({
      color: 0xd9b15e,
      metalness: 0.94,
      roughness: 0.19,
      clearcoat: 0.3,
    }),
    cloth: new THREE.MeshStandardMaterial({
      color: 0x1e3b64,
      metalness: 0.05,
      roughness: 0.88,
      side: THREE.DoubleSide,
    }),
    skin: new THREE.MeshStandardMaterial({
      color: 0xd4aa8b,
      metalness: 0.02,
      roughness: 0.72,
    }),
    leather: new THREE.MeshStandardMaterial({
      color: 0x4b2f1c,
      metalness: 0.08,
      roughness: 0.78,
    }),
    steelBlade: new THREE.MeshPhysicalMaterial({
      color: 0xdce4ee,
      metalness: 0.96,
      roughness: 0.14,
      clearcoat: 0.6,
    }),
    horseCoat: new THREE.MeshStandardMaterial({
      color: 0xd8d2c6,
      metalness: 0.04,
      roughness: 0.66,
    }),
    plinth: new THREE.MeshStandardMaterial({
      color: 0xcfc7b8,
      metalness: 0.18,
      roughness: 0.34,
    }),
    plinthTrim: new THREE.MeshPhysicalMaterial({
      color: 0xd9b15e,
      metalness: 0.92,
      roughness: 0.2,
    }),
    magicOrb: createMagicOrbShader("#9be7ff", "#38bdf8"),
    visorGlow: new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
  };

  const black: FactionMaterials = {
    armor: new THREE.MeshPhysicalMaterial({
      color: 0x262a34,
      metalness: 0.82,
      roughness: 0.29,
      clearcoat: 0.5,
      clearcoatRoughness: 0.24,
    }),
    armorDark: new THREE.MeshStandardMaterial({
      color: 0x14171e,
      metalness: 0.62,
      roughness: 0.55,
    }),
    trim: new THREE.MeshPhysicalMaterial({
      color: 0xc27c54,
      metalness: 0.9,
      roughness: 0.24,
      clearcoat: 0.25,
    }),
    cloth: new THREE.MeshStandardMaterial({
      color: 0x6b1824,
      metalness: 0.06,
      roughness: 0.88,
      side: THREE.DoubleSide,
    }),
    skin: new THREE.MeshStandardMaterial({
      color: 0x8f7465,
      metalness: 0.05,
      roughness: 0.72,
    }),
    leather: new THREE.MeshStandardMaterial({
      color: 0x211816,
      metalness: 0.1,
      roughness: 0.8,
    }),
    steelBlade: new THREE.MeshPhysicalMaterial({
      color: 0x8d95a6,
      metalness: 0.96,
      roughness: 0.16,
      clearcoat: 0.6,
    }),
    horseCoat: new THREE.MeshStandardMaterial({
      color: 0x1b1e24,
      metalness: 0.08,
      roughness: 0.62,
    }),
    plinth: new THREE.MeshStandardMaterial({
      color: 0x1e222b,
      metalness: 0.28,
      roughness: 0.36,
    }),
    plinthTrim: new THREE.MeshPhysicalMaterial({
      color: 0xc27c54,
      metalness: 0.9,
      roughness: 0.22,
    }),
    magicOrb: createMagicOrbShader("#ffb385", "#ef4444"),
    visorGlow: new THREE.MeshBasicMaterial({ color: 0xf97316 }),
  };

  const squareLight = new THREE.MeshPhysicalMaterial({
    map: tex.ivoryMarbleAlbedo,
    roughnessMap: tex.marbleRoughness,
    metalness: 0.06,
    roughness: 0.32,
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
  });

  const squareDark = new THREE.MeshPhysicalMaterial({
    map: tex.obsidianMarbleAlbedo,
    roughnessMap: tex.marbleRoughness,
    metalness: 0.16,
    roughness: 0.28,
    clearcoat: 0.45,
    clearcoatRoughness: 0.24,
  });

  const boardWood = new THREE.MeshStandardMaterial({
    map: tex.walnutWoodAlbedo,
    roughnessMap: tex.walnutWoodRoughness,
    metalness: 0.08,
    roughness: 0.62,
  });

  const boardGoldTrim = new THREE.MeshPhysicalMaterial({
    color: 0xcda456,
    metalness: 0.94,
    roughness: 0.22,
    clearcoat: 0.3,
  });

  const arenaStone = new THREE.MeshStandardMaterial({
    map: tex.stoneFloorAlbedo,
    bumpMap: tex.stoneFloorBump,
    bumpScale: 0.04,
    metalness: 0.08,
    roughness: 0.88,
  });

  const ruinStone = new THREE.MeshStandardMaterial({
    color: 0x262a33,
    metalness: 0.05,
    roughness: 0.92,
  });

  const iron = new THREE.MeshStandardMaterial({
    color: 0x1d2027,
    metalness: 0.84,
    roughness: 0.48,
  });

  const disposeFaction = (f: FactionMaterials) => {
    f.armor.dispose();
    f.armorDark.dispose();
    f.trim.dispose();
    f.cloth.dispose();
    f.skin.dispose();
    f.leather.dispose();
    f.steelBlade.dispose();
    f.horseCoat.dispose();
    f.plinth.dispose();
    f.plinthTrim.dispose();
    f.magicOrb.dispose();
    f.visorGlow.dispose();
  };

  return {
    white,
    black,
    squareLight,
    squareDark,
    boardWood,
    boardGoldTrim,
    arenaStone,
    ruinStone,
    iron,
    dispose: () => {
      disposeFaction(white);
      disposeFaction(black);
      squareLight.dispose();
      squareDark.dispose();
      boardWood.dispose();
      boardGoldTrim.dispose();
      arenaStone.dispose();
      ruinStone.dispose();
      iron.dispose();
    },
  };
}
