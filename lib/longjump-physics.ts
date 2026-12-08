/*
 * Update 54: long jump maths (simplified for a game).
 * The take-off board's front edge is at x = 0. Jumps are measured from that
 * line, so taking off early costs distance; a foot past it is a foul.
 * A perfect jump (full run-up, 21 degrees, toes on the line, no wind) is about
 * 9.0 m, close to the real world record of 8.95 m (Mike Powell, 1991).
 */

export const RUNWAY = 20; // metres of run-up (Update 58: shorter, same top speed)
export const V_TOP = 10.65; // top run-up speed (m/s)
export const TAU = 0.5; // how fast the athlete reaches top speed (s)
export const BEST_ANGLE = 21;
export const ANGLE_MIN = 8;
export const ANGLE_MAX = 40;
export const WIND_PER_MS = 0.06; // metres per 1 m/s of wind
export const WIND_LEGAL = 2.0; // above this a jump is "wind-assisted" (not valid for records)

/** Run-up speed after t seconds. */
export function speedAt(t: number) {
  return V_TOP * (1 - Math.exp(-t / TAU));
}

/** Position after t seconds (integral of speedAt), starting at -RUNWAY. */
export function positionAt(t: number) {
  return -RUNWAY + V_TOP * (t - TAU * (1 - Math.exp(-t / TAU)));
}

export function angleEfficiency(angle: number) {
  return Math.max(0.3, 1 - ((angle - BEST_ANGLE) / 26) ** 2);
}

export type Jump = {
  takeoff: number; // x at take-off (negative = behind the line)
  speed: number;
  angle: number;
  wind: number;
  foul: boolean;
  flight: number; // metres in the air from the take-off point
  mark: number; // measured from the line (0 if foul)
  board: "perfect" | "good" | "early" | "foul";
};

export function computeJump(takeoff: number, speed: number, angle: number, wind: number): Jump {
  const foul = takeoff > 0;
  const flight = Math.max(0, (speed * speed) / 12.4 * angleEfficiency(angle) + wind * WIND_PER_MS);
  const mark = foul ? 0 : Math.max(0, Math.round((flight + takeoff) * 100) / 100);
  const gap = -takeoff;
  const board = foul ? "foul" : gap <= 0.1 ? "perfect" : gap <= 0.3 ? "good" : "early";
  return { takeoff, speed, angle, wind, foul, flight, mark, board };
}

/** Height (m) and x of the athlete during the jump, k = 0..1. */
export function flightAt(j: Jump, k: number) {
  const peak = Math.max(0.5, Math.min(1.4, Math.tan((j.angle * Math.PI) / 180) * j.flight * 0.25));
  return { x: j.takeoff + j.flight * k, y: 4 * peak * k * (1 - k) };
}

export function randomWind(random: () => number = Math.random) {
  return Math.round((-1.5 + random() * 4.5) * 10) / 10; // -1.5 .. +3.0 m/s
}

/** Angle while the button is held: starts at ANGLE_MIN, rises 50 degrees a second. */
export function angleAfterHold(seconds: number, rate = 50) {
  return Math.min(ANGLE_MAX, ANGLE_MIN + rate * Math.max(0, seconds));
}

/** Seconds of run-up until the athlete reaches x (bisection on positionAt). */
export function timeTo(x: number) {
  let lo = 0;
  let hi = 20;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (positionAt(mid) < x) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Update 57: One tap mode. The angle moves up and down by itself during the run-up.
 * period = seconds for one full up-and-down.
 */
export function oneTapAngle(seconds: number, period: number) {
  const k = 0.5 - 0.5 * Math.cos((2 * Math.PI * Math.max(0, seconds)) / period);
  return ANGLE_MIN + (ANGLE_MAX - ANGLE_MIN) * k;
}
