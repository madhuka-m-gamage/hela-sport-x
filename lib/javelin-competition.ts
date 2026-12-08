/*
 * Update 47b: javelin competition on one phone, with competition-style rules.
 *  - Up to 8 people plus computer bots (up to 12 athletes in total).
 *  - 3 rounds for everyone. With more than 8 athletes, only the top 8
 *    after round 3 get rounds 4 to 6.
 *  - From round 4 the order is reversed: the leader throws last.
 *  - Best mark wins; a tie is decided by the second best mark, and so on.
 * A mark of 0 means a foul or no throw.
 */

export type BotSkill = "smart" | "club" | "national" | "elite";
/** base = this bot's own typical throw (Update 47b-fix: every bot is a bit different). */
export type Athlete = { id: string; name: string; bot: BotSkill | null; marks: number[]; base?: number };
export type Competition = {
  athletes: Athlete[];
  rounds: 3 | 6;
  round: number; // 1..rounds
  order: string[]; // ids throwing in this round, in order
  index: number; // position in order
  finalists: string[] | null; // set after round 3 when there is a cut
  done: boolean;
};

export const MAX_PEOPLE = 8;
export const MAX_ATHLETES = 12;
export const FINAL_SIZE = 8;

export const BOT_SKILLS: Record<BotSkill, { label: string; mean: number; spread: number; foul: number }> = {
  // Update 47b-fix: smart bots throw close to the players' own best.
  smart: { label: "Smart bot", mean: 70, spread: 3, foul: 0.15 },
  club: { label: "Club bot", mean: 52, spread: 8, foul: 0.18 },
  national: { label: "National bot", mean: 68, spread: 7, foul: 0.14 },
  elite: { label: "Elite bot", mean: 82, spread: 6, foul: 0.1 },
};

const BOT_NAMES = ["Bot A", "Bot B", "Bot C", "Bot D", "Bot E", "Bot F", "Bot G", "Bot H", "Bot I", "Bot J", "Bot K", "Bot L"];

/** Sort key: compare all marks from best to worst. */
function sortedMarks(a: Athlete) {
  return [...a.marks].sort((x, y) => y - x);
}

export function compare(a: Athlete, b: Athlete) {
  const ma = sortedMarks(a);
  const mb = sortedMarks(b);
  for (let i = 0; i < Math.max(ma.length, mb.length); i += 1) {
    const d = (mb[i] ?? 0) - (ma[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export function best(a: Athlete) {
  return a.marks.length ? Math.max(...a.marks) : 0;
}

export function standings(c: Competition) {
  return [...c.athletes].sort(compare);
}

/**
 * ref = the players' best mark on this level (smart bots aim around it).
 * Bots get different strengths: from a little weaker to a little stronger.
 */
export function makeBots(count: number, skill: BotSkill, taken: string[], ref = 0): Athlete[] {
  const names = BOT_NAMES.filter((n) => !taken.includes(n)).slice(0, count);
  const centre = skill === "smart" ? smartCentre(ref) : BOT_SKILLS[skill].mean;
  // Smart: from 10 m to 2.5 m below the player's best (warm-up and luck make them close).
  const low = skill === "smart" ? -10 : -BOT_SKILLS[skill].spread * 0.6;
  const high = skill === "smart" ? -2.5 : BOT_SKILLS[skill].spread * 0.6;
  return names.map((name, i) => {
    const k = names.length === 1 ? 0.7 : i / (names.length - 1);
    const base = Math.round((centre + low + (high - low) * k) * 10) / 10;
    return { id: `bot-${i}-${name}`, name, bot: skill, marks: [], base };
  });
}

/** Where smart bots aim: the player's best, or 60 m for a new player. */
export function smartCentre(ref: number) {
  const r = Number.isFinite(ref) && ref > 0 ? ref : 60;
  return Math.min(95, Math.max(35, r));
}

export function startCompetition(people: string[], bots: Athlete[], rounds: 3 | 6): Competition {
  const athletes: Athlete[] = [
    ...people.slice(0, MAX_PEOPLE).map((name, i) => ({ id: `p-${i}-${name}`, name, bot: null, marks: [] })),
    ...bots,
  ].slice(0, MAX_ATHLETES);
  return { athletes, rounds, round: 1, order: athletes.map((a) => a.id), index: 0, finalists: null, done: athletes.length === 0 };
}

export function currentAthlete(c: Competition) {
  if (c.done) return null;
  return c.athletes.find((a) => a.id === c.order[c.index]) ?? null;
}

/** Adds the mark for the athlete whose turn it is and moves on. */
export function recordMark(c: Competition, mark: number): Competition {
  if (c.done) return c;
  const id = c.order[c.index];
  const athletes = c.athletes.map((a) => (a.id === id ? { ...a, marks: [...a.marks, Math.max(0, Math.round(mark * 100) / 100)] } : a));
  let next: Competition = { ...c, athletes, index: c.index + 1 };
  if (next.index < next.order.length) return next;

  // End of a round.
  if (next.round >= next.rounds) return { ...next, done: true };
  const round = next.round + 1;
  let finalists = next.finalists;
  if (next.round === 3) {
    const ranked = [...athletes].sort(compare);
    finalists = ranked.length > FINAL_SIZE ? ranked.slice(0, FINAL_SIZE).map((a) => a.id) : ranked.map((a) => a.id);
  }
  let order = next.order;
  if (round >= 4 && finalists) {
    // Reverse order of the current standings: the leader throws last.
    const inFinal = athletes.filter((a) => finalists?.includes(a.id)).sort(compare);
    order = inFinal.reverse().map((a) => a.id);
  }
  next = { ...next, round, index: 0, order, finalists };
  return next;
}

/**
 * A bot's mark: a random throw around its own level, sometimes a foul.
 * Update 47b-fix: bots warm up, so they throw a little further each round
 * (about +0.3 m per round, and +0.5 m more in rounds 4 to 6).
 */
export function botMark(bot: Athlete | BotSkill, round = 1, random: () => number = Math.random) {
  const skill = typeof bot === "string" ? bot : (bot.bot ?? "club");
  const s = BOT_SKILLS[skill];
  const base = typeof bot === "string" ? s.mean : (bot.base ?? s.mean);
  if (random() < s.foul) return 0;
  // Sum of two randoms gives a gentle bell shape.
  const r = (random() + random()) / 2 - 0.5;
  const warm = (Math.max(1, round) - 1) * 0.3 + (round >= 4 ? 0.5 : 0) - 1;
  const m = base + warm + r * 2 * s.spread;
  return Math.round(Math.min(98, Math.max(20, m)) * 100) / 100;
}

/** The bot level in this competition (null when there are no bots). */
export function botLevel(c: Competition): BotSkill | null {
  return c.athletes.find((a) => a.bot)?.bot ?? null;
}

/** A person won and at least 3 bots took part. */
export function humanWonVsBots(c: Competition) {
  if (!c.done) return false;
  const bots = c.athletes.filter((a) => a.bot).length;
  const winner = standings(c)[0];
  return bots >= 3 && Boolean(winner) && !winner.bot && best(winner) > 0;
}

/** Did this athlete miss the cut after round 3? */
export function missedCut(c: Competition, id: string) {
  return Boolean(c.finalists && !c.finalists.includes(id));
}
