"use client";

import { GameTelemetry, LEVEL_CONFIGS } from "../utils/gameConfig";

interface MissionScreenProps {
  telemetry: GameTelemetry;
  onNextLevel: () => void;
  onReplay: () => void;
  onMainMenu: () => void;
  onExitToDashboard: () => void;
}

export function MissionScreen({
  telemetry,
  onNextLevel,
  onReplay,
  onMainMenu,
  onExitToDashboard,
}: MissionScreenProps) {
  const isVictory = telemetry.phase === "victory";
  const hasNextLevel = telemetry.levelIndex < LEVEL_CONFIGS.length - 1;

  const mins = Math.floor(telemetry.elapsedSeconds / 60);
  const secs = Math.floor(telemetry.elapsedSeconds % 60);
  const timeFormatted = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div
        className={`neuro-glass w-full max-w-lg rounded-2xl border p-7 sm:p-8 ${
          isVictory ? "border-cyan-400/45" : "border-rose-500/45"
        }`}
      >
        <div className="text-center">
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.22em] ${
              isVictory
                ? "border-cyan-400/40 bg-cyan-500/15 text-cyan-300"
                : "border-rose-500/40 bg-rose-500/15 text-rose-300"
            }`}
          >
            {telemetry.levelConfig.code} · {telemetry.levelConfig.name}
          </div>

          <h2
            className={`mt-3 font-display text-3xl sm:text-4xl font-bold tracking-tight ${
              isVictory ? "text-white" : "text-rose-100"
            }`}
          >
            {isVictory ? "MISSION COMPLETED" : "MISSION FAILED"}
          </h2>

          <p className="mt-2 text-sm text-slate-300">
            {isVictory
              ? hasNextLevel
                ? "Neural portal breached. Next sector unlocked and ready for deployment."
                : "Singularity Core mastered! All HS AI Cyber Maze sectors cleared."
              : telemetry.failureReason || "Neural link severed inside sector."}
          </p>
        </div>

        {/* Mission Metrics */}
        <div className="mt-6 grid grid-cols-2 gap-3 font-mono text-xs">
          <div className="rounded-xl border border-white/10 bg-black/45 p-3">
            <div className="text-[10px] text-white/45">FINAL SCORE</div>
            <div className="mt-1 text-xl font-bold text-cyan-300">
              {telemetry.score.toLocaleString()}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/45 p-3">
            <div className="text-[10px] text-white/45">COMPLETION TIME</div>
            <div className="mt-1 text-xl font-bold text-white">
              {timeFormatted}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/45 p-3">
            <div className="text-[10px] text-white/45">CORES HARVESTED</div>
            <div className="mt-1 text-base font-semibold text-emerald-300">
              {telemetry.coresCollected} / {telemetry.totalCores}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/45 p-3">
            <div className="text-[10px] text-white/45">SECRETS &amp; DOORS</div>
            <div className="mt-1 text-base font-semibold text-violet-300">
              {telemetry.doorsUnlocked} Doors · {telemetry.hiddenPassagesFound} Secrets
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-2.5">
          {isVictory && hasNextLevel && (
            <button
              type="button"
              onClick={onNextLevel}
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 py-3 text-sm font-bold text-slate-950 transition hover:brightness-110"
            >
              Proceed to {LEVEL_CONFIGS[telemetry.levelIndex + 1].code} →
            </button>
          )}

          <button
            type="button"
            onClick={onReplay}
            className={`rounded-xl py-3 text-sm font-bold transition ${
              !isVictory || !hasNextLevel
                ? "bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 hover:brightness-110"
                : "border border-white/15 bg-white/5 text-white hover:bg-white/10"
            }`}
          >
            {isVictory ? "Replay Sector" : "Retry Level"}
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onMainMenu}
              className="rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-mono text-white/85 hover:bg-white/10 transition"
            >
              Sector Menu
            </button>
            <button
              type="button"
              onClick={onExitToDashboard}
              className="rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-mono text-white/85 hover:bg-white/10 transition"
            >
              Return to Dashboard
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
