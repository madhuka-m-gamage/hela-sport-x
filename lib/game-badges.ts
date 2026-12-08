/*
 * Update 42: game badges. Saved only in this browser (localStorage).
 * Nothing here is sent to the server.
 */

export type BadgeId =
  | "first-throw"
  | "m60"
  | "m80"
  | "m90"
  | "wr-women"
  | "wr-men"
  | "level-2"
  | "level-3"
  | "throws-10"
  | "throws-50"
  | "daily-done"
  | "daily-target"
  | "streak-3"
  | "streak-7"
  | "friends-game"
  | "bots-smart"
  | "bots-national"
  | "bots-elite"
  | "sprint-first"
  | "sprint-13"
  | "sprint-11"
  | "sprint-wr";

export type Badge = { id: BadgeId; icon: string; name: string; how: string; game: "javelin" | "sprint" };

export const BADGES: Badge[] = [
  { id: "first-throw", icon: "🎯", name: "First throw", how: "Throw the javelin once", game: "javelin" },
  { id: "m60", icon: "💪", name: "60 m club", how: "Throw 60 m or more", game: "javelin" },
  { id: "m80", icon: "🔥", name: "80 m club", how: "Throw 80 m or more", game: "javelin" },
  { id: "m90", icon: "🚀", name: "90 m club", how: "Throw 90 m or more", game: "javelin" },
  { id: "wr-women", icon: "⭐", name: "Past 72.28", how: "Beat the women's world record", game: "javelin" },
  { id: "wr-men", icon: "👑", name: "Record breaker", how: "Beat the men's world record (98.48 m)", game: "javelin" },
  { id: "level-2", icon: "🔓", name: "Club level", how: "Unlock Level 2", game: "javelin" },
  { id: "level-3", icon: "🏅", name: "Elite level", how: "Unlock Level 3", game: "javelin" },
  { id: "throws-10", icon: "🔁", name: "Warmed up", how: "Make 10 throws", game: "javelin" },
  { id: "throws-50", icon: "🏋️", name: "Hard worker", how: "Make 50 throws", game: "javelin" },
  { id: "daily-done", icon: "📅", name: "Daily player", how: "Use all 5 throws of a daily challenge", game: "javelin" },
  { id: "daily-target", icon: "🎯", name: "Target hit", how: "Beat the daily challenge target", game: "javelin" },
  { id: "streak-3", icon: "🔥", name: "3-day streak", how: "Finish the daily challenge 3 days in a row", game: "javelin" },
  { id: "streak-7", icon: "🌟", name: "7-day streak", how: "Finish the daily challenge 7 days in a row", game: "javelin" },
  { id: "friends-game", icon: "🤝", name: "Team player", how: "Finish a game with friends", game: "javelin" },
  { id: "bots-smart", icon: "🧠", name: "Close call", how: "Win a competition against 3 or more Smart bots", game: "javelin" },
  { id: "bots-national", icon: "🥈", name: "National beaten", how: "Win a competition against 3 or more National bots", game: "javelin" },
  { id: "bots-elite", icon: "🏆", name: "Elite beaten", how: "Win a competition against 3 or more Elite bots", game: "javelin" },
  { id: "sprint-first", icon: "👟", name: "First sprint", how: "Finish a 100 m race", game: "sprint" },
  { id: "sprint-13", icon: "⚡", name: "Under 13 s", how: "Run 100 m in under 13 seconds", game: "sprint" },
  { id: "sprint-11", icon: "🌪️", name: "Under 11 s", how: "Run 100 m in under 11 seconds", game: "sprint" },
  { id: "sprint-wr", icon: "👑", name: "Faster than 9.58", how: "Beat the men's 100 m world record", game: "sprint" },
];

const KEY = "helasportx-badges-v1";
const COUNT_KEY = "helasportx-game-counts-v1";
const STREAK_KEY = "helasportx-daily-streak-v1";

export function readBadges(): BadgeId[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((x): x is BadgeId => BADGES.some((b) => b.id === x)) : [];
  } catch {
    return [];
  }
}

/** Adds badges and returns only the ones that are new. */
export function awardBadges(ids: BadgeId[]): BadgeId[] {
  const have = readBadges();
  const fresh = ids.filter((id, i) => !have.includes(id) && ids.indexOf(id) === i);
  if (fresh.length) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify([...have, ...fresh]));
    } catch {
      /* storage blocked */
    }
  }
  return fresh;
}

export function resetBadges() {
  try {
    window.localStorage.removeItem(KEY);
    window.localStorage.removeItem(COUNT_KEY);
    window.localStorage.removeItem(STREAK_KEY);
  } catch {
    /* storage blocked */
  }
}

/** Counts things like "javelin throws". Returns the new total. */
export function bumpCount(name: string): number {
  try {
    const raw = window.localStorage.getItem(COUNT_KEY);
    const data = raw ? JSON.parse(raw) : {};
    const next = (typeof data[name] === "number" ? data[name] : 0) + 1;
    window.localStorage.setItem(COUNT_KEY, JSON.stringify({ ...data, [name]: next }));
    return next;
  } catch {
    return 0;
  }
}

function previousDay(date: string) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** Call once when a daily challenge is finished. Returns the streak length. */
export function recordDailyFinished(date: string): number {
  try {
    const raw = window.localStorage.getItem(STREAK_KEY);
    const data = raw ? JSON.parse(raw) : null;
    let streak = 1;
    if (data && typeof data.last === "string" && typeof data.streak === "number") {
      if (data.last === date) return data.streak;
      if (data.last === previousDay(date)) streak = data.streak + 1;
    }
    window.localStorage.setItem(STREAK_KEY, JSON.stringify({ last: date, streak }));
    return streak;
  } catch {
    return 1;
  }
}

export function readStreak(today: string): number {
  try {
    const raw = window.localStorage.getItem(STREAK_KEY);
    const data = raw ? JSON.parse(raw) : null;
    if (data && (data.last === today || data.last === previousDay(today))) return Number(data.streak) || 0;
  } catch {
    /* storage blocked */
  }
  return 0;
}

export function badgeById(id: BadgeId) {
  return BADGES.find((b) => b.id === id);
}

/** Today's date in Sri Lanka as YYYY-MM-DD (same day as the database uses). */
export function colomboDate(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
}
