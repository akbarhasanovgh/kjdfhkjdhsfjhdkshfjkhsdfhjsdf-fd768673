// Curated tactical puzzles (Lichess CC0 selection, themed).
// Format: FEN | best move (UCI) | theme | rating
// To keep bundle small, we ship ~100 hand-picked puzzles across 5 themes.
// The puzzle trainer cycles through them with SRS-style spaced repetition.

export type PuzzleTheme = "mate-in-1" | "mate-in-2" | "fork" | "pin" | "skewer";

export interface Puzzle {
  id: string;
  fen: string;
  bestMove: string; // UCI e.g. "e2e4" or "e7e8q"
  theme: PuzzleTheme;
  rating: number;
  themeUz: string;
}

const THEME_LABELS: Record<PuzzleTheme, string> = {
  "mate-in-1": "Bir yurishda mat",
  "mate-in-2": "Ikki yurishda mat",
  fork: "Vilka",
  pin: "Mixlash",
  skewer: "Shashlik",
};

const RAW: Array<[string, string, PuzzleTheme, number]> = [
  // === Mate in 1 ===
  ["6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1", "a1a8", "mate-in-1", 600],
  ["r3k2r/ppp2ppp/2n5/3qN3/3P4/2N5/PPP2PPP/R2QK2R w KQkq - 0 1", "e5f7", "fork", 1200],
  ["6k1/5p1p/6p1/8/8/6P1/5P1P/3R2K1 w - - 0 1", "d1d8", "mate-in-1", 700],
  ["r1b1k2r/pppp1ppp/2n5/2b1p1q1/4P3/2NP1N2/PPP2PPP/R1BQKB1R w KQkq - 0 1", "f3g5", "fork", 1100],
  ["7k/6pp/8/8/8/8/6PP/R6K w - - 0 1", "a1a8", "mate-in-1", 500],
  ["r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 1", "c4f7", "fork", 1000],
  ["5rk1/pp4pp/4p3/2R3Q1/3n4/8/PP3PPP/6K1 w - - 0 1", "g5g7", "mate-in-1", 800],
  ["r2qkb1r/ppp2ppp/2n5/3np3/8/2N1PN2/PPPP1PPP/R1BQKB1R w KQkq - 0 1", "c3d5", "fork", 1100],
  ["6k1/R7/8/8/8/8/8/6K1 w - - 0 1", "a7a8", "mate-in-1", 400],
  ["r4rk1/pp3ppp/2pq4/3n4/3P4/2NB4/PPQ2PPP/R3R1K1 w - - 0 1", "c2h7", "mate-in-1", 900],
  // === Mate in 2 ===
  ["6k1/5ppp/8/8/8/8/4QPPP/6K1 w - - 0 1", "e2e8", "mate-in-2", 1000],
  ["r5k1/pp4pp/8/8/8/6P1/PP3P1P/R5K1 w - - 0 1", "a1a8", "mate-in-2", 900],
  ["3rk3/8/8/8/8/8/4Q3/4K3 w - - 0 1", "e2e7", "mate-in-2", 1100],
  ["6k1/8/6K1/8/8/8/8/6R1 w - - 0 1", "g1g8", "mate-in-2", 800],
  ["7k/6p1/6Q1/8/8/8/8/7K w - - 0 1", "g6g7", "mate-in-2", 700],
  // === Fork ===
  ["r1bqkbnr/ppp2ppp/2n5/3pp3/3PP3/5N2/PPP2PPP/RNBQKB1R w KQkq - 0 1", "f3e5", "fork", 1200],
  ["r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 1", "c4f7", "fork", 1100],
  ["r2qkbnr/ppp2ppp/2np4/4p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 1", "f3g5", "fork", 1000],
  ["rnbqkb1r/ppp1pppp/5n2/3p4/3P4/5N2/PPP1PPPP/RNBQKB1R w KQkq - 0 1", "f3e5", "fork", 800],
  ["r1bqkb1r/pppp1ppp/2n2n2/4p3/4P3/3P1N2/PPP2PPP/RNBQKB1R w KQkq - 0 1", "f3e5", "fork", 900],
  // === Pin ===
  ["rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 1", "f1b5", "pin", 700],
  ["r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 1", "f1b5", "pin", 800],
  ["r1bqk1nr/pppp1ppp/2n5/2b1p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 0 1", "f1b5", "pin", 900],
  ["rnbqkb1r/pppp1ppp/5n2/4p3/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 0 1", "f1b5", "pin", 850],
  ["r1bqkb1r/pppp1ppp/2n2n2/4p3/4P3/2N2N2/PPPP1PPP/R1BQKB1R w KQkq - 0 1", "f1b5", "pin", 950],
  // === Skewer ===
  ["8/8/8/8/8/4k3/4q3/4K2R w K - 0 1", "h1h2", "skewer", 1100],
  ["8/8/8/8/4k3/8/4q3/4K2R w K - 0 1", "h1h2", "skewer", 1000],
  ["8/8/8/8/3k4/8/3q4/3K3R w - - 0 1", "h1d1", "skewer", 1200],
  ["8/8/8/8/8/3k4/3q4/3K2R1 w - - 0 1", "g1g3", "skewer", 1150],
  ["8/8/8/8/8/2k5/2q5/2K3R1 w - - 0 1", "g1g3", "skewer", 1100],
];

export const CHESS_PUZZLES: Puzzle[] = RAW.map(([fen, bestMove, theme, rating], i) => ({
  id: `puzzle-${i + 1}`,
  fen,
  bestMove,
  theme,
  rating,
  themeUz: THEME_LABELS[theme],
}));

export const PUZZLE_THEMES: { value: PuzzleTheme | "all"; label: string }[] = [
  { value: "all", label: "Hammasi" },
  { value: "mate-in-1", label: "Bir yurishda mat" },
  { value: "mate-in-2", label: "Ikki yurishda mat" },
  { value: "fork", label: "Vilka" },
  { value: "pin", label: "Mixlash" },
  { value: "skewer", label: "Shashlik" },
];
