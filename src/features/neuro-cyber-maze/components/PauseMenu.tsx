"use client";

import { useState } from "react";
import {
  AudioSettings,
  GraphicsQuality,
  GraphicsSettings,
} from "../utils/gameConfig";
import { NeuroMazeSaveData } from "../utils/saveManager";

interface PauseMenuProps {
  saveData: NeuroMazeSaveData;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onExitToDashboard: () => void;
  onUpdateAudio: (audio: AudioSettings) => void;
  onUpdateGraphics: (graphics: GraphicsSettings) => void;
}

export function PauseMenu({
  saveData,
  onResume,
  onRestart,
  onMainMenu,
  onExitToDashboard,
  onUpdateAudio,
  onUpdateGraphics,
}: PauseMenuProps) {
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="neuro-glass w-full max-w-md rounded-2xl border border-cyan-400/30 p-6 sm:p-7">
        <div className="text-center">
          <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-cyan-300">
            Simulation Suspended
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold text-white">
            NEURO: CYBER MAZE
          </h2>
        </div>

        {!showSettings ? (
          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={onResume}
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 py-3 text-sm font-bold text-slate-950 transition hover:brightness-110"
            >
              Resume Mission
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-medium text-white hover:bg-white/10 transition"
            >
              Restart Level
            </button>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-medium text-white hover:bg-white/10 transition"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-medium text-white/80 hover:bg-white/10 transition"
            >
              Sector Menu
            </button>
            <button
              type="button"
              onClick={onExitToDashboard}
              className="mt-1 rounded-xl border border-rose-500/35 bg-rose-500/10 py-2.5 text-sm font-medium text-rose-200 hover:bg-rose-500/20 transition"
            >
              Exit to HS AI Dashboard
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono uppercase tracking-wider text-cyan-300">
                Quick Calibration
              </span>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="font-mono text-cyan-300 hover:underline"
              >
                ← Back
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-white/80">Mute Audio</span>
              <input
                type="checkbox"
                checked={saveData.audio.muted}
                onChange={(e) =>
                  onUpdateAudio({ ...saveData.audio, muted: e.target.checked })
                }
                className="h-4 w-4 accent-cyan-400"
              />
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

            <div className="grid grid-cols-3 gap-2 pt-1">
              {(["low", "medium", "high"] as GraphicsQuality[]).map((q) => (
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
                  className={`rounded-lg border py-1.5 font-mono uppercase text-[11px] ${
                    saveData.graphics.quality === q
                      ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                      : "border-white/10 bg-white/5 text-white/60"
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
