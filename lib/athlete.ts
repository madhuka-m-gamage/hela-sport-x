/*
 * Update 47d-1: "Build your athlete" (Avatar Room).
 * Saved only on this device (like the career). It NEVER changes the online
 * ranking, the daily challenge, rooms or saved bests: athlete bonuses only
 * apply to career throws, and are capped at +5 m per career tier.
 * Coins are earned by playing only. Healthy food only.
 */

import { readCareer, writeCareer } from "./game-career";

export type SkillId = "strength" | "speed" | "technique" | "flexibility" | "focus";
export const MAX_LEVEL = 10;

export const SKILLS: { id: SkillId; name: string; icon: string; what: string }[] = [
  { id: "strength", name: "Strength", icon: "💪", what: "A little more power in the throw" },
  { id: "speed", name: "Speed", icon: "⚡", what: "Faster run-up and arm speed" },
  { id: "technique", name: "Technique", icon: "🎯", what: "Cleaner throwing action" },
  { id: "flexibility", name: "Flexibility", icon: "🧘", what: "Longer pull with the throwing arm" },
  { id: "focus", name: "Focus", icon: "🧠", what: "The power and angle bars move a little slower" },
];

/** % distance bonus per level (focus works by slowing the bars instead). */
const PER_LEVEL: Record<SkillId, number> = { strength: 0.5, speed: 0.4, technique: 0.3, flexibility: 0.2, focus: 0 };

export type Training = {
  id: string;
  name: string;
  icon: string;
  skill: SkillId;
  coins: number; // base cost; +5 coins per current skill level
  fatigue: number;
  unlockStars: number; // career stars needed
  tip: string; // "in real life"
};

export const TRAININGS: Training[] = [
  { id: "sprints", name: "Sprint drills", icon: "🏃", skill: "speed", coins: 10, fatigue: 20, unlockStars: 0, tip: "Short, fast sprints with full rest between them build speed. Quality beats quantity." },
  { id: "gym", name: "Strength session", icon: "🏋️", skill: "strength", coins: 12, fatigue: 25, unlockStars: 0, tip: "Learn lifting technique with light weights first, ideally with a qualified coach." },
  { id: "crossover", name: "Crossover step drills", icon: "👣", skill: "technique", coins: 15, fatigue: 15, unlockStars: 3, tip: "Walk the crossover steps slowly, then jog, then run. Rhythm matters more than speed at first." },
  { id: "mobility", name: "Shoulder mobility", icon: "🤸", skill: "flexibility", coins: 10, fatigue: 10, unlockStars: 5, tip: "Gentle mobility work on most days helps the throwing shoulder. Never force a stretch into pain." },
  { id: "medball", name: "Medicine ball throws", icon: "🏐", skill: "strength", coins: 18, fatigue: 25, unlockStars: 6, tip: "Overhead and side throws train the whole chain from legs to arm." },
  { id: "coach", name: "Coach session", icon: "🧑‍🏫", skill: "technique", coins: 25, fatigue: 15, unlockStars: 7, tip: "A coach can spot small faults you cannot feel yourself. Ask for one thing to fix at a time." },
  { id: "video", name: "Video analysis", icon: "🎥", skill: "focus", coins: 15, fatigue: 5, unlockStars: 8, tip: "Filming your throws from the side shows your release angle and posture." },
  { id: "plyo", name: "Bounding and jumps", icon: "🦘", skill: "speed", coins: 20, fatigue: 25, unlockStars: 9, tip: "Jumping drills build power; keep the numbers low and land softly." },
];

export type Gear = { id: string; slot: "spikes" | "javelin" | "headband" | "sleeves"; name: string; icon: string; coins: number; bonus: number; tier: 1 | 2 | 3 };

