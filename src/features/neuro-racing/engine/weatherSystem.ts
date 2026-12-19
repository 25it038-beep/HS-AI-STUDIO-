import * as THREE from "three";
import type { GraphicsQuality, TimeOfDay, WeatherType } from "../types";
import type { RacingTexturePack } from "./textures";

export interface WeatherLightingController {
  skyDome: THREE.Mesh;
  rainPoints: THREE.Points;
  smokePool: THREE.Points;
  spawnSmoke: (x: number, y: number, z: number, colorHex?: number, sizeScale?: number) => void;
  apply: (
    scene: THREE.Scene,
    keyLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
    weather: WeatherType,
    time: TimeOfDay,
    quality: GraphicsQuality
  ) => { headlightsOn: boolean };
  update: (
    dt: number,
    camPos: THREE.Vector3,
    weather: WeatherType
  ) => void;
  dispose: () => void;
}

const TIME_PALETTES: Record<
  TimeOfDay,
  {
    top: string;
    horizon: string;
    fog: string;
    sunColor: number;
    sunInt: number;
    sunPos: [number, number, number];
    hemiSky: number;
    hemiGround: number;
    hemiInt: number;
    headlights: boolean;
  }
> = {
  sunrise: {
    top: "#1e3a5f",
    horizon: "#f2a365",
    fog: "#c68b67",
    sunColor: 0xffc88a,
    sunInt: 2.0,
    sunPos: [140, 62, -120],
    hemiSky: 0xffd1aa,
    hemiGround: 0x3b2c25,
    hemiInt: 0.9,
    headlights: true,
  },
  day: {
    top: "#1f6fb2",
    horizon: "#cfe4f7",
    fog: "#b9d2e8",
    sunColor: 0xfff5e0,
    sunInt: 2.4,
    sunPos: [120, 180, 90],
    hemiSky: 0xdbeafe,
    hemiGround: 0x4b443b,
    hemiInt: 1.05,
    headlights: false,
  },
  sunset: {
    top: "#1d1e42",
    horizon: "#ea580c",
    fog: "#7a3b3b",
    sunColor: 0xff8e53,
    sunInt: 2.1,
    sunPos: [-150, 48, 120],
    hemiSky: 0xfb923c,
    hemiGround: 0x2a1f2d,
    hemiInt: 0.85,
    headlights: true,
  },
  night: {
    top: "#05070e",
    horizon: "#11182c",
    fog: "#0b1020",
    sunColor: 0x8bb8ff,
    sunInt: 0.95,
    sunPos: [-90, 140, -110],
    hemiSky: 0x3b4d7a,
    hemiGround: 0x11131a,
    hemiInt: 0.72,
    headlights: true,
  },
};

