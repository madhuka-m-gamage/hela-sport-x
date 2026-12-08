/*
 * Update 55: basketball shots (simplified for a game).
 * Hold to fill the power bar, let go in the green zone.
 * The green zone moves with the distance; 3-point spots have a smaller zone.
 */

export type Spot = { name: string; d: number; pts: 2 | 3 };

export const SPOTS: Spot[] = [
  { name: "Close range", d: 3, pts: 2 },
  { name: "Free throw line", d: 4.6, pts: 2 },
  { name: "Left wing", d: 5.5, pts: 2 },
  { name: "Corner three", d: 6.75, pts: 3 },
  { name: "Top of the key three", d: 7.24, pts: 3 },
];

/* Update 56b: each level shoots from different distances. */
const DEEP: Spot = { name: "Deep three", d: 8, pts: 3 };
export const SPOT_SETS: Spot[][] = [
  [SPOTS[0], SPOTS[1], SPOTS[2], SPOTS[1], SPOTS[3]], // Level 1: mostly close, one corner three
  SPOTS, // Level 2: the full mix
  [SPOTS[1], SPOTS[3], SPOTS[4], DEEP, SPOTS[2], SPOTS[4]], // Level 3: mostly threes, deep three from 8 m
];

export const GAME_SECONDS = 60;
export const FILL_SECONDS = 1.2; // empty to full
export const FIRE_STREAK = 3;

/** Power bar value after holding for t seconds (0 -> 1 -> 0 ...). */
export function powerAt(t: number, fill = FILL_SECONDS) {
  const x = (Math.max(0, t) / fill) % 2;
  return x <= 1 ? x : 2 - x;
}

export const idealPower = (s: Spot) => 0.3 + 0.08 * s.d;
export const zoneHalf = (s: Spot, scale = 1) => (s.pts === 3 ? 0.05 : 0.07) * scale;

export type Shot = { made: boolean; swish: boolean; miss: "short" | "long" | null; off: number; points: number };

export function shoot(spot: Spot, power: number, streak: number, scale = 1): Shot {
  const off = power - idealPower(spot);
  const half = zoneHalf(spot, scale);
  const made = Math.abs(off) <= half;
  const swish = Math.abs(off) <= half * 0.4;
  const fire = streak >= FIRE_STREAK;
  return { made, swish, miss: made ? null : off < 0 ? "short" : "long", off, points: made ? spot.pts + (fire ? 1 : 0) : 0 };
}
