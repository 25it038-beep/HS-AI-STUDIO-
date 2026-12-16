import {
  AudioSettings,
  GraphicsSettings,
  LEVEL_CONFIGS,
} from "./gameConfig";

const STORAGE_KEY = "hsai_neuro_cyber_maze_v1";

export interface NeuroMazeSaveData {
  version: 1;
  unlockedLevel: number; // 1-based (1..5)
  bestScores: Record<number, number>;
  bestTimes: Record<number, number>;
  completedLevels: number[];
  audio: AudioSettings;
  graphics: GraphicsSettings;
  tutorialSeen: boolean;
}

export const DEFAULT_SAVE_DATA: NeuroMazeSaveData = {
  version: 1,
  unlockedLevel: 1,
  bestScores: {},
  bestTimes: {},
  completedLevels: [],
  audio: {
    masterVolume: 0.7,
    ambienceVolume: 0.45,
    sfxVolume: 0.8,
    muted: false,
  },
  graphics: {
    quality: "high",
    bloomEnabled: true,
    mouseSensitivity: 1.0,
    fov: 75,
  },
  tutorialSeen: false,
};

export function loadSaveData(): NeuroMazeSaveData {
  if (typeof window === "undefined") {
    return structuredClone(DEFAULT_SAVE_DATA);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE_DATA);
    const parsed = JSON.parse(raw) as Partial<NeuroMazeSaveData>;
    return {
      version: 1,
      unlockedLevel: Math.min(
        LEVEL_CONFIGS.length,
        Math.max(1, Number(parsed.unlockedLevel) || 1)
      ),
      bestScores:
        parsed.bestScores && typeof parsed.bestScores === "object"
          ? parsed.bestScores
          : {},
      bestTimes:
        parsed.bestTimes && typeof parsed.bestTimes === "object"
          ? parsed.bestTimes
          : {},
      completedLevels: Array.isArray(parsed.completedLevels)
        ? parsed.completedLevels
        : [],
      audio: {
        ...DEFAULT_SAVE_DATA.audio,
        ...(parsed.audio || {}),
      },
      graphics: {
        ...DEFAULT_SAVE_DATA.graphics,
        ...(parsed.graphics || {}),
      },
      tutorialSeen: Boolean(parsed.tutorialSeen),
    };
  } catch {
    return structuredClone(DEFAULT_SAVE_DATA);
  }
}

export function persistSaveData(data: NeuroMazeSaveData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-browsing errors gracefully
  }
}

export function recordLevelCompletion(
  levelId: number,
  score: number,
  completionTimeSeconds: number
): NeuroMazeSaveData {
  const current = loadSaveData();
  const prevBestScore = current.bestScores[levelId] ?? 0;
  const prevBestTime = current.bestTimes[levelId];

  const completedSet = new Set(current.completedLevels);
  completedSet.add(levelId);

  const next: NeuroMazeSaveData = {
    ...current,
    unlockedLevel: Math.min(
      LEVEL_CONFIGS.length,
      Math.max(current.unlockedLevel, levelId + 1)
    ),
    bestScores: {
      ...current.bestScores,
      [levelId]: Math.max(prevBestScore, Math.round(score)),
    },
    bestTimes: {
      ...current.bestTimes,
      [levelId]:
        prevBestTime === undefined
          ? Math.round(completionTimeSeconds)
          : Math.min(prevBestTime, Math.round(completionTimeSeconds)),
    },
    completedLevels: Array.from(completedSet).sort((a, b) => a - b),
  };

  persistSaveData(next);
  return next;
}

export function updateAudioSettings(audio: AudioSettings): NeuroMazeSaveData {
  const current = loadSaveData();
  const next: NeuroMazeSaveData = { ...current, audio };
  persistSaveData(next);
  return next;
}

export function updateGraphicsSettings(
  graphics: GraphicsSettings
): NeuroMazeSaveData {
  const current = loadSaveData();
  const next: NeuroMazeSaveData = { ...current, graphics };
  persistSaveData(next);
  return next;
}

export function markTutorialSeen(): NeuroMazeSaveData {
  const current = loadSaveData();
  const next: NeuroMazeSaveData = { ...current, tutorialSeen: true };
  persistSaveData(next);
  return next;
}
