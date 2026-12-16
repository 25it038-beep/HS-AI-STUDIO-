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
    retryRendering,
    updateAudio,
    updateGraphics,
  } = useGameState();

  const handleExitToDashboard = () => {
    router.push("/");
  };

  if (!webglSupported) {
    return (
      <div className="neuro-maze-root flex items-center justify-center p-6">
        <div className="neuro-grid-bg pointer-events-none fixed inset-0 opacity-50" />
        <div className="neuro-glass relative z-10 max-w-md rounded-2xl p-8 text-center">
          <div className="font-mono text-xs uppercase tracking-[0.24em] text-rose-400">
            WebGL Unavailable
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold text-white">
            3D Hardware Acceleration Required
          </h1>
          <p className="mt-3 text-sm text-slate-300">
            NEURO: CYBER MAZE requires WebGL support to render the 3D maze
            environment. Please enable hardware acceleration in Chrome/Edge or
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

      {/* WebGL Context Lost Recovery UI */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-6 backdrop-blur-md">
          <div className="neuro-grid-bg pointer-events-none fixed inset-0 opacity-50" />
          <div className="neuro-glass relative z-10 w-full max-w-md rounded-2xl border border-amber-400/40 p-7 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-500/15 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-amber-300">
              <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
              WebGL Recovery Active
            </div>

            <h2 className="mt-3 font-display text-2xl font-bold text-white">
              GPU Context Interrupted
            </h2>

            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              Your graphics driver reset the WebGL context. The simulation is
              safely paused and attempting automatic recovery without losing your
              progress ({telemetry.levelConfig.code} · {telemetry.score} pts ·{" "}
              {telemetry.health} HP preserved).
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => retryRendering(false)}
                className="rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 py-2.5 text-sm font-bold text-slate-950 transition hover:brightness-110"
              >
                Retry Rendering
              </button>
              <button
                type="button"
                onClick={() => retryRendering(true)}
                className="rounded-xl border border-cyan-400/35 bg-cyan-500/10 py-2.5 text-xs font-mono font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
              >
                Recover in Safe Mode (Low Quality)
              </button>
              <button
                type="button"
                onClick={handleExitToDashboard}
                className="rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-mono text-white/80 transition hover:bg-white/10"
              >
                Return to HS AI Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Menu */}
      {!contextLost && telemetry.phase === "menu" && (
        <MainMenu
          saveData={saveData}
          onStartLevel={startMission}
          onUpdateAudio={updateAudio}
          onUpdateGraphics={updateGraphics}
          onExitToDashboard={handleExitToDashboard}
        />
      )}

      {/* Active Gameplay HUD */}
      {!contextLost && telemetry.phase === "playing" && (
        <GameHUD
          telemetry={telemetry}
          minimap={minimap}
          showTutorialPrompt={showTutorialPrompt}
          onDismissTutorial={dismissTutorial}
          onPause={pauseGame}
        />
      )}

      {/* Pause Overlay */}
      {!contextLost && telemetry.phase === "paused" && (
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
      {!contextLost &&
        (telemetry.phase === "victory" || telemetry.phase === "gameover") && (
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