/** Gear bonus is a small % of distance. Drawn by HELASPORTX, no real brands. */
export const GEAR: Gear[] = [
  { id: "spikes-1", slot: "spikes", name: "Training spikes", icon: "👟", coins: 40, bonus: 1, tier: 1 },
  { id: "spikes-2", slot: "spikes", name: "Club spikes", icon: "👟", coins: 120, bonus: 2, tier: 2 },
  { id: "spikes-3", slot: "spikes", name: "Pro spikes", icon: "👟", coins: 300, bonus: 3, tier: 3 },
  { id: "jav-2", slot: "javelin", name: "Club javelin", icon: "🎯", coins: 100, bonus: 1.5, tier: 2 },
  { id: "jav-3", slot: "javelin", name: "Competition javelin", icon: "🎯", coins: 250, bonus: 2.5, tier: 3 },
  { id: "band", slot: "headband", name: "Headband", icon: "🎽", coins: 30, bonus: 0.5, tier: 1 },
  { id: "sleeves", slot: "sleeves", name: "Arm sleeves", icon: "🦾", coins: 60, bonus: 1, tier: 2 },
];

export type Food = { id: string; name: string; icon: string; coins: number; energy: number; fatigue: number; cooldownMin: number; note: string };

export const FOODS: Food[] = [
  { id: "water", name: "Water", icon: "💧", coins: 0, energy: 0, fatigue: -10, cooldownMin: 30, note: "Drink water through the day, more when it is hot." },
  { id: "stretch", name: "Easy stretching", icon: "🧘", coins: 0, energy: 0, fatigue: -15, cooldownMin: 180, note: "Gentle stretching after training helps you relax." },
  { id: "sleep", name: "Good sleep", icon: "😴", coins: 0, energy: 2, fatigue: -40, cooldownMin: 480, note: "Sleep is the best recovery there is." },
  // Update 58: paid refills give back more stamina (they ADD stamina, they never reset it)
  { id: "banana", name: "Banana", icon: "🍌", coins: 10, energy: 1, fatigue: -20, cooldownMin: 0, note: "Quick, natural energy before training." },
  { id: "kingcoconut", name: "King coconut water", icon: "🥥", coins: 15, energy: 1, fatigue: -25, cooldownMin: 0, note: "Natural fluids and minerals on a hot day." },
  { id: "shake", name: "Milk recovery shake", icon: "🥛", coins: 20, energy: 1, fatigue: -30, cooldownMin: 0, note: "Milk and fruit after training help the body recover." },
  { id: "rice", name: "Rice and curry", icon: "🍛", coins: 30, energy: 2, fatigue: -45, cooldownMin: 0, note: "A balanced plate: rice for energy, dhal or fish for protein, vegetables." },
];

export const MAX_ENERGY = 5;
const ENERGY_EVERY_MIN = 120; // +1 energy every 2 hours
const FATIGUE_DROP_PER_HOUR = 10; // Update 58: +10 stamina every hour by itself
export const CAP_PER_TIER_M = 5; // athlete bonus never adds more than this
export const FATIGUE_CAUTION = 60;
export const FATIGUE_REST = 85;

export type Athlete = {
  skills: Record<SkillId, number>; // level 0..10
  progress: Record<SkillId, number>; // sessions toward the next level
  medals: { bronze: number; silver: number; gold: number };
  points: number; // medal points to spend
  energy: number;
  energyAt: number; // time energy was last counted
  fatigue: number;
  fatigueAt: number;
  gear: string[]; // owned gear ids
  used: Record<string, number>; // food id -> last use time
  introSeen: boolean;
};

const KEY = "helasportx-athlete-v1";
export const ATHLETE_EVENT = "helasportx-athlete";

const ZERO = { strength: 0, speed: 0, technique: 0, flexibility: 0, focus: 0 };

function fresh(now: number): Athlete {
  return {
    skills: { ...ZERO },
    progress: { ...ZERO },
    medals: { bronze: 0, silver: 0, gold: 0 },
    points: 0,
    energy: MAX_ENERGY,
    energyAt: now,
    fatigue: 0,
    fatigueAt: now,
    gear: [],
    used: {},
    introSeen: false,
  };
}

const clampInt = (n: unknown, lo: number, hi: number) => (typeof n === "number" && Number.isFinite(n) ? Math.max(lo, Math.min(hi, Math.floor(n))) : lo);

