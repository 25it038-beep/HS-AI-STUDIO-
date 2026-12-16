"use client";

import { useState } from "react";
import {
  AudioSettings,
  GraphicsQuality,
  GraphicsSettings,
  LEVEL_CONFIGS,
} from "../utils/gameConfig";
import { NeuroMazeSaveData } from "../utils/saveManager";

interface MainMenuProps {
  saveData: NeuroMazeSaveData;
  onStartLevel: (levelIndex: number) => void;
  onUpdateAudio: (audio: AudioSettings) => void;
  onUpdateGraphics: (graphics: GraphicsSettings) => void;
  onExitToDashboard: () => void;
}

type MenuPanel = "home" | "levels" | "settings" | "howto";

export function MainMenu({
  saveData,
  onStartLevel,
  onUpdateAudio,
  onUpdateGraphics,
  onExitToDashboard,
}: MainMenuProps) {
  const [panel, setPanel] = useState<MenuPanel>("home");

  const nextPlayableIndex = Math.min(
    LEVEL_CONFIGS.length - 1,
    Math.max(0, saveData.unlockedLevel - 1)
  );

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/72 p-4 sm:p-8 backdrop-blur-md">
      <div className="neuro-grid-bg pointer-events-none fixed inset-0 opacity-60" />
      <div className="neuro-scanlines fixed inset-0" />

      <div className="neuro-glass relative z-10 flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-cyan-400/25">
        {/* Top Brand Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-black/45 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-400 text-xs font-bold text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.65)]">
              HS
            </span>
            <div>
              <p className="font-mono text-xs font-semibold tracking-[0.22em] text-cyan-300 uppercase">
                HS AI SOLUTIONS
              </p>
              <p className="text-[11px] font-mono text-white/55">
                Intelligence That Powers Possibility
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitToDashboard}
            className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-mono text-white/80 transition hover:border-cyan-400/50 hover:bg-white/10 hover:text-white"
          >
            ← Back to HS AI Dashboard
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-10">
          {panel === "home" && (
            <div className="grid gap-8 md:grid-cols-[1.2fr_0.8fr] md:items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-950/50 px-3 py-1 text-[11px] font-mono uppercase tracking-[0.22em] text-cyan-300">
                  <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
                  Three.js 3D Tactical Simulation
                </div>

                <h1 className="neuro-pulse mt-4 font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
                  NEURO:{" "}
                  <span className="bg-gradient-to-r from-cyan-300 via-sky-400 to-violet-400 bg-clip-text text-transparent">
                    CYBER MAZE
                  </span>
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300">
                  Infiltrate procedural cyberpunk sectors powered by HS AI
                  architecture. Harvest energy cores, decrypt access keys, evade
                  pursuit drones, bypass laser grids, and breach the singularity
                  portal.
                </p>

                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onStartLevel(nextPlayableIndex)}
                    className="rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-6 py-3 text-sm font-bold tracking-wide text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.45)] transition hover:brightness-110 active:scale-95"
                  >
                    Start Mission ({LEVEL_CONFIGS[nextPlayableIndex].code})
                  </button>

                  <button
                    type="button"
                    onClick={() => setPanel("levels")}
                    className="rounded-xl border border-cyan-400/35 bg-cyan-500/10 px-5 py-3 text-sm font-semibold text-cyan-200 transition hover:bg-cyan-500/20"
                  >
                    Select Level
                  </button>

                  <button
                    type="button"
                    onClick={() => setPanel("howto")}
                    className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-medium text-white/85 transition hover:bg-white/10"
                  >
                    How to Play
                  </button>

                  <button
                    type="button"
                    onClick={() => setPanel("settings")}
                    className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-medium text-white/85 transition hover:bg-white/10"
                  >
                    Settings
                  </button>
                </div>
              </div>

              {/* Telemetry Summary Card */}
              <div className="rounded-xl border border-white/10 bg-black/50 p-5 space-y-4 font-mono">
                <div className="text-[11px] uppercase tracking-[0.2em] text-violet-300">
                  Operative Progress
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-white/8 bg-white/[0.03] p-3">
                    <div className="text-[10px] text-white/45">UNLOCKED</div>
                    <div className="mt-1 text-xl font-bold text-cyan-300">
                      {saveData.unlockedLevel} / {LEVEL_CONFIGS.length}
                    </div>
                  </div>
                  <div className="rounded-lg border border-white/8 bg-white/[0.03] p-3">
                    <div className="text-[10px] text-white/45">COMPLETED</div>
                    <div className="mt-1 text-xl font-bold text-emerald-300">
                      {saveData.completedLevels.length}
                    </div>
                  </div>
                </div>
                <div className="text-xs text-slate-400 leading-relaxed">
                  Progress, best sector scores, and audio/graphics preferences
                  are saved locally under <span className="text-cyan-300">hsai_neuro_cyber_maze_v1</span>.
                </div>
              </div>
            </div>
          )}

          {panel === "levels" && (
            <div>
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-white">
                  Select Cyber Sector
                </h2>
                <button
                  type="button"
                  onClick={() => setPanel("home")}
                  className="text-xs font-mono text-cyan-300 hover:underline"
                >
                  ← Back
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {LEVEL_CONFIGS.map((lvl, idx) => {
                  const unlocked = lvl.id <= saveData.unlockedLevel;
                  const bestScore = saveData.bestScores[lvl.id];
                  const bestTime = saveData.bestTimes[lvl.id];
                  const completed = saveData.completedLevels.includes(lvl.id);

                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onStartLevel(idx)}
                      className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                        unlocked
                          ? "border-cyan-400/30 bg-slate-900/75 hover:border-cyan-300 hover:bg-slate-900"
                          : "cursor-not-allowed border-white/8 bg-black/40 opacity-50"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-mono">
                          <span className="text-cyan-300">{lvl.code}</span>
                          {completed ? (
                            <span className="text-emerald-400">CLEARED</span>
                          ) : unlocked ? (
                            <span className="text-amber-300">READY</span>
                          ) : (
                            <span className="text-white/40">LOCKED</span>
                          )}
                        </div>
                        <div className="mt-1.5 text-base font-bold text-white">
                          {lvl.name}
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                          {lvl.subtitle}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] font-mono text-white/65">
                        <span>
                          {lvl.droneCount} Drones · {lvl.coreCount} Cores
                        </span>
                        {bestScore !== undefined && (
                          <span className="text-cyan-300">
                            {bestScore} pts ({bestTime}s)
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {panel === "howto" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-white">
                  Operative Briefing &amp; Controls
                </h2>
                <button
                  type="button"
                  onClick={() => setPanel("home")}
                  className="text-xs font-mono text-cyan-300 hover:underline"
                >
                  ← Back
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-black/45 p-4 space-y-2 text-xs font-mono text-slate-300">
                  <div className="text-cyan-300 uppercase tracking-wider mb-2">
                    Desktop Controls
                  </div>
                  <div>W / A / S / D or Arrows — Move</div>
                  <div>Mouse — 360° Look (Click to Lock Pointer)</div>
                  <div>Shift — Tactical Sprint (Consumes Energy)</div>
                  <div>Space — Jump (Clears Low Laser Beams)</div>
                  <div>E — Unlock Doors, Breach Phase-Walls &amp; Sync</div>
                  <div>ESC / P — Pause Simulation</div>
                </div>

                <div className="rounded-xl border border-white/10 bg-black/45 p-4 space-y-2 text-xs text-slate-300 leading-relaxed">
                  <div className="font-mono text-violet-300 uppercase tracking-wider mb-2">
                    Mission Rules
                  </div>
                  <p>1. Collect at least 50% of Sector Energy Cores to power the Exit Portal.</p>
                  <p>2. Grab golden Access Keys and press [E] at Secured Doors to unlock them.</p>
                  <p>3. Watch for purple-shimmering Phase-Walls — press [E] to open hidden shortcuts.</p>
                  <p>4. Break line-of-sight around corners to shake chasing Security Drones.</p>
                </div>
              </div>
            </div>
          )}

          {panel === "settings" && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-bold text-white">
                  Audio &amp; Graphics Calibration
                </h2>
                <button
                  type="button"
                  onClick={() => setPanel("home")}
                  className="text-xs font-mono text-cyan-300 hover:underline"
                >
                  ← Back
                </button>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                {/* Audio Controls */}
                <div className="rounded-xl border border-white/10 bg-black/45 p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-mono uppercase tracking-wider text-cyan-300">
                      Audio Engine
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateAudio({
                          ...saveData.audio,
                          muted: !saveData.audio.muted,
                        })
                      }
                      className={`rounded px-2.5 py-1 font-mono text-[11px] ${
                        saveData.audio.muted
                          ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                          : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      }`}
                    >
                      {saveData.audio.muted ? "MUTED" : "AUDIO ON"}
                    </button>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-white/75">
                      Master Volume ({Math.round(saveData.audio.masterVolume * 100)}%)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={saveData.audio.masterVolume}
                      onChange={(e) =>
                        onUpdateAudio({
                          ...saveData.audio,
                          masterVolume: Number(e.target.value),
                        })
                      }
                      className="w-full accent-cyan-400"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-white/75">
                      Ambience ({Math.round(saveData.audio.ambienceVolume * 100)}%)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={saveData.audio.ambienceVolume}
                      onChange={(e) =>
                        onUpdateAudio({
                          ...saveData.audio,
                          ambienceVolume: Number(e.target.value),
                        })
                      }
                      className="w-full accent-cyan-400"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-white/75">
                      SFX Volume ({Math.round(saveData.audio.sfxVolume * 100)}%)
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={saveData.audio.sfxVolume}
                      onChange={(e) =>
                        onUpdateAudio({
                          ...saveData.audio,
                          sfxVolume: Number(e.target.value),
                        })
                      }
                      className="w-full accent-cyan-400"
                    />
                  </label>
                </div>

                {/* Graphics Controls */}
                <div className="rounded-xl border border-white/10 bg-black/45 p-4 space-y-3 text-xs">
                  <div className="font-mono uppercase tracking-wider text-violet-300">
                    Rendering &amp; Controls
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-white/75">Quality Preset</span>
                    <div className="grid grid-cols-3 gap-2">
                      {(["low", "medium", "high"] as GraphicsQuality[]).map(
                        (q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() =>
                              onUpdateGraphics({
                                ...saveData.graphics,
                                quality: q,
                                bloomEnabled: q === "high",
                              })
                            }
                            className={`rounded-lg border py-1.5 font-mono uppercase text-[11px] transition ${
                              saveData.graphics.quality === q
                                ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                                : "border-white/10 bg-white/5 text-white/60 hover:text-white"
                            }`}
                          >
                            {q}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <label className="flex items-center justify-between pt-1">
                    <span className="text-white/75">Unreal Bloom Glow</span>
                    <input
                      type="checkbox"
                      checked={saveData.graphics.bloomEnabled}
                      onChange={(e) =>
                        onUpdateGraphics({
                          ...saveData.graphics,
                          bloomEnabled: e.target.checked,
                        })
                      }
                      className="h-4 w-4 accent-cyan-400"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-white/75">
                      Mouse Sensitivity ({saveData.graphics.mouseSensitivity.toFixed(1)}x)
                    </span>
                    <input
                      type="range"
                      min={0.4}
                      max={2.2}
                      step={0.1}
                      value={saveData.graphics.mouseSensitivity}
                      onChange={(e) =>
                        onUpdateGraphics({
                          ...saveData.graphics,
                          mouseSensitivity: Number(e.target.value),
                        })
                      }
                      className="w-full accent-violet-400"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
