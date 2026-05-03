// Crossword grid placement algorithm.
// Strategy: place longest word horizontally in middle. For each remaining word,
// find a letter intersection with an already-placed word; score candidate
// placements (more crossings, fewer adjacent neighbours) and pick the best.

export type Direction = "across" | "down";

export interface PlacedWord {
  word: string;
  clue: string;
  row: number;
  col: number;
  dir: Direction;
  number: number; // assigned later
}

export interface CrosswordResult {
  grid: (string | null)[][]; // rows x cols, null = blocked
  placed: PlacedWord[];
  rows: number;
  cols: number;
  unplaced: { word: string; clue: string }[];
}

interface Cell {
  letter: string;
  numbersAcross?: boolean;
  numbersDown?: boolean;
}

const MAX_SIDE = 22;

function makeGrid(size: number): (string | null)[][] {
  return Array.from({ length: size }, () => Array(size).fill(null));
}

function canPlace(
  grid: (string | null)[][],
  word: string,
  row: number,
  col: number,
  dir: Direction
): { ok: boolean; crossings: number } {
  const size = grid.length;
  let crossings = 0;
  for (let i = 0; i < word.length; i++) {
    const r = dir === "across" ? row : row + i;
    const c = dir === "across" ? col + i : col;
    if (r < 0 || c < 0 || r >= size || c >= size) return { ok: false, crossings: 0 };
    const cell = grid[r][c];
    if (cell !== null) {
      if (cell !== word[i]) return { ok: false, crossings: 0 };
      crossings++;
    } else {
      // adjacency: cells perpendicular must be empty (avoid touching parallel)
      if (dir === "across") {
        if (r > 0 && grid[r - 1][c] !== null) return { ok: false, crossings: 0 };
        if (r < size - 1 && grid[r + 1][c] !== null) return { ok: false, crossings: 0 };
      } else {
        if (c > 0 && grid[r][c - 1] !== null) return { ok: false, crossings: 0 };
        if (c < size - 1 && grid[r][c + 1] !== null) return { ok: false, crossings: 0 };
      }
    }
  }
  // before/after must be empty
  if (dir === "across") {
    if (col > 0 && grid[row][col - 1] !== null) return { ok: false, crossings: 0 };
    if (col + word.length < size && grid[row][col + word.length] !== null)
      return { ok: false, crossings: 0 };
  } else {
    if (row > 0 && grid[row - 1][col] !== null) return { ok: false, crossings: 0 };
    if (row + word.length < size && grid[row + word.length][col] !== null)
      return { ok: false, crossings: 0 };
  }
  if (crossings === 0 && grid.some((r) => r.some((c) => c !== null))) {
    // require at least one crossing once we have placed something
    return { ok: false, crossings: 0 };
  }
  return { ok: true, crossings };
}

function placeWord(grid: (string | null)[][], word: string, row: number, col: number, dir: Direction) {
  for (let i = 0; i < word.length; i++) {
    const r = dir === "across" ? row : row + i;
    const c = dir === "across" ? col + i : col;
    grid[r][c] = word[i];
  }
}

export function buildCrossword(
  inputs: { word: string; clue: string }[]
): CrosswordResult {
  // dedupe + uppercase + valid
  const words = Array.from(
    new Map(
      inputs
        .map((w) => ({
          word: (w.word || "").toUpperCase().replace(/[^A-Z]/g, ""),
          clue: w.clue || "",
        }))
        .filter((w) => w.word.length >= 3 && w.word.length <= 14)
        .map((w) => [w.word, w])
    ).values()
  ).sort((a, b) => b.word.length - a.word.length);

  const size = MAX_SIDE;
  const grid = makeGrid(size);
  const placed: PlacedWord[] = [];
  const unplaced: { word: string; clue: string }[] = [];

  if (words.length === 0) {
    return { grid, placed, rows: size, cols: size, unplaced };
  }

  // Place first word horizontally at center
  const first = words[0];
  const startCol = Math.floor((size - first.word.length) / 2);
  const startRow = Math.floor(size / 2);
  placeWord(grid, first.word, startRow, startCol, "across");
  placed.push({ ...first, row: startRow, col: startCol, dir: "across", number: 0 });

  for (let idx = 1; idx < words.length; idx++) {
    const w = words[idx];
    let best: { row: number; col: number; dir: Direction; crossings: number } | null = null;

    for (const p of placed) {
      for (let i = 0; i < w.word.length; i++) {
        for (let j = 0; j < p.word.length; j++) {
          if (w.word[i] !== p.word[j]) continue;
          const dir: Direction = p.dir === "across" ? "down" : "across";
          let row: number, col: number;
          if (dir === "down") {
            row = p.row - i;
            col = p.col + j;
          } else {
            row = p.row + j;
            col = p.col - i;
          }
          const res = canPlace(grid, w.word, row, col, dir);
          if (res.ok) {
            if (!best || res.crossings > best.crossings) {
              best = { row, col, dir, crossings: res.crossings };
            }
          }
        }
      }
    }

    if (best) {
      placeWord(grid, w.word, best.row, best.col, best.dir);
      placed.push({ ...w, row: best.row, col: best.col, dir: best.dir, number: 0 });
    } else {
      unplaced.push(w);
    }
  }

  // Crop to bounding box
  let minR = size, maxR = -1, minC = size, maxC = -1;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] !== null) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }
  const cropped: (string | null)[][] = [];
  for (let r = minR; r <= maxR; r++) {
    cropped.push(grid[r].slice(minC, maxC + 1));
  }
  const dr = -minR;
  const dc = -minC;
  const adjustedPlaced = placed.map((p) => ({ ...p, row: p.row + dr, col: p.col + dc }));

  // Number cells: scan top-to-bottom, left-to-right; cell gets number if it
  // begins an across or down word (i.e. previous cell in that direction is empty/blocked)
  const rows = cropped.length;
  const cols = cropped[0]?.length ?? 0;
  let n = 1;
  const numberByCell = new Map<string, number>();
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (cropped[r][c] === null) continue;
      const startsAcross =
        (c === 0 || cropped[r][c - 1] === null) && c + 1 < cols && cropped[r][c + 1] !== null;
      const startsDown =
        (r === 0 || cropped[r - 1][c] === null) && r + 1 < rows && cropped[r + 1][c] !== null;
      if (startsAcross || startsDown) {
        numberByCell.set(`${r},${c}`, n);
        n++;
      }
    }
  }
  const finalPlaced = adjustedPlaced
    .map((p) => ({ ...p, number: numberByCell.get(`${p.row},${p.col}`) ?? 0 }))
    .sort((a, b) => a.number - b.number);

  return { grid: cropped, placed: finalPlaced, rows, cols, unplaced };
}

export function getCellNumber(placed: PlacedWord[], row: number, col: number): number | null {
  // a cell shows a number if any word starts there
  const starters = placed.filter((p) => p.row === row && p.col === col);
  if (starters.length === 0) return null;
  return Math.min(...starters.map((p) => p.number));
}
