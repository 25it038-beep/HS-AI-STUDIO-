export type VehicleClass = "street" | "sports" | "supercar" | "hypercar" | "racing";

export type TrackId =
  | "neon-city"
  | "coastal-highway"
  | "mountain-pass"
  | "desert-circuit"
  | "grand-prix";

export type WeatherType = "clear" | "rain" | "heavy_rain" | "fog";

export type TimeOfDay = "sunrise" | "day" | "sunset" | "night";

export type SurfaceType = "asphalt" | "wet" | "gravel" | "sand" | "grass" | "kerb";

export type AIDifficulty =
  | "beginner"
  | "amateur"
  | "professional"
  | "expert"
  | "legendary";

export type GameMode =
  | "career"
  | "quick_race"
  | "drift"
  | "time_attack"
  | "free_drive"
  | "multiplayer";

export type AppPhase =
  | "intro"
  | "menu"
  | "garage"
  | "career_select"
  | "quick_setup"
  | "multiplayer_lobby"
  | "countdown"
  | "racing"
  | "paused"
  | "finished";

export type CameraMode =
  | "chase"
  | "close"
  | "hood"
  | "cockpit"
  | "trackside"
  | "replay";

export type GraphicsQuality = "low" | "medium" | "high" | "ultra";

export type WheelStyle = "split5" | "turbine" | "mesh" | "aero";

export type SpoilerStyle = "none" | "ducktail" | "gt" | "swan";

export type BodyKitStyle = "stock" | "sport" | "widebody";

export type LiveryStyle = "clean" | "stripe" | "dual" | "racing";

export type UpgradeKey =
  | "engine"
  | "turbo"
  | "brakes"
  | "tyres"
  | "suspension"
  | "transmission"
  | "aero";

export type GarageLightingPreset = "showroom" | "neon" | "daylight" | "sunset";

export interface VehicleBaseSpecs {
  maxSpeedKmh: number;
  horsepower: number;
  peakTorqueNm: number;
  massKg: number;
  gearRatios: number[];
  finalDrive: number;
  redlineRpm: number;
  idleRpm: number;
  steeringResponse: number;
  maxSteerAngleRad: number;
  suspensionStiffness: number;
  suspensionDamping: number;
  rideHeight: number;
  tyreGripFront: number;
  tyreGripRear: number;
  brakeForceN: number;
  dragCoeff: number;
  frontalArea: number;
  downforceCoeff: number;
  drivetrain: "FWD" | "RWD" | "AWD";
  wheelbase: number;
  trackWidth: number;
  length: number;
  width: number;
  height: number;
  wheelRadius: number;
  absEnabled: boolean;
  tcsEnabled: boolean;
}

export interface VehicleCatalogItem {
  id: string;
  name: string;
  manufacturer: string;
  classType: VehicleClass;
  price: number;
  defaultColor: string;
  accentColor: string;
  defaultSpoiler: SpoilerStyle;
  defaultWheel: WheelStyle;
  defaultLivery: LiveryStyle;
  silhouette: "hatch" | "coupe" | "mid" | "hyper" | "lmp";
  description: string;
  specs: VehicleBaseSpecs;
}

export interface VehicleCustomization {
  paintColor: string;
  accentColor: string;
  finish: "metallic" | "matte" | "pearl";
  wheelStyle: WheelStyle;
  spoilerStyle: SpoilerStyle;
  bodyKit: BodyKitStyle;
  livery: LiveryStyle;
}

export type VehicleUpgrades = Record<UpgradeKey, number>; // 0..5

export interface ControlInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1 (left) .. +1 (right)
  handbrake: boolean;
  nitro: boolean;
  gearUp?: boolean;
  gearDown?: boolean;
}

export interface VehiclePhysicsState {
  x: number;
  y: number;
  z: number;
  heading: number; // radians, 0 faces +Z
  vx: number; // world X velocity m/s
  vz: number; // world Z velocity m/s
  vy: number;
  speedMs: number;
  speedKmh: number;
  longVel: number;
  latVel: number;
  yawRate: number;
  steerAngle: number;
  gear: number; // -1 reverse, 0 neutral, 1..N
  rpm: number;
  nitro: number; // 0..100
  nitroActive: boolean;
  wheelSpin: [number, number, number, number]; // FL, FR, RL, RR angle rad
  wheelAngVel: [number, number, number, number];
  suspensionOffset: [number, number, number, number]; // FL, FR, RL, RR
  pitch: number; // body dive/squat rad
  roll: number; // body lean rad
  groundY: number;
  surface: SurfaceType;
  slipAngleDeg: number;
  slipRatio: number;
  isDrifting: boolean;
  absActive: boolean;
  tcsActive: boolean;
  braking: boolean;
  offTrack: boolean;
  wrongWay: boolean;
  damage: number; // 0..100
  splineT: number; // 0..1 along track
  lap: number; // 1-indexed current lap
  checkpointIndex: number; // strictly monotonic sector validation
  totalProgress: number; // lap + splineT
  lapTimeMs: number;
  bestLapMs: number | null;
  lastLapMs: number | null;
  raceTimeMs: number;
  finished: boolean;
  distanceDrivenM: number;
  driftScoreCurrent: number;
  driftScoreTotal: number;
  driftCombo: number;
  driftTimer: number;
  lastImpactStrength: number;
  exhaustPop: number;
}

