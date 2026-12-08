/*
 * Update 55: rugby goal kick (simplified for a game).
 * 1) stop the aim arrow, 2) stop the power bar. The wind pushes the ball sideways.
 * Posts are 5.6 m apart; the ball must pass between them and over the 3 m bar.
 */

export type Kick = { d: number; x: number }; // metres in front of the posts, metres to the side

export const KICKS: Kick[] = [
  { d: 22, x: 0 },
  { d: 28, x: -12 },
  { d: 32, x: 14 },
  { d: 38, x: -8 },
  { d: 45, x: 6 },
];

export const HALF_GAP = 2.8;
export const AIM_MAX = 12; // degrees either side
export const AIM_PERIOD = 2.4; // seconds for a full sweep there and back
export const POWER_PERIOD = 1.3;
export const WIND_DRIFT = 0.04; // metres sideways per metre of flight per 1 m/s wind

export const kickDistance = (k: Kick) => Math.sqrt(k.d * k.d + k.x * k.x);
export const rangeFor = (power: number) => 18 + 50 * power;
export const pointsFor = (k: Kick) => Math.round(kickDistance(k) / 5);

export function aimAt(t: number) {
  return AIM_MAX * Math.sin((2 * Math.PI * t) / AIM_PERIOD);
}

export function powerAt(t: number) {
  const x = ((Math.max(0, t) * 2) / POWER_PERIOD) % 2;
  return x <= 1 ? x : 2 - x;
}

export type KickResult = { goal: boolean; text: string; lateral: number; short: boolean; D: number; range: number; points: number };

export function kickResult(k: Kick, aimDeg: number, power: number, wind: number): KickResult {
  const D = kickDistance(k);
  const range = rangeFor(power);
  const lateral = D * Math.tan((aimDeg * Math.PI) / 180) + wind * WIND_DRIFT * D;
  const short = range < D + 2;
  const wide = Math.abs(lateral) > HALF_GAP;
  const goal = !short && !wide;
  const text = goal ? "GOAL!" : short ? "Short of the bar" : lateral < 0 ? "Wide left" : "Wide right";
  return { goal, text, lateral, short, D, range, points: goal ? pointsFor(k) : 0 };
}

export function randomWind(random: () => number = Math.random) {
  return Math.round((-4 + random() * 8) * 10) / 10;
}

/** Aim (degrees) that would send the ball straight through the middle. */
export function perfectAim(k: Kick, wind: number) {
  const D = kickDistance(k);
  return (Math.atan((-wind * WIND_DRIFT * D) / D) * 180) / Math.PI;
}
