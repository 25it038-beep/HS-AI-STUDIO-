"use client";

import { useRouter } from "next/navigation";
import "../styles/cyber-maze.css";
import { useGameState } from "../hooks/useGameState";
import { GameHUD } from "./GameHUD";
import { MainMenu } from "./MainMenu";
import { PauseMenu } from "./PauseMenu";
import { MissionScreen } from "./MissionScreen";

export function GameShell() {
  const router = useRouter();
  const {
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
    updateAudio,
    updateGraphics,
  } = useGameState();

  const handleExitToDashboard = () => {
    router.push("/");
  };

  if (!webglSupported) {
    return (
      <div className="neuro-maze-root flex items-center justify-center p-6">
        <div className="neuro-glass max-w-md rounded-2xl p-8 text-center">
          <div className="font-mono text-xs uppercase tracking-[0.24em] text-rose-400">
            WebGL Unavailable
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-white">
            3D Hardware Acceleration Required
          </h1>
          <p className="mt-3 text-sm text-slate-300">
            NEURO: CYBER MAZE requires WebGL support to render the 3D maze
            environment. Please enable hardware acceleration in your browser or
            try a WebGL-enabled device.
          </p>
          <button
            type="button"
            onClick={handleExitToDashboard}
            className="mt-6 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950"
          >
            Return to HS AI Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="neuro-maze-root">
      {/* Three.js Canvas Mount Container */}
      <div
        ref={containerRef}
        className="fixed inset-0 h-full w-full cursor-crosshair"
        aria-label="NEURO: CYBER MAZE 3D Viewport"
      />

      {/* WebGL Context Lost Notice */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6 backdrop-blur-md">
          <div className="neuro-glass max-w-md rounded-2xl p-6 text-center">
            <h2 className="font-display text-xl font-bold text-amber-300">
              GPU Context Interrupted
            </h2>
            <p className="mt-2 text-xs text-slate-300">
              Your graphics driver reset the WebGL context. Restoring rendering
              pipeline automatically...
            </p>
            <button
              type="button"
              onClick={handleExitToDashboard}
              className="mt-4 rounded-lg border border-white/15 px-4 py-2 text-xs font-mono text-white/85"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      )}

      {/* Main Menu */}
      {telemetry.phase === "menu" && (
        <MainMenu
          saveData={saveData}
          onStartLevel={startMission}
          onUpdateAudio={updateAudio}
          onUpdateGraphics={updateGraphics}
          onExitToDashboard={handleExitToDashboard}
        />
      )}

      {/* Active Gameplay HUD */}
      {telemetry.phase === "playing" && (
        <GameHUD
          telemetry={telemetry}
          minimap={minimap}
          showTutorialPrompt={showTutorialPrompt}
          onDismissTutorial={dismissTutorial}
          onPause={pauseGame}
        />
      )}

      {/* Pause Overlay */}
      {telemetry.phase === "paused" && (
        <PauseMenu
          saveData={saveData}
          onResume={resumeGame}
          onRestart={restartLevel}
          onMainMenu={returnToMenu}
          onExitToDashboard={handleExitToDashboard}
          onUpdateAudio={updateAudio}
          onUpdateGraphics={updateGraphics}
        />
      )}

      {/* Victory / Game Over Screen */}
      {(telemetry.phase === "victory" || telemetry.phase === "gameover") && (
        <MissionScreen
          telemetry={telemetry}
          onNextLevel={nextLevel}
          onReplay={restartLevel}
          onMainMenu={returnToMenu}
          onExitToDashboard={handleExitToDashboard}
        />
      )}
    </div>
  );
}
