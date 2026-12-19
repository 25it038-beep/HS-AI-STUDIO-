import {
  type ControlInput,
  type SurfaceType,
  type VehicleBaseSpecs,
  type VehiclePhysicsState,
  type WeatherType,
} from "../types";
import type { TrackMath } from "../utils/trackMath";

export const SURFACE_GRIP: Record<
  SurfaceType,
  { grip: number; rollingDrag: number; maxOffroadSlow: number }
> = {
  asphalt: { grip: 1.0, rollingDrag: 0.015, maxOffroadSlow: 1.0 },
  wet: { grip: 0.72, rollingDrag: 0.022, maxOffroadSlow: 1.0 },
  kerb: { grip: 0.88, rollingDrag: 0.032, maxOffroadSlow: 1.0 },
  gravel: { grip: 0.62, rollingDrag: 0.068, maxOffroadSlow: 0.85 },
  sand: { grip: 0.52, rollingDrag: 0.095, maxOffroadSlow: 0.76 },
  grass: { grip: 0.56, rollingDrag: 0.08, maxOffroadSlow: 0.8 },
};

const GRAVITY = 9.81;
const AIR_DENSITY = 1.225;
const NUM_CHECKPOINTS = 8;

export function createInitialVehicleState(
  x: number,
  y: number,
  z: number,
  heading: number,
  splineT: number,
  idleRpm: number
): VehiclePhysicsState {
  return {
    x,
    y,
    z,
    heading,
    vx: 0,
    vz: 0,
    vy: 0,
    speedMs: 0,
    speedKmh: 0,
    longVel: 0,
    latVel: 0,
    yawRate: 0,
    steerAngle: 0,
    gear: 1,
    rpm: idleRpm,
    nitro: 100,
    nitroActive: false,
    wheelSpin: [0, 0, 0, 0],
    wheelAngVel: [0, 0, 0, 0],
    suspensionOffset: [0, 0, 0, 0],
    pitch: 0,
    roll: 0,
    groundY: y,
    surface: "asphalt",
    slipAngleDeg: 0,
    slipRatio: 0,
    isDrifting: false,
    absActive: false,
    tcsActive: false,
    braking: false,
    offTrack: false,
    wrongWay: false,
    damage: 0,
    splineT,
    lap: 1,
    checkpointIndex: 0,
    totalProgress: splineT > 0.85 ? splineT - 1 : splineT,
    lapTimeMs: 0,
    bestLapMs: null,
    lastLapMs: null,
    raceTimeMs: 0,
    finished: false,
    distanceDrivenM: 0,
    driftScoreCurrent: 0,
    driftScoreTotal: 0,
    driftCombo: 1,
    driftTimer: 0,
    lastImpactStrength: 0,
    exhaustPop: 0,
  };
}