export function createWeatherLightingController(
  textures: RacingTexturePack
): WeatherLightingController {
  // Sky gradient dome shader
  const skyUniforms = {
    uTop: { value: new THREE.Color("#05070e") },
    uHorizon: { value: new THREE.Color("#11182c") },
  };
  const skyGeo = new THREE.SphereGeometry(920, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTop;
      uniform vec3 uHorizon;
      varying vec3 vWorld;
      void main() {
        float h = clamp(vWorld.y, 0.0, 1.0);
        vec3 col = mix(uHorizon, uTop, pow(h, 0.55));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);

  // Rain streaks particle pool
  const rainCount = 900;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 95;
    rainPos[i * 3 + 1] = Math.random() * 48;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 95;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0xcfe8ff,
    size: 0.35,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.visible = false;
  rainPoints.frustumCulled = false;

  // Drift tire smoke / desert dust particle pool
  const smokeMax = 140;
  const smokePos = new Float32Array(smokeMax * 3);
  const smokeCol = new Float32Array(smokeMax * 3);
  const smokeVel: [number, number, number][] = [];
  const smokeLife = new Float32Array(smokeMax);
  for (let i = 0; i < smokeMax; i++) {
    smokePos[i * 3 + 1] = -999;
    smokeVel.push([0, 0, 0]);
    smokeLife[i] = 0;
    smokeCol[i * 3] = 0.85;
    smokeCol[i * 3 + 1] = 0.87;
    smokeCol[i * 3 + 2] = 0.9;
  }
  const smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute("position", new THREE.BufferAttribute(smokePos, 3));
  smokeGeo.setAttribute("color", new THREE.BufferAttribute(smokeCol, 3));
  const smokeMat = new THREE.PointsMaterial({
    map: textures.smokeTex,
    size: 2.3,
    transparent: true,
    opacity: 0.55,
    vertexColors: true,
    depthWrite: false,
  });
  const smokePool = new THREE.Points(smokeGeo, smokeMat);
  smokePool.frustumCulled = false;
  let smokeCursor = 0;

  const spawnSmoke = (x: number, y: number, z: number, colorHex = 0xdbe2ea) => {
    const i = smokeCursor;
    smokeCursor = (smokeCursor + 1) % smokeMax;
    smokePos[i * 3] = x + (Math.random() - 0.5) * 0.4;
    smokePos[i * 3 + 1] = y + 0.15;
    smokePos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.4;
    smokeVel[i] = [
      (Math.random() - 0.5) * 1.4,
      1.2 + Math.random() * 1.1,
      (Math.random() - 0.5) * 1.4,
    ];
    smokeLife[i] = 0.85;
    const c = new THREE.Color(colorHex);
    smokeCol[i * 3] = c.r;
    smokeCol[i * 3 + 1] = c.g;
    smokeCol[i * 3 + 2] = c.b;
    smokeGeo.attributes.color.needsUpdate = true;
    smokeGeo.attributes.position.needsUpdate = true;
  };

  const apply = (
    scene: THREE.Scene,
    keyLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight,
    weather: WeatherType,
    time: TimeOfDay,
    quality: GraphicsQuality
  ) => {
    const p = TIME_PALETTES[time];
    skyUniforms.uTop.value.set(p.top);
    skyUniforms.uHorizon.value.set(p.horizon);

    const fogColor = new THREE.Color(
      weather === "fog" ? "#7a8594" : weather === "heavy_rain" ? "#1e2736" : p.fog
    );
    scene.background = fogColor;
    const fogDensity =
      weather === "fog"
        ? 0.0085
        : weather === "heavy_rain"
        ? 0.0058
        : weather === "rain"
        ? 0.0038
        : time === "night"
        ? 0.003
        : 0.002;
    scene.fog = new THREE.FogExp2(fogColor.getHex(), fogDensity);

    keyLight.color.setHex(p.sunColor);
    keyLight.intensity =
      weather === "heavy_rain" ? p.sunInt * 0.58 : weather === "fog" ? p.sunInt * 0.65 : p.sunInt;
    keyLight.position.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]);

    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiInt;

    const rainVisible = weather === "rain" || weather === "heavy_rain";
    rainPoints.visible = rainVisible;
    if (rainVisible) {
      rainGeo.setDrawRange(
        0,
        quality === "low" ? 300 : weather === "heavy_rain" ? rainCount : 550
      );
      rainMat.opacity = weather === "heavy_rain" ? 0.78 : 0.52;
    }

    return {
      headlightsOn: p.headlights || weather === "rain" || weather === "heavy_rain" || weather === "fog",
    };
  };

  const update = (dt: number, camPos: THREE.Vector3, weather: WeatherType) => {
    skyDome.position.set(camPos.x, 0, camPos.z);

    if (rainPoints.visible) {
      const fallSpeed = weather === "heavy_rain" ? 68 : 48;
      const arr = rainGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < rainCount; i++) {
        let y = arr[i * 3 + 1] - fallSpeed * dt;
        if (y < -2) {
          y = 44;
          arr[i * 3] = camPos.x + (Math.random() - 0.5) * 90;
          arr[i * 3 + 2] = camPos.z + (Math.random() - 0.5) * 90;
        }
        arr[i * 3 + 1] = y;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    let smokeChanged = false;
    for (let i = 0; i < smokeMax; i++) {
      if (smokeLife[i] > 0) {
        smokeLife[i] -= dt;
        if (smokeLife[i] <= 0) {
          smokePos[i * 3 + 1] = -999;
        } else {
          smokePos[i * 3] += smokeVel[i][0] * dt;
          smokePos[i * 3 + 1] += smokeVel[i][1] * dt;
          smokePos[i * 3 + 2] += smokeVel[i][2] * dt;
        }
        smokeChanged = true;
      }
    }
    if (smokeChanged) {
      smokeGeo.attributes.position.needsUpdate = true;
    }
  };

  return {
    skyDome,
    rainPoints,
    smokePool,
    spawnSmoke,
    apply,
    update,
    dispose: () => {
      skyGeo.dispose();
      skyMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
      smokeGeo.dispose();
      smokeMat.dispose();
    },
  };
}
