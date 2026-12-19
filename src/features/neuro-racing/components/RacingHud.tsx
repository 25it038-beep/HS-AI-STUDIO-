"use client";

import React from "react";
import {
  Camera,
  Flame,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  AlertTriangle,
} from "lucide-react";
import type {
  CameraMode,
  ControlInput,
  GameSettings,
  RacingHudSnapshot,
  TimeOfDay,
  WeatherType,
} from "../types";
import { getVehicleById } from "../data/vehicles";
import { MiniMap } from "./MiniMap";

function formatTime(ms: number): string {
  const totalSec = Math.max(0, ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = Math.floor(totalSec % 60);
  const hundredths = Math.floor((totalSec * 100) % 100);
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
}

const CAMERA_NAMES: Record<CameraMode, string> = {
  chase: "Chase",
  close: "Close",
  hood: "Hood",
  cockpit: "Cockpit",
  trackside: "TV Cam",
  replay: "Orbit",
};

interface RacingHudProps {
  snap: RacingHudSnapshot;
  settings: GameSettings;
  onPause: () => void;
  onCycleCamera: () => void;
  onResetCar: () => void;
  onToggleMute: () => void;
  onTouchChange: (patch: Partial<ControlInput>) => void;
  onManualGear: (dir: "up" | "down") => void;
  onFreeDriveEnv: (weather: WeatherType, time: TimeOfDay) => void;
}

export function RacingHud({
  snap,
  settings,
  onPause,
  onCycleCamera,
  onResetCar,
  onToggleMute,
  onTouchChange,
  onManualGear,
  onFreeDriveEnv,
}: RacingHudProps) {
  const p = snap.player;
  const car = getVehicleById(snap.vehicleId);
  const speedValue =
    settings.units === "mph"
      ? Math.round(p.speedKmh * 0.621371)
      : Math.round(p.speedKmh);
  const rpmPct = Math.min(1, p.rpm / Math.max(1000, car.specs.redlineRpm));
  const arcTotal = 210;
  const arcDash = rpmPct * arcTotal;
  const gearLabel = p.gear === -1 ? "R" : p.gear === 0 ? "N" : String(p.gear);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-5 select-none">
      {/* Top Row: Race Standings & Quick Utility Controls */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left Telemetry */}
        <div className="flex items-center gap-2 sm:gap-3 rounded-xl border border-white/12 bg-[#070a12]/88 px-3 py-2 shadow-xl">
          {snap.mode !== "drift" && snap.mode !== "free_drive" && (
            <div className="pr-2 border-r border-white/12">
              <div className="text-[9px] font-mono uppercase tracking-[0.18em] text-slate-400">
                Pos
              </div>
              <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-white leading-none">
                <span className="text-cyan-400">{snap.playerPosition}</span>
                <span className="text-xs text-slate-400">/{snap.totalRacers}</span>
              </div>
            </div>
          )}

          {snap.mode !== "drift" && snap.mode !== "free_drive" && (
            <div className="pr-2 border-r border-white/12">
              <div className="text-[9px] font-mono uppercase tracking-[0.18em] text-slate-400">
                Lap
              </div>
              <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-white leading-none">
                {Math.min(snap.lapsTotal, p.lap)}
                <span className="text-xs text-slate-400">/{snap.lapsTotal}</span>
              </div>
            </div>
          )}

          <div>
            <div className="text-[9px] font-mono uppercase tracking-[0.18em] text-slate-400">
              {snap.mode === "drift"
                ? "Drift Time"
                : snap.mode === "free_drive"
                ? "Free Drive"
                : "Race Time"}
            </div>
            <div className="text-sm sm:text-base font-mono font-semibold tabular-nums text-slate-100 leading-tight">
              {snap.mode === "drift"
                ? formatTime(snap.driftRemainingMs)
                : formatTime(snap.elapsedRaceMs)}
            </div>
            {p.bestLapMs !== null && snap.mode !== "drift" && (
              <div className="text-[10px] font-mono text-amber-300 tabular-nums">
                BEST {formatTime(p.bestLapMs)}
              </div>
            )}
            {snap.mode === "drift" && (
              <div className="text-[10px] font-mono text-cyan-300 tabular-nums">
                SCORE {Math.round(p.driftScoreTotal).toLocaleString()}
              </div>
            )}
          </div>
        </div>

        {/* Top-Right Compact Action Strip */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          {snap.mode === "free_drive" && (
            <div className="hidden md:flex items-center gap-1 rounded-lg border border-white/12 bg-[#070a12]/88 px-2 py-1 text-[10px]">
              <select
                aria-label="Weather"
                value={snap.weather}
                onChange={(e) =>
                  onFreeDriveEnv(e.target.value as WeatherType, snap.timeOfDay)
                }
                className="bg-transparent text-slate-200 focus:outline-none"
              >
                <option className="bg-[#0b0f17]" value="clear">Clear</option>
                <option className="bg-[#0b0f17]" value="rain">Rain</option>
                <option className="bg-[#0b0f17]" value="heavy_rain">Storm</option>
                <option className="bg-[#0b0f17]" value="fog">Fog</option>
              </select>
              <span className="text-white/20">|</span>
              <select
                aria-label="Time of day"
                value={snap.timeOfDay}
                onChange={(e) =>
                  onFreeDriveEnv(snap.weather, e.target.value as TimeOfDay)
                }
                className="bg-transparent text-slate-200 focus:outline-none"
              >
                <option className="bg-[#0b0f17]" value="sunrise">Sunrise</option>
                <option className="bg-[#0b0f17]" value="day">Day</option>
                <option className="bg-[#0b0f17]" value="sunset">Sunset</option>
                <option className="bg-[#0b0f17]" value="night">Night</option>
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={onCycleCamera}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#070a12]/88 px-2.5 py-2 text-[11px] font-medium text-slate-200 hover:border-cyan-400/50 transition-colors"
            title="Cycle Camera (C)"
          >
            <Camera className="h-3.5 w-3.5 text-cyan-400" />
            <span className="hidden sm:inline">{CAMERA_NAMES[snap.cameraMode]}</span>
          </button>
          <button
            type="button"
            onClick={onResetCar}
            className="rounded-lg border border-white/12 bg-[#070a12]/88 p-2 text-slate-200 hover:border-amber-400/50 transition-colors"
            title="Reset to Track (R)"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="rounded-lg border border-white/12 bg-[#070a12]/88 p-2 text-slate-200 hover:border-white/30 transition-colors"
            title="Mute / Unmute"
          >
            {settings.muted ? (
              <VolumeX className="h-3.5 w-3.5 text-slate-500" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-cyan-400" />
            )}
          </button>
          <button
            type="button"
            onClick={onPause}
            className="rounded-lg border border-white/12 bg-[#070a12]/88 p-2 text-slate-200 hover:border-white/35 transition-colors"
            title="Pause (Esc)"
          >
            <Pause className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Center Transient Callouts */}
      <div className="flex flex-col items-center justify-center gap-2">
        {snap.phase === "countdown" && (
          <div className="text-7xl sm:text-8xl font-black font-mono tracking-wider text-white drop-shadow-[0_4px_24px_rgba(6,182,212,0.7)]">
            {snap.countdownValue > 0 ? snap.countdownValue : "GO!"}
          </div>
        )}

        {p.wrongWay && snap.phase === "racing" && (
          <div className="inline-flex items-center gap-2 rounded-lg border border-rose-400/60 bg-rose-950/90 px-4 py-1.5 text-sm font-bold uppercase tracking-[0.2em] text-rose-200">
            <AlertTriangle className="h-4 w-4" />
            Wrong Way
          </div>
        )}

        {p.driftScoreCurrent > 25 && snap.phase === "racing" && (
          <div className="rounded-lg border border-amber-400/50 bg-[#141008]/90 px-4 py-1 text-center">
            <span className="text-lg font-black font-mono text-amber-300 tabular-nums">
              +{Math.round(p.driftScoreCurrent).toLocaleString()}
            </span>
            <span className="ml-2 text-xs font-bold uppercase text-cyan-300">
              x{p.driftCombo} DRIFT
            </span>
          </div>
        )}
      </div>

      {/* Bottom Row: Minimap (Left) & Speedometer/RPM Cluster (Right) */}
      <div className="flex flex-col gap-2">
        <div className="flex items-end justify-between gap-2">
          <div className="flex flex-col gap-1.5">
            {settings.showMinimap && snap.minimapPoints.length > 0 && (
              <MiniMap points={snap.minimapPoints} racers={snap.minimapRacers} />
            )}
            <div className="hidden md:flex items-center gap-2 text-[10px] font-mono text-slate-400 bg-[#070a12]/80 border border-white/10 rounded px-2 py-1">
              <span>W/A/S/D Drive</span>
              <span>•</span>
              <span>SPACE Handbrake</span>
              <span>•</span>
              <span>SHIFT Nitro</span>
              <span>•</span>
              <span>C Cam</span>
            </div>
          </div>

          {/* Speedometer / Tachometer / Gear / Nitro */}
          <div className="flex items-end gap-2">
            {settings.manualGearbox && (
              <div className="pointer-events-auto flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => onManualGear("up")}
                  className="rounded border border-white/15 bg-[#070a12]/90 px-2.5 py-1 text-[10px] font-mono text-cyan-300"
                >
                  E ▲
                </button>
                <button
                  type="button"
                  onClick={() => onManualGear("down")}
                  className="rounded border border-white/15 bg-[#070a12]/90 px-2.5 py-1 text-[10px] font-mono text-slate-300"
                >
                  Q ▼
                </button>
              </div>
            )}

            <div className="relative flex flex-col items-end rounded-2xl border border-white/12 bg-[#070a12]/90 px-4 py-3 shadow-2xl min-w-[168px]">
              {/* Curved RPM Arc */}
              <div className="flex items-center gap-3">
                <div className="relative h-14 w-14 flex items-center justify-center">
                  <svg viewBox="0 0 80 80" className="h-14 w-14 -rotate-90">
                    <circle
                      cx="40"
                      cy="40"
                      r="33"
                      fill="none"
                      stroke="rgba(148,163,184,0.18)"
                      strokeWidth="6"
                      strokeDasharray={`${arcTotal} 300`}
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="33"
                      fill="none"
                      stroke={rpmPct > 0.88 ? "#ef4444" : rpmPct > 0.7 ? "#f59e0b" : "#06b6d4"}
                      strokeWidth="6"
                      strokeDasharray={`${arcDash} 300`}
                    />
                  </svg>
                  <span className="absolute text-xl font-black font-mono text-white">
                    {gearLabel}
                  </span>
                </div>

                <div className="text-right">
                  <div className="text-4xl font-black font-mono tabular-nums tracking-tight text-white leading-none">
                    {speedValue}
                  </div>
                  <div className="mt-0.5 text-[10px] font-mono uppercase tracking-[0.2em] text-cyan-400">
                    {settings.units === "mph" ? "MPH" : "KM/H"}
                  </div>
                </div>
              </div>

              {/* Nitro Gauge */}
              <div className="mt-2 w-full space-y-1">
                <div className="flex items-center justify-between text-[9px] font-mono uppercase tracking-wider text-slate-400">
                  <span className="inline-flex items-center gap-1 text-cyan-300">
                    <Flame className="h-2.5 w-2.5" />
                    Nitro
                  </span>
                  <span className="tabular-nums">{Math.round(p.nitro)}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className={`h-full transition-all duration-75 ${
                      p.nitroActive ? "bg-amber-400" : "bg-cyan-400"
                    }`}
                    style={{ width: `${Math.round(p.nitro)}%` }}
                  />
                </div>
              </div>

              {/* Compact Status Assists & Damage */}
              <div className="mt-2 flex items-center justify-between w-full text-[9px] font-mono uppercase tracking-wider">
                <div className="flex gap-1.5">
                  <span className={p.absActive ? "text-amber-300" : "text-slate-500"}>
                    ABS
                  </span>
                  <span className={p.tcsActive ? "text-amber-300" : "text-slate-500"}>
                    TCS
                  </span>
                  <span className="text-slate-400">{p.surface}</span>
                </div>
                <span className={p.damage > 45 ? "text-rose-400" : "text-slate-400"}>
                  DMG {Math.round(p.damage)}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Responsive Mobile Touch Controls (shown on touch/small screens) */}
        <div className="pointer-events-auto flex md:hidden items-center justify-between gap-2 pt-1 touch-none">
          <div className="flex gap-2">
            <button
              type="button"
              onPointerDown={() => onTouchChange({ steer: -1 })}
              onPointerUp={() => onTouchChange({ steer: 0 })}
              onPointerLeave={() => onTouchChange({ steer: 0 })}
              onPointerCancel={() => onTouchChange({ steer: 0 })}
              className="h-14 w-16 rounded-xl border border-white/20 bg-[#070a12]/88 text-xl font-bold text-white active:bg-cyan-500/30"
              aria-label="Steer left"
            >
              ◀
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchChange({ steer: 1 })}
              onPointerUp={() => onTouchChange({ steer: 0 })}
              onPointerLeave={() => onTouchChange({ steer: 0 })}
              onPointerCancel={() => onTouchChange({ steer: 0 })}
              className="h-14 w-16 rounded-xl border border-white/20 bg-[#070a12]/88 text-xl font-bold text-white active:bg-cyan-500/30"
              aria-label="Steer right"
            >
              ▶
            </button>
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onPointerDown={() => onTouchChange({ handbrake: true })}
              onPointerUp={() => onTouchChange({ handbrake: false })}
              onPointerLeave={() => onTouchChange({ handbrake: false })}
              onPointerCancel={() => onTouchChange({ handbrake: false })}
              className="h-14 px-3 rounded-xl border border-amber-400/40 bg-[#1a1409]/88 text-[10px] font-bold uppercase text-amber-200 active:bg-amber-400/30"
            >
              Drift
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchChange({ nitro: true })}
              onPointerUp={() => onTouchChange({ nitro: false })}
              onPointerLeave={() => onTouchChange({ nitro: false })}
              onPointerCancel={() => onTouchChange({ nitro: false })}
              className="h-14 px-3 rounded-xl border border-cyan-400/40 bg-[#09181f]/88 text-[10px] font-bold uppercase text-cyan-200 active:bg-cyan-400/30"
            >
              Boost
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchChange({ brake: 1 })}
              onPointerUp={() => onTouchChange({ brake: 0 })}
              onPointerLeave={() => onTouchChange({ brake: 0 })}
              onPointerCancel={() => onTouchChange({ brake: 0 })}
              className="h-14 w-14 rounded-xl border border-rose-400/40 bg-[#1f0c10]/88 text-[10px] font-bold uppercase text-rose-200 active:bg-rose-500/30"
            >
              Brk
            </button>
            <button
              type="button"
              onPointerDown={() => onTouchChange({ throttle: 1 })}
              onPointerUp={() => onTouchChange({ throttle: 0 })}
              onPointerLeave={() => onTouchChange({ throttle: 0 })}
              onPointerCancel={() => onTouchChange({ throttle: 0 })}
              className="h-14 w-16 rounded-xl border border-emerald-400/40 bg-[#091f14]/88 text-[10px] font-bold uppercase text-emerald-200 active:bg-emerald-500/30"
            >
              Gas
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
