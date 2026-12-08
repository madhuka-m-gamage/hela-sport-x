/*
 * Update 47d-2: javelin career Stages 2 to 10 (Stage 1 is the standing throw).
 * Career only, saved on this device. The online ranking, daily challenge,
 * rooms and saved bests are never changed by anything here.
 * 120 m is a game-only "Legend" level: the real world record is 98.48 m.
 *
 * Update 54b:
 * - Stage power: a perfect raw throw only reaches the stage's "power" (Stage 2
 *   about 68 m). Plant ring and the trained athlete add on top. No more 90 m+
 *   at a School meet.
 * - Fatigue: Stages 2-3 cost no fatigue, 4-6 cost 12, 7-10 cost 22 per attempt.
 *   At fatigue 85+ Stages 4-10 close until the athlete recovers. 2-3 stay open.
 * - Bigger coins at the higher stages. No daily limits.
 * Saved stars, bests and coins are never changed by this.
 */

import { readCareer, writeCareer } from "./game-career";
import { readAthlete, writeAthlete } from "./athlete";

export type Weather = { id: string; name: string; icon: string; windMin: number; windMax: number; distance: number; note: string };

export const WEATHERS: Weather[] = [
  { id: "calm", name: "Calm day", icon: "☀️", windMin: 0, windMax: 0, distance: 0, note: "No wind at all." },
  { id: "breezy", name: "Breezy", icon: "🌤️", windMin: -1.5, windMax: 1.5, distance: 0, note: "Light wind from either side." },
  { id: "tailwind", name: "Tailwind day", icon: "🌬️", windMin: 1, windMax: 2.5, distance: 0, note: "The wind helps you today!" },
  { id: "windy", name: "Windy", icon: "💨", windMin: -3, windMax: 3, distance: 0, note: "Strong, changing wind." },
  { id: "rain", name: "Rainy", icon: "🌧️", windMin: -1, windMax: 1, distance: -2, note: "Wet runway: throws are 2% shorter." },
];

export type RunStage = {
  stage: number; // 2..10
  name: string;
  level: 1 | 2 | 3; // game difficulty (bar speed)
  target: number; // 1 star; +5 m = 2 stars; +10 m = 3 stars
  athleteLevel: number; // needed athlete level (sum of the 5 skills)
  capM: number; // athlete bonus cap for this tier
  weathers: string[];
  power: number; // Update 54b: best raw throw possible at this stage (before plant and athlete)
};

export const RUN_STAGES: RunStage[] = [
  { stage: 2, name: "School meet", level: 1, target: 55, athleteLevel: 0, capM: 5, weathers: ["calm", "breezy"], power: 68 },
  { stage: 3, name: "Club meet", level: 1, target: 65, athleteLevel: 0, capM: 5, weathers: ["calm", "breezy", "tailwind"], power: 76 },
  { stage: 4, name: "District championship", level: 2, target: 72, athleteLevel: 3, capM: 10, weathers: ["breezy", "tailwind", "rain"], power: 82 },
  { stage: 5, name: "Provincial championship", level: 2, target: 78, athleteLevel: 6, capM: 10, weathers: ["breezy", "windy", "rain"], power: 87 },
  { stage: 6, name: "National championship", level: 2, target: 84, athleteLevel: 10, capM: 10, weathers: ["calm", "breezy", "windy"], power: 92 },
  { stage: 7, name: "National record attempt", level: 3, target: 90, athleteLevel: 15, capM: 15, weathers: ["calm", "tailwind", "windy"], power: 97 },
  { stage: 8, name: "Continental Games", level: 3, target: 95, athleteLevel: 20, capM: 15, weathers: ["breezy", "windy", "rain"], power: 101 },
  { stage: 9, name: "World Tour Final", level: 3, target: 100, athleteLevel: 28, capM: 15, weathers: ["calm", "windy", "tailwind"], power: 104 },
  { stage: 10, name: "Legend", level: 3, target: 110, athleteLevel: 36, capM: 20, weathers: ["calm", "breezy", "windy", "rain", "tailwind"], power: 108 },
];

export const CAREER_MAX = 120;
/** Best raw distance of the normal javelin physics (perfect throw, no wind). */
export const RAW_BEST = 97.7;
/** A strong tailwind may push a raw throw a little past the stage power. */
export const POWER_WIND_ROOM = 1.03;

export type Tier = "low" | "mid" | "top";
export const tierOf = (stage: number): Tier => (stage <= 3 ? "low" : stage <= 6 ? "mid" : "top");
export const FATIGUE_PER_ATTEMPT: Record<Tier, number> = { low: 0, mid: 12, top: 22 };
export const COINS: Record<Tier, { perStar: number; newStar: number }> = {
  low: { perStar: 2, newStar: 10 },
  mid: { perStar: 3, newStar: 15 },
  top: { perStar: 5, newStar: 25 },
};

