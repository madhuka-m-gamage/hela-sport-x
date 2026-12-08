/*
 * Update 54: agility run (3 lanes). Pure logic so it can be tested.
 * The runner stays at x = 0; obstacles come towards him.
 * Cone: change lane. Hurdle: jump it or change lane.
 */

export type ObstacleKind = "cone" | "hurdle";
export type Obstacle = { id: number; lane: 0 | 1 | 2; x: number; kind: ObstacleKind; hit?: boolean; passed?: boolean };

export type Run = {
  t: number; // seconds
  dist: number; // metres
  speed: number; // m/s
  lane: 0 | 1 | 2;
  airUntil: number; // t when the jump ends
  safeUntil: number; // t when hit protection ends
  lives: number;
  obstacles: Obstacle[];
  nextSpawn: number; // distance of the next row
  nextId: number;
  cleared: number;
  over: boolean;
  max: number; // Update 56b: top speed for this level
  accel: number;
};

export const LIVES = 3;
export const START_SPEED = 6;
export const MAX_SPEED = 18;
export const ACCEL = 0.12; // m/s each second
export const JUMP_TIME = 0.55;
export const SAFE_TIME = 1.0;
export const SPAWN_AHEAD = 40; // metres in front where rows appear
export const HIT_ZONE = 0.6; // metres either side of the runner

export function newRun(start = START_SPEED, max = MAX_SPEED, accel = ACCEL): Run {
  return { max, accel, t: 0, dist: 0, speed: start, lane: 1, airUntil: 0, safeUntil: 0, lives: LIVES, obstacles: [], nextSpawn: 18, nextId: 1, cleared: 0, over: false };
}

/** Gap between rows: shrinks as the speed goes up, but always leaves time to react. */
export function gapFor(speed: number, random: () => number) {
  const seconds = Math.max(0.75, 1.5 - (speed - START_SPEED) * 0.06);
  return speed * seconds * (0.85 + random() * 0.4);
}

/** A row never blocks all 3 lanes with cones: there is always a way through. */
export function makeRow(id: number, x: number, speed: number, random: () => number): Obstacle[] {
  const count = speed > 10 && random() < 0.45 ? 2 : 1;
  const lanes = [0, 1, 2].sort(() => random() - 0.5).slice(0, count) as (0 | 1 | 2)[];
  return lanes.map((lane, i) => ({ id: id + i, lane, x, kind: random() < 0.4 ? "hurdle" : "cone" }));
}

export function step(r: Run, dt: number, random: () => number = Math.random): Run {
  if (r.over) return r;
  const t = r.t + dt;
  const speed = Math.min(r.max, r.speed + r.accel * dt);
  const move = speed * dt;
  const dist = r.dist + move;
  let { lives, nextSpawn, nextId, cleared, safeUntil } = r;
  const inAir = t < r.airUntil;
  const obstacles: Obstacle[] = [];
  for (const o of r.obstacles) {
    const x = o.x - move;
    const n = { ...o, x };
    if (!o.hit && !o.passed && Math.abs(x) <= HIT_ZONE && o.lane === r.lane) {
      const jumped = o.kind === "hurdle" && inAir;
      if (!jumped && t >= safeUntil) {
        n.hit = true;
        lives -= 1;
        safeUntil = t + SAFE_TIME;
      }
    }
    if (!n.hit && !n.passed && x < -HIT_ZONE) {
      n.passed = true;
      cleared += 1;
    }
    if (x > -6) obstacles.push(n);
  }
  while (dist + SPAWN_AHEAD >= nextSpawn) {
    const row = makeRow(nextId, nextSpawn - dist, speed, random);
    obstacles.push(...row);
    nextId += row.length;
    nextSpawn += gapFor(speed, random);
  }
  return { ...r, t, dist, speed, lives, obstacles, nextSpawn, nextId, cleared, safeUntil, over: lives <= 0 };
}

export function moveLane(r: Run, dir: -1 | 1): Run {
  if (r.over) return r;
  const lane = Math.max(0, Math.min(2, r.lane + dir)) as 0 | 1 | 2;
  return { ...r, lane };
}

export function doJump(r: Run): Run {
  if (r.over || r.t < r.airUntil) return r;
  return { ...r, airUntil: r.t + JUMP_TIME };
}