export interface RacerTelemetry {
  id: string;
  name: string;
  isPlayer: boolean;
  isAI: boolean;
  vehicleId: string;
  color: string;
  position: number;
  lap: number;
  totalProgress: number;
  speedKmh: number;
  gapMs: number;
  finished: boolean;
  raceTimeMs: number;
  bestLapMs: number | null;
  driftScore: number;
}

export interface ReplayFrame {
  t: number; // ms
  x: number;
  y: number;
  z: number;
  heading: number;
  pitch: number;
  roll: number;
  steer: number;
}

export interface TrackDefinition {
  id: TrackId;
  name: string;
  location: string;
  subtitle: string;
  description: string;
  roadWidth: number;
  lapsDefault: number;
  defaultWeather: WeatherType;
  defaultTime: TimeOfDay;
  environmentType: "city" | "coastal" | "mountain" | "desert" | "gp";
  baseSurface: SurfaceType;
  offroadSurface: SurfaceType;
  difficultyLabel: string;
  accentColor: string;
  lengthLabel: string;
  controlPoints: [number, number, number][];
}

export interface CareerEvent {
  id: string;
  tier: number;
  title: string;
  trackId: TrackId;
  mode: "quick_race" | "drift" | "time_attack";
  laps: number;
  difficulty: AIDifficulty;
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  rewardCredits: number;
  rewardXp: number;
  unlockVehicleId?: string;
  targetScoreOrTime?: string;
}

export interface GameSettings {
  quality: GraphicsQuality;
  masterVolume: number;
  engineVolume: number;
  sfxVolume: number;
  muted: boolean;
  manualGearbox: boolean;
  assistAbs: boolean;
  assistTcs: boolean;
  steeringSensitivity: number; // 0.5..1.5
  tiltSteering: boolean;
  showMinimap: boolean;
  units: "kmh" | "mph";
}

export interface PlayerSaveData {
  version: number;
  credits: number;
  xp: number;
  level: number;
  selectedVehicleId: string;
  unlockedVehicleIds: string[];
  customizations: Record<string, VehicleCustomization>;
  upgrades: Record<string, VehicleUpgrades>;
  completedCareerIds: string[];
  bestLapTimes: Record<string, number>; // trackId -> ms
  bestDriftScores: Record<string, number>; // trackId -> score
  ghosts: Record<string, ReplayFrame[]>; // trackId -> frames
  totalRaces: number;
  totalWins: number;
  totalDistanceKm: number;
  settings: GameSettings;
}

export interface RacingHudSnapshot {
  phase: AppPhase;
  mode: GameMode;
  trackId: TrackId;
  vehicleId: string;
  cameraMode: CameraMode;
  countdownValue: number; // 3,2,1,0(GO)
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  lapsTotal: number;
  player: VehiclePhysicsState;
  racers: RacerTelemetry[];
  playerPosition: number;
  totalRacers: number;
  elapsedRaceMs: number;
  driftRemainingMs: number;
  minimapPoints: [number, number][];
  minimapRacers: { x: number; z: number; isPlayer: boolean; color: string }[];
  garageLighting: GarageLightingPreset;
  fps: number;
  rewardSummary: {
    creditsEarned: number;
    xpEarned: number;
    unlockedCarName?: string;
    isNewBestLap?: boolean;
    isNewBestDrift?: boolean;
  } | null;
}

export const DIFFICULTY_CONFIG: Record<
  AIDifficulty,
  { label: string; speedFactor: number; brakeSkill: number; aggression: number }
> = {
  beginner: { label: "Beginner", speedFactor: 0.68, brakeSkill: 0.72, aggression: 0.25 },
  amateur: { label: "Amateur", speedFactor: 0.79, brakeSkill: 0.82, aggression: 0.45 },
  professional: { label: "Professional", speedFactor: 0.88, brakeSkill: 0.9, aggression: 0.65 },
  expert: { label: "Expert", speedFactor: 0.96, brakeSkill: 0.95, aggression: 0.82 },
  legendary: { label: "Legendary", speedFactor: 1.03, brakeSkill: 1.0, aggression: 0.95 },
};

export const UPGRADE_LABELS: Record<UpgradeKey, { label: string; desc: string; baseCost: number }> = {
  engine: { label: "Engine", desc: "Raises peak horsepower and torque", baseCost: 1200 },
  turbo: { label: "Turbo & Boost", desc: "Stronger mid-range pull and nitro flow", baseCost: 1400 },
  brakes: { label: "Brakes", desc: "Shorter stopping distance and ABS bite", baseCost: 900 },
  tyres: { label: "Tyres", desc: "Higher lateral and longitudinal grip", baseCost: 1100 },
  suspension: { label: "Suspension", desc: "Sharper turn-in and reduced body roll", baseCost: 1000 },
  transmission: { label: "Transmission", desc: "Faster shifts and optimized ratios", baseCost: 950 },
  aero: { label: "Aerodynamics", desc: "More high-speed downforce, lower drag", baseCost: 1300 },
};

export const DEFAULT_UPGRADES: VehicleUpgrades = {
  engine: 0,
  turbo: 0,
  brakes: 0,
  tyres: 0,
  suspension: 0,
  transmission: 0,
  aero: 0,
};