/** Scales the normal physics distance down to this stage's power. */
export function stagePower(base: number, stage: RunStage) {
  if (base <= 0) return 0;
  return Math.min(stage.power * POWER_WIND_ROOM, (base * stage.power) / RAW_BEST);
}
export const RUN_THROWS = 3;

/* ---------- plant ring (cross steps) ---------- */

export type Plant = "perfect" | "good" | "none";
export const PLANT_PERFECT_FROM = -1.5; // release within 1.5 m of the line
export const PLANT_GOOD_FROM = -3;
export const PLANT_BONUS: Record<Plant, number> = { perfect: 4, good: 2, none: 0 };

/** How good the plant was, from where the javelin left the hand (metres from the line, negative = behind it). */
export function plantFor(release: number): Plant {
  if (release > 0) return "none";
  if (release >= PLANT_PERFECT_FROM) return "perfect";
  if (release >= PLANT_GOOD_FROM) return "good";
  return "none";
}

/* ---------- weather ---------- */

export function pickWeather(stage: RunStage, random: () => number = Math.random): Weather {
  const list = WEATHERS.filter((w) => stage.weathers.includes(w.id));
  return list[Math.floor(random() * list.length)] ?? WEATHERS[0];
}

export function windFor(w: Weather, random: () => number = Math.random) {
  return Math.round((w.windMin + (w.windMax - w.windMin) * random()) * 10) / 10;
}

/* ---------- final career mark ---------- */

/**
 * base = the normal physics distance. Then: weather (rain), plant bonus,
 * then the athlete bonus (capped per tier, given as athleteGain), max 120 m.
 */
export function stageMark(base: number, weather: Weather, plant: Plant) {
  if (base <= 0) return 0;
  const m = base * (1 + (weather.distance + PLANT_BONUS[plant]) / 100);
  return Math.round(Math.min(CAREER_MAX, m) * 100) / 100;
}

/* ---------- saving ---------- */

export const stageKey = (stage: number) => `s${stage}`;

export function stageStars(stage: RunStage, best: number) {
  if (best >= stage.target + 10) return 3;
  if (best >= stage.target + 5) return 2;
  if (best >= stage.target) return 1;
  return 0;
}

export type StageLock = { open: boolean; needs: string[] };

/** Stage 2 needs 1 star on Stage 1 Level 3; later stages need the stage before + an athlete level.
 *  Update 54b: Stages 4-10 also need the athlete to be rested (fatigue under 85). */
export function stageLock(stage: RunStage, athleteLevel: number, fatigue = 0): StageLock {
  const c = readCareer();
  const needs: string[] = [];
  const prevOk = stage.stage === 2 ? (c.stars["s1-l3"] ?? 0) > 0 : (c.stars[stageKey(stage.stage - 1)] ?? 0) > 0;
  if (!prevOk) needs.push(stage.stage === 2 ? "1 ★ on Stage 1, Level 3" : `1 ★ on Stage ${stage.stage - 1}`);
  if (athleteLevel < stage.athleteLevel) needs.push(`Athlete level ${stage.athleteLevel} (you: ${athleteLevel})`);
  // Update 58: stages never close because of fatigue any more (a tired athlete just throws a little shorter).
  void fatigue;
  return { open: needs.length === 0, needs };
}

/** Saves an attempt (best of the throws). Coins depend on the tier. Adds the tier's fatigue. */
export function recordStage(stage: RunStage, best: number) {
  const c = readCareer();
  const key = stageKey(stage.stage);
  const stars = stageStars(stage, best);
  const before = c.stars[key] ?? 0;
  const newStars = Math.max(0, stars - before);
  const tier = tierOf(stage.stage);
  const coins = newStars * COINS[tier].newStar + stars * COINS[tier].perStar;
  // Update 58: stamina is used per throw (in the game). A new star gives back 10 stamina.
  const tired = 0;
  const a = readAthlete();
  let fatigue = a.fatigue;
  if (newStars > 0) {
    fatigue = Math.max(0, a.fatigue - 10);
    writeAthlete({ ...a, fatigue, fatigueAt: Date.now() });
  }
  writeCareer({
    ...c,
    coins: c.coins + coins,
    stars: { ...c.stars, [key]: Math.max(before, stars) },
    bests: { ...c.bests, [key]: Math.max(c.bests[key] ?? 0, best) },
  });
  return { stars, newStars, coins, tired, fatigue };
}

/** Bonus cap for the athlete in a stage (Stage 1 = 5 m). */
export function capForStage(stage: number) {
  return RUN_STAGES.find((s) => s.stage === stage)?.capM ?? 5;
}
