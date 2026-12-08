/*
 * Update 47a: career mode, saved only on this device (localStorage).
 * Stars, coins and avatars live here. Coins are only for avatars in the
 * game: they cannot be bought and have no money value.
 */

export type Kit = { id: string; name: string; vest: string; stripe: string; shorts: string; price: number };
export type Skin = { id: string; color: string };

export const KITS: Kit[] = [
  { id: "orange", name: "Sunrise orange", vest: "#FF8A36", stripe: "#facc15", shorts: "#7c2d12", price: 0 },
  { id: "navy", name: "Night run", vest: "#1e3a8a", stripe: "#4ade80", shorts: "#0f172a", price: 0 },
  { id: "emerald", name: "Emerald", vest: "#059669", stripe: "#fde047", shorts: "#064e3b", price: 40 },
  { id: "crimson", name: "Crimson", vest: "#b91c1c", stripe: "#fbbf24", shorts: "#450a0a", price: 80 },
  { id: "royal", name: "Royal purple", vest: "#6d28d9", stripe: "#f0abfc", shorts: "#2e1065", price: 120 },
  { id: "gold", name: "Champion gold", vest: "#eab308", stripe: "#ffffff", shorts: "#713f12", price: 200 },
];

export const SKINS: Skin[] = [
  { id: "s1", color: "#8d5524" },
  { id: "s2", color: "#c68642" },
  { id: "s3", color: "#5c3a1e" },
  { id: "s4", color: "#e0ac69" },
];

export type StandingLevel = {
  level: 1 | 2 | 3;
  name: string;
  target: number; // metres for 1 star; +5 m = 2 stars, +10 m = 3 stars
  wind: number; // the wind is random between -wind and +wind (m/s)
  period: number; // seconds for the bars to go up and down once
};

export const STANDING_LEVELS: StandingLevel[] = [
  { level: 1, name: "First throws", target: 20, wind: 0, period: 1.7 },
  { level: 2, name: "School meet", target: 32, wind: 1, period: 1.35 },
  { level: 3, name: "District trials", target: 42, wind: 2, period: 1.05 },
];

export const THROWS_PER_ATTEMPT = 3;

export function starsFor(level: StandingLevel, best: number) {
  if (best >= level.target + 10) return 3;
  if (best >= level.target + 5) return 2;
  if (best >= level.target) return 1;
  return 0;
}

export type Career = {
  coins: number;
  stars: Record<string, number>; // "s1-l1" -> 0..3
  bests: Record<string, number>; // "s1-l1" -> metres
  kits: string[]; // owned kit ids
  kit: string; // chosen kit
  skin: string;
};

const KEY = "helasportx-career-v1";
export const CAREER_EVENT = "helasportx-career";

const EMPTY: Career = { coins: 0, stars: {}, bests: {}, kits: ["orange", "navy"], kit: "orange", skin: "s1" };

export function readCareer(): Career {
  try {
    const raw = window.localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : null;
    if (data && typeof data.coins === "number") {
      return {
        coins: Math.max(0, Math.floor(data.coins)),
        stars: typeof data.stars === "object" && data.stars ? data.stars : {},
        bests: typeof data.bests === "object" && data.bests ? data.bests : {},
        kits: Array.isArray(data.kits) ? Array.from(new Set(["orange", "navy", ...data.kits])) : EMPTY.kits,
        kit: typeof data.kit === "string" ? data.kit : "orange",
        skin: typeof data.skin === "string" ? data.skin : "s1",
      };
    }
  } catch {
    /* storage blocked */
  }
  return { ...EMPTY, stars: {}, bests: {}, kits: [...EMPTY.kits] };
}

export function writeCareer(c: Career) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(c));
    window.dispatchEvent(new Event(CAREER_EVENT));
  } catch {
    /* storage blocked */
  }
}

export const levelKey = (stage: number, level: number) => `s${stage}-l${level}`;

/** Unlocked when the level before it has at least 1 star. */
export function isUnlocked(c: Career, level: number) {
  return level === 1 || (c.stars[levelKey(1, level - 1)] ?? 0) > 0;
}

export function stageStars(c: Career) {
  return STANDING_LEVELS.reduce((sum, l) => sum + (c.stars[levelKey(1, l.level)] ?? 0), 0);
}

/**
 * Saves an attempt. Coins: 10 for every new star, plus 2 per star
 * earned in this attempt (so replays still pay a little).
 */
export function recordAttempt(level: StandingLevel, best: number) {
  const c = readCareer();
  const key = levelKey(1, level.level);
  const stars = starsFor(level, best);
  const before = c.stars[key] ?? 0;
  const newStars = Math.max(0, stars - before);
  const coins = newStars * 10 + stars * 2;
  const next: Career = {
    ...c,
    coins: c.coins + coins,
    stars: { ...c.stars, [key]: Math.max(before, stars) },
    bests: { ...c.bests, [key]: Math.max(c.bests[key] ?? 0, best) },
  };
  writeCareer(next);
  return { stars, newStars, coins, career: next };
}

export function buyKit(id: string): Career | null {
  const c = readCareer();
  const kit = KITS.find((k) => k.id === id);
  if (!kit) return null;
  if (c.kits.includes(id)) {
    const next = { ...c, kit: id };
    writeCareer(next);
    return next;
  }
  if (c.coins < kit.price) return null;
  const next = { ...c, coins: c.coins - kit.price, kits: [...c.kits, id], kit: id };
  writeCareer(next);
  return next;
}

export function chooseSkin(id: string) {
  const c = readCareer();
  if (!SKINS.some((s) => s.id === id)) return c;
  const next = { ...c, skin: id };
  writeCareer(next);
  return next;
}

/** Colours for the athlete drawing. */
export function athleteLook(c: Career) {
  const kit = KITS.find((k) => k.id === c.kit) ?? KITS[0];
  const skin = SKINS.find((s) => s.id === c.skin) ?? SKINS[0];
  return { vest: kit.vest, stripe: kit.stripe, shorts: kit.shorts, skin: skin.color };
}

export type Look = ReturnType<typeof athleteLook>;
