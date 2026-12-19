import * as THREE from "three";
import type { SurfaceType, TrackDefinition, WeatherType } from "../types";

export interface TrackSample {
  t: number;
  point: THREE.Vector3;
  tangent: THREE.Vector3;
  right: THREE.Vector3;
  curvature: number; // signed rad/m approximation
}

export interface TrackMath {
  def: TrackDefinition;
  curve: THREE.CatmullRomCurve3;
  totalLength: number;
  samples: TrackSample[];
  sampleCount: number;
  halfWidth: number;
  barrierHalfWidth: number;
  minimapPoints: [number, number][];
  sampleAt(t: number): TrackSample;
  findClosest(x: number, z: number, hintT?: number): {
    sample: TrackSample;
    distSigned: number; // + right, - left
    distAbs: number;
    t: number;
    surface: SurfaceType;
  };
  getSurfaceForWeather(base: SurfaceType, weather: WeatherType): SurfaceType;
  getGridTransform(slotIndex: number): {
    x: number;
    y: number;
    z: number;
    heading: number;
    splineT: number;
  };
}

export function buildTrackMath(def: TrackDefinition, sampleCount = 360): TrackMath {
  const vectors = def.controlPoints.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(vectors, true, "catmullrom", 0.5);
  const totalLength = curve.getLength();
  const samples: TrackSample[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < sampleCount; i++) {
    const t = i / sampleCount;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, up).normalize();
    samples.push({ t, point, tangent, right, curvature: 0 });
  }

  // Estimate signed curvature for AI corner braking & kerbs
  for (let i = 0; i < sampleCount; i++) {
    const prev = samples[(i - 2 + sampleCount) % sampleCount];
    const next = samples[(i + 2) % sampleCount];
    const crossY = prev.tangent.x * next.tangent.z - prev.tangent.z * next.tangent.x;
    const dot = THREE.MathUtils.clamp(
      prev.tangent.x * next.tangent.x + prev.tangent.z * next.tangent.z,
      -1,
      1
    );
    const angle = Math.acos(dot);
    const segLen = (4 / sampleCount) * totalLength;
    samples[i].curvature = (crossY >= 0 ? 1 : -1) * (angle / Math.max(1, segLen));
  }

  const halfWidth = def.roadWidth / 2;
  const barrierHalfWidth = halfWidth + 6.5;

  const minimapPoints: [number, number][] = [];
  const step = Math.max(1, Math.floor(sampleCount / 90));
  for (let i = 0; i < sampleCount; i += step) {
    const p = samples[i].point;
    minimapPoints.push([p.x, p.z]);
  }

  const sampleAt = (tRaw: number): TrackSample => {
    const t = ((tRaw % 1) + 1) % 1;
    const idx = Math.floor(t * sampleCount) % sampleCount;
    return samples[idx];
  };

  const findClosest = (x: number, z: number, hintT?: number) => {
    let bestIdx = 0;
    let bestDistSq = Infinity;

    if (hintT !== undefined) {
      const centerIdx = Math.floor((((hintT % 1) + 1) % 1) * sampleCount) % sampleCount;
      const searchWindow = 28;
      for (let off = -searchWindow; off <= searchWindow; off++) {
        const idx = (centerIdx + off + sampleCount) % sampleCount;
        const p = samples[idx].point;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = idx;
        }
      }
      // Fallback to global scan if vehicle jumped far away
      if (bestDistSq > 45 * 45) {
        for (let i = 0; i < sampleCount; i++) {
          const p = samples[i].point;
          const dx = x - p.x;
          const dz = z - p.z;
          const dSq = dx * dx + dz * dz;
          if (dSq < bestDistSq) {
            bestDistSq = dSq;
            bestIdx = i;
          }
        }
      }
    } else {
      for (let i = 0; i < sampleCount; i++) {
        const p = samples[i].point;
        const dx = x - p.x;
        const dz = z - p.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }
    }

    const s = samples[bestIdx];
    const dx = x - s.point.x;
    const dz = z - s.point.z;
    const distSigned = dx * s.right.x + dz * s.right.z;
    const distAbs = Math.abs(distSigned);

    let surface: SurfaceType = def.baseSurface;
    if (distAbs > halfWidth + 1.35) {
      surface = def.offroadSurface;
    } else if (distAbs > halfWidth - 0.55) {
      surface = "kerb";
    }

    return {
      sample: s,
      distSigned,
      distAbs,
      t: s.t,
      surface,
    };
  };

  const getSurfaceForWeather = (base: SurfaceType, weather: WeatherType): SurfaceType => {
    if (base === "asphalt" && (weather === "rain" || weather === "heavy_rain")) {
      return "wet";
    }
    return base;
  };

  const getGridTransform = (slotIndex: number) => {
    // Place grid behind start/finish line (t slightly < 1 wrapping cleanly)
    const row = Math.floor(slotIndex / 2);
    const side = slotIndex % 2 === 0 ? -1 : 1;
    const backMeters = 8 + row * 7.5;
    const t = ((1 - backMeters / totalLength) % 1 + 1) % 1;
    const s = sampleAt(t);
    const lateral = side * Math.min(3.1, halfWidth * 0.36);
    const heading = Math.atan2(s.tangent.x, s.tangent.z);
    return {
      x: s.point.x + s.right.x * lateral,
      y: s.point.y,
      z: s.point.z + s.right.z * lateral,
      heading,
      splineT: t,
    };
  };

  return {
    def,
    curve,
    totalLength,
    samples,
    sampleCount,
    halfWidth,
    barrierHalfWidth,
    minimapPoints,
    sampleAt,
    findClosest,
    getSurfaceForWeather,
    getGridTransform,
  };
}
