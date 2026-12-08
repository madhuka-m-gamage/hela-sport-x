/*
 * Update 56b: levels and stars for the Arena mini games (like javelin levels).
 * - Level 1 is open. A level opens when you have at least 1 star on the level before.
 * - Each level has 3 star targets. New stars give coins into the same wallet as javelin.
 * - Level 1 bests use the old keys, so every best saved before this update counts as Level 1.
 * Saved on this device only (key helasportx-levels-v1). Nothing old is renamed or changed.
 */

import { readCareer, writeCareer } from "./game-career";

export type LevelGame = {
  id: string;
  name: string;
  bestKey: string; // the Level 1 key (already used before 56b)
  lowerIsBetter: boolean;
  unit: string;
  levels: { name: string; targets: [number, number, number]; note: string }[];
};

const L = (name: string, targets: [number, number, number], note: string) => ({ name, targets, note });

export const LEVEL_GAMES: Record<string, LevelGame> = {
  longjump: {
    id: "longjump", name: "Long jump", bestKey: "helasportx-longjump-v1", lowerIsBetter: false, unit: "m",
    levels: [
      L("Beginner", [6.5, 7.5, 8.2], "Bigger take-off zone (5 m), no wind"),
      L("Club", [7.0, 8.0, 8.6], "Take-off zone 4 m, wind"),
      L("Pro", [7.5, 8.3, 8.8], "Small zone (2.5 m), stronger wind, the angle rises faster"),
    ],
  },
  agility: {
    id: "agility", name: "Agility run", bestKey: "helasportx-agility-v1", lowerIsBetter: false, unit: "m",
    levels: [
      L("Beginner", [200, 350, 550], "Slower start, slower speed-up"),
      L("Club", [250, 450, 750], "Normal speed"),
      L("Pro", [300, 550, 900], "Fast start, top speed 22 m/s"),
    ],
  },
  basketball: {
    id: "basketball", name: "Basketball shots", bestKey: "helasportx-basketball-v1", lowerIsBetter: false, unit: "pts",
    levels: [
      L("Beginner", [15, 28, 40], "Mostly close shots, big green zones, slow power bar"),
      L("Club", [15, 25, 35], "All distances, smaller green zones, faster bar"),
      L("Pro", [14, 26, 36], "Mostly 3-pointers and a deep 8 m three, tiny zones, fastest bar"),
    ],
  },
  rugby: {
    id: "rugby", name: "Rugby goal kick", bestKey: "helasportx-rugby-v1", lowerIsBetter: false, unit: "pts",
    levels: [
      L("Beginner", [10, 18, 26], "Shorter kicks, light wind"),
      L("Club", [12, 22, 30], "Normal kicks and wind"),
      L("Pro", [14, 24, 34], "Longer kicks, strong wind"),
    ],
  },
  darts301: {
    id: "darts301", name: "Darts 301", bestKey: "helasportx-darts301-v1", lowerIsBetter: true, unit: "darts",
    levels: [
      L("Beginner", [30, 21, 15], "Steady hand: small wobble"),
      L("Club", [33, 24, 18], "Normal wobble"),
      L("Pro", [36, 27, 21], "Big wobble, more spread"),
    ],
  },
  dartsclock: {
    id: "dartsclock", name: "Darts around the clock", bestKey: "helasportx-dartsclock-v1", lowerIsBetter: true, unit: "darts",
    levels: [
      L("Beginner", [45, 33, 25], "Steady hand: small wobble"),
      L("Club", [50, 38, 30], "Normal wobble"),
      L("Pro", [55, 42, 34], "Big wobble, more spread"),
    ],
  },
  reaction: {
    id: "reaction", name: "Reaction start", bestKey: "helasportx-reaction-v1", lowerIsBetter: true, unit: "ms",
    levels: [
      L("Beginner", [400, 300, 240], "Normal starts"),
      L("Club", [380, 290, 230], "Some fake flashes: do not move on red!"),
      L("Pro", [400, 310, 250], "Many fake flashes and shorter waits"),
    ],
  },
  daam: {
    id: "daam", name: "Daam", bestKey: "", lowerIsBetter: false, unit: "pieces left",
    levels: [
      L("Easy computer", [1, 4, 7], "Win = 1 star. Win with 4+ pieces left = 2, with 7+ = 3"),
      L("Normal computer", [1, 4, 7], "The computer looks 3 moves ahead"),
      L("Hard computer", [1, 4, 7], "The computer looks 5 moves ahead"),
    ],
  },
  sprint: {
    id: "sprint", name: "100 m sprint", bestKey: "helasportx-sprint-v1", lowerIsBetter: true, unit: "s",
    levels: [
      L("Beginner", [13.5, 12.0, 11.0], "Each tap gives more speed"),
      L("Club", [14.0, 12.5, 11.5], "Normal"),
      L("Pro", [15.0, 13.5, 12.5], "You need faster tapping for the same speed"),
    ],
  },
  hurdles: {
    id: "hurdles", name: "110 m hurdles", bestKey: "helasportx-hurdles-v1", lowerIsBetter: true, unit: "s",
    levels: [
      L("Beginner", [18, 16, 14.5], "Longer jumps, easier speed"),
      L("Club", [19, 17, 15.5], "Normal"),
      L("Pro", [20, 18, 16.5], "Shorter jumps, faster tapping needed"),
    ],
  },
  pitch: {
    id: "pitch", name: "Pitch speed", bestKey: "helasportx-pitch-v1", lowerIsBetter: false, unit: "km/h",
    levels: [
      L("Beginner", [120, 140, 155], "Bigger strike zone, slower aim"),
      L("Club", [125, 145, 160], "Normal"),
      L("Pro", [130, 150, 165], "Smaller strike zone, faster aim"),
    ],
  },
  cricket: {
    id: "cricket", name: "Longest six", bestKey: "helasportx-cricket-six-v1", lowerIsBetter: false, unit: "m",
    levels: [
      L("Beginner", [80, 95, 110], "Slower bowling, bigger timing window"),
      L("Club", [80, 95, 110], "Normal"),
      L("Pro", [80, 95, 110], "Fast bowling, small timing window"),
    ],
  },
  football: {
    id: "football", name: "Penalty shootout", bestKey: "helasportx-penalty-v1", lowerIsBetter: false, unit: "goals",
    levels: [
      L("Beginner", [2, 4, 5], "A slower keeper"),
      L("Club", [2, 3, 5], "Normal keeper"),
      L("Pro", [1, 3, 4], "A big, fast keeper"),
    ],
  },
  "memory-pairs": {
    id: "memory-pairs", name: "Memory pairs", bestKey: "helasportx-memory-pairs-v1", lowerIsBetter: true, unit: "turns",
    levels: [
      L("Beginner", [12, 9, 7], "6 pairs"),
      L("Club", [18, 14, 11], "8 pairs"),
      L("Pro", [24, 19, 15], "10 pairs"),
    ],
  },
  "memory-seq": {
    id: "memory-seq", name: "Memory sequence", bestKey: "helasportx-memory-seq-v1", lowerIsBetter: false, unit: "steps",
    levels: [
      L("Beginner", [5, 8, 11], "Slow pattern"),
      L("Club", [5, 8, 11], "Faster pattern"),
      L("Pro", [5, 8, 11], "Very fast pattern"),
    ],
  },
  "memory-field": {
    id: "memory-field", name: "Memory field positions", bestKey: "helasportx-memory-field-v1", lowerIsBetter: false, unit: "levels",
    levels: [
      L("Beginner", [3, 5, 7], "Players shown longer"),
      L("Club", [3, 5, 7], "Normal time"),
      L("Pro", [3, 5, 7], "Players shown only briefly"),
    ],
  },
};