/** Reads the athlete and brings energy and fatigue up to date. */
export function readAthlete(now = Date.now()): Athlete {
  let a = fresh(now);
  try {
    const raw = window.localStorage.getItem(KEY);
    const d = raw ? JSON.parse(raw) : null;
    if (d && typeof d === "object") {
      const skills = { ...ZERO };
      const progress = { ...ZERO };
      for (const s of SKILLS) {
        skills[s.id] = clampInt(d.skills?.[s.id], 0, MAX_LEVEL);
        progress[s.id] = clampInt(d.progress?.[s.id], 0, 50);
      }
      a = {
        skills,
        progress,
        medals: { bronze: clampInt(d.medals?.bronze, 0, 1e6), silver: clampInt(d.medals?.silver, 0, 1e6), gold: clampInt(d.medals?.gold, 0, 1e6) },
        points: clampInt(d.points, 0, 1e7),
        energy: clampInt(d.energy, 0, MAX_ENERGY),
        energyAt: typeof d.energyAt === "number" ? d.energyAt : now,
        fatigue: clampInt(d.fatigue, 0, 100),
        fatigueAt: typeof d.fatigueAt === "number" ? d.fatigueAt : now,
        gear: Array.isArray(d.gear) ? d.gear.filter((g: unknown) => GEAR.some((x) => x.id === g)) : [],
        used: d.used && typeof d.used === "object" ? d.used : {},
        introSeen: Boolean(d.introSeen),
      };
    }
  } catch {
    /* storage blocked */
  }
  return tick(a, now);
}

/** Energy comes back over time; fatigue goes down over time. */
export function tick(a: Athlete, now: number): Athlete {
  const next = { ...a };
  if (next.energy >= MAX_ENERGY) {
    next.energyAt = now;
  } else {
    const gained = Math.floor((now - next.energyAt) / (ENERGY_EVERY_MIN * 60000));
    if (gained > 0) {
      next.energy = Math.min(MAX_ENERGY, next.energy + gained);
      next.energyAt = next.energy >= MAX_ENERGY ? now : next.energyAt + gained * ENERGY_EVERY_MIN * 60000;
    }
  }
  const hours = (now - next.fatigueAt) / 3600000;
  if (hours > 0) {
    next.fatigue = Math.max(0, Math.round(next.fatigue - hours * FATIGUE_DROP_PER_HOUR));
    next.fatigueAt = now;
  }
  return next;
}

export function writeAthlete(a: Athlete) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(a));
    window.dispatchEvent(new Event(ATHLETE_EVENT));
  } catch {
    /* storage blocked */
  }
}

/* ---------- training ---------- */

/** Sessions needed to go from level L to L+1. */
export const sessionsFor = (level: number) => level + 1;
/** Medal points needed per session from level 3 upwards. */
export const pointsFor = (level: number) => (level >= 3 ? level - 1 : 0);
export const coinsFor = (t: Training, level: number) => t.coins + level * 5;

export function careerStars() {
  const c = readCareer();
  return Object.values(c.stars).reduce((s, n) => s + (Number(n) || 0), 0);
}

export type TrainCheck = { ok: boolean; reason?: string };

export function canTrain(a: Athlete, t: Training, coins: number, stars: number): TrainCheck {
  const lv = a.skills[t.skill];
  if (stars < t.unlockStars) return { ok: false, reason: `Unlocks with ${t.unlockStars} career stars` };
  if (lv >= MAX_LEVEL) return { ok: false, reason: "Already at the top level" };
  if (a.fatigue >= FATIGUE_REST) return { ok: false, reason: "⚠️ Too tired: rest or recover first" };
  if (a.energy <= 0) return { ok: false, reason: "No energy: eat well or wait" };
  if (coins < coinsFor(t, lv)) return { ok: false, reason: `Needs 🪙 ${coinsFor(t, lv)}` };
  if (a.points < pointsFor(lv)) return { ok: false, reason: `Needs ${pointsFor(lv)} medal points` };
  return { ok: true };
}

