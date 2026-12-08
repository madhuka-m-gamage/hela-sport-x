/*
 * Update 53: HELASPORTX Arena. One list of every game, its category and
 * where it lives, plus "recently played" (saved on this device only).
 * Old links (/play, /play/sprint, ...) stay exactly the same.
 */

export type ArenaCategory = "athletics" | "ball" | "target" | "mind" | "reaction";

export const CATEGORIES: { id: ArenaCategory; name: string; icon: string; blurb: string }[] = [
  { id: "athletics", name: "Athletics", icon: "🏃", blurb: "Throw, sprint, jump and race" },
  { id: "ball", name: "Ball sports", icon: "🏏", blurb: "Cricket, football and more" },
  { id: "target", name: "Target sports", icon: "🎯", blurb: "Aim, power and precision" },
  { id: "mind", name: "Mind & board", icon: "🧠", blurb: "Think ahead, remember more" },
  { id: "reaction", name: "Reaction & fitness", icon: "⚡", blurb: "Fast hands, quick feet" },
];

export type ArenaGame = {
  id: string;
  name: string;
  href: string | null; // null = coming soon
  category: ArenaCategory;
  icon: string;
  tagline: string;
  photo: string | null; // site image name (AI-generated illustration)
  tag: string;
  featured?: boolean; // can be "game of the day"
  hidden?: boolean; // Update 53c: a mode inside another game (not its own card)
  time?: string; // Update 55: about how long one go takes
  keywords?: string; // Update 55: extra words for the Arena search
};

export const ARENA_GAMES: ArenaGame[] = [
  { id: "javelin", name: "Javelin", href: "/play", category: "athletics", icon: "🎯", tagline: "Play, career, online rooms with friends, daily challenge and rankings", photo: "game-javelin", tag: "Flagship", featured: true, time: "1 min", keywords: "throw spear career rooms ranking" },
  { id: "career", name: "Javelin career", href: "/play/career", category: "athletics", icon: "🗺️", tagline: "Standing throw, stars, coins and new kits", photo: null, tag: "Career", hidden: true },
  { id: "rooms", name: "Javelin rooms", href: "/play/rooms", category: "athletics", icon: "🏟️", tagline: "Invite friends by code and throw from anywhere", photo: null, tag: "Online", hidden: true },
  { id: "sprint", name: "100 m sprint", href: "/play/sprint", category: "athletics", icon: "👟", tagline: "Tap left and right, race the 9.58 s pace", photo: "game-sprint", tag: "15 seconds", featured: true, time: "15 s", keywords: "run race 100m tap" },
  { id: "hurdles", name: "110 m hurdles", href: "/play/hurdles", category: "athletics", icon: "🚧", tagline: "Run and jump every hurdle", photo: "game-hurdles", tag: "Timing", featured: true, time: "20 s", keywords: "run jump race" },
  { id: "longjump", name: "Long jump", href: "/play/longjump", category: "athletics", icon: "🦘", tagline: "Hit the board, pick your angle", photo: "game-longjump", tag: "3 jumps", featured: true, time: "1 min", keywords: "jump sand board" },
  { id: "cricket", name: "Longest six", href: "/play/cricket", category: "ball", icon: "🏏", tagline: "Time your shot, bat one over", photo: "game-cricket", tag: "One over", featured: true, time: "1 min", keywords: "bat six batting" },
  { id: "football", name: "Penalty shootout", href: "/play/football", category: "ball", icon: "⚽", tagline: "5 shots past the keeper", photo: "game-football", tag: "5 shots", featured: true, time: "1 min", keywords: "soccer goal penalty kick" },
  { id: "basketball", name: "Basketball shots", href: "/play/basketball", category: "ball", icon: "🏀", tagline: "60 seconds, 3-pointers, streaks", photo: "game-basketball", tag: "New", featured: true, time: "1 min", keywords: "hoop shoot netball three pointer" },
  { id: "rugby", name: "Rugby goal kick", href: "/play/rugby", category: "ball", icon: "🏉", tagline: "Kick through the posts in the wind", photo: "game-rugby", tag: "New", featured: true, time: "1 min", keywords: "kick posts conversion" },
  { id: "pitch", name: "Pitch speed", href: "/play/pitch", category: "target", icon: "⚾", tagline: "Throw a strike as fast as you can", photo: "game-pitch", tag: "Speed", featured: true, time: "30 s", keywords: "baseball throw strike" },
  { id: "darts", name: "Darts", href: "/play/darts", category: "target", icon: "🎯", tagline: "301 and Around the clock", photo: "game-darts", tag: "New", featured: true, time: "3 min", keywords: "dart board aim 301 bullseye" },
  { id: "daam", name: "Daam", href: "/play/daam", category: "mind", icon: "🟤", tagline: "Draughts against the computer or a friend", photo: "game-daam", tag: "New", featured: true, time: "10 min", keywords: "draughts checkers board dam" },
  { id: "memory", name: "Sports memory", href: "/play/memory", category: "mind", icon: "🧠", tagline: "Pairs, sequences and field positions", photo: "game-memory", tag: "New", featured: true, time: "3 min", keywords: "cards pairs remember brain" },
  { id: "reaction", name: "Reaction start", href: "/play/reaction", category: "reaction", icon: "⚡", tagline: "Beat the starter's gun, in milliseconds", photo: "game-reaction", tag: "New", featured: true, time: "30 s", keywords: "gun start fast reflex" },
  { id: "agility", name: "Agility run", href: "/play/agility", category: "reaction", icon: "🔀", tagline: "Switch lanes, dodge cones, jump hurdles", photo: "game-agility", tag: "3 lives", featured: true, time: "1 min", keywords: "cones lanes runner dodge" },
];

