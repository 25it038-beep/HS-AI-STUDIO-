import {
  DIFFICULTY_CONFIG,
  type AIDifficulty,
  type ControlInput,
  type VehicleBaseSpecs,
  type VehiclePhysicsState,
} from "../types";
import type { TrackMath } from "../utils/trackMath";

export interface AIDriverProfile {
  name: string;
  laneOffset: number; // -1..+1 relative to halfWidth
  skillJitter: number; // 0.94..1.05
  aggression: number; // 0..1
  laneTimer: number;
  targetLaneOffset: number;
}

export const AI_DRIVER_NAMES = [
  "Kira Voss",
  "Riku Sato",
  "Elena Cruz",
  "Marco Bellini",
  "Zara Chen",
  "Darius Cole",
];

export function createAIProfile(index: number, difficulty: AIDifficulty): AIDriverProfile {
  const diff = DIFFICULTY_CONFIG[difficulty];
  const baseLane = ((index % 3) - 1) * 0.28;
  return {
    name: AI_DRIVER_NAMES[index % AI_DRIVER_NAMES.length],
    laneOffset: baseLane,
    targetLaneOffset: baseLane,
    skillJitter: 0.95 + ((index * 37) % 10) * 0.011,
    aggression: Math.min(1, diff.aggression + ((index % 2) * 0.08 - 0.04)),
    laneTimer: 2 + index * 0.9,
  };
}

export function computeAIControl(
  self: VehiclePhysicsState,
  selfSpecs: VehicleBaseSpecs,
  profile: AIDriverProfile,
  allVehicles: VehiclePhysicsState[],
  track: TrackMath,
  difficulty: AIDifficulty,
  dt: number
): ControlInput {
  const diff = DIFFICULTY_CONFIG[difficulty];

  // Vary racing line gently so AI cars don't run on rails
  profile.laneTimer -= dt;
  if (profile.laneTimer <= 0) {
    profile.laneTimer = 3.2 + Math.random() * 3.8;
    profile.targetLaneOffset = (Math.random() - 0.5) * 0.92;
  }

  // Overtake / collision avoidance
  let avoidOffset = 0;
  for (const other of allVehicles) {
    if (other === self) continue;
    const dx = other.x - self.x;
    const dz = other.z - self.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.1 && dist < 16) {
      const fwdX = Math.sin(self.heading);
      const fwdZ = Math.cos(self.heading);
      const forwardDot = dx * fwdX + dz * fwdZ;
      if (forwardDot > 0.5 && forwardDot < 15) {
        const rightX = Math.cos(self.heading);
        const rightZ = -Math.sin(self.heading);
        const sideDot = dx * rightX + dz * rightZ;
        if (Math.abs(sideDot) < 3.4) {
          avoidOffset += sideDot >= 0 ? -0.58 : 0.58;
        }
      }
    }
  }

  const desiredOffset = Math.max(
    -0.78,
    Math.min(0.78, profile.targetLaneOffset + avoidOffset)
  );
  profile.laneOffset += (desiredOffset - profile.laneOffset) * Math.min(1, dt * 2.4);

  // Look-ahead distance scales with speed
  const lookAheadM = Math.max(15, Math.min(46, 13 + self.speedMs * 0.62));
  const targetT = (self.splineT + lookAheadM / track.totalLength) % 1;
  const targetSample = track.sampleAt(targetT);

  const lateralMeters = profile.laneOffset * (track.halfWidth * 0.72);
  const tx = targetSample.point.x + targetSample.right.x * lateralMeters;
  const tz = targetSample.point.z + targetSample.right.z * lateralMeters;

  const angleToTarget = Math.atan2(tx - self.x, tz - self.z);
  let headingErr = angleToTarget - self.heading;
  while (headingErr > Math.PI) headingErr -= Math.PI * 2;
  while (headingErr < -Math.PI) headingErr += Math.PI * 2;

  // Notice: in our physics control, input.steer = -1 turns LEFT (+heading)
  const steer = Math.max(-1, Math.min(1, -headingErr * 2.25));

  // Scan upcoming curvature to compute target corner speed
  let peakCurv = 0;
  for (let i = 1; i <= 4; i++) {
    const sampleT = (self.splineT + (i * 18) / track.totalLength) % 1;
    const c = Math.abs(track.sampleAt(sampleT).curvature);
    if (c > peakCurv) peakCurv = c;
  }

  const baseMaxMs = (selfSpecs.maxSpeedKmh / 3.6) * diff.speedFactor * profile.skillJitter;
  const cornerGripBudget = 16.5 * diff.brakeSkill * (self.surface === "wet" ? 0.78 : 1.0);
  const cornerTargetMs =
    peakCurv > 0.0025
      ? Math.sqrt(cornerGripBudget / peakCurv)
      : baseMaxMs;
  const targetSpeedMs = Math.min(baseMaxMs, Math.max(14, cornerTargetMs));

  let throttle = 0;
  let brake = 0;
  if (self.speedMs < targetSpeedMs * 0.96) {
    throttle = 1;
  } else if (self.speedMs > targetSpeedMs * 1.12) {
    brake = Math.min(1, (self.speedMs - targetSpeedMs) / 14);
  } else {
    throttle = 0.45;
  }

  // Slow slightly during sharp heading corrections
  if (Math.abs(headingErr) > 0.55) {
    throttle *= 0.65;
  }

  // Recovery if stuck against wall
  if (self.speedKmh < 3 && Math.abs(headingErr) > 1.2) {
    return {
      throttle: 0,
      brake: 0.9,
      steer: -steer,
      handbrake: false,
      nitro: false,
    };
  }

  const useNitro =
    diff.aggression > 0.5 &&
    peakCurv < 0.0035 &&
    Math.abs(headingErr) < 0.14 &&
    self.nitro > 45 &&
    throttle > 0.85;

  return {
    throttle,
    brake,
    steer,
    handbrake: false,
    nitro: useNitro,
  };
}
