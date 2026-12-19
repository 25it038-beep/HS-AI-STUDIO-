"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Color, PieceSymbol } from "chess.js";
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronUp,
  Crown,
  FlipVertical2,
  Play,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Swords,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  type AIDifficulty,
  type BattleChessSettings,
  type BattleChessSnapshot,
  type CameraPreset,
  type GameMode,
  type GraphicsQuality,
  type PendingPromotion,
  DIFFICULTY_META,
  PIECE_TITLES,
} from "../types";
import { BattleChessEngine } from "../engine/BattleChessEngine";
import { FallbackChessBoard } from "./FallbackChessBoard";

const DEFAULT_SETTINGS: BattleChessSettings = {
  mode: "ai",
  playerColor: "w",
  difficulty: "tactician",
  quality: "high",
  soundEnabled: true,
  volume: 0.72,
  cinematicCam: true,
};

const PIECE_GLYPHS: Record<Color, Record<PieceSymbol, string>> = {
  w: { k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
  b: { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" },
};

const CAMERA_LABELS: { id: CameraPreset; label: string }[] = [
  { id: "classic", label: "Classic" },
  { id: "side", label: "Flank" },
  { id: "top", label: "Tactical" },
  { id: "hero", label: "Duel" },
];

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

export function BattleChessShell() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BattleChessEngine | null>(null);
  const historyEndRef = useRef<HTMLDivElement | null>(null);

  const [settings, setSettings] = useState<BattleChessSettings>(DEFAULT_SETTINGS);
  const [snapshot, setSnapshot] = useState<BattleChessSnapshot | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const [showStartOverlay, setShowStartOverlay] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<"match" | "moves" | "settings">("match");
  const [controlsVisible, setControlsVisible] = useState(true);
  const [activeCamera, setActiveCamera] = useState<CameraPreset>("classic");
  const [gameOverDismissed, setGameOverDismissed] = useState(false);

  // Mount isolated 3D engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new BattleChessEngine(mount, DEFAULT_SETTINGS, {
      onSnapshot: (snap) => setSnapshot(snap),
      onPromotionNeeded: (promo) => setPendingPromotion(promo),
      onWebGLError: (message) => setWebglError(message),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Keyboard shortcut: H toggles HUD dock cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.key === "h" || e.key === "H") {
        setControlsVisible((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Auto-scroll move history
  useEffect(() => {
    if (drawerOpen && drawerTab === "moves") {
      historyEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [snapshot?.history.length, drawerOpen, drawerTab]);

  const applySettings = useCallback((patch: Partial<BattleChessSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      engineRef.current?.updateSettings(patch);
      return next;
    });
  }, []);

  const handleStartMatch = useCallback(() => {
    setGameOverDismissed(false);
    setShowStartOverlay(false);
    engineRef.current?.startGame(settings);
  }, [settings]);

  const handleRestart = useCallback(() => {
    setGameOverDismissed(false);
    setPendingPromotion(null);
    engineRef.current?.restartGame(true);
  }, []);

  const handleUndo = useCallback(() => {
    setPendingPromotion(null);
    engineRef.current?.undoMove();
  }, []);

  const handleCameraPreset = useCallback((preset: CameraPreset) => {
    setActiveCamera(preset);
    engineRef.current?.setCameraPreset(preset);
  }, []);

  const handleFlip = useCallback(() => {
    engineRef.current?.flipBoard();
  }, []);

  const handlePromote = useCallback(
    (piece: PieceSymbol) => {
      if (!pendingPromotion) return;
      engineRef.current?.completePromotion(
        piece,
        pendingPromotion.from,
        pendingPromotion.to
      );
      setPendingPromotion(null);
    },
    [pendingPromotion]
  );

  // Pair move history into standard chess rows (1. e4 e5)
  const moveRows = useMemo(() => {
    const hist = snapshot?.history ?? [];
    const rows: { num: number; white?: string; black?: string }[] = [];
    for (let i = 0; i < hist.length; i += 2) {
      rows.push({
        num: Math.floor(i / 2) + 1,
        white: hist[i]?.san,
        black: hist[i + 1]?.san,
      });
    }
    return rows;
  }, [snapshot?.history]);

  if (webglError) {
    return (
      <FallbackChessBoard
        reason={webglError}
        initialMode={settings.mode}
        initialPlayerColor={settings.playerColor}
        initialDifficulty={settings.difficulty}
      />
    );
  }

  const whiteName =
    settings.mode === "ai"
      ? settings.playerColor === "w"
        ? "You"
        : "Sree"
      : "White";
  const blackName =
    settings.mode === "ai"
      ? settings.playerColor === "b"
        ? "You"
        : "Sree"
      : "Black";

  const turn = snapshot?.turn ?? "w";
  const activePlayerName = turn === "w" ? whiteName : blackName;
  const outcome = snapshot?.outcome ?? { type: "ongoing" as const };
  const isGameOver = outcome.type !== "ongoing";

  const turnBadgeText = snapshot?.isAIThinking
    ? "Sree is plotting..."
    : isGameOver
    ? outcome.type === "checkmate"
      ? `Checkmate — ${outcome.winner === "w" ? whiteName : blackName} wins`
      : outcome.type === "stalemate"
      ? "Stalemate"
      : `Draw — ${outcome.reason}`
    : snapshot?.inCheck
    ? `${activePlayerName} in Check`
    : `${activePlayerName} to move`;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0c0f16] text-stone-100 select-none">
      {/* Isolated full-viewport 3D WebGL mount (no React children) */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 h-full w-full"
        aria-label="HS AI Battle Chess 3D viewport"
      />

      {/* Top-Left Minimal Branding & Match Clock (no backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-4 left-4 z-20 flex flex-col gap-2">
        <div className="pointer-events-auto flex items-center gap-3 rounded-lg border border-amber-200/18 bg-[#0c1018]/90 px-3 py-2 shadow-xl">
          <Link
            href="/"
            title="Return to HS AI Solutions"
            className="flex h-8 w-8 items-center justify-center rounded-md border border-amber-300/30 bg-[#171d2a] text-[11px] font-bold tracking-wider text-amber-200 hover:bg-amber-400/20 transition-colors"
          >
            HS
          </Link>
          <div className="pr-1">
            <div className="flex items-center gap-2">
              <h1 className="text-[13px] font-semibold uppercase tracking-[0.16em] text-amber-100 leading-none">
                Battle Chess
              </h1>
              <span className="text-[10px] font-mono text-stone-400">
                {settings.mode === "ai" ? `vs Sree · ${DIFFICULTY_META[settings.difficulty].label}` : "2-Player"}
              </span>
            </div>
            <div className="mt-1 flex items-center gap-2 text-[11px]">
              <span
                className={`font-medium ${
                  snapshot?.inCheck || outcome.type === "checkmate"
                    ? "text-rose-300"
                    : snapshot?.isAIThinking
                    ? "text-amber-300"
                    : "text-stone-200"
                }`}
              >
                {turnBadgeText}
              </span>
            </div>
          </div>
          <Link
            href="/"
            className="ml-1 inline-flex items-center gap-1 rounded border border-white/12 px-2 py-1 text-[11px] text-stone-300 hover:bg-white/8 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3 w-3" />
            Exit
          </Link>
        </div>

        {/* Compact Static Player Clocks */}
        {!showStartOverlay && (
          <div className="pointer-events-auto flex items-center gap-1.5">
            <div
              className={`flex items-center gap-2 rounded-md border px-2.5 py-1 text-[11px] font-mono tabular-nums ${
                turn === "w" && !isGameOver
                  ? "border-amber-300/55 bg-[#1b1a16]/92 text-amber-100"
                  : "border-white/12 bg-[#0c1018]/85 text-stone-400"
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-sm bg-[#ede6d8] border border-white/30" />
              <span className="font-sans font-medium">{whiteName}</span>
              <span>{formatClock(snapshot?.whiteTimeMs ?? 0)}</span>
            </div>
            <div
              className={`flex items-center gap-2 rounded-md border px-2.5 py-1 text-[11px] font-mono tabular-nums ${
                turn === "b" && !isGameOver
                  ? "border-amber-300/55 bg-[#1b1a16]/92 text-amber-100"
                  : "border-white/12 bg-[#0c1018]/85 text-stone-400"
              }`}
            >
              <span className="h-2.5 w-2.5 rounded-sm bg-[#252936] border border-amber-300/40" />
              <span className="font-sans font-medium">{blackName}</span>
              <span>{formatClock(snapshot?.blackTimeMs ?? 0)}</span>
            </div>
          </div>
        )}
      </div>

      {/* Transient Top-Center Combat Callout */}
      {snapshot?.activeCombatLabel && (
        <div className="pointer-events-none absolute top-4 left-1/2 z-30 -translate-x-1/2">
          <div className="flex items-center gap-2 rounded-md border border-amber-400/45 bg-[#17120e]/92 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-amber-200 shadow-2xl">
            <Swords className="h-3.5 w-3.5 text-amber-400" />
            <span>{snapshot.activeCombatLabel}</span>
          </div>
        </div>
      )}

      {/* Top-Right Compact Match Drawer Toggle */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setDrawerOpen((o) => !o)}
          className="inline-flex items-center gap-2 rounded-lg border border-amber-200/20 bg-[#0c1018]/90 px-3 py-2 text-xs font-medium text-stone-100 hover:border-amber-300/45 hover:bg-[#151a26] transition-colors shadow-xl"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-amber-300" />
          <span>{drawerOpen ? "Close Panel" : "Match & Sree"}</span>
        </button>
      </div>

      {/* Right-Side Toggleable Match / Moves / Settings Drawer (collapsed by default) */}
      {drawerOpen && (
        <aside className="absolute top-16 right-4 bottom-20 z-30 flex w-72 flex-col overflow-hidden rounded-xl border border-amber-200/18 bg-[#0b0f17]/95 shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
            <div className="flex gap-1">
              {(["match", "moves", "settings"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setDrawerTab(tab)}
                  className={`rounded px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider transition-colors ${
                    drawerTab === tab
                      ? "bg-amber-400/20 text-amber-200"
                      : "text-stone-400 hover:text-stone-200"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close panel"
              className="rounded p-1 text-stone-400 hover:bg-white/8 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 text-xs space-y-4">
            {drawerTab === "match" && (
              <>
                <div className="space-y-2">
                  <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                    Commanders
                  </h2>
                  <div className="rounded-lg border border-white/10 bg-[#121722] p-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-[#ede6d8]" />
                        <div>
                          <div className="font-semibold text-stone-100">{whiteName}</div>
                          <div className="text-[10px] text-stone-400">Order of Ivory & Gold</div>
                        </div>
                      </div>
                      <span className="font-mono text-stone-200 tabular-nums">
                        {formatClock(snapshot?.whiteTimeMs ?? 0)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-0.5 min-h-[18px] text-base text-stone-300">
                      {(snapshot?.captured.byWhite ?? []).map((p, idx) => (
                        <span key={`wcap-${idx}`} title={PIECE_TITLES[p]}>
                          {PIECE_GLYPHS.b[p]}
                        </span>
                      ))}
                      {(snapshot?.captured.advantage ?? 0) > 0 && (
                        <span className="ml-1 self-center text-[10px] font-mono text-amber-300">
                          +{snapshot?.captured.advantage}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="rounded-lg border border-white/10 bg-[#121722] p-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Crown className="h-4 w-4 text-amber-400" />
                        <div>
                          <div className="font-semibold text-stone-100">{blackName}</div>
                          <div className="text-[10px] text-stone-400">
                            {settings.mode === "ai" && settings.playerColor === "w"
                              ? `Obsidian Legion · ${DIFFICULTY_META[settings.difficulty].label}`
                              : "Obsidian Legion"}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-stone-200 tabular-nums">
                        {formatClock(snapshot?.blackTimeMs ?? 0)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-0.5 min-h-[18px] text-base text-stone-300">
                      {(snapshot?.captured.byBlack ?? []).map((p, idx) => (
                        <span key={`bcap-${idx}`} title={PIECE_TITLES[p]}>
                          {PIECE_GLYPHS.w[p]}
                        </span>
                      ))}
                      {(snapshot?.captured.advantage ?? 0) < 0 && (
                        <span className="ml-1 self-center text-[10px] font-mono text-amber-300">
                          +{Math.abs(snapshot?.captured.advantage ?? 0)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                    Opponent
                  </h2>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(["ai", "pvp"] as GameMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => applySettings({ mode: m })}
                        className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                          settings.mode === m
                            ? "border-amber-400/60 bg-amber-400/18 text-amber-100"
                            : "border-white/10 bg-white/4 text-stone-300 hover:bg-white/8"
                        }`}
                      >
                        {m === "ai" ? "vs Sree AI" : "2-Player"}
                      </button>
                    ))}
                  </div>
                  {settings.mode === "ai" && (
                    <>
                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        {(["w", "b"] as Color[]).map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => applySettings({ playerColor: c })}
                            className={`rounded-md border px-2 py-1.5 text-[11px] font-medium transition-colors ${
                              settings.playerColor === c
                                ? "border-amber-400/60 bg-amber-400/18 text-amber-100"
                                : "border-white/10 bg-white/4 text-stone-300 hover:bg-white/8"
                            }`}
                          >
                            {c === "w" ? "Play White" : "Play Black"}
                          </button>
                        ))}
                      </div>
                      <div className="space-y-1 pt-1">
                        <div className="text-[10px] uppercase tracking-wider text-stone-400">
                          Sree Difficulty
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                          {(Object.keys(DIFFICULTY_META) as AIDifficulty[]).map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => applySettings({ difficulty: d })}
                              className={`rounded border px-1.5 py-1 text-[10px] font-medium transition-colors ${
                                settings.difficulty === d
                                  ? "border-amber-400/60 bg-amber-400/20 text-amber-100"
                                  : "border-white/10 bg-white/4 text-stone-300 hover:bg-white/8"
                              }`}
                            >
                              {DIFFICULTY_META[d].label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <div className="rounded-lg border border-white/8 bg-[#121722] p-2.5 text-[11px] text-stone-300 space-y-1">
                  <div className="font-semibold text-amber-200">Arena Controls</div>
                  <p>Click a piece to see legal moves, then click a glowing square to march or strike.</p>
                  <p className="text-stone-400">Drag to orbit · Scroll to zoom · Press H to hide HUD.</p>
                </div>
              </>
            )}

            {drawerTab === "moves" && (
              <div className="space-y-1">
                <div className="grid grid-cols-[32px_1fr_1fr] border-b border-white/10 pb-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                  <span>#</span>
                  <span>White</span>
                  <span>Black</span>
                </div>
                {moveRows.length === 0 ? (
                  <p className="py-6 text-center text-stone-500">
                    No moves played yet.
                  </p>
                ) : (
                  moveRows.map((row) => (
                    <div
                      key={row.num}
                      className="grid grid-cols-[32px_1fr_1fr] rounded px-1 py-1 font-mono text-[11px] odd:bg-white/4"
                    >
                      <span className="text-stone-500 tabular-nums">{row.num}.</span>
                      <span className="text-stone-100">{row.white ?? ""}</span>
                      <span className="text-amber-200">{row.black ?? ""}</span>
                    </div>
                  ))
                )}
                <div ref={historyEndRef} />
              </div>
            )}

            {drawerTab === "settings" && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                    Graphics Quality
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["low", "medium", "high"] as GraphicsQuality[]).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => applySettings({ quality: q })}
                        className={`rounded-md border px-2 py-1.5 text-[11px] font-medium capitalize transition-colors ${
                          settings.quality === q
                            ? "border-amber-400/60 bg-amber-400/18 text-amber-100"
                            : "border-white/10 bg-white/4 text-stone-300 hover:bg-white/8"
                        }`}
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                      Master Volume
                    </span>
                    <span className="font-mono text-[11px] text-stone-300 tabular-nums">
                      {Math.round(settings.volume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.volume}
                    onChange={(e) =>
                      applySettings({ volume: parseFloat(e.target.value) })
                    }
                    className="w-full accent-amber-400"
                  />
                </div>

                <label className="flex items-center justify-between rounded-lg border border-white/10 bg-[#121722] px-3 py-2 cursor-pointer">
                  <div>
                    <div className="font-medium text-stone-100">Cinematic Duel Cam</div>
                    <div className="text-[10px] text-stone-400">
                      Zoom toward combat captures
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.cinematicCam}
                    onChange={(e) =>
                      applySettings({ cinematicCam: e.target.checked })
                    }
                    className="h-4 w-4 accent-amber-400"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setShowStartOverlay(true);
                  }}
                  className="w-full rounded-md border border-white/15 bg-white/5 px-3 py-2 text-[11px] font-medium text-stone-200 hover:bg-white/10 transition-colors"
                >
                  Open Setup Screen
                </button>
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Unified Collapsible Bottom Control Dock (no backdrop-blur over WebGL) */}
      <div className="absolute bottom-4 left-1/2 z-20 -translate-x-1/2 flex flex-col items-center gap-1.5">
        {!controlsVisible ? (
          <button
            type="button"
            onClick={() => setControlsVisible(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/20 bg-[#0b0f17]/90 px-3.5 py-1.5 text-[11px] font-medium text-stone-200 hover:border-amber-300/45 shadow-xl"
          >
            <ChevronUp className="h-3.5 w-3.5 text-amber-300" />
            Controls (H)
          </button>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-1 rounded-xl border border-amber-200/18 bg-[#0b0f17]/92 px-2 py-1.5 shadow-2xl max-w-[96vw]">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!snapshot?.canUndo}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-stone-200 hover:bg-white/8 disabled:opacity-35 disabled:pointer-events-none transition-colors"
              title="Undo last move"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Undo</span>
            </button>
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-stone-200 hover:bg-white/8 transition-colors"
              title="Restart match"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Restart</span>
            </button>

            <span className="mx-1 h-5 w-px bg-white/12" />

            <div className="flex items-center gap-0.5">
              <Camera className="mr-1 ml-1 h-3.5 w-3.5 text-amber-300/85 hidden sm:block" />
              {CAMERA_LABELS.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => handleCameraPreset(cam.id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                    activeCamera === cam.id
                      ? "bg-amber-400/22 text-amber-100"
                      : "text-stone-400 hover:bg-white/6 hover:text-stone-200"
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>

            <span className="mx-1 h-5 w-px bg-white/12" />

            <button
              type="button"
              onClick={handleFlip}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-stone-200 hover:bg-white/8 transition-colors"
              title="Flip board perspective"
            >
              <FlipVertical2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => applySettings({ soundEnabled: !settings.soundEnabled })}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-stone-200 hover:bg-white/8 transition-colors"
              title={settings.soundEnabled ? "Mute audio" : "Unmute audio"}
            >
              {settings.soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-amber-300" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-stone-500" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setControlsVisible(false)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] text-stone-400 hover:bg-white/8 hover:text-stone-200 transition-colors"
              title="Hide controls (H)"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Start Overlay — Compact Setup over the Live 3D Medieval Arena */}
      {showStartOverlay && (
        <div className="absolute inset-0 z-40 flex items-center justify-center p-4 pointer-events-none">
          <div className="pointer-events-auto w-full max-w-md rounded-2xl border border-amber-300/28 bg-[#0b0e16]/92 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-300/40 bg-[#171d2a] text-sm font-bold tracking-wider text-amber-200">
                HS
              </div>
              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-amber-300/80">
                  HS AI Solutions
                </p>
                <h2 className="text-xl font-semibold uppercase tracking-[0.12em] text-stone-100 leading-tight">
                  Battle Chess
                </h2>
              </div>
            </div>

            <p className="text-xs text-stone-300 leading-relaxed mb-5">
              Command articulated medieval warriors across a carved marble arena against{" "}
              <span className="font-semibold text-amber-200">Sree</span>, or duel locally with two players.
            </p>

            <div className="space-y-3.5 text-xs">
              <div>
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                  Battle Mode
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(["ai", "pvp"] as GameMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => applySettings({ mode: m })}
                      className={`rounded-lg border px-3 py-2 font-medium transition-colors ${
                        settings.mode === m
                          ? "border-amber-400/70 bg-amber-400/18 text-amber-100"
                          : "border-white/12 bg-white/4 text-stone-300 hover:bg-white/8"
                      }`}
                    >
                      {m === "ai" ? "Challenge Sree" : "2-Player Local"}
                    </button>
                  ))}
                </div>
              </div>

              {settings.mode === "ai" && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    {(["w", "b"] as Color[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => applySettings({ playerColor: c })}
                        className={`rounded-lg border px-3 py-2 font-medium transition-colors ${
                          settings.playerColor === c
                            ? "border-amber-400/70 bg-amber-400/18 text-amber-100"
                            : "border-white/12 bg-white/4 text-stone-300 hover:bg-white/8"
                        }`}
                      >
                        {c === "w" ? "♔ Play White" : "♚ Play Black"}
                      </button>
                    ))}
                  </div>

                  <div>
                    <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                      Sree Strength
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(Object.keys(DIFFICULTY_META) as AIDifficulty[]).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => applySettings({ difficulty: d })}
                          className={`rounded-lg border px-2 py-2 text-center transition-colors ${
                            settings.difficulty === d
                              ? "border-amber-400/70 bg-amber-400/20 text-amber-100"
                              : "border-white/12 bg-white/4 text-stone-300 hover:bg-white/8"
                          }`}
                        >
                          <div className="font-semibold text-[11px]">
                            {DIFFICULTY_META[d].label}
                          </div>
                        </button>
                      ))}
                    </div>
                    <p className="mt-1.5 text-[11px] text-stone-400">
                      {DIFFICULTY_META[settings.difficulty].description}
                    </p>
                  </div>
                </>
              )}

              <div>
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-stone-400">
                  Visual Quality
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["low", "medium", "high"] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => applySettings({ quality: q })}
                      className={`rounded-lg border px-2 py-1.5 capitalize font-medium transition-colors ${
                        settings.quality === q
                          ? "border-amber-400/70 bg-amber-400/18 text-amber-100"
                          : "border-white/12 bg-white/4 text-stone-300 hover:bg-white/8"
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2">
              <button
                type="button"
                onClick={handleStartMatch}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-semibold text-[#11100b] hover:bg-amber-300 transition-colors"
              >
                <Play className="h-4 w-4 fill-current" />
                Enter Battle
              </button>
              <Link
                href="/"
                className="rounded-lg border border-white/15 px-3.5 py-2.5 text-xs font-medium text-stone-300 hover:bg-white/8 transition-colors"
              >
                Back
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Pawn Promotion Modal */}
      {pendingPromotion && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-amber-300/40 bg-[#0d111a] p-5 text-center shadow-2xl">
            <h2 className="text-sm font-semibold uppercase tracking-[0.16em] text-amber-200 mb-1">
              Promote Warrior
            </h2>
            <p className="text-xs text-stone-400 mb-4">
              Choose the champion ascending to {pendingPromotion.to}.
            </p>
            <div className="grid grid-cols-4 gap-2">
              {(["q", "r", "b", "n"] as PieceSymbol[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => handlePromote(p)}
                  className="flex flex-col items-center rounded-xl border border-white/15 bg-white/5 py-3 hover:border-amber-400 hover:bg-amber-400/18 transition-colors"
                >
                  <span className="text-3xl leading-none">
                    {PIECE_GLYPHS[pendingPromotion.color][p]}
                  </span>
                  <span className="mt-1.5 text-[10px] font-semibold uppercase tracking-wider text-stone-200">
                    {p === "q" ? "Queen" : p === "r" ? "Rook" : p === "b" ? "Bishop" : "Knight"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Game Over Modal */}
      {isGameOver && !showStartOverlay && !gameOverDismissed && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-amber-300/40 bg-[#0b0e16] p-6 text-center shadow-2xl">
            <Crown className="mx-auto h-9 w-9 text-amber-300 mb-2" />
            <h2 className="text-xl font-semibold uppercase tracking-[0.14em] text-amber-100">
              {outcome.type === "checkmate"
                ? "Checkmate"
                : outcome.type === "stalemate"
                ? "Stalemate"
                : "Draw"}
            </h2>
            <p className="mt-1.5 text-sm text-stone-200">
              {outcome.type === "checkmate"
                ? `${outcome.winner === "w" ? whiteName : blackName} claims the battlefield.`
                : outcome.type === "draw"
                ? outcome.reason
                : "Neither sovereign can claim victory."}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 rounded-lg border border-white/10 bg-[#121722] p-2.5 text-xs font-mono">
              <div>
                <div className="text-[10px] font-sans uppercase text-stone-400">Moves</div>
                <div className="text-stone-100 tabular-nums">
                  {Math.ceil((snapshot?.history.length ?? 0) / 2)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-sans uppercase text-stone-400">Total Time</div>
                <div className="text-stone-100 tabular-nums">
                  {formatClock((snapshot?.whiteTimeMs ?? 0) + (snapshot?.blackTimeMs ?? 0))}
                </div>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={handleRestart}
                className="flex-1 rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-[#11100b] hover:bg-amber-300 transition-colors"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => setGameOverDismissed(true)}
                className="rounded-lg border border-white/15 px-3.5 py-2 text-xs font-medium text-stone-300 hover:bg-white/8 transition-colors"
              >
                Inspect Board
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