/** Pays and trains straight away. Returns a message, or null if not allowed. */
export function train(trainingId: string, now = Date.now()): { msg: string; levelUp: boolean } | null {
  const t = TRAININGS.find((x) => x.id === trainingId);
  if (!t) return null;
  const a = readAthlete(now);
  const career = readCareer();
  if (!canTrain(a, t, career.coins, careerStars()).ok) return null;
  const lv = a.skills[t.skill];
  const cost = coinsFor(t, lv);
  const next: Athlete = { ...a, skills: { ...a.skills }, progress: { ...a.progress } };
  next.energy -= 1;
  if (a.energy >= MAX_ENERGY) next.energyAt = now;
  next.fatigue = Math.min(100, a.fatigue + t.fatigue);
  next.fatigueAt = now;
  next.points -= pointsFor(lv);
  next.progress[t.skill] += 1;
  let levelUp = false;
  if (next.progress[t.skill] >= sessionsFor(lv)) {
    next.progress[t.skill] = 0;
    next.skills[t.skill] = lv + 1;
    levelUp = true;
  }
  writeCareer({ ...career, coins: career.coins - cost });
  writeAthlete(next);
  const skill = SKILLS.find((s) => s.id === t.skill);
  return {
    levelUp,
    msg: levelUp ? `${skill?.icon} ${skill?.name} is now level ${lv + 1}!` : `${t.icon} ${t.name} done: ${next.progress[t.skill]} of ${sessionsFor(lv)} sessions to the next level.`,
  };
}

/* ---------- gear ---------- */

export function bestGear(a: Athlete) {
  const slots: Gear["slot"][] = ["spikes", "javelin", "headband", "sleeves"];
  return slots
    .map((slot) => GEAR.filter((g) => g.slot === slot && a.gear.includes(g.id)).sort((x, y) => y.bonus - x.bonus)[0])
    .filter((g): g is Gear => Boolean(g));
}

export function buyGear(id: string): string | null {
  const g = GEAR.find((x) => x.id === id);
  if (!g) return null;
  const a = readAthlete();
  if (a.gear.includes(id)) return "You already have this.";
  const career = readCareer();
  if (career.coins < g.coins) return null;
  writeCareer({ ...career, coins: career.coins - g.coins });
  writeAthlete({ ...a, gear: [...a.gear, id] });
  return `${g.icon} ${g.name} bought and used automatically.`;
}

/* ---------- food and recovery ---------- */

export function foodWait(a: Athlete, f: Food, now = Date.now()) {
  const last = a.used[f.id] ?? 0;
  const left = last + f.cooldownMin * 60000 - now;
  return left > 0 ? Math.ceil(left / 60000) : 0;
}

export function eatFood(id: string, now = Date.now()): string | null {
  const f = FOODS.find((x) => x.id === id);
  if (!f) return null;
  const a = readAthlete(now);
  if (foodWait(a, f, now) > 0) return null;
  const career = readCareer();
  if (career.coins < f.coins) return null;
  if (f.coins) writeCareer({ ...career, coins: career.coins - f.coins });
  const energy = Math.min(MAX_ENERGY, a.energy + f.energy);
  writeAthlete({
    ...a,
    energy,
    energyAt: energy >= MAX_ENERGY ? now : a.energyAt,
    fatigue: Math.max(0, a.fatigue + f.fatigue),
    fatigueAt: now,
    used: { ...a.used, [f.id]: now },
  });
  return `${f.icon} ${f.name}: ${[f.energy ? `+${f.energy} energy` : "", f.fatigue ? `+${-f.fatigue} stamina` : ""].filter(Boolean).join(", ")}`;
}

/* ---------- what it does to a throw (career only) ---------- */

/** Total % bonus from skills and gear (before the fatigue penalty). */
export function bonusPercent(a: Athlete) {
  let p = 0;
  for (const s of SKILLS) p += a.skills[s.id] * PER_LEVEL[s.id];
  for (const g of bestGear(a)) p += g.bonus;
  return Math.round(p * 10) / 10;
}

/**
 * Update 58 (stamina = 100 - fatigue):
 * - Fresh (stamina 80+): a small "Fresh bonus" of +2% (shown as a negative penalty).
 * - Stamina 80-50: normal.
 * - Stamina 50-25: up to 2% shorter.  Stamina 25-0: 2% to 8% shorter.
 * The athlete can always keep throwing; refills and rest bring the stamina back.
 */
