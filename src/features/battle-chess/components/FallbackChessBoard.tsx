"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";
import { ArrowLeft, RotateCcw, Undo2, AlertTriangle } from "lucide-react";
import {
  type AIDifficulty,
  type GameMode,
  type PendingPromotion,
  DIFFICULTY_META,
  FILES,
} from "../types";
import { computeSreeMove } from "../utils/chessAI";

const GLYPHS: Record<Color, Record<PieceSymbol, string>> = {
  w: { k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
  b: { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" },
};

const PROMO_PIECES: PieceSymbol[] = ["q", "r", "b", "n"];

interface FallbackChessBoardProps {
  reason?: string;
  initialMode: GameMode;
  initialPlayerColor: Color;
  initialDifficulty: AIDifficulty;
}

export function FallbackChessBoard({
  reason,
  initialMode,
  initialPlayerColor,
  initialDifficulty,
}: FallbackChessBoardProps) {
  const [fenHistory, setFenHistory] = useState<string[]>(() => [new Chess().fen()]);
  const [selected, setSelected] = useState<Square | null>(null);
  const [legalTargets, setLegalTargets] = useState<Square[]>([]);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [mode, setMode] = useState<GameMode>(initialMode);
  const [playerColor, setPlayerColor] = useState<Color>(initialPlayerColor);
  const [difficulty, setDifficulty] = useState<AIDifficulty>(initialDifficulty);
  const [pendingPromo, setPendingPromo] = useState<PendingPromotion | null>(null);
  const [sreeThinking, setSreeThinking] = useState(false);

  const fen = fenHistory[fenHistory.length - 1];
  const game = useMemo(() => new Chess(fen), [fen]);
  const turn = game.turn();
  const isFlipped = mode === "ai" && playerColor === "b";

  const commitMove = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      try {
        const g = new Chess(fen);
        const res = g.move({ from, to, promotion });
        if (!res) return false;
        setLastMove({ from: res.from, to: res.to });
        setSelected(null);
        setLegalTargets([]);
        setFenHistory((prev) => [...prev, g.fen()]);
        return true;
      } catch {
        return false;
      }
    },
    [fen]
  );

  // Trigger Sree's turn automatically when in AI mode
  useEffect(() => {
    const g = new Chess(fen);
    if (mode !== "ai" || g.isGameOver() || g.turn() === playerColor) {
      return;
    }
    const timer = window.setTimeout(() => {
      setSreeThinking(true);
      const best = computeSreeMove(fen, difficulty);
      if (best) {
        commitMove(best.from, best.to, best.promotion);
      }
      setSreeThinking(false);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [fen, mode, playerColor, difficulty, commitMove]);

  const handleSquareClick = (sq: Square) => {
    if (game.isGameOver() || sreeThinking) return;
    if (mode === "ai" && game.turn() !== playerColor) return;

    if (selected && legalTargets.includes(sq)) {
      const moves = game.moves({ square: selected, verbose: true });
      const needsPromo = moves.some((m) => m.to === sq && m.promotion);
      if (needsPromo) {
        setPendingPromo({ from: selected, to: sq, color: game.turn() });
        return;
      }
      commitMove(selected, sq);
      return;
    }

    const piece = game.get(sq);
    if (piece && piece.color === game.turn()) {
      setSelected(sq);
      setLegalTargets(game.moves({ square: sq, verbose: true }).map((m) => m.to));
    } else {
      setSelected(null);
      setLegalTargets([]);
    }
  };

  const handleRestart = () => {
    setSelected(null);
    setLegalTargets([]);
    setLastMove(null);
    setPendingPromo(null);
    setSreeThinking(false);
    setFenHistory([new Chess().fen()]);
  };

  const handleUndo = () => {
    if (fenHistory.length <= 1 || sreeThinking) return;
    const steps =
      mode === "ai" && game.turn() === playerColor && fenHistory.length >= 3 ? 2 : 1;
    setSelected(null);
    setLegalTargets([]);
    setLastMove(null);
    setFenHistory((prev) => prev.slice(0, Math.max(1, prev.length - steps)));
  };

  const ranks = isFlipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const files = isFlipped ? [...FILES].reverse() : [...FILES];

  const statusText = game.isCheckmate()
    ? `Checkmate — ${
        game.turn() === "w"
          ? mode === "ai" && playerColor === "w"
            ? "Sree wins"
            : "Black wins"
          : mode === "ai" && playerColor === "b"
          ? "Sree wins"
          : "White wins"
      }`
    : game.isStalemate()
    ? "Stalemate"
    : game.isDraw()
    ? "Draw"
    : sreeThinking
    ? "Sree is thinking..."
    : game.inCheck()
    ? `${turn === "w" ? "White" : "Black"} is in check`
    : `${
        mode === "ai" && turn !== playerColor
          ? "Sree"
          : turn === "w"
          ? "White"
          : "Black"
      } to move`;

  return (
    <div className="min-h-screen w-full bg-[#090c12] text-stone-100 flex flex-col">
      <header className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 bg-[#0c1018]">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-md border border-white/12 px-2.5 py-1.5 text-xs text-stone-300 hover:bg-white/5 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            HS AI Solutions
          </Link>
          <div>
            <h1 className="text-sm font-semibold tracking-[0.14em] uppercase text-amber-100">
              HS AI Battle Chess
            </h1>
            <p className="text-[11px] text-stone-400">2D Tactical Mode vs Sree</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-3 py-1.5 text-xs text-stone-200 hover:bg-white/8 transition-colors"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/35 bg-amber-500/12 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/20 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Match
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-4 gap-4">
        {reason && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-400/30 bg-amber-950/35 px-3.5 py-2 text-xs text-amber-100 max-w-lg">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
            <span>{reason} Switched to the full-rules 2D board against Sree.</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 text-xs">
          <div className="rounded-md border border-white/12 bg-[#121722] px-3 py-1.5 font-medium text-stone-100">
            {statusText}
          </div>
          <select
            aria-label="Game mode"
            value={mode}
            onChange={(e) => {
              setMode(e.target.value as GameMode);
              handleRestart();
            }}
            className="rounded-md border border-white/12 bg-[#121722] px-2.5 py-1.5 text-stone-200"
          >
            <option value="ai">Play vs Sree</option>
            <option value="pvp">2-Player Local</option>
          </select>
          {mode === "ai" && (
            <>
              <select
                aria-label="Your color"
                value={playerColor}
                onChange={(e) => {
                  setPlayerColor(e.target.value as Color);
                  handleRestart();
                }}
                className="rounded-md border border-white/12 bg-[#121722] px-2.5 py-1.5 text-stone-200"
              >
                <option value="w">Play White</option>
                <option value="b">Play Black</option>
              </select>
              <select
                aria-label="Sree difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as AIDifficulty)}
                className="rounded-md border border-white/12 bg-[#121722] px-2.5 py-1.5 text-stone-200"
              >
                {(Object.keys(DIFFICULTY_META) as AIDifficulty[]).map((k) => (
                  <option key={k} value={k}>
                    Sree: {DIFFICULTY_META[k].label}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <div
          className="grid grid-cols-8 w-full max-w-[560px] aspect-square border-4 border-[#6c4f31] shadow-2xl rounded-sm overflow-hidden select-none"
          role="grid"
          aria-label="Chessboard"
        >
          {ranks.map((rank) =>
            files.map((file) => {
              const sq = `${file}${rank}` as Square;
              const piece = game.get(sq);
              const isLight = (file.charCodeAt(0) - 97 + rank) % 2 === 1;
              const isSelected = selected === sq;
              const isTarget = legalTargets.includes(sq);
              const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
              const isCheckedKing =
                game.inCheck() &&
                piece?.type === "k" &&
                piece.color === turn;

              let bg = isLight ? "bg-[#e7d8be]" : "bg-[#5f4a37]";
              if (isLast) bg = isLight ? "bg-[#d8c47c]" : "bg-[#7f6a34]";
              if (isSelected) bg = "bg-[#d1a43b]";
              if (isCheckedKing) bg = "bg-[#b03030]";

              return (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleSquareClick(sq)}
                  aria-label={sq}
                  className={`relative flex items-center justify-center ${bg} hover:brightness-105 transition`}
                >
                  {isTarget && !piece && (
                    <span className="h-3 w-3 rounded-full bg-[#192330]/55" />
                  )}
                  {isTarget && piece && (
                    <span className="absolute inset-0.5 rounded-sm border-2 border-[#f0b429]" />
                  )}
                  {piece && (
                    <span
                      className={`text-3xl sm:text-5xl leading-none drop-shadow ${
                        piece.color === "w" ? "text-[#fdfaf3]" : "text-[#14171f]"
                      }`}
                    >
                      {GLYPHS[piece.color][piece.type]}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </main>

      {pendingPromo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-xs rounded-xl border border-amber-400/35 bg-[#10141f] p-5 text-center shadow-2xl">
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-amber-200 mb-3">
              Promote Pawn
            </h2>
            <div className="grid grid-cols-4 gap-2">
              {PROMO_PIECES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    commitMove(pendingPromo.from, pendingPromo.to, p);
                    setPendingPromo(null);
                  }}
                  className="flex flex-col items-center justify-center rounded-lg border border-white/15 bg-white/5 py-3 text-3xl hover:border-amber-400 hover:bg-amber-500/15 transition"
                >
                  <span>{GLYPHS[pendingPromo.color][p]}</span>
                  <span className="text-[10px] uppercase tracking-wider text-stone-300 mt-1">
                    {p === "q" ? "Queen" : p === "r" ? "Rook" : p === "b" ? "Bishop" : "Knight"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
