"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Compass,
  Flag,
  Flame,
  Gauge,
  Globe,
  Play,
  RotateCcw,
  Settings,
  Timer,
  Trophy,
  Wrench,
  X,
} from "lucide-react";
import {
  DEFAULT_UPGRADES,
  DIFFICULTY_CONFIG,
  type AIDifficulty,
  type CareerEvent,
  type GameMode,
  type GameSettings,
  type GraphicsQuality,
  type PlayerSaveData,
  type RacingHudSnapshot,
  type TimeOfDay,
  type TrackId,
  type UpgradeKey,
  type VehicleCustomization,
  type WeatherType,
} from "../types";
import { CAREER_EVENTS } from "../data/career";
import { TRACK_CATALOG } from "../data/tracks";
import { getVehicleById, VEHICLE_CATALOG } from "../data/vehicles";
import {
  createDefaultCustomization,
  createDefaultSave,
  loadPlayerSave,
  savePlayerData,
} from "../utils/saveSystem";
import { NeuroRacingEngine } from "../engine/NeuroRacingEngine";
import { RacingHud } from "./RacingHud";
import { GarageOverlay } from "./GarageOverlay";
import { MultiplayerLobby } from "./MultiplayerLobby";

function formatClock(ms: number): string {
  const s = Math.max(0, ms / 1000);
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  const h = Math.floor((s * 100) % 100);
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}.${String(h).padStart(2, "0")}`;
}

export function NeuroRacingShell() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<NeuroRacingEngine | null>(null);
  const activeRoomRef = useRef<{ code: string; playerName: string } | null>(null);

  const [save, setSave] = useState<PlayerSaveData>(() => createDefaultSave());
  const [snap, setSnap] = useState<RacingHudSnapshot | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Quick setup form state
  const [setupMode, setSetupMode] = useState<GameMode>("quick_race");
  const [setupTrack, setSetupTrack] = useState<TrackId>("neon-city");
  const [setupLaps, setSetupLaps] = useState(3);
  const [setupAICount, setSetupAICount] = useState(4);
  const [setupDiff, setSetupDiff] = useState<AIDifficulty>("professional");
  const [setupWeather, setSetupWeather] = useState<WeatherType>("rain");
  const [setupTime, setSetupTime] = useState<TimeOfDay>("night");

  const updateSave = useCallback(
    (updater: (prev: PlayerSaveData) => PlayerSaveData) => {
      setSave((prev) => {
        const next = updater(prev);
        savePlayerData(next);
        engineRef.current?.syncSaveData(next);
        return next;
      });
    },
    []
  );

  // Mount isolated 3D engine once with persisted localStorage save
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const loaded = loadPlayerSave();
    // Defer state sync via engine callback on first snapshot instead of synchronous setState
    const engine = new NeuroRacingEngine(mount, loaded, {
      onSnapshot: (s) => setSnap(s),
      onSaveUpdate: (updater) => {
        setSave((prev) => {
          const next = updater(prev);
          savePlayerData(next);
          return next;
        });
      },
      onWebGLError: (msg) => setWebglError(msg),
    });
    engineRef.current = engine;

    const t = window.setTimeout(() => {
      setSave(loaded);
    }, 0);

    return () => {
      window.clearTimeout(t);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Submit verified lap to room API when finishing a multiplayer room run
  useEffect(() => {
    if (
      snap?.phase === "finished" &&
      activeRoomRef.current &&
      snap.player.bestLapMs
    ) {
      const { code, playerName } = activeRoomRef.current;
      activeRoomRef.current = null;
      void fetch("/api/neuro-racing/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "submit_result",
          code,
          playerName,
          bestLapMs: snap.player.bestLapMs,
        }),
      });
    }
  }, [snap?.phase, snap?.player.bestLapMs]);

  const handleSettingChange = useCallback(
    (patch: Partial<GameSettings>) => {
      updateSave((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
    },
    [updateSave]
  );

  const launchModeSetup = useCallback((mode: GameMode) => {
    engineRef.current?.unlockAudio();
    setSetupMode(mode);
    const defaultTrack =
      mode === "drift"
        ? "mountain-pass"
        : mode === "time_attack"
        ? "grand-prix"
        : mode === "free_drive"
        ? "coastal-highway"
        : "neon-city";
    setSetupTrack(defaultTrack);
    const td = TRACK_CATALOG.find((t) => t.id === defaultTrack)!;
    setSetupWeather(td.defaultWeather);
    setSetupTime(td.defaultTime);
    setSetupLaps(mode === "time_attack" ? 3 : mode === "quick_race" ? 3 : 2);
    setSetupAICount(mode === "quick_race" ? 4 : 0);
    engineRef.current?.setPhase("quick_setup");
  }, []);

  const launchCareerEvent = useCallback(
    (ev: CareerEvent) => {
      engineRef.current?.unlockAudio();
      activeRoomRef.current = null;
      engineRef.current?.startRace({
        mode: ev.mode,
        trackId: ev.trackId,
        vehicleId: save.selectedVehicleId,
        laps: ev.laps,
        aiCount: ev.mode === "quick_race" ? 5 : 0,
        difficulty: ev.difficulty,
        weather: ev.weather,
        timeOfDay: ev.timeOfDay,
        careerEvent: ev,
      });
    },
    [save.selectedVehicleId]
  );

  const handleQuickLaunch = useCallback(() => {
    engineRef.current?.unlockAudio();
    activeRoomRef.current = null;
    engineRef.current?.startRace({
      mode: setupMode,
      trackId: setupTrack,
      vehicleId: save.selectedVehicleId,
      laps: setupLaps,
      aiCount: setupMode === "quick_race" ? setupAICount : 0,
      difficulty: setupDiff,
      weather: setupWeather,
      timeOfDay: setupTime,
    });
  }, [
    setupMode,
    setupTrack,
    setupLaps,
    setupAICount,
    setupDiff,
    setupWeather,
    setupTime,
    save.selectedVehicleId,
  ]);

  const handleInstantStart = useCallback(() => {
    engineRef.current?.unlockAudio();
    activeRoomRef.current = null;
    engineRef.current?.startRace({
      mode: "quick_race",
      trackId: "neon-city",
      vehicleId: save.selectedVehicleId,
      laps: 3,
      aiCount: 4,
      difficulty: "professional",
      weather: "rain",
      timeOfDay: "night",
    });
  }, [save.selectedVehicleId]);

  const handleGarageSelectVehicle = useCallback(
    (id: string) => {
      const unlocked = save.unlockedVehicleIds.includes(id);
      if (unlocked) {
        updateSave((prev) => ({ ...prev, selectedVehicleId: id }));
      } else {
        engineRef.current?.rebuildShowroomCar(id);
        setSave((prev) => ({ ...prev, selectedVehicleId: id }));
      }
    },
    [save.unlockedVehicleIds, updateSave]
  );

  const handleGarageBuyVehicle = useCallback(
    (id: string, price: number) => {
      updateSave((prev) => {
        if (prev.unlockedVehicleIds.includes(id) || prev.credits < price) return prev;
        return {
          ...prev,
          credits: prev.credits - price,
          unlockedVehicleIds: [...prev.unlockedVehicleIds, id],
          selectedVehicleId: id,
        };
      });
    },
    [updateSave]
  );

  const handleGarageCustom = useCallback(
    (vehicleId: string, patch: Partial<VehicleCustomization>) => {
      updateSave((prev) => ({
        ...prev,
        customizations: {
          ...prev.customizations,
          [vehicleId]: {
            ...(prev.customizations[vehicleId] ?? createDefaultCustomization(vehicleId)),
            ...patch,
          },
        },
      }));
    },
    [updateSave]
  );

  const handleGarageUpgrade = useCallback(
    (vehicleId: string, key: UpgradeKey, cost: number) => {
      updateSave((prev) => {
        const cur = prev.upgrades[vehicleId] ?? { ...DEFAULT_UPGRADES };
        if ((cur[key] ?? 0) >= 5 || prev.credits < cost) return prev;
        return {
          ...prev,
          credits: prev.credits - cost,
          upgrades: {
            ...prev.upgrades,
            [vehicleId]: { ...cur, [key]: (cur[key] ?? 0) + 1 },
          },
        };
      });
    },
    [updateSave]
  );

  if (webglError) {
    return (
      <div className="min-h-screen w-full bg-[#060910] text-slate-100 flex flex-col items-center justify-center p-6 text-center gap-4">
        <div className="rounded-2xl border border-amber-400/35 bg-[#0d121d] p-8 max-w-md space-y-3">
          <h1 className="text-2xl font-black tracking-widest uppercase text-white">
            NEURO RACING
          </h1>
          <p className="text-sm text-amber-200">{webglError}</p>
          <p className="text-xs text-slate-400">
            Enable hardware acceleration or try a modern WebGL-enabled browser to launch the 3D racing engine.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 text-xs font-bold uppercase text-[#060910]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to HS AI Solutions
          </Link>
        </div>
      </div>
    );
  }

  const phase = snap?.phase ?? "intro";
  const selectedCar = getVehicleById(save.selectedVehicleId);
  const effectiveSelectedId = save.unlockedVehicleIds.includes(save.selectedVehicleId)
    ? save.selectedVehicleId
    : "apex-gt";

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#06080e] text-slate-100 select-none">
      {/* Isolated Full-Viewport WebGL Mount */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {/* 1. CINEMATIC INTRO OVERLAY */}
      {phase === "intro" && (
        <div
          onClick={() => engineRef.current?.skipIntro()}
          className="fixed inset-0 z-30 flex flex-col items-center justify-between p-8 cursor-pointer bg-gradient-to-t from-[#05070e]/90 via-transparent to-[#05070e]/70"
        >
          <div className="text-[11px] font-mono uppercase tracking-[0.35em] text-slate-300">
            HS AI Solutions Presents
          </div>
          <div className="text-center space-y-2">
            <h1 className="text-5xl sm:text-7xl font-black tracking-[0.18em] uppercase text-white drop-shadow-[0_4px_32px_rgba(6,182,212,0.55)]">
              NEURO RACING
            </h1>
            <p className="text-xs sm:text-sm font-mono uppercase tracking-[0.4em] text-cyan-300">
              Beyond The Limit.
            </p>
          </div>
          <div className="rounded-full border border-white/20 bg-[#070a12]/80 px-4 py-1.5 text-[11px] font-mono uppercase tracking-[0.22em] text-slate-200">
            Click or Press Space to Enter
          </div>
        </div>
      )}

      {/* 2. MAIN MENU (Clean Left Rail — Showroom Hypercar Unobstructed!) */}
      {phase === "menu" && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 bg-gradient-to-r from-[#05080f]/92 via-[#05080f]/35 to-transparent">
          {/* Top Brand + Player Balance */}
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.32em] text-cyan-400">
                <span>HS AI Solutions</span>
                <span className="text-white/25">•</span>
                <Link
                  href="/"
                  className="pointer-events-auto text-slate-300 hover:text-white underline underline-offset-4"
                >
                  Exit Game
                </Link>
              </div>
              <h1 className="mt-1 text-3xl sm:text-5xl font-black tracking-[0.12em] uppercase text-white leading-none">
                NEURO <span className="text-cyan-400">RACING</span>
              </h1>
              <p className="mt-1 text-[11px] font-mono uppercase tracking-[0.32em] text-slate-300">
                Beyond The Limit.
              </p>
            </div>

            <div className="pointer-events-auto flex items-center gap-2">
              <div className="rounded-lg border border-amber-400/35 bg-[#0e0c08]/90 px-3 py-1.5 text-xs font-mono font-bold text-amber-300 tabular-nums">
                {save.credits.toLocaleString()} CR
              </div>
              <div className="hidden sm:block rounded-lg border border-white/12 bg-[#070a12]/90 px-3 py-1.5 text-xs font-mono text-slate-200">
                LVL {save.level}
              </div>
            </div>
          </div>

          {/* Left Navigation Stack */}
          <div className="pointer-events-auto flex flex-col gap-2 w-full max-w-xs">
            <button
              type="button"
              onClick={handleInstantStart}
              className="group flex items-center justify-between rounded-xl bg-cyan-400 px-5 py-3.5 text-sm font-black uppercase tracking-[0.18em] text-[#05080f] hover:bg-cyan-300 transition-colors shadow-xl"
            >
              <span className="inline-flex items-center gap-2.5">
                <Play className="h-4 w-4 fill-current" />
                Start Racing
              </span>
              <span className="text-[10px] font-mono opacity-75">Neon City</span>
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => engineRef.current?.setPhase("career_select")}
                className="flex items-center gap-2 rounded-lg border border-white/12 bg-[#090d16]/90 px-3 py-2.5 text-xs font-semibold text-white hover:border-cyan-400/60 transition-colors"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-400" />
                Career
              </button>
              <button
                type="button"
                onClick={() => launchModeSetup("quick_race")}
                className="flex items-center gap-2 rounded-lg border border-white/12 bg-[#090d16]/90 px-3 py-2.5 text-xs font-semibold text-white hover:border-cyan-400/60 transition-colors"
              >
                <Flag className="h-3.5 w-3.5 text-cyan-400" />
                Quick Race
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.setPhase("multiplayer_lobby")}
                className="flex items-center gap-2 rounded-lg border border-white/12 bg-[#090d16]/90 px-3 py-2.5 text-xs font-semibold text-white hover:border-cyan-400/60 transition-colors"
              >
                <Globe className="h-3.5 w-3.5 text-emerald-400" />
                Multiplayer
              </button>
              <button
                type="button"
                onClick={() => launchModeSetup("drift")}
                className="flex items-center gap-2 rounded-lg border border-white/12 bg-[#090d16]/90 px-3 py-2.5 text-xs font-semibold text-white hover:border-cyan-400/60 transition-colors"
              >
                <Flame className="h-3.5 w-3.5 text-orange-400" />
                Drift
              </button>
              <button
                type="button"
                onClick={() => launchModeSetup("time_attack")}
                className="flex items-center gap-2 rounded-lg border border-white/12 bg-[#090d16]/90 px-3 py-2.5 text-xs font-semibold text-white hover:border-cyan-400/60 transition-colors"
              >
                <Timer className="h-3.5 w-3.5 text-purple-400" />
                Time Attack
              </button>
              <button
                type="button"
                onClick={() => launchModeSetup("free_drive")}
                className="flex items-center gap-2 rounded-lg border border-white/12 bg-[#090d16]/90 px-3 py-2.5 text-xs font-semibold text-white hover:border-cyan-400/60 transition-colors"
              >
                <Compass className="h-3.5 w-3.5 text-sky-400" />
                Free Drive
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.setPhase("garage")}
                className="flex items-center gap-2 rounded-lg border border-amber-400/35 bg-[#12100a]/90 px-3 py-2.5 text-xs font-semibold text-amber-200 hover:border-amber-400 transition-colors"
              >
                <Wrench className="h-3.5 w-3.5 text-amber-400" />
                Garage
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex items-center gap-2 rounded-lg border border-white/12 bg-[#090d16]/90 px-3 py-2.5 text-xs font-semibold text-slate-200 hover:border-white/35 transition-colors"
              >
                <Settings className="h-3.5 w-3.5 text-slate-300" />
                Settings
              </button>
            </div>
          </div>

          {/* Bottom-Right Selected Machine Spec Badge */}
          <div className="flex items-end justify-between">
            <div className="text-[10px] font-mono text-slate-400">
              Races {save.totalRaces} · Wins {save.totalWins} · {save.totalDistanceKm.toFixed(1)} km
            </div>
            <div className="hidden sm:flex items-center gap-4 rounded-xl border border-white/12 bg-[#070a12]/88 px-4 py-2.5 text-right">
              <div>
                <div className="text-[9px] font-mono uppercase tracking-[0.2em] text-cyan-400">
                  Active Vehicle · {selectedCar.classType}
                </div>
                <div className="text-base font-bold text-white">{selectedCar.name}</div>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono text-slate-300 border-l border-white/12 pl-3">
                <div>
                  <Gauge className="h-3.5 w-3.5 text-amber-400 inline mr-1" />
                  {selectedCar.specs.maxSpeedKmh}
                </div>
                <div>{selectedCar.specs.horsepower} HP</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. CAREER CHAMPIONSHIP SELECT */}
      {phase === "career_select" && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#05070e]/82">
          <div className="w-full max-w-3xl rounded-2xl border border-white/14 bg-[#0a0e18] p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => engineRef.current?.setPhase("menu")}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/8"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Menu
                </button>
                <div>
                  <h2 className="text-xl font-black uppercase tracking-wider text-white">
                    Career Championship
                  </h2>
                  <p className="text-xs text-slate-400">
                    Complete all 5 stages to unlock every hypercar & prototype racer.
                  </p>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-amber-300">
                {save.completedCareerIds.length} / {CAREER_EVENTS.length} Cleared
              </span>
            </div>

            <div className="space-y-2.5">
              {CAREER_EVENTS.map((ev) => {
                const done = save.completedCareerIds.includes(ev.id);
                const tr = TRACK_CATALOG.find((t) => t.id === ev.trackId)!;
                const unlockCar = ev.unlockVehicleId
                  ? VEHICLE_CATALOG.find((v) => v.id === ev.unlockVehicleId)
                  : null;
                return (
                  <div
                    key={ev.id}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
                      done
                        ? "border-emerald-400/35 bg-emerald-950/15"
                        : "border-white/12 bg-white/3"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                          Tier {ev.tier} · {ev.mode.replace("_", " ")}
                        </span>
                        {done && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" /> Completed
                          </span>
                        )}
                      </div>
                      <div className="text-base font-bold text-white">{ev.title}</div>
                      <div className="text-xs text-slate-400">
                        {tr.name} · {ev.laps} Laps · {DIFFICULTY_CONFIG[ev.difficulty].label} · {ev.weather}/{ev.timeOfDay}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right text-[11px] font-mono">
                        <div className="text-amber-300 font-bold">
                          +{ev.rewardCredits.toLocaleString()} CR
                        </div>
                        {unlockCar && (
                          <div className="text-cyan-300">Unlocks {unlockCar.name}</div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => launchCareerEvent(ev)}
                        className="rounded-lg bg-cyan-400 px-4 py-2 text-xs font-bold uppercase text-[#05080f] hover:bg-cyan-300"
                      >
                        Race
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 4. QUICK RACE / DRIFT / TIME ATTACK / FREE DRIVE SETUP */}
      {phase === "quick_setup" && (
        <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#05070e]/82">
          <div className="w-full max-w-3xl rounded-2xl border border-white/14 bg-[#0a0e18] p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => engineRef.current?.setPhase("menu")}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/12 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-white/8"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Menu
                </button>
                <h2 className="text-xl font-black uppercase tracking-wider text-white">
                  {setupMode.replace("_", " ")} Setup
                </h2>
              </div>
              <span className="text-xs font-mono text-cyan-300">
                {getVehicleById(effectiveSelectedId).name}
              </span>
            </div>

            {/* Track Selection Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {TRACK_CATALOG.map((tr) => {
                const active = setupTrack === tr.id;
                const best = save.bestLapTimes[tr.id];
                return (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => {
                      setSetupTrack(tr.id);
                      setSetupWeather(tr.defaultWeather);
                      setSetupTime(tr.defaultTime);
                    }}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? "border-cyan-400 bg-cyan-500/15"
                        : "border-white/10 bg-white/3 hover:bg-white/6"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                      <span style={{ color: tr.accentColor }}>{tr.difficultyLabel}</span>
                      <span className="text-slate-400">{tr.lengthLabel}</span>
                    </div>
                    <div className="mt-1 font-bold text-white text-sm">{tr.name}</div>
                    <div className="text-[11px] text-slate-400 line-clamp-1">
                      {tr.subtitle}
                    </div>
                    {best && (
                      <div className="mt-1 text-[10px] font-mono text-amber-300">
                        Best: {formatClock(best)}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Race Options */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {setupMode !== "drift" && setupMode !== "free_drive" && (
                <label className="space-y-1">
                  <span className="text-[10px] font-mono uppercase text-slate-400">Laps</span>
                  <select
                    value={setupLaps}
                    onChange={(e) => setSetupLaps(Number(e.target.value))}
                    className="w-full rounded-lg border border-white/12 bg-[#0f1420] px-2.5 py-2 text-white"
                  >
                    {[1, 2, 3, 5, 7].map((n) => (
                      <option key={n} value={n}>{n} Laps</option>
                    ))}
                  </select>
                </label>
              )}

              {setupMode === "quick_race" && (
                <>
                  <label className="space-y-1">
                    <span className="text-[10px] font-mono uppercase text-slate-400">Opponents</span>
                    <select
                      value={setupAICount}
                      onChange={(e) => setSetupAICount(Number(e.target.value))}
                      className="w-full rounded-lg border border-white/12 bg-[#0f1420] px-2.5 py-2 text-white"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>{n} AI Drivers</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] font-mono uppercase text-slate-400">AI Skill</span>
                    <select
                      value={setupDiff}
                      onChange={(e) => setSetupDiff(e.target.value as AIDifficulty)}
                      className="w-full rounded-lg border border-white/12 bg-[#0f1420] px-2.5 py-2 text-white"
                    >
                      {(Object.keys(DIFFICULTY_CONFIG) as AIDifficulty[]).map((d) => (
                        <option key={d} value={d}>{DIFFICULTY_CONFIG[d].label}</option>
                      ))}
                    </select>
                  </label>
                </>
              )}

              <label className="space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400">Weather</span>
                <select
                  value={setupWeather}
                  onChange={(e) => setSetupWeather(e.target.value as WeatherType)}
                  className="w-full rounded-lg border border-white/12 bg-[#0f1420] px-2.5 py-2 text-white"
                >
                  <option value="clear">Clear</option>
                  <option value="rain">Rain</option>
                  <option value="heavy_rain">Heavy Rain</option>
                  <option value="fog">Fog</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[10px] font-mono uppercase text-slate-400">Time</span>
                <select
                  value={setupTime}
                  onChange={(e) => setSetupTime(e.target.value as TimeOfDay)}
                  className="w-full rounded-lg border border-white/12 bg-[#0f1420] px-2.5 py-2 text-white"
                >
                  <option value="sunrise">Sunrise</option>
                  <option value="day">Day</option>
                  <option value="sunset">Sunset</option>
                  <option value="night">Night</option>
                </select>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => engineRef.current?.setPhase("garage")}
                className="rounded-lg border border-white/15 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/8"
              >
                Change Car
              </button>
              <button
                type="button"
                onClick={handleQuickLaunch}
                className="inline-flex items-center gap-2 rounded-lg bg-cyan-400 px-6 py-2.5 text-sm font-black uppercase tracking-wider text-[#05080f] hover:bg-cyan-300"
              >
                <Play className="h-4 w-4 fill-current" />
                Launch Race
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. MULTIPLAYER LOBBY */}
      {phase === "multiplayer_lobby" && (
        <MultiplayerLobby
          onBack={() => engineRef.current?.setPhase("menu")}
          onStartRoomRun={(trackId, laps, roomCode, playerName) => {
            activeRoomRef.current = { code: roomCode, playerName };
            engineRef.current?.startRace({
              mode: "time_attack",
              trackId,
              vehicleId: effectiveSelectedId,
              laps,
              aiCount: 0,
              difficulty: "professional",
              weather: "clear",
              timeOfDay: "day",
            });
          }}
        />
      )}

      {/* 6. GARAGE */}
      {phase === "garage" && (
        <GarageOverlay
          save={save}
          lighting={snap?.garageLighting ?? "showroom"}
          onBack={() => {
            if (!save.unlockedVehicleIds.includes(save.selectedVehicleId)) {
              updateSave((prev) => ({ ...prev, selectedVehicleId: "apex-gt" }));
            }
            engineRef.current?.setPhase("menu");
          }}
          onDriveNow={() => launchModeSetup("quick_race")}
          onLightingChange={(p) => engineRef.current?.setGarageLighting(p)}
          onSelectVehicle={handleGarageSelectVehicle}
          onBuyVehicle={handleGarageBuyVehicle}
          onUpdateCustom={handleGarageCustom}
          onUpgrade={handleGarageUpgrade}
        />
      )}

      {/* 7. ACTIVE RACING HUD */}
      {snap && (phase === "countdown" || phase === "racing") && (
        <RacingHud
          snap={snap}
          settings={save.settings}
          onPause={() => engineRef.current?.setPhase("paused")}
          onCycleCamera={() => engineRef.current?.cycleCamera()}
          onResetCar={() => engineRef.current?.resetPlayerVehicle()}
          onToggleMute={() => handleSettingChange({ muted: !save.settings.muted })}
          onTouchChange={(patch) => engineRef.current?.setTouchInput(patch)}
          onManualGear={(dir) => engineRef.current?.triggerManualGear(dir)}
          onFreeDriveEnv={(w, t) => engineRef.current?.setEnvironmentLive(w, t)}
        />
      )}

      {/* 8. PAUSE MENU */}
      {phase === "paused" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060b]/78 p-4">
          <div className="w-full max-w-xs rounded-2xl border border-white/15 bg-[#0a0e18] p-6 space-y-3 text-center shadow-2xl">
            <h2 className="text-2xl font-black uppercase tracking-[0.2em] text-white">
              Paused
            </h2>
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => engineRef.current?.setPhase("racing")}
                className="w-full rounded-lg bg-cyan-400 py-2.5 text-sm font-bold uppercase text-[#05080f] hover:bg-cyan-300"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.restartRace()}
                className="w-full rounded-lg border border-white/15 py-2 text-xs font-semibold text-white hover:bg-white/8"
              >
                Restart Race
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="w-full rounded-lg border border-white/15 py-2 text-xs font-semibold text-slate-200 hover:bg-white/8"
              >
                Settings
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.setPhase("menu")}
                className="w-full rounded-lg border border-rose-400/35 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/15"
              >
                Exit to Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. FINISH RESULTS MODAL */}
      {phase === "finished" && snap && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#04060b]/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-cyan-400/35 bg-[#0a0e18] p-6 shadow-2xl space-y-4">
            <div className="text-center">
              <Trophy className="mx-auto h-10 w-10 text-amber-400 mb-1" />
              <div className="text-[10px] font-mono uppercase tracking-[0.28em] text-cyan-300">
                {snap.mode === "drift" ? "Drift Run Complete" : "Checkered Flag"}
              </div>
              <h2 className="text-3xl font-black uppercase tracking-wider text-white">
                {snap.mode === "drift"
                  ? `${Math.round(snap.player.driftScoreTotal).toLocaleString()} PTS`
                  : `P${snap.playerPosition} Finish`}
              </h2>
            </div>

            {snap.rewardSummary && (
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-white/4 p-3 text-center font-mono text-xs">
                <div>
                  <div className="text-[10px] font-sans uppercase text-slate-400">Earned</div>
                  <div className="text-amber-300 font-bold text-base">
                    +{snap.rewardSummary.creditsEarned.toLocaleString()} CR
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-sans uppercase text-slate-400">XP Gained</div>
                  <div className="text-cyan-300 font-bold text-base">
                    +{snap.rewardSummary.xpEarned} XP
                  </div>
                </div>
                {snap.rewardSummary.unlockedCarName && (
                  <div className="col-span-2 text-emerald-300 font-sans font-semibold pt-1">
                    Vehicle Unlocked: {snap.rewardSummary.unlockedCarName}
                  </div>
                )}
                {snap.rewardSummary.isNewBestLap && (
                  <div className="col-span-2 text-amber-200 font-sans font-semibold">
                    New Track Best Lap & Ghost Saved!
                  </div>
                )}
              </div>
            )}

            <div className="space-y-1 max-h-40 overflow-y-auto text-xs">
              {snap.racers.map((r) => (
                <div
                  key={r.id}
                  className={`flex items-center justify-between rounded px-2.5 py-1.5 ${
                    r.isPlayer ? "bg-cyan-500/18 text-white font-semibold" : "text-slate-300"
                  }`}
                >
                  <span>
                    {r.position}. {r.name} {r.isAI ? "(AI)" : ""}
                  </span>
                  <span className="font-mono">
                    {snap.mode === "drift"
                      ? `${r.driftScore.toLocaleString()} pts`
                      : r.bestLapMs
                      ? formatClock(r.bestLapMs)
                      : formatClock(r.raceTimeMs)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => engineRef.current?.restartRace()}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-cyan-400 py-2.5 text-xs font-black uppercase text-[#05080f] hover:bg-cyan-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Race Again
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.setPhase("menu")}
                className="flex-1 rounded-lg border border-white/15 py-2.5 text-xs font-semibold text-white hover:bg-white/8"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10. SETTINGS MODAL */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#04060b]/80 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0a0e18] p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <h2 className="text-base font-bold uppercase tracking-wider text-white">
                Settings
              </h2>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-white/8 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="text-[10px] font-mono uppercase text-slate-400">
                Graphics Quality
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(["low", "medium", "high", "ultra"] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSettingChange({ quality: q })}
                    className={`rounded-lg border py-1.5 uppercase font-semibold ${
                      save.settings.quality === q
                        ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                        : "border-white/10 text-slate-400"
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex justify-between">
                <span>Master Volume</span>
                <span className="font-mono text-cyan-300">
                  {Math.round(save.settings.masterVolume * 100)}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={save.settings.masterVolume}
                onChange={(e) =>
                  handleSettingChange({ masterVolume: parseFloat(e.target.value) })
                }
                className="w-full accent-cyan-400"
              />
              <label className="flex justify-between pt-1">
                <span>Steering Sensitivity</span>
                <span className="font-mono text-cyan-300">
                  {save.settings.steeringSensitivity.toFixed(2)}x
                </span>
              </label>
              <input
                type="range"
                min={0.5}
                max={1.5}
                step={0.05}
                value={save.settings.steeringSensitivity}
                onChange={(e) =>
                  handleSettingChange({ steeringSensitivity: parseFloat(e.target.value) })
                }
                className="w-full accent-cyan-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { key: "manualGearbox", label: "Manual Gearbox (Q/E)" },
                { key: "assistAbs", label: "ABS Braking Assist" },
                { key: "assistTcs", label: "Traction Control" },
                { key: "tiltSteering", label: "Mobile Tilt Steering" },
                { key: "showMinimap", label: "Track Minimap" },
              ].map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 cursor-pointer"
                >
                  <span className="text-[11px] text-slate-200">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(save.settings[item.key as keyof GameSettings])}
                    onChange={(e) =>
                      handleSettingChange({ [item.key]: e.target.checked })
                    }
                    className="accent-cyan-400"
                  />
                </label>
              ))}
              <button
                type="button"
                onClick={() =>
                  handleSettingChange({
                    units: save.settings.units === "kmh" ? "mph" : "kmh",
                  })
                }
                className="rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-left text-[11px] text-cyan-200"
              >
                Units: {save.settings.units.toUpperCase()}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(false)}
              className="w-full rounded-lg bg-cyan-400 py-2 font-bold uppercase text-[#05080f] hover:bg-cyan-300"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
