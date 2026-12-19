import { Chess, type Move, type PieceSymbol } from "chess.js";
import type { AIDifficulty } from "../types";

// Centipawn piece values
const MATERIAL: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 335,
  r: 500,
  q: 900,
  k: 20000,
};

// Piece-square tables from White's perspective (rank 8 at index 0, rank 1 at index 7)
const PAWN_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  50, 50, 50, 50, 50, 50, 50, 50,
  12, 12, 22, 32, 32, 22, 12, 12,
  6, 6, 12, 27, 27, 12, 6, 6,
  0, 0, 4, 22, 22, 4, 0, 0,
  5, -5, -10, 0, 0, -10, -5, 5,
  5, 10, 10, -20, -20, 10, 10, 5,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const KNIGHT_PST = [
  -50, -40, -30, -30, -30, -30, -40, -50,
  -40, -20, 0, 0, 0, 0, -20, -40,
  -30, 0, 12, 16, 16, 12, 0, -30,
  -30, 6, 16, 22, 22, 16, 6, -30,
  -30, 2, 16, 22, 22, 16, 2, -30,
  -30, 5, 12, 16, 16, 12, 5, -30,
  -40, -20, 0, 5, 5, 0, -20, -40,
  -50, -40, -30, -30, -30, -30, -40, -50,
];

const BISHOP_PST = [
  -20, -10, -10, -10, -10, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 6, 10, 10, 6, 0, -10,
  -10, 6, 6, 12, 12, 6, 6, -10,
  -10, 0, 12, 12, 12, 12, 0, -10,
  -10, 10, 10, 10, 10, 10, 10, -10,
  -10, 6, 0, 0, 0, 0, 6, -10,
  -20, -10, -10, -10, -10, -10, -10, -20,
];

const ROOK_PST = [
  0, 0, 0, 0, 0, 0, 0, 0,
  6, 12, 12, 12, 12, 12, 12, 6,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  -5, 0, 0, 0, 0, 0, 0, -5,
  0, 0, 2, 8, 8, 2, 0, 0,
];

const QUEEN_PST = [
  -20, -10, -10, -5, -5, -10, -10, -20,
  -10, 0, 0, 0, 0, 0, 0, -10,
  -10, 0, 5, 5, 5, 5, 0, -10,
  -5, 0, 5, 5, 5, 5, 0, -5,
  0, 0, 5, 5, 5, 5, 0, -5,
  -10, 5, 5, 5, 5, 5, 0, -10,
  -10, 0, 5, 0, 0, 0, 0, -10,
  -20, -10, -10, -5, -5, -10, -10, -20,
];

const KING_MID_PST = [
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -30, -40, -40, -50, -50, -40, -40, -30,
  -20, -30, -30, -40, -40, -30, -30, -20,
  -10, -20, -20, -20, -20, -20, -20, -10,
  20, 20, 0, 0, 0, 0, 20, 20,
  20, 32, 10, 0, 0, 10, 32, 20,
];

const PST: Record<PieceSymbol, number[]> = {
  p: PAWN_PST,
  n: KNIGHT_PST,
  b: BISHOP_PST,
  r: ROOK_PST,
  q: QUEEN_PST,
  k: KING_MID_PST,
};

function evaluateBoard(game: Chess): number {
  if (game.isCheckmate()) {
    return game.turn() === "w" ? -100000 : 100000;
  }
  if (game.isDraw() || game.isStalemate()) {
    return 0;
  }

  const board = game.board();
  let score = 0;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const idx = piece.color === "w" ? r * 8 + c : (7 - r) * 8 + c;
      const val = MATERIAL[piece.type] + PST[piece.type][idx];
      score += piece.color === "w" ? val : -val;
    }
  }

  // Slight bonus for checking opponent & center control
  if (game.inCheck()) {
    score += game.turn() === "w" ? -25 : 25;
  }

  return score;
}

function scoreMoveOrder(move: Move): number {
  let score = 0;
  if (move.captured) {
    // MVV-LVA ordering
    score += 10 * MATERIAL[move.captured] - MATERIAL[move.piece];
  }
  if (move.promotion) {
    score += MATERIAL[move.promotion];
  }
  if (move.san.includes("+")) {
    score += 45;
  }
  if (move.san.includes("#")) {
    score += 50000;
  }
  return score;
}

function minimax(
  game: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean
): number {
  if (depth === 0 || game.isGameOver()) {
    return evaluateBoard(game);
  }

  const moves = game.moves({ verbose: true });
  moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  if (maximizing) {
    let maxEval = -Infinity;
    for (let i = 0; i < moves.length; i++) {
      game.move(moves[i]);
      const ev = minimax(game, depth - 1, alpha, beta, false);
      game.undo();
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (let i = 0; i < moves.length; i++) {
      game.move(moves[i]);
      const ev = minimax(game, depth - 1, alpha, beta, true);
      game.undo();
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

/**
 * Sree — HS AI Solutions chess engine using alpha-beta minimax with
 * MVV-LVA move ordering and positional piece-square tables.
 */
export function computeSreeMove(fen: string, difficulty: AIDifficulty): Move | null {
  const game = new Chess(fen);
  const moves = game.moves({ verbose: true });
  if (moves.length === 0) return null;

  const isWhite = game.turn() === "w";
  const depth = difficulty === "apprentice" ? 1 : difficulty === "tactician" ? 2 : 3;

  // Add slight jitter to avoid repetitive openings on identical board states
  const jitter =
    difficulty === "apprentice" ? 65 : difficulty === "tactician" ? 14 : 4;

  moves.sort((a, b) => scoreMoveOrder(b) - scoreMoveOrder(a));

  let bestMove: Move = moves[0];
  let bestScore = isWhite ? -Infinity : Infinity;

  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    game.move(m);
    const baseEval = minimax(game, depth - 1, -Infinity, Infinity, !isWhite);
    game.undo();

    const noisyEval = baseEval + (Math.random() - 0.5) * jitter;
    if (isWhite ? noisyEval > bestScore : noisyEval < bestScore) {
      bestScore = noisyEval;
      bestMove = m;
    }
  }

  return bestMove;
}