export function fatiguePenaltyPercent(a: Athlete) {
  const f = a.fatigue;
  if (f <= 20) return -2;
  if (f <= 50) return 0;
  if (f <= 75) return Math.round(((f - 50) / 25) * 2 * 10) / 10;
  return Math.round((2 + ((Math.min(100, f) - 75) / 25) * 6) * 10) / 10;
}

/** Update 58: stamina used by one career throw (about 20 throws from full to empty). */
export const THROW_FATIGUE = 5;

/** 0 fresh, 1 normal, 2 tired (sweat), 3 very tired. */
export function tiredLevel(fatigue: number) {
  return fatigue <= 20 ? 0 : fatigue <= 50 ? 1 : fatigue <= 75 ? 2 : 3;
}

/** Update 58: a career throw uses stamina. Returns the new fatigue. */
export function spendStamina(amount: number = THROW_FATIGUE, now = Date.now()) {
  const a = readAthlete(now);
  const fatigue = Math.max(0, Math.min(100, a.fatigue + amount));
  writeAthlete({ ...a, fatigue, fatigueAt: now });
  return fatigue;
}

/** Bars move slower with focus: 3% per level. */
export function focusSlowdown(a: Athlete) {
  return 1 + a.skills.focus * 0.03;
}

/** The career mark with the athlete's bonus. The gain is capped per tier (Stage 1-3: 5 m; Update 47d-2: up to 20 m at Legend). */
export function applyAthlete(base: number, a: Athlete, capM: number = CAP_PER_TIER_M) {
  if (base <= 0) return { mark: base, gain: 0 };
  const raw = base * ((bonusPercent(a) - fatiguePenaltyPercent(a)) / 100);
  const gain = Math.max(-capM, Math.min(capM, raw));
  const mark = Math.max(0, Math.round((base + gain) * 100) / 100);
  return { mark, gain: Math.round((mark - base) * 100) / 100 };
}

/** "With one more level of X this throw would be ..." */
export function whatIf(base: number, a: Athlete, skill: SkillId, capM: number = CAP_PER_TIER_M) {
  if (a.skills[skill] >= MAX_LEVEL) return null;
  const better = { ...a, skills: { ...a.skills, [skill]: a.skills[skill] + 1 } };
  return applyAthlete(base, better, capM).mark;
}

export function athleteLevel(a: Athlete) {
  return SKILLS.reduce((s, k) => s + a.skills[k.id], 0);
}

/** The weakest skill (to suggest training). */
export function weakest(a: Athlete): SkillId {
  return [...SKILLS].filter((s) => s.id !== "focus" || a.skills.focus < 3).sort((x, y) => a.skills[x.id] - a.skills[y.id])[0].id;
}

/* ---------- medals ---------- */

export type Medal = "bronze" | "silver" | "gold";
export const MEDAL_POINTS: Record<Medal, number> = { bronze: 1, silver: 3, gold: 6 };
export const MEDAL_COINS: Record<Medal, number> = { bronze: 1, silver: 2, gold: 4 };

/** Free play / daily javelin: 70 / 80 / 90 m. Career: the level target, +5, +10. */
export function medalFor(mark: number, bronzeAt: number): Medal | null {
  if (mark >= bronzeAt + 20) return "gold";
  if (mark >= bronzeAt + 10) return "silver";
  if (mark >= bronzeAt) return "bronze";
  return null;
}
export function careerMedal(mark: number, target: number): Medal | null {
  if (mark >= target + 10) return "gold";
  if (mark >= target + 5) return "silver";
  if (mark >= target) return "bronze";
  return null;
}

/** Saves a medal: medal points for training + a few coins. */
export function awardMedal(medal: Medal | null) {
  if (!medal) return null;
  const a = readAthlete();
  writeAthlete({ ...a, medals: { ...a.medals, [medal]: a.medals[medal] + 1 }, points: a.points + MEDAL_POINTS[medal] });
  const c = readCareer();
  writeCareer({ ...c, coins: c.coins + MEDAL_COINS[medal] });
  return medal;
}

export function markIntroSeen() {
  const a = readAthlete();
  writeAthlete({ ...a, introSeen: true });
}
