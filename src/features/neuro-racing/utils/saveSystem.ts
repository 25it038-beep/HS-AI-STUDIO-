import {
  DEFAULT_UPGRADES,
  type GameSettings,
  type PlayerSaveData,
  type VehicleCustomization,
  type VehicleUpgrades,
} from "../types";
import { VEHICLE_CATALOG } from "../data/vehicles";

const SAVE_KEY = "hs_neuro_racing_save_v1";

export function detectDefaultQuality(): GameSettings["quality"] {
  if (typeof window === "undefined") return "high";
  const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  if (isMobile) return "medium";
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) return "low";
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    if (/SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu)) {
      return "medium";
    }
    return "high";
  } catch {
    return "medium";
  }
}

export function createDefaultCustomization(vehicleId: string): VehicleCustomization {
  const v = VEHICLE_CATALOG.find((c) => c.id === vehicleId) ?? VEHICLE_CATALOG[0];
  return {
    paintColor: v.defaultColor,
    accentColor: v.accentColor,
    finish: v.id === "neuro-x9" ? "pearl" : "metallic",
    wheelStyle: v.defaultWheel,
    spoilerStyle: v.defaultSpoiler,
    bodyKit: "stock",
    livery: v.defaultLivery,
  };
}

export function createDefaultSave(): PlayerSaveData {
  const customizations: Record<string, VehicleCustomization> = {};
  const upgrades: Record<string, VehicleUpgrades> = {};
  for (const v of VEHICLE_CATALOG) {
    customizations[v.id] = createDefaultCustomization(v.id);
    upgrades[v.id] = { ...DEFAULT_UPGRADES };
  }

  return {
    version: 1,
    credits: 25000,
    xp: 0,
    level: 1,
    selectedVehicleId: "neuro-x9",
    unlockedVehicleIds: ["apex-gt", "neuro-x9"],
    customizations,
    upgrades,
    completedCareerIds: [],
    bestLapTimes: {},
    bestDriftScores: {},
    ghosts: {},
    totalRaces: 0,
    totalWins: 0,
    totalDistanceKm: 0,
    settings: {
      quality: detectDefaultQuality(),
      masterVolume: 0.72,
      engineVolume: 0.8,
      sfxVolume: 0.85,
      muted: false,
      manualGearbox: false,
      assistAbs: true,
      assistTcs: true,
      steeringSensitivity: 1.0,
      tiltSteering: false,
      showMinimap: true,
      units: "kmh",
    },
  };
}

export function loadPlayerSave(): PlayerSaveData {
  const fallback = createDefaultSave();
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    if (!parsed || typeof parsed !== "object") return fallback;

    const merged: PlayerSaveData = {
      ...fallback,
      ...parsed,
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
      },
      customizations: {
        ...fallback.customizations,
        ...(parsed.customizations ?? {}),
      },
      upgrades: {
        ...fallback.upgrades,
        ...(parsed.upgrades ?? {}),
      },
      unlockedVehicleIds:
        Array.isArray(parsed.unlockedVehicleIds) && parsed.unlockedVehicleIds.length > 0
          ? Array.from(new Set(["apex-gt", ...parsed.unlockedVehicleIds]))
          : fallback.unlockedVehicleIds,
      completedCareerIds: Array.isArray(parsed.completedCareerIds)
        ? parsed.completedCareerIds
        : [],
    };
    return merged;
  } catch {
    return fallback;
  }
}

export function savePlayerData(data: PlayerSaveData): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors cleanly
  }
}
