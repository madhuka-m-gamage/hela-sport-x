/*
 * Update 55: darts. Real board sizes (millimetres), standard number order.
 * Modes: 301 (straight out: reach exactly 0, a bust resets the turn) and
 * Around the clock (hit 1 to 20 in order, any part of the number counts).
 */

export const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
export const R = { bull: 6.35, outerBull: 15.9, tripleIn: 99, tripleOut: 107, doubleIn: 162, doubleOut: 170 };

export type Hit = { score: number; number: number; ring: "miss" | "single" | "double" | "triple" | "outer-bull" | "bull"; label: string };

/** x, y in millimetres from the centre (y up). */
export function scoreAt(x: number, y: number): Hit {
  const r = Math.hypot(x, y);
  if (r <= R.bull) return { score: 50, number: 25, ring: "bull", label: "Bull's-eye 50" };
  if (r <= R.outerBull) return { score: 25, number: 25, ring: "outer-bull", label: "Outer bull 25" };
  if (r > R.doubleOut) return { score: 0, number: 0, ring: "miss", label: "Missed the board" };
  // angle 0 = straight up (the 20), clockwise
  let deg = (Math.atan2(x, y) * 180) / Math.PI;
  if (deg < 0) deg += 360;
  const n = ORDER[Math.floor(((deg + 9) % 360) / 18)];
  if (r >= R.doubleIn) return { score: n * 2, number: n, ring: "double", label: `Double ${n} = ${n * 2}` };
  if (r >= R.tripleIn && r <= R.tripleOut) return { score: n * 3, number: n, ring: "triple", label: `Triple ${n} = ${n * 3}` };
  return { score: n, number: n, ring: "single", label: `${n}` };
}

/** Centre (mm) of a number's big single area, for helping the aim. */
export function numberCentre(n: number) {
  const i = ORDER.indexOf(n);
  const a = ((i * 18) * Math.PI) / 180;
  const r = 130;
  return { x: Math.sin(a) * r, y: Math.cos(a) * r };
}

/** Wobble of the aim while the finger is down (mm). Grows slowly the longer you hold. */
export function wobble(t: number) {
  const amp = 7 + Math.min(10, t * 3);
  return { x: amp * Math.sin(t * 3.1) + 3 * Math.sin(t * 7.3), y: amp * Math.cos(t * 2.3) + 3 * Math.cos(t * 6.1) };
}

/** Small random spread when the dart leaves the hand (mm). */
export function spread(random: () => number = Math.random) {
  const a = random() * Math.PI * 2;
  const d = random() * 6;
  return { x: Math.cos(a) * d, y: Math.sin(a) * d };
}

/* ---------- 301 ---------- */

export type X01 = { left: number; turnStart: number; dartsInTurn: number; darts: number; done: boolean; bust: boolean };

export const newX01 = (start = 301): X01 => ({ left: start, turnStart: start, dartsInTurn: 0, darts: 0, done: false, bust: false });

export function throwX01(g: X01, hit: Hit): X01 {
  if (g.done) return g;
  const darts = g.darts + 1;
  const after = g.left - hit.score;
  if (after < 0) {
    // bust: score goes back to the start of the turn, turn ends
    return { ...g, left: g.turnStart, turnStart: g.turnStart, dartsInTurn: 0, darts, bust: true };
  }
  if (after === 0) return { ...g, left: 0, darts, done: true, bust: false, dartsInTurn: g.dartsInTurn + 1 };
  const dartsInTurn = g.dartsInTurn + 1;
  if (dartsInTurn >= 3) return { ...g, left: after, turnStart: after, dartsInTurn: 0, darts, bust: false };
  return { ...g, left: after, dartsInTurn, darts, bust: false };
}

/* ---------- Around the clock ---------- */

export type Clock = { target: number; darts: number; done: boolean };

export const newClock = (): Clock => ({ target: 1, darts: 0, done: false });

export function throwClock(g: Clock, hit: Hit): Clock {
  if (g.done) return g;
  const darts = g.darts + 1;
  if (hit.number === g.target && hit.ring !== "miss") {
    const target = g.target + 1;
    return { target, darts, done: target > 20 };
  }
  return { ...g, darts };
}

export const MAX_DARTS = 99;
