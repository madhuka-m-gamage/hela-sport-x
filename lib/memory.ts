/*
 * Update 55: sports memory. Three small modes:
 * - Pairs: 16 cards, 8 sports. Score = number of turns (fewer is better).
 * - Sequence: repeat a growing pattern of 4 sports pads. Score = longest pattern.
 * - Field positions: players appear on a 5 x 3 pitch, then hide. Tap where they were.
 *   Each level adds a player. Score = highest level cleared.
 */

export const PAIR_ICONS = ["⚽", "🏏", "🏀", "🏉", "🎾", "🏸", "🏐", "🏓", "🥊", "⛳"];

export function shuffle<T>(list: T[], random: () => number = Math.random): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type Card = { id: number; icon: string };

export function newDeck(random: () => number = Math.random, pairs = 8): Card[] {
  return shuffle(
    PAIR_ICONS.slice(0, pairs).flatMap((icon, i) => [
      { id: i * 2, icon },
      { id: i * 2 + 1, icon },
    ]),
    random,
  );
}

export const PADS = [
  { icon: "🏃", color: "#4ade80" },
  { icon: "⚽", color: "#38bdf8" },
  { icon: "🏏", color: "#FF8A36" },
  { icon: "🏀", color: "#f472b6" },
];

export const nextStep = (random: () => number = Math.random) => Math.floor(random() * PADS.length);

export const FIELD_COLS = 5;
export const FIELD_ROWS = 3;
export const FIELD_CELLS = FIELD_COLS * FIELD_ROWS;

/** Players for a field level: level 1 = 2 players, +1 per level, max 9. */
export function fieldPlayers(level: number, random: () => number = Math.random): number[] {
  const n = Math.min(9, level + 1);
  return shuffle(
    Array.from({ length: FIELD_CELLS }, (_, i) => i),
    random,
  )
    .slice(0, n)
    .sort((a, b) => a - b);
}

/** How long the players are shown (ms): a bit longer for bigger levels. */
export const showTime = (level: number) => 1400 + Math.min(9, level + 1) * 350;
