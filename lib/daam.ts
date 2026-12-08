/*
 * Update 55: Daam (draughts) engine. Our game version of the rules:
 * - 8 x 8 board, pieces on the dark squares, 12 each. White (you) starts at the bottom and moves first.
 * - Men move one square diagonally forward. Men may capture forwards and backwards.
 * - Capturing is compulsory; after a capture you must keep capturing with the same piece.
 * - A man that reaches the far row becomes a king (the move ends there).
 * - Kings move any distance diagonally ("flying kings") and capture from a distance.
 * - You lose when you have no pieces or no legal move. 60 moves without a capture = draw.
 * Local rules differ from place to place; this is the version used in this game.
 */

export type Side = "w" | "b";
export type Piece = { s: Side; k: boolean } | null;
export type Board = Piece[]; // 64 squares, index = row * 8 + col, row 0 at the top
export type Move = { from: number; path: number[]; captures: number[] };
export type Level = "easy" | "normal" | "hard";

export const N = 8;
export const DIRS = [
  [-1, -1],
  [-1, 1],
  [1, -1],
  [1, 1],
] as const;

export const rc = (i: number) => [Math.floor(i / N), i % N] as const;
export const idx = (r: number, c: number) => r * N + c;
const inside = (r: number, c: number) => r >= 0 && r < N && c >= 0 && c < N;
export const isDark = (i: number) => {
  const [r, c] = rc(i);
  return (r + c) % 2 === 1;
};
export const other = (s: Side): Side => (s === "w" ? "b" : "w");
const forward = (s: Side) => (s === "w" ? -1 : 1);
const lastRow = (s: Side) => (s === "w" ? 0 : N - 1);

export function newBoard(): Board {
  const b: Board = Array(64).fill(null);
  for (let i = 0; i < 64; i++) {
    if (!isDark(i)) continue;
    const r = Math.floor(i / N);
    if (r <= 2) b[i] = { s: "b", k: false };
    else if (r >= 5) b[i] = { s: "w", k: false };
  }
  return b;
}

function captureSearch(b: Board, side: Side, king: boolean, at: number, from: number, path: number[], taken: number[], out: Move[]) {
  const [r, c] = rc(at);
  let found = false;
  for (const [dr, dc] of DIRS) {
    if (king) {
      let rr = r + dr;
      let cc = c + dc;
      while (inside(rr, cc) && !b[idx(rr, cc)] ) {
        rr += dr;
        cc += dc;
      }
      if (!inside(rr, cc)) continue;
      const mid = idx(rr, cc);
      const p = b[mid];
      if (!p || p.s === side || taken.includes(mid)) continue;
      let lr = rr + dr;
      let lc = cc + dc;
      while (inside(lr, lc) && !b[idx(lr, lc)]) {
        const land = idx(lr, lc);
        found = true;
        captureSearch(b, side, king, land, from, [...path, land], [...taken, mid], out);
        lr += dr;
        lc += dc;
      }
    } else {
      const mr = r + dr;
      const mc = c + dc;
      const lr = r + 2 * dr;
      const lc = c + 2 * dc;
      if (!inside(lr, lc)) continue;
      const mid = idx(mr, mc);
      const land = idx(lr, lc);
      const p = b[mid];
      if (!p || p.s === side || taken.includes(mid) || b[land]) continue;
      found = true;
      if (lr === lastRow(side)) out.push({ from, path: [...path, land], captures: [...taken, mid] }); // crowned: move ends
      else captureSearch(b, side, king, land, from, [...path, land], [...taken, mid], out);
    }
  }
  if (!found && taken.length) out.push({ from, path, captures: taken });
}

export function legalMoves(b: Board, side: Side): Move[] {
  const caps: Move[] = [];
  const steps: Move[] = [];
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (!p || p.s !== side) continue;
    // the moving piece leaves its square, so a flying king can pass over it
    const lifted = b.slice();
    lifted[i] = null;
    captureSearch(lifted, side, p.k, i, i, [], [], caps);
    if (caps.length) continue;
    const [r, c] = rc(i);
    for (const [dr, dc] of DIRS) {
      if (!p.k && dr !== forward(side)) continue;
      let rr = r + dr;
      let cc = c + dc;
      while (inside(rr, cc) && !b[idx(rr, cc)]) {
        steps.push({ from: i, path: [idx(rr, cc)], captures: [] });
        if (!p.k) break;
        rr += dr;
        cc += dc;
      }
    }
  }
  return caps.length ? caps : steps;
}

export function applyMove(b: Board, m: Move): Board {
  const n = b.slice();
  const p = n[m.from];
  if (!p) return n;
  n[m.from] = null;
  for (const c of m.captures) n[c] = null;
  const to = m.path[m.path.length - 1];
  const [r] = rc(to);
  n[to] = { s: p.s, k: p.k || r === lastRow(p.s) };
  return n;
}

export function count(b: Board, side: Side) {
  let men = 0;
  let kings = 0;
  for (const p of b) {
    if (!p || p.s !== side) continue;
    if (p.k) kings++;
    else men++;
  }
  return { men, kings, total: men + kings };
}

/** Score from Black's point of view (the computer). */
export function evaluate(b: Board): number {
  let v = 0;
  for (let i = 0; i < 64; i++) {
    const p = b[i];
    if (!p) continue;
    const [r, c] = rc(i);
    let s = p.k ? 300 : 100;
    if (!p.k) s += (p.s === "b" ? r : N - 1 - r) * 4; // closer to crowning
    if (c >= 2 && c <= 5 && r >= 2 && r <= 5) s += 5; // centre
    if (!p.k && (p.s === "b" ? r === 0 : r === N - 1)) s += 6; // back row guard
    v += p.s === "b" ? s : -s;
  }
  return v;
}

function search(b: Board, side: Side, depth: number, alpha: number, beta: number): number {
  const moves = legalMoves(b, side);
  if (!moves.length) return side === "b" ? -100000 - depth : 100000 + depth;
  if (depth <= 0) return evaluate(b);
  if (side === "b") {
    let best = -Infinity;
    for (const m of moves) {
      best = Math.max(best, search(applyMove(b, m), "w", depth - 1, alpha, beta));
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  }
  let best = Infinity;
  for (const m of moves) {
    best = Math.min(best, search(applyMove(b, m), "b", depth - 1, alpha, beta));
    beta = Math.min(beta, best);
    if (alpha >= beta) break;
  }
  return best;
}

export const DEPTH: Record<Level, number> = { easy: 1, normal: 3, hard: 5 };

/** The computer's move for Black. */
export function aiMove(b: Board, level: Level, random: () => number = Math.random): Move | null {
  const moves = legalMoves(b, "b");
  if (!moves.length) return null;
  if (level === "easy" && random() < 0.35) return moves[Math.floor(random() * moves.length)];
  let best: Move[] = [];
  let bestV = -Infinity;
  for (const m of moves) {
    const v = search(applyMove(b, m), "w", DEPTH[level] - 1, -Infinity, Infinity);
    if (v > bestV) {
      bestV = v;
      best = [m];
    } else if (v === bestV) best.push(m);
  }
  return best[Math.floor(random() * best.length)];
}

export type Status = { over: boolean; winner: Side | null; draw: boolean };

export function status(b: Board, toMove: Side, quiet: number): Status {
  if (quiet >= 60) return { over: true, winner: null, draw: true };
  if (!legalMoves(b, toMove).length) return { over: true, winner: other(toMove), draw: false };
  return { over: false, winner: null, draw: false };
}