function torqueCurveFactor(rpmNorm: number): number {
  // Smooth realistic peak-torque curve rising from idle, plateauing mid-range, tapering past 92%
  const clamped = Math.max(0, Math.min(1.08, rpmNorm));
  if (clamped < 0.25) return 0.56 + (clamped / 0.25) * 0.28;
  if (clamped < 0.72) return 0.84 + Math.sin(((clamped - 0.25) / 0.47) * (Math.PI / 2)) * 0.16;
  if (clamped <= 0.94) return 1.0 - ((clamped - 0.72) / 0.22) * 0.08;
  return Math.max(0.62, 0.92 - ((clamped - 0.94) / 0.14) * 0.3);
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export interface StepOptions {
  track: TrackMath;
  weather: WeatherType;
  lapsTotal: number;
  manualGearbox: boolean;
  assistAbs: boolean;
  assistTcs: boolean;
  raceStarted: boolean;
  isDriftMode: boolean;
}

export function stepVehiclePhysics(
  s: VehiclePhysicsState,
  specs: VehicleBaseSpecs,
  input: ControlInput,
  dtRaw: number,
  opts: StepOptions
): void {
  const dt = Math.min(dtRaw, 0.033);
  if (dt <= 0) return;

  s.lastImpactStrength = Math.max(0, s.lastImpactStrength - dt * 4.5);
  s.exhaustPop = Math.max(0, s.exhaustPop - dt * 6.0);

  // If before GO countdown, allow revving in place cleanly!
  if (!opts.raceStarted) {
    const targetRpm =
      specs.idleRpm + input.throttle * (specs.redlineRpm * 0.94 - specs.idleRpm);
    s.rpm += (targetRpm - s.rpm) * Math.min(1, dt * 8.5);
    s.steerAngle += (input.steer * specs.maxSteerAngleRad - s.steerAngle) * Math.min(1, dt * 8);
    s.braking = input.brake > 0.1 || input.handbrake;
    s.nitroActive = false;
    return;
  }

  // Forward (+Z when heading=0) and Right basis in world XZ
  const sinH = Math.sin(s.heading);
  const cosH = Math.cos(s.heading);
  const fwdX = sinH;
  const fwdZ = cosH;
  const rightX = cosH;
  const rightZ = -sinH;

  // Local velocities
  let vLong = s.vx * fwdX + s.vz * fwdZ;
  let vLat = s.vx * rightX + s.vz * rightZ;

  // Query track surface under vehicle
  const closest = opts.track.findClosest(s.x, s.z, s.splineT);
  const rawSurface = closest.surface;
  s.surface = opts.track.getSurfaceForWeather(rawSurface, opts.weather);
  const rainHeavyPenalty =
    opts.weather === "heavy_rain" && (s.surface === "wet" || s.surface === "kerb")
      ? 0.86
      : 1.0;
  const surfProps = SURFACE_GRIP[s.surface];
  const surfaceMu = surfProps.grip * rainHeavyPenalty;

  s.offTrack = rawSurface !== "asphalt" && rawSurface !== "kerb";
  s.groundY = closest.sample.point.y;

  // Wrong-way check against track tangent
  const align =
    fwdX * closest.sample.tangent.x + fwdZ * closest.sample.tangent.z;
  s.wrongWay = s.speedKmh > 12 && align < -0.32;

  // Steering input with speed-sensitive authority so highway driving stays razor stable
  const speedNorm = clamp(Math.abs(vLong) / 68, 0, 1);
  const steerLimit =
    specs.maxSteerAngleRad * (1 - 0.56 * Math.pow(speedNorm, 0.82));
  // Note: A (steer = -1) turns left => +yaw in right-handed XZ with heading 0 along +Z
  const targetSteer = -input.steer * steerLimit;
  const steerRate = specs.steeringResponse * (Math.abs(targetSteer) < Math.abs(s.steerAngle) ? 2.1 : 1.5);
  s.steerAngle += (targetSteer - s.steerAngle) * Math.min(1, dt * steerRate * 2.2);

  // Manual or automatic gear selection
  const gearCount = specs.gearRatios.length;
  const damagePowerFactor = 1 - s.damage * 0.0018;
  const wheelCircumference = 2 * Math.PI * specs.wheelRadius;

  // Nitro boost management
  const wantsNitro = input.nitro && s.nitro > 1.5 && input.throttle > 0.15 && vLong > -1;
  s.nitroActive = wantsNitro;
  if (wantsNitro) {
    s.nitro = Math.max(0, s.nitro - dt * 24);
  } else {
    // Recharge slowly via drifting or clean braking
    const driftRecharge = s.isDrifting ? 11.5 : 0;
    const coastRecharge = 2.2 + (input.brake > 0.3 && vLong > 10 ? 3.5 : 0);
    s.nitro = Math.min(100, s.nitro + (driftRecharge + coastRecharge) * dt);
  }

  // Handle manual shifts
  if (opts.manualGearbox) {
    if (input.gearUp && s.gear < gearCount) {
      s.gear = s.gear === -1 ? 1 : s.gear + 1;
      s.exhaustPop = 0.8;
    }
    if (input.gearDown && s.gear > -1) {
      s.gear = s.gear <= 1 ? -1 : s.gear - 1;
      s.exhaustPop = 0.6;
    }
  } else {
    // Automatic shifting with reverse transition when stopped
    if (vLong < 0.8 && input.brake > 0.35 && input.throttle < 0.1) {
      s.gear = -1;
    } else if (s.gear === -1 && input.throttle > 0.15 && vLong > -1.2) {
      s.gear = 1;
    } else if (s.gear >= 1) {
      const wheelRps = Math.max(0, vLong) / wheelCircumference;
      const ratio = specs.gearRatios[s.gear - 1] * specs.finalDrive;
      const estRpm = wheelRps * 60 * ratio;
      if (estRpm > specs.redlineRpm * 0.91 && s.gear < gearCount) {
        s.gear++;
        s.exhaustPop = 1.0;
      } else if (estRpm < specs.redlineRpm * 0.42 && s.gear > 1) {
        s.gear--;
        s.exhaustPop = 0.45;
      }
    }
  }

  // Engine RPM & drive force
  const activeRatio =
    s.gear === -1
      ? -3.1 * specs.finalDrive
      : specs.gearRatios[Math.max(0, s.gear - 1)] * specs.finalDrive;
  const wheelRps = vLong / wheelCircumference;
  const clutchRpm = Math.abs(wheelRps * 60 * activeRatio);
  const targetRpm = clamp(
    Math.max(specs.idleRpm + input.throttle * 1400, clutchRpm),
    specs.idleRpm,
    specs.redlineRpm * 1.02
  );
  s.rpm += (targetRpm - s.rpm) * Math.min(1, dt * 13);
  const rpmNorm = s.rpm / specs.redlineRpm;

  const engineTorque = specs.peakTorqueNm * torqueCurveFactor(rpmNorm) * damagePowerFactor;
  const transmissionEff = 0.91;
  let driveForce = 0;

  if (s.gear === -1) {
    // Reverse uses brake/S button
    const revInput = input.brake > 0.1 ? input.brake : input.throttle * 0.4;
    driveForce = -(engineTorque * 3.1 * specs.finalDrive * transmissionEff) / specs.wheelRadius * revInput;
    if (vLong < -16) driveForce = 0;
  } else {
    const rawWheelForce =
      ((engineTorque * Math.abs(activeRatio) * transmissionEff) / specs.wheelRadius) *
      input.throttle;
    // Scale horsepower ceiling softly so higher class cars clearly hit their real max speed
    const maxMs = (specs.maxSpeedKmh / 3.6) * (s.nitroActive ? 1.13 : 1.0);
    const speedHeadroom = vLong >= maxMs ? 0 : 1 - Math.pow(clamp(vLong / maxMs, 0, 1), 3.4);
    driveForce = rawWheelForce * speedHeadroom;
    if (s.nitroActive) {
      driveForce += specs.massKg * 4.4;
    }
  }

  // Braking & ABS
  let brakeForce = 0;
  s.braking = false;
  s.absActive = false;
  if (s.gear >= 1 && input.brake > 0.05 && vLong > 0.3) {
    s.braking = true;
    const rawBrake = specs.brakeForceN * input.brake;
    const maxGripBrake = specs.massKg * GRAVITY * ((specs.tyreGripFront + specs.tyreGripRear) * 0.5) * surfaceMu;
    if (opts.assistAbs && rawBrake > maxGripBrake * 1.02) {
      brakeForce = maxGripBrake * 0.98;
      s.absActive = true;
    } else {
      brakeForce = rawBrake;
    }
  } else if (s.gear === -1 && input.throttle > 0.05 && vLong < -0.3) {
    s.braking = true;
    brakeForce = -specs.brakeForceN * input.throttle;
  }

  if (input.handbrake) {
    s.braking = true;
    brakeForce += (vLong >= 0 ? 1 : -1) * specs.brakeForceN * 0.55;
  }

  // Aerodynamic drag & downforce
  const speedSq = vLong * vLong + vLat * vLat;
  const aeroDrag = 0.5 * AIR_DENSITY * specs.dragCoeff * specs.frontalArea * speedSq * (vLong >= 0 ? 1 : -1);
  const downforce = 0.5 * AIR_DENSITY * specs.downforceCoeff * specs.frontalArea * vLong * vLong;
  const rollingRes = surfProps.rollingDrag * (specs.massKg * GRAVITY + downforce) * Math.sign(vLong);

  // Longitudinal weight transfer (positive under accel shifts weight to rear)
  const totalLongEst = driveForce - brakeForce - aeroDrag - rollingRes;
  const longAccelEst = totalLongEst / specs.massKg;
  const weightTransfer = clamp(longAccelEst * 0.022, -0.22, 0.22);

  const staticLoadTotal = specs.massKg * GRAVITY + downforce;
  const loadFront = staticLoadTotal * clamp(0.48 - weightTransfer, 0.26, 0.72);
  const loadRear = staticLoadTotal - loadFront;

  // Traction Control limits excess drive force on low-grip surfaces
  s.tcsActive = false;
  const drivenLoad =
    specs.drivetrain === "AWD"
      ? staticLoadTotal
      : specs.drivetrain === "FWD"
      ? loadFront
      : loadRear;
  const maxDriveGrip = drivenLoad * ((specs.tyreGripFront + specs.tyreGripRear) * 0.5) * surfaceMu;
  if (opts.assistTcs && !input.handbrake && Math.abs(driveForce) > maxDriveGrip * 1.05 && Math.abs(vLong) > 2) {
    driveForce = Math.sign(driveForce) * maxDriveGrip * 0.96;
    s.tcsActive = true;
  }

  const netLongForce = driveForce - brakeForce - aeroDrag - rollingRes;

  // Lateral tire forces with bicycle slip-angle model + handbrake rear looseness
  const lf = specs.wheelbase * 0.48;
  const lr = specs.wheelbase * 0.52;
  const absVLong = Math.max(Math.abs(vLong), 1.5);

  const slipFront =
    Math.atan2(vLat + lf * s.yawRate, absVLong) -
    (vLong >= -0.2 ? s.steerAngle : -s.steerAngle);
  const slipRear = Math.atan2(vLat - lr * s.yawRate, absVLong);

  const pacejka = (alpha: number, stiffness: number) => {
    const a = clamp(alpha, -0.95, 0.95);
    return Math.sin(1.42 * Math.atan(stiffness * a));
  };

  const frontGripPeak = loadFront * specs.tyreGripFront * surfaceMu;
  const rearMuFactor = input.handbrake ? 0.36 : 1.0;
  const rearGripPeak = loadRear * specs.tyreGripRear * surfaceMu * rearMuFactor;

  const latForceFront = -pacejka(slipFront, 6.2) * frontGripPeak;
  const latForceRear = -pacejka(slipRear, input.handbrake ? 3.8 : 6.6) * rearGripPeak;

  // At very low speed, blend out lateral slip singularity so parked cars sit dead still
  const lowSpeedBlend = clamp(Math.hypot(vLong, vLat) / 2.2, 0, 1);

  const netLatForce = (latForceFront * Math.cos(s.steerAngle) + latForceRear) * lowSpeedBlend;
  const inertiaY = specs.massKg * (specs.wheelbase * specs.wheelbase + specs.trackWidth * specs.trackWidth) * 0.24;
  const yawTorque =
    (lf * latForceFront * Math.cos(s.steerAngle) - lr * latForceRear) * lowSpeedBlend -
    s.yawRate * inertiaY * (input.handbrake ? 1.2 : 2.6);

  // Integrate velocities in local frame (with Coriolis term)
  const aLong = netLongForce / specs.massKg + s.yawRate * vLat;
  const aLat = netLatForce / specs.massKg - s.yawRate * vLong;

  vLong += aLong * dt;
  vLat += aLat * dt;
  s.yawRate += (yawTorque / inertiaY) * dt;

  // Clamp resting jitter and reverse overshoot
  if (Math.abs(vLong) < 0.14 && input.throttle < 0.05 && input.brake < 0.05) {
    vLong = 0;
  }
  if (Math.abs(vLat) < 0.08 && Math.abs(s.yawRate) < 0.04) {
    vLat = 0;
  }
  if (Math.abs(vLong) < 1.2 && Math.abs(vLat) < 0.5) {
    s.yawRate *= 0.85;
  }

  // Transform back to world velocity & integrate position
  s.vx = vLong * fwdX + vLat * rightX;
  s.vz = vLong * fwdZ + vLat * rightZ;

  // Subtle off-road speed dampening
  if (s.offTrack) {
    const offCap = (specs.maxSpeedKmh / 3.6) * surfProps.maxOffroadSlow;
    const sp = Math.hypot(s.vx, s.vz);
    if (sp > offCap) {
      const k = Math.max(0.92, offCap / sp);
      s.vx *= k;
      s.vz *= k;
    }
  }

  s.x += s.vx * dt;
  s.z += s.vz * dt;
  s.heading += s.yawRate * dt;
  s.y += (s.groundY - s.y) * Math.min(1, dt * 14);

  // Track barrier boundary enforcement with energy loss & bounce
  const postClosest = opts.track.findClosest(s.x, s.z, closest.t);
  const maxAllowed = opts.track.barrierHalfWidth;
  if (postClosest.distAbs > maxAllowed) {
    const sign = Math.sign(postClosest.distSigned);
    const excess = postClosest.distAbs - maxAllowed;
    s.x -= postClosest.sample.right.x * sign * excess;
    s.z -= postClosest.sample.right.z * sign * excess;

    const vn = s.vx * postClosest.sample.right.x + s.vz * postClosest.sample.right.z;
    if (vn * sign > 0) {
      const impact = Math.abs(vn);
      s.vx -= postClosest.sample.right.x * vn * 1.38;
      s.vz -= postClosest.sample.right.z * vn * 1.38;
      s.vx *= 0.84;
      s.vz *= 0.84;
      if (impact > 3.2) {
        s.lastImpactStrength = Math.max(s.lastImpactStrength, clamp(impact / 22, 0.2, 1));
        s.damage = Math.min(100, s.damage + impact * 0.45);
      }
    }
  }

  // Update telemetry & physical wheel/suspension animation values
  s.longVel = vLong;
  s.latVel = vLat;
  s.speedMs = Math.hypot(s.vx, s.vz);
  s.speedKmh = s.speedMs * 3.6;
  s.distanceDrivenM += s.speedMs * dt;

  const wAng = vLong / specs.wheelRadius;
  const frontBrakeLock = s.braking && !opts.assistAbs ? 0.25 : 1.0;
  const rearBrakeLock = input.handbrake ? 0.0 : 1.0;
  s.wheelAngVel = [wAng * frontBrakeLock, wAng * frontBrakeLock, wAng * rearBrakeLock, wAng * rearBrakeLock];
  for (let i = 0; i < 4; i++) {
    s.wheelSpin[i] = (s.wheelSpin[i] + s.wheelAngVel[i] * dt) % (Math.PI * 200);
  }

  // Suspension body pitch (nose dives under braking, squats on throttle) & corner roll
  const targetPitch = clamp(-longAccelEst * 0.0042 * (55 / specs.suspensionStiffness), -0.06, 0.05);
  const targetRoll = clamp((netLatForce / specs.massKg) * 0.0046 * (55 / specs.suspensionStiffness), -0.08, 0.08);
  s.pitch += (targetPitch - s.pitch) * Math.min(1, dt * (specs.suspensionDamping * 0.95));
  s.roll += (targetRoll - s.roll) * Math.min(1, dt * (specs.suspensionDamping * 0.95));

  const bump = s.offTrack ? Math.sin(s.distanceDrivenM * 3.4) * 0.032 : s.surface === "kerb" ? Math.sin(s.distanceDrivenM * 6.5) * 0.022 : 0;
  s.suspensionOffset = [
    clamp(s.pitch * 0.7 - s.roll * 0.8 + bump, -0.08, 0.08),
    clamp(s.pitch * 0.7 + s.roll * 0.8 - bump, -0.08, 0.08),
    clamp(-s.pitch * 0.7 - s.roll * 0.8 + bump, -0.08, 0.08),
    clamp(-s.pitch * 0.7 + s.roll * 0.8 - bump, -0.08, 0.08),
  ];

  // Slip angle & drifting detection
  const slipDeg = Math.abs(Math.atan2(vLat, Math.max(2.5, Math.abs(vLong))) * (180 / Math.PI));
  s.slipAngleDeg = slipDeg;
  s.slipRatio = clamp(Math.abs(vLat) / Math.max(3, Math.abs(vLong)), 0, 1.5);
  s.isDrifting = s.speedKmh > 28 && slipDeg > 10.5 && !s.offTrack && vLong > 2;

  if (s.isDrifting) {
    s.driftTimer = 1.65;
    const rate = slipDeg * (s.speedKmh / 65) * 3.4;
    s.driftScoreCurrent += rate * dt;
    s.driftCombo = Math.min(8, 1 + Math.floor(s.driftScoreCurrent / 650));
  } else if (s.driftTimer > 0) {
    s.driftTimer -= dt;
    if (s.driftTimer <= 0 && s.driftScoreCurrent > 0) {
      s.driftScoreTotal += Math.round(s.driftScoreCurrent * s.driftCombo);
      s.driftScoreCurrent = 0;
      s.driftCombo = 1;
    }
  }

  // Strictly monotonic checkpoint & lap validation (prevents skipping track!)
  const prevT = s.splineT;
  const newT = postClosest.t;
  s.splineT = newT;

  const sector = Math.floor(newT * NUM_CHECKPOINTS);
  if (sector === s.checkpointIndex + 1) {
    s.checkpointIndex = sector;
  } else if (sector === s.checkpointIndex + 2 && s.checkpointIndex < NUM_CHECKPOINTS - 1) {
    s.checkpointIndex = sector;
  }

  // Detect crossing start/finish line forward after hitting enough checkpoints
  const crossedFinish = prevT > 0.82 && newT < 0.18 && align > 0.15;
  if (crossedFinish && s.checkpointIndex >= NUM_CHECKPOINTS - 2) {
    const completedLapMs = s.lapTimeMs;
    if (completedLapMs > 5000) {
      s.lastLapMs = completedLapMs;
      if (s.bestLapMs === null || completedLapMs < s.bestLapMs) {
        s.bestLapMs = completedLapMs;
      }
    }
    s.lapTimeMs = 0;
    s.checkpointIndex = 0;
    if (!opts.isDriftMode && s.lap >= opts.lapsTotal) {
      s.finished = true;
    } else {
      s.lap++;
    }
  }

  // Prevent starting grid (t ~ 0.96) from counting as ahead of lap 1
  const normalizedT =
    s.lap === 1 && s.checkpointIndex === 0 && newT > 0.72 ? newT - 1 : newT;
  s.totalProgress = s.finished
    ? opts.lapsTotal + 1 + newT * 0.01
    : s.lap - 1 + normalizedT;

  if (!s.finished) {
    s.lapTimeMs += dt * 1000;
    s.raceTimeMs += dt * 1000;
  }
}

export function resolveVehicleCollisions(
  states: VehiclePhysicsState[],
  radii: number[]
): void {
  const n = states.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = states[i];
      const b = states[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      const minDist = (radii[i] + radii[j]) * 0.82;
      if (dist > 0.001 && dist < minDist) {
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = (minDist - dist) * 0.5;
        a.x -= nx * overlap;
        a.z -= nz * overlap;
        b.x += nx * overlap;
        b.z += nz * overlap;

        const rvx = b.vx - a.vx;
        const rvz = b.vz - a.vz;
        const relVel = rvx * nx + rvz * nz;
        if (relVel < 0) {
          const impulse = -relVel * 0.68;
          a.vx -= nx * impulse;
          a.vz -= nz * impulse;
          b.vx += nx * impulse;
          b.vz += nz * impulse;

          const impact = Math.abs(relVel);
          if (impact > 2.2) {
            const strength = clamp(impact / 18, 0.15, 1);
            a.lastImpactStrength = Math.max(a.lastImpactStrength, strength);
            b.lastImpactStrength = Math.max(b.lastImpactStrength, strength);
            a.damage = Math.min(100, a.damage + impact * 0.3);
            b.damage = Math.min(100, b.damage + impact * 0.3);
          }
        }
      }
    }
  }
}
