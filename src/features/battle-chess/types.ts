import type { Color, PieceSymbol, Square } from "chess.js";

export type GameMode = "ai" | "pvp";

export type AIDifficulty = "apprentice" | "tactician" | "grandmaster";

export type GraphicsQuality = "low" | "medium" | "high";

export type CameraPreset = "classic" | "side" | "top" | "hero";

export interface ChessMoveRecord {
  san: string;
  from: Square;
  to: Square;
  color: Color;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  flags: string;
  ply: number;
}

export interface PendingPromotion {
  from: Square;
  to: Square;
  color: Color;
}

export interface CapturedSummary {
  byWhite: PieceSymbol[];
  byBlack: PieceSymbol[];
  advantage: number; // positive = white leads
}

export type GameOutcome =
  | { type: "ongoing" }
  | { type: "checkmate"; winner: Color }
  | { type: "stalemate" }
  | { type: "draw"; reason: string };

export interface BattleChessSnapshot {
  fen: string;
  turn: Color;
  inCheck: boolean;
  isAnimating: boolean;
  isAIThinking: boolean;
  selectedSquare: Square | null;
  legalTargets: Square[];
  lastMove: { from: Square; to: Square } | null;
  history: ChessMoveRecord[];
  captured: CapturedSummary;
  outcome: GameOutcome;
  whiteTimeMs: number;
  blackTimeMs: number;
  canUndo: boolean;
  activeCombatLabel: string | null;
  boardOrientation: Color;
}

export interface BattleChessSettings {
  mode: GameMode;
  playerColor: Color;
  difficulty: AIDifficulty;
  quality: GraphicsQuality;
  soundEnabled: boolean;
  volume: number;
  cinematicCam: boolean;
}

export const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

export const PIECE_TITLES: Record<PieceSymbol, string> = {
  p: "Vanguard Pawn",
  r: "Bastion Rook",
  n: "Cavalry Knight",
  b: "Arcane Bishop",
  q: "Sovereign Queen",
  k: "Royal King",
};

export const DIFFICULTY_META: Record<
  AIDifficulty,
  { label: string; depth: number; description: string }
> = {
  apprentice: {
    label: "Apprentice",
    depth: 1,
    description: "Casual pace with light tactical variance",
  },
  tactician: {
    label: "Tactician",
    depth: 2,
    description: "Sharp positional play and punishing forks",
  },
  grandmaster: {
    label: "Grandmaster",
    depth: 3,
    description: "Deep alpha-beta search from Sree",
  },
};

export const BOARD_SQUARE_SIZE = 1.0;
export const BOARD_TOP_Y = 0.0;
export const BOARD_HALF_SPAN = (BOARD_SQUARE_SIZE * 8) / 2;

export const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;

export function squareToWorld(square: Square): { x: number; z: number } {
  const fileIndex = square.charCodeAt(0) - 97; // 0..7 (a..h)
  const rankNumber = parseInt(square[1], 10); // 1..8
  const x = (fileIndex - 3.5) * BOARD_SQUARE_SIZE;
  const z = (4.5 - rankNumber) * BOARD_SQUARE_SIZE;
  return { x, z };
}
