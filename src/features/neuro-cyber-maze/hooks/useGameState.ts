"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  AudioSettings,
  GameTelemetry,
  GraphicsSettings,
  LEVEL_CONFIGS,
} from "../utils/gameConfig";
import {
  loadSaveData,
  markTutorialSeen,
  NeuroMazeSaveData,
  updateAudioSettings,
  updateGraphicsSettings,
} from "../utils/saveManager";
import { GameEngine, MinimapSnapshot } from "../engine/GameEngine";

export function isWebGLAvailable(): boolean {
  if (typeof window === "undefined") return true;
  let canvas: HTMLCanvasElement | null = document.createElement("canvas");
  try {
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
    if (!gl) return false;
    const loseExt = gl.getExtension("WEBGL_lose_context");
    if (loseExt) loseExt.loseContext();
    return true;
  } catch {
    return false;
  } finally {
    canvas = null;
  }
}

const emptySubscribe = () => () => {};

export function useGameState() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const webglSupported = useSyncExternalStore(
    emptySubscribe,
    isWebGLAvailable,
    () => true
  );
  const [contextLost, setContextLost] = useState(false);
  const [saveData, setSaveData] = useState<NeuroMazeSaveData>(() =>
    loadSaveData()
  );
  const [telemetry, setTelemetry] = useState<GameTelemetry>({
    phase: "menu",
    levelIndex: 0,
    levelConfig: LEVEL_CONFIGS[0],
    health: 100,
    maxHealth: 100,
    energy: 100,
    maxEnergy: 100,
    score: 0,
    elapsedSeconds: 0,
    timeRemaining: LEVEL_CONFIGS[0].timeLimitSeconds,
    coresCollected: 0,
    totalCores: LEVEL_CONFIGS[0].coreCount,
    keysHeld: 0,
    keysCollected: 0,
    totalKeys: LEVEL_CONFIGS[0].keyCount,
    doorsUnlocked: 0,
    totalDoors: LEVEL_CONFIGS[0].doorCount,
    hiddenPassagesFound: 0,
    totalHiddenPassages: LEVEL_CONFIGS[0].hiddenPassageCount,
    checkpointsActivated: 0,
    interactPrompt: null,
    objectiveText: "Infiltrate Sector-01 and collect Energy Cores",
    droneAlertActive: false,
    pointerLocked: false,
    damageFlash: 0,
    pickupFlash: 0,
    failureReason: null,
    statusBanner: null,
  });

  const [minimap, setMinimap] = useState<MinimapSnapshot | null>(null);
  const [showTutorialPrompt, setShowTutorialPrompt] = useState(false);

  useEffect(() => {
    if (!webglSupported || !containerRef.current) return;

    const initialSave = loadSaveData();

    const engine = new GameEngine(
      containerRef.current,
      initialSave.audio,
      initialSave.graphics,
      {
        onTelemetry: (nextTelemetry, nextMinimap) => {
          setTelemetry(nextTelemetry);
          setMinimap(nextMinimap);
          if (
            nextTelemetry.phase === "victory" ||
            nextTelemetry.phase === "gameover"
          ) {
            setSaveData(loadSaveData());
          }
        },
        onContextIssue: (lost, autoDowngraded) => {
          setContextLost(lost);
          if (autoDowngraded) {
            setSaveData(updateGraphicsSettings(autoDowngraded, false));
          }
        },
      }
    );

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [webglSupported]);

  const startMission = useCallback((levelIndex: number) => {
    const currentSave = loadSaveData();
    if (!currentSave.tutorialSeen) {
      setShowTutorialPrompt(true);
      markTutorialSeen();
      setSaveData(loadSaveData());
    }
    engineRef.current?.startMission(
      levelIndex,
      currentSave.graphics.mouseSensitivity
    );
  }, []);

  const dismissTutorial = useCallback(() => {
    setShowTutorialPrompt(false);
  }, []);

  const pauseGame = useCallback(() => {
    engineRef.current?.pauseGame();
  }, []);

  const resumeGame = useCallback(() => {
    engineRef.current?.resumeGame();
  }, []);

  const restartLevel = useCallback(() => {
    const currentSave = loadSaveData();
    engineRef.current?.startMission(
      telemetry.levelIndex,
      currentSave.graphics.mouseSensitivity
    );
  }, [telemetry.levelIndex]);

  const nextLevel = useCallback(() => {
    const currentSave = loadSaveData();
    const nextIdx = Math.min(LEVEL_CONFIGS.length - 1, telemetry.levelIndex + 1);
    engineRef.current?.startMission(
      nextIdx,
      currentSave.graphics.mouseSensitivity
    );
  }, [telemetry.levelIndex]);

  const returnToMenu = useCallback(() => {
    setSaveData(loadSaveData());
    engineRef.current?.returnToMenu();
  }, []);

  const retryRendering = useCallback((safeLowMode = false) => {
    engineRef.current?.retryRendering(safeLowMode);
  }, []);

  const handleUpdateAudio = useCallback((audio: AudioSettings) => {
    const updated = updateAudioSettings(audio);
    setSaveData(updated);
    engineRef.current?.updateAudioSettings(audio);
  }, []);

  const handleUpdateGraphics = useCallback((graphics: GraphicsSettings) => {
    const updated = updateGraphicsSettings(graphics, true);
    setSaveData(updated);
    engineRef.current?.updateGraphicsSettings(graphics);
  }, []);

  return {
    containerRef,
    webglSupported,
    contextLost,
    saveData,
    telemetry,
    minimap,
    showTutorialPrompt,
    dismissTutorial,
    startMission,
    pauseGame,
    resumeGame,
    restartLevel,
    nextLevel,
    returnToMenu,
    retryRendering,
    updateAudio: handleUpdateAudio,
    updateGraphics: handleUpdateGraphics,
  };
}