const KEY = "helasportx-levels-v1";
export const LEVELS_EVENT = "helasportx-levels";
export const COINS_NEW_STAR = 8;
export const COINS_PER_STAR = 1;

type Store = { stars: Record<string, number>; paid?: Record<string, number> };

function readStore(): Store {
  try {
    const d = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    if (d && d.stars && typeof d.stars === "object") return { stars: d.stars, paid: d.paid && typeof d.paid === "object" ? d.paid : {} };
  } catch {
    /* storage blocked */
  }
  return { stars: {} };
}

function writeStore(s: Store) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
    window.dispatchEvent(new Event(LEVELS_EVENT));
  } catch {
    /* storage blocked */
  }
}

/** Best-score key for a level (Level 1 keeps the old key). */
export const bestKeyFor = (g: LevelGame, level: number) => (level <= 1 ? g.bestKey : `${g.bestKey}-l${level}`);

export function starsFor(g: LevelGame, level: number, score: number): number {
  const t = g.levels[level - 1]?.targets;
  if (!t || (g.lowerIsBetter ? score <= 0 : score <= 0)) return 0;
  const ok = (target: number) => (g.lowerIsBetter ? score <= target : score >= target);
  return ok(t[2]) ? 3 : ok(t[1]) ? 2 : ok(t[0]) ? 1 : 0;
}