export const PLAYABLE = ARENA_GAMES.filter((g) => g.href && !g.hidden);

/** Which game page a path belongs to (for "recently played"). */
export function gameForPath(path: string): ArenaGame | null {
  const clean = path.split(/[?#]/)[0].replace(/\/$/, "") || "/";
  // Update 53c: career and rooms count as the Javelin game.
  if (clean.startsWith("/play/rooms") || clean.startsWith("/play/career") || clean.startsWith("/play/athlete")) return ARENA_GAMES.find((g) => g.id === "javelin") ?? null;
  return ARENA_GAMES.find((g) => g.href === clean) ?? null;
}

/** Game of the day: the same for everyone on a Sri Lanka date. */
export function gameOfTheDay(dateKey: string): ArenaGame {
  const list = ARENA_GAMES.filter((g) => g.featured && g.href);
  let h = 0;
  for (const ch of dateKey) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

/* ---------- recently played (this device) ---------- */

const RECENT_KEY = "helasportx-arena-recent-v1";
export const ARENA_EVENT = "helasportx-arena";

export type Recent = { id: string; at: number };

export function readRecent(): Recent[] {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    const list = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    return list
      .map((r) => (r && (r.id === "career" || r.id === "rooms") ? { ...r, id: "javelin" } : r)) // Update 53c
      .filter((r, i, all) => r && typeof r.id === "string" && typeof r.at === "number" && ARENA_GAMES.some((g) => g.id === r.id && !g.hidden) && all.findIndex((x) => x && x.id === r.id) === i)
      .slice(0, 8);
  } catch {
    return [];
  }
}

export function recordRecent(id: string) {
  try {
    const list = readRecent().filter((r) => r.id !== id);
    list.unshift({ id, at: Date.now() });
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 8)));
    window.dispatchEvent(new Event(ARENA_EVENT));
  } catch {
    /* storage blocked */
  }
}

/** True on pages that use the Arena layout. */
export function isArenaPath(path: string | null | undefined) {
  if (!path) return false;
  return path === "/games" || path.startsWith("/games/") || path === "/play" || path.startsWith("/play/");
}
