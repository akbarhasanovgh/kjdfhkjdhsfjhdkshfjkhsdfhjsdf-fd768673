// Cost-free in-browser chess AI (minimax + alpha-beta).
// Runs entirely client-side. ~0 server cost regardless of user count.
import { Chess, Move } from "chess.js";

const PIECE_VALUE: Record<string, number> = {
  p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000,
};

// Piece-square tables (white perspective, mirrored for black)
// Source: simplified Sunfish/CPW heuristics — well-known and free.
const PST: Record<string, number[]> = {
  p: [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
     5,  5, 10, 25, 25, 10,  5,  5,
     0,  0,  0, 20, 20,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-20,-20, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0,
  ],
  n: [
    -50,-40,-30,-30,-30,-30,-40,-50,
    -40,-20,  0,  0,  0,  0,-20,-40,
    -30,  0, 10, 15, 15, 10,  0,-30,
    -30,  5, 15, 20, 20, 15,  5,-30,
    -30,  0, 15, 20, 20, 15,  0,-30,
    -30,  5, 10, 15, 15, 10,  5,-30,
    -40,-20,  0,  5,  5,  0,-20,-40,
    -50,-40,-30,-30,-30,-30,-40,-50,
  ],
  b: [
    -20,-10,-10,-10,-10,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5, 10, 10,  5,  0,-10,
    -10,  5,  5, 10, 10,  5,  5,-10,
    -10,  0, 10, 10, 10, 10,  0,-10,
    -10, 10, 10, 10, 10, 10, 10,-10,
    -10,  5,  0,  0,  0,  0,  5,-10,
    -20,-10,-10,-10,-10,-10,-10,-20,
  ],
  r: [
     0,  0,  0,  0,  0,  0,  0,  0,
     5, 10, 10, 10, 10, 10, 10,  5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
    -5,  0,  0,  0,  0,  0,  0, -5,
     0,  0,  0,  5,  5,  0,  0,  0,
  ],
  q: [
    -20,-10,-10, -5, -5,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5,  5,  5,  5,  0,-10,
     -5,  0,  5,  5,  5,  5,  0, -5,
      0,  0,  5,  5,  5,  5,  0, -5,
    -10,  5,  5,  5,  5,  5,  0,-10,
    -10,  0,  5,  0,  0,  0,  0,-10,
    -20,-10,-10, -5, -5,-10,-10,-20,
  ],
  k: [
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -20,-30,-30,-40,-40,-30,-30,-20,
    -10,-20,-20,-20,-20,-20,-20,-10,
     20, 20,  0,  0,  0,  0, 20, 20,
     20, 30, 10,  0,  0, 10, 30, 20,
  ],
};

function evaluate(game: Chess): number {
  const board = game.board();
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = board[r][c];
      if (!sq) continue;
      const pst = PST[sq.type];
      const idx = sq.color === "w" ? r * 8 + c : (7 - r) * 8 + c;
      const val = PIECE_VALUE[sq.type] + (pst ? pst[idx] : 0);
      score += sq.color === "w" ? val : -val;
    }
  }
  return score;
}

function negamax(
  game: Chess,
  depth: number,
  alpha: number,
  beta: number,
  color: 1 | -1
): number {
  if (depth === 0 || game.isGameOver()) {
    return color * evaluate(game);
  }
  const moves = game.moves({ verbose: true }) as Move[];
  // Move ordering: captures first
  moves.sort((a, b) => (b.captured ? 1 : 0) - (a.captured ? 1 : 0));

  let best = -Infinity;
  for (const m of moves) {
    game.move(m);
    const score = -negamax(game, depth - 1, -beta, -alpha, (-color) as 1 | -1);
    game.undo();
    if (score > best) best = score;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

export type Difficulty = 1 | 2 | 3 | 4 | 5;

const DIFFICULTY_CONFIG: Record<Difficulty, { depth: number; randomness: number; label: string }> = {
  1: { depth: 1, randomness: 0.7, label: "Bobur (juda oson)" },
  2: { depth: 2, randomness: 0.4, label: "Talaba (oson)" },
  3: { depth: 2, randomness: 0.15, label: "Klub o'yinchisi (o'rta)" },
  4: { depth: 3, randomness: 0.05, label: "Usta (qiyin)" },
  5: { depth: 4, randomness: 0, label: "Magnus (juda qiyin)" },
};

export function getDifficultyLabel(d: Difficulty): string {
  return DIFFICULTY_CONFIG[d].label;
}

/** Pick a move using configured difficulty. Returns null if no legal moves. */
export function pickAIMove(fen: string, difficulty: Difficulty): string | null {
  const game = new Chess(fen);
  const moves = game.moves({ verbose: true }) as Move[];
  if (moves.length === 0) return null;

  const cfg = DIFFICULTY_CONFIG[difficulty];

  // Random fallback for easiest level
  if (Math.random() < cfg.randomness) {
    const m = moves[Math.floor(Math.random() * moves.length)];
    return m.from + m.to + (m.promotion ?? "");
  }

  const color: 1 | -1 = game.turn() === "w" ? 1 : -1;
  let best = moves[0];
  let bestScore = -Infinity;

  for (const m of moves) {
    game.move(m);
    const score = -negamax(game, cfg.depth - 1, -Infinity, Infinity, (-color) as 1 | -1);
    game.undo();
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best.from + best.to + (best.promotion ?? "");
}