function legacyBest(g: LevelGame): number {
  if (!g.bestKey) return 0;
  try {
    const d = JSON.parse(window.localStorage.getItem(g.bestKey) ?? "null");
    return d && typeof d.best === "number" ? d.best : 0;
  } catch {
    return 0;
  }
}

/** Stars per level. Level 1 also counts bests saved before levels existed (no coins for those). */
export function readLevelStars(g: LevelGame): number[] {
  const s = readStore();
  return g.levels.map((_, i) => {
    const saved = s.stars[`${g.id}-${i + 1}`] ?? 0;
    return i === 0 ? Math.max(saved, starsFor(g, 1, legacyBest(g))) : saved;
  });
}

export function isLevelOpen(stars: number[], level: number) {
  return level <= 1 || (stars[level - 2] ?? 0) >= 1;
}

/** Saves a finished go. Returns the stars and the coins added to the wallet. */
export function recordLevel(g: LevelGame, level: number, score: number) {
  const stars = starsFor(g, level, score);
  const s = readStore();
  const key = `${g.id}-${level}`;
  const before = level === 1 ? readLevelStars(g)[0] : s.stars[key] ?? 0;
  const newStars = Math.max(0, stars - before);
  // the small "per star" coins are paid at most once a minute per game (quick games cannot be farmed)
  const now = Date.now();
  const paid = s.paid ?? {};
  const perStarOk = !paid[g.id] || now - paid[g.id] > 60000;
  const coins = stars > 0 ? newStars * COINS_NEW_STAR + (perStarOk ? stars * COINS_PER_STAR : 0) : 0;
  if (stars > (s.stars[key] ?? 0) || (coins > 0 && perStarOk)) {
    if (stars > (s.stars[key] ?? 0)) s.stars[key] = stars;
    if (coins > 0 && perStarOk) s.paid = { ...paid, [g.id]: now };
    writeStore(s);
  }
  if (coins > 0) {
    const c = readCareer();
    writeCareer({ ...c, coins: c.coins + coins });
  }
  return { stars, newStars, coins, opened: newStars > 0 && before === 0 && level < g.levels.length ? level + 1 : null };
}

/* ---------- game settings per level ---------- */

export const LONGJUMP_LEVELS = [
  { zone: 5, windMin: 0, windMax: 0, angleRate: 45 },
  { zone: 4, windMin: -1.5, windMax: 3, angleRate: 50 },
  { zone: 2.5, windMin: -2.5, windMax: 3.5, angleRate: 65 },
];
export const AGILITY_LEVELS = [
  { start: 5, max: 14, accel: 0.09 },
  { start: 6, max: 18, accel: 0.12 },
  { start: 7, max: 22, accel: 0.16 },
];
export const BASKETBALL_LEVELS = [
  { zone: 1, fill: 1.2 },
  { zone: 0.8, fill: 1.1 },
  { zone: 0.62, fill: 0.95 },
];
export const RUGBY_LEVELS = [
  { dist: 0.85, wind: 2 },
  { dist: 1, wind: 4 },
  { dist: 1.12, wind: 5 },
];
export const DARTS_LEVELS = [
  { wobble: 0.65, spread: 0.7 },
  { wobble: 1, spread: 1 },
  { wobble: 1.4, spread: 1.35 },
];
export const REACTION_LEVELS = [
  { fake: 0, waitMin: 1200, waitMax: 3000 },
  { fake: 0.4, waitMin: 1000, waitMax: 2600 },
  { fake: 0.65, waitMin: 700, waitMax: 2200 },
];
export const MEMORY_LEVELS = [
  { pairs: 6, cols: 4, seqMs: 750, fieldTime: 1.35 },
  { pairs: 8, cols: 4, seqMs: 560, fieldTime: 1 },
  { pairs: 10, cols: 5, seqMs: 420, fieldTime: 0.7 },
];

export const SPRINT_LEVELS = [{ k: 1.05 }, { k: 0.95 }, { k: 0.85 }];
export const HURDLES_LEVELS = [{ k: 0.9, air: 0.48 }, { k: 0.82, air: 0.42 }, { k: 0.75, air: 0.38 }];
export const PITCH_LEVELS = [{ zone: 1.15, pace: 0.8 }, { zone: 1, pace: 1 }, { zone: 0.8, pace: 1.3 }];
export const CRICKET_LEVELS = [{ window: 0.2, kmhMin: 100, kmhMax: 130 }, { window: 0.16, kmhMin: 110, kmhMax: 150 }, { window: 0.12, kmhMin: 130, kmhMax: 160 }];
export const FOOTBALL_LEVELS = [{ reach: 0.8 }, { reach: 1 }, { reach: 1.25 }];
