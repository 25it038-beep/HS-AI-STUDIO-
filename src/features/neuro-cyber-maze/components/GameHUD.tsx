"use client";

import { GameTelemetry } from "../utils/gameConfig";
import { MinimapSnapshot } from "../engine/GameEngine";
import { Minimap } from "./Minimap";

interface GameHUDProps {
  telemetry: GameTelemetry;
  minimap: MinimapSnapshot | null;
  showTutorialPrompt: boolean;
  onDismissTutorial: () => void;
  onPause: () => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export function GameHUD({
  telemetry,
  minimap,
  showTutorialPrompt,
  onDismissTutorial,
  onPause,
}: GameHUDProps) {
  const healthPct = Math.max(
    0,
    Math.min(100, (telemetry.health / telemetry.maxHealth) * 100)
  );
  const energyPct = Math.max(
    0,
    Math.min(100, (telemetry.energy / telemetry.maxEnergy) * 100)
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6">
      {/* Damage / Pickup Edge Pulse */}
      {telemetry.damageFlash > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 transition-opacity"
          style={{
            opacity: telemetry.damageFlash * 0.55,
            boxShadow: "inset 0 0 110px 35px rgba(244, 63, 94, 0.85)",
          }}
        />
      )}
      {telemetry.pickupFlash > 0.01 && (
        <div
          className="pointer-events-none fixed inset-0 transition-opacity"
          style={{
            opacity: telemetry.pickupFlash * 0.4,
            boxShadow: "inset 0 0 90px 24px rgba(34, 211, 238, 0.65)",
          }}
        />
      )}

      {/* Top Row: Mission Objective & Timer / Score / Pause */}
      <div className="flex items-start justify-between gap-4">
        <div className="neuro-glass max-w-md rounded-xl px-4 py-3">
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-cyan-300">
            <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
            <span>
              {telemetry.levelConfig.code} · {telemetry.levelConfig.name}
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm font-medium text-white/90">
            {telemetry.objectiveText}
          </p>
          {telemetry.droneAlertActive && (
            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded bg-rose-500/20 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-rose-300 border border-rose-500/40">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400 animate-ping" />
              Pursuit Alert — Evade Security Drone
            </div>
          )}
        </div>

        <div className="flex items-start gap-3">
          <div className="neuro-glass rounded-xl px-4 py-2.5 text-right font-mono">
            <div className="text-[10px] uppercase tracking-widest text-white/50">
              Score · Time Left
            </div>
            <div className="mt-0.5 flex items-baseline justify-end gap-3">
              <span className="text-lg font-bold text-cyan-300">
                {telemetry.score.toLocaleString()}
              </span>
              <span
                className={`text-base font-semibold ${
                  telemetry.timeRemaining < 30 ? "text-rose-400" : "text-white"
                }`}
              >
                {formatTime(telemetry.timeRemaining)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onPause}
            className="pointer-events-auto neuro-glass rounded-xl px-3.5 py-2.5 text-xs font-mono uppercase tracking-wider text-white/80 transition hover:border-cyan-400/60 hover:text-white"
          >
            [ESC] Pause
          </button>
        </div>
      </div>

      {/* Center Reticle, Status Banner, Interact Prompt, Tutorial */}
      <div className="relative flex flex-col items-center justify-center">
        {telemetry.statusBanner && (
          <div className="mb-10 rounded-lg border border-cyan-400/40 bg-slate-950/85 px-4 py-1.5 text-xs font-mono uppercase tracking-wider text-cyan-200 shadow-lg backdrop-blur-md">
            {telemetry.statusBanner}
          </div>
        )}

        {/* Minimalist Futuristic Crosshair */}
        <div className="relative flex h-6 w-6 items-center justify-center">
          <span className="h-1 w-1 rounded-full bg-cyan-300 shadow-[0_0_8px_#22d3ee]" />
          <span className="absolute inset-0 rounded-full border border-cyan-400/35" />
        </div>

        {telemetry.interactPrompt && (
          <div className="mt-5 rounded-lg border border-amber-400/50 bg-slate-950/90 px-4 py-2 text-xs font-mono font-semibold tracking-wide text-amber-200 shadow-xl">
            {telemetry.interactPrompt}
          </div>
        )}

        {!telemetry.pointerLocked && (
          <div className="mt-4 rounded-full border border-white/15 bg-black/70 px-3.5 py-1 text-[11px] font-mono text-white/75 backdrop-blur-md">
            Click viewport to lock mouse look (or drag mouse / Q &amp; R keys to turn)
          </div>
        )}

        {showTutorialPrompt && (
          <div className="pointer-events-auto mt-5 max-w-md rounded-xl border border-cyan-400/40 bg-slate-950/92 p-4 text-xs text-white/85 shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-widest text-cyan-300">
                Neural Control Link Active
              </span>
              <button
                type="button"
                onClick={onDismissTutorial}
                className="rounded px-2 py-0.5 font-mono text-[10px] text-white/60 hover:bg-white/10 hover:text-white"
              >
                Dismiss
              </button>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 font-mono text-[11px] text-white/75">
              <span>W A S D : Move</span>
              <span>Mouse : Look</span>
              <span>Shift : Sprint</span>
              <span>Space : Jump Lasers</span>
              <span>E : Unlock / Breach</span>
              <span>ESC : Pause Menu</span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Row: Health / Energy / Inventory & Minimap */}
      <div className="flex items-end justify-between gap-4">
        <div className="neuro-glass w-full max-w-sm rounded-xl p-3.5 space-y-2.5">
          {/* Health Bar */}
          <div>
            <div className="flex justify-between text-[10px] font-mono uppercase tracking-wider">
              <span className="text-rose-300">Integrity (HP)</span>
              <span className="text-white/90">
                {telemetry.health} / {telemetry.maxHealth}
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full transition-all duration-150 ${
                  healthPct > 35
                    ? "bg-gradient-to-r from-cyan-400 to-emerald-400"
                    : "bg-gradient-to-r from-rose-600 to-rose-400"
                }`}
                style={{ width: `${healthPct}%` }}
              />
            </div>
          </div>

          {/* Energy Bar */}
          <div>
            <div className="flex justify-between text-[10px] font-mono uppercase tracking-wider">
              <span className="text-violet-300">Sprint Energy</span>
              <span className="text-white/90">{telemetry.energy}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full bg-gradient-to-r from-violet-500 to-cyan-400 transition-all duration-100"
                style={{ width: `${energyPct}%` }}
              />
            </div>
          </div>

          {/* Collectibles Row */}
          <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-mono border-t border-white/10">
            <span className="text-cyan-300">
              Cores: {telemetry.coresCollected}/{telemetry.totalCores}
            </span>
            <span className="text-amber-300">
              Keys Held: {telemetry.keysHeld}
            </span>
            <span className="text-emerald-300">
              Doors: {telemetry.doorsUnlocked}/{telemetry.totalDoors}
            </span>
            <span className="text-violet-300">
              Secrets: {telemetry.hiddenPassagesFound}/{telemetry.totalHiddenPassages}
            </span>
          </div>
        </div>

        <div className="hidden sm:block">
          <Minimap snapshot={minimap} />
        </div>
      </div>
    </div>
  );
}
