/*
 * Update 44: javelin throw maths, in one place.
 * Used by the game now, and by the server in Update 45 so it can
 * recalculate every ranked throw itself (no cheating).
 *
 * The athlete starts RUNWAY metres behind the foul line (x = 0).
 * Distance is measured from the foul line to where the tip lands,
 * so releasing 3 m behind the line costs 3 m, like a real competition.
 */

export const RUNWAY = 25; // metres of run-up behind the foul line
export const RUN_TOP = 9; // m/s, full run-up speed (about 32 km/h)
export const MIN_TIP_ANGLE = 24; // below this the javelin lands flat: no throw
export const MAX_MARK = 103.9; // the database refuses anything above 104 m

export type ThrowInput = {
  power: number; // 0..1, where the power bar was stopped
  angle: number; // release angle in degrees (10..65)
  run: number; // 0..1, run-up speed when THROW was pressed
  release: number; // metres from the foul line at release (negative = behind it)
  wind: number; // m/s, + is a tailwind
};

export type ThrowResult = {
  distance: number; // official mark in metres (0 when foul or flat)
  landing: number; // where it actually landed, from the foul line
  foul: boolean; // stepped over the line before releasing
  flat: boolean; // landed flat, not tip first
  speed: number; // release speed in m/s
  vx: number;
  vy: number;
  efficiency: number;
  tFlight: number;
  height: number;
};

const G = 9.81;
const H = 1.8; // release height

export function releaseSpeed(power: number, run: number) {
  const p = Math.min(1, Math.max(0, power));
  const r = Math.min(1, Math.max(0, run));
  return 10 + 15 * Math.pow(p, 1.5) + 6 * r; // perfect power + full run-up = 31 m/s
}

export function computeThrow(input: ThrowInput): ThrowResult {
  const speed = releaseSpeed(input.power, input.run);
  const theta = (input.angle * Math.PI) / 180;
  const efficiency = Math.max(0.35, 1 - ((input.angle - 36) / 42) ** 2);
  const vx = speed * Math.cos(theta);
  const vy = speed * Math.sin(theta);
  const tFlight = (vy + Math.sqrt(vy * vy + 2 * G * H)) / G;
  const flight = vx * tFlight * efficiency + input.wind * 0.8;
  const landing = Math.round((input.release + flight) * 100) / 100;
  const foul = input.release > 0;
  const flat = input.angle < MIN_TIP_ANGLE;
  const distance = foul || flat ? 0 : Math.min(MAX_MARK, Math.max(0, landing));
  return { distance, landing, foul, flat, speed, vx, vy, efficiency, tFlight, height: H };
}

/** Javelin position k (0..1) through its flight, for drawing. */
export function flightAt(input: ThrowInput, r: ThrowResult, k: number) {
  const t = k * r.tFlight;
  const x = input.release + r.vx * t * r.efficiency + input.wind * 0.8 * k;
  const y = Math.max(0, r.height + r.vy * t - 0.5 * G * t * t);
  const dy = r.vy - G * t;
  // A flat throw floats level; a good one turns nose-down.
  const rot = (Math.atan2(dy, r.vx) * 180) / Math.PI;
  return { x, y, rot: r.flat ? Math.max(-8, rot * 0.25) : rot };
}

/**
 * Update 55b: career stages change the mark (stage power, plant ring, athlete).
 * This makes the javelin actually fly to that mark, so the picture and the
 * measurement always agree. Only the forward speed is changed; the height and
 * the flight time stay the same.
 */
export function withLanding(input: ThrowInput, r: ThrowResult, mark: number): ThrowResult {
  if (r.foul || r.flat || mark <= 0 || r.tFlight <= 0) return r;
  const vx = Math.max(0.1, (mark - input.release - input.wind * 0.8) / (r.tFlight * r.efficiency));
  return { ...r, vx, landing: mark, distance: mark };
}
