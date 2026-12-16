export type GamePhase = "menu" | "playing" | "paused" | "victory" | "gameover";

export type GraphicsQuality = "high" | "medium" | "low";

export interface AudioSettings {
  masterVolume: number;
  ambienceVolume: number;
  sfxVolume: number;
  muted: boolean;
}

export interface GraphicsSettings {
  quality: GraphicsQuality;
  bloomEnabled: boolean;
  mouseSensitivity: number;
  fov: number;
}

export interface LevelConfig {
  id: number;
  code: string;
  name: string;
  subtitle: string;
  gridSize: number; // Odd integer >= 11
  coreCount: number;
  keyCount: number;
  doorCount: number;
  droneCount: number;
  laserCount: number;
  hiddenPassageCount: number;
  stationCount: number;
  checkpointCount: number;
  timeLimitSeconds: number;
  droneSpeed: number;
  droneDetectionRange: number;
  accentColor: string;
  fogDensity: number;
}

export const CELL_SIZE = 4.2;
export const WALL_HEIGHT = 4.0;
export const PLAYER_EYE_HEIGHT = 1.68;
export const PLAYER_RADIUS = 0.55;

export const LEVEL_CONFIGS: LevelConfig[] = [
  {
    id: 1,
    code: "SECTOR-01",
    name: "Perimeter Node",
    subtitle: "Infiltrate outer neural relay and breach first security lock",
    gridSize: 11,
    coreCount: 4,
    keyCount: 1,
    doorCount: 1,
    droneCount: 1,
    laserCount: 1,
    hiddenPassageCount: 1,
    stationCount: 1,
    checkpointCount: 2,
    timeLimitSeconds: 180,
    droneSpeed: 2.7,
    droneDetectionRange: 10.5,
    accentColor: "#22d3ee",
    fogDensity: 0.036,
  },
  {
    id: 2,
    code: "SECTOR-02",
    name: "Cipher Vault",
    subtitle: "Dual-key encryption labyrinth with active patrol units",
    gridSize: 13,
    coreCount: 5,
    keyCount: 2,
    doorCount: 2,
    droneCount: 2,
    laserCount: 2,
    hiddenPassageCount: 1,
    stationCount: 2,
    checkpointCount: 2,
    timeLimitSeconds: 210,
    droneSpeed: 3.1,
    droneDetectionRange: 12.0,
    accentColor: "#38bdf8",
    fogDensity: 0.039,
  },
  {
    id: 3,
    code: "SECTOR-03",
    name: "Neural Relay",
    subtitle: "High-density corridors guarded by synchronized laser grids",
    gridSize: 15,
    coreCount: 6,
    keyCount: 2,
    doorCount: 2,
    droneCount: 3,
    laserCount: 3,
    hiddenPassageCount: 2,
    stationCount: 2,
    checkpointCount: 3,
    timeLimitSeconds: 240,
    droneSpeed: 3.4,
    droneDetectionRange: 13.0,
    accentColor: "#8b5cf6",
    fogDensity: 0.042,
  },
  {
    id: 4,
    code: "SECTOR-04",
    name: "Quantum Firewall",
    subtitle: "Multi-gate containment matrix with aggressive pursuit drones",
    gridSize: 17,
    coreCount: 7,
    keyCount: 3,
    doorCount: 3,
    droneCount: 4,
    laserCount: 4,
    hiddenPassageCount: 2,
    stationCount: 2,
    checkpointCount: 3,
    timeLimitSeconds: 270,
    droneSpeed: 3.7,
    droneDetectionRange: 14.5,
    accentColor: "#a855f7",
    fogDensity: 0.045,
  },
  {
    id: 5,
    code: "SECTOR-05",
    name: "Singularity Core",
    subtitle: "Reach the central HS AI nexus before system purge",
    gridSize: 19,
    coreCount: 8,
    keyCount: 3,
    doorCount: 3,
    droneCount: 5,
    laserCount: 5,
    hiddenPassageCount: 2,
    stationCount: 3,
    checkpointCount: 4,
    timeLimitSeconds: 300,
    droneSpeed: 4.0,
    droneDetectionRange: 16.0,
    accentColor: "#22d3ee",
    fogDensity: 0.048,
  },
];

export interface GridCoord {
  x: number;
  z: number;
}

export interface MazeDoor {
  id: string;
  gx: number;
  gz: number;
  orientation: "x" | "z";
  unlocked: boolean;
  openProgress: number; // 0 = closed, 1 = open
}

export interface HiddenPassage {
  id: string;
  gx: number;
  gz: number;
  discovered: boolean;
  openProgress: number;
}

export interface CollectibleItem {
  id: string;
  type: "core" | "key";
  gx: number;
  gz: number;
  collected: boolean;
}

export interface EnergyStation {
  id: string;
  gx: number;
  gz: number;
  cooldown: number; // seconds until next recharge
}

export interface SecurityCheckpoint {
  id: string;
  gx: number;
  gz: number;
  activated: boolean;
}

export interface LaserTrap {
  id: string;
  gx: number;
  gz: number;
  orientation: "x" | "z";
  cycleOffset: number;
  period: number; // total cycle in seconds
  activeRatio: number; // fraction of period active
  lowBeam: boolean; // if true, player can jump over it
  currentlyActive: boolean;
}

export interface DroneSpawn {
  id: string;
  waypoints: GridCoord[];
}

export interface MazeData {
  width: number;
  height: number;
  grid: number[][]; // 0 = floor, 1 = wall, 2 = secured door, 3 = hidden passage
  spawn: GridCoord;
  exit: GridCoord;
  doors: MazeDoor[];
  hiddenPassages: HiddenPassage[];
  collectibles: CollectibleItem[];
  stations: EnergyStation[];
  checkpoints: SecurityCheckpoint[];
  lasers: LaserTrap[];
  drones: DroneSpawn[];
}

export interface GameTelemetry {
  phase: GamePhase;
  levelIndex: number;
  levelConfig: LevelConfig;
  health: number;
  maxHealth: number;
  energy: number;
  maxEnergy: number;
  score: number;
  elapsedSeconds: number;
  timeRemaining: number;
  coresCollected: number;
  totalCores: number;
  keysHeld: number;
  keysCollected: number;
  totalKeys: number;
  doorsUnlocked: number;
  totalDoors: number;
  hiddenPassagesFound: number;
  totalHiddenPassages: number;
  checkpointsActivated: number;
  interactPrompt: string | null;
  objectiveText: string;
  droneAlertActive: boolean;
  pointerLocked: boolean;
  damageFlash: number;
  pickupFlash: number;
  failureReason: string | null;
  statusBanner: string | null;
}
