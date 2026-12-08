"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { LEVELS_EVENT, LEVEL_GAMES, bestKeyFor, isLevelOpen, readLevelStars, recordLevel } from "../lib/game-levels";
import { sendOnlineScore } from "./arena-online";

/*
 * Update 56b: level chips with stars (like javelin Level 1 / 2 / 3),
 * and the stars + coins line after a finished go.
 */

export type LevelResult = ReturnType<typeof recordLevel>;

export function useGameLevel(gameId: string) {
  const game = LEVEL_GAMES[gameId];
  const [level, setLevel] = useState(1);
  const [stars, setStars] = useState<number[]>(() => game.levels.map(() => 0));

  useEffect(() => {
    const load = () => setStars(readLevelStars(game));
    const t = setTimeout(load, 0);
    window.addEventListener(LEVELS_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      clearTimeout(t);
      window.removeEventListener(LEVELS_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, [game]);

  const finish = useCallback(
    (score: number): LevelResult => {
      // Update 57: also send the score to the online ranking (logged-in players with a nickname)
      if (game.id !== "daam") sendOnlineScore(game.id, level, score);
      return recordLevel(game, level, score);
    },
    [game, level],
  );

  // Update 64b: the same object between renders. Before, a new object every
  // frame restarted the race loop in sprint / hurdles, so the athlete stood still.
  return useMemo(
    () => ({ game, level, setLevel, stars, bestKey: bestKeyFor(game, level), finish }),
    [game, level, stars, finish],
  );
}

export function StarRow({ n, size = "text-sm" }: { n: number; size?: string }) {
  return (
    <span className={`${size} tracking-tight`} aria-label={`${n} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={i < n ? "" : "opacity-25 grayscale"}>
          ⭐
        </span>
      ))}
    </span>
  );
}

export function LevelPicker({
  gameId,
  level,
  stars,
  onPick,
  disabled,
}: {
  gameId: string;
  level: number;
  stars: number[];
  onPick: (level: number) => void;
  disabled?: boolean;
}) {
  const game = LEVEL_GAMES[gameId];
  const cur = game.levels[level - 1];
  const t = cur.targets;
  const fmt = (v: number) => (game.unit === "m" && v < 20 ? v.toFixed(1) : String(v));
  const word = game.lowerIsBetter ? "or less" : "or more";
  return (
    <div className="mb-3 rounded-2xl border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Level">
        {game.levels.map((lv, i) => {
          const n = i + 1;
          const open = isLevelOpen(stars, n);
          const on = n === level;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={disabled || !open}
              onClick={() => onPick(n)}
              title={open ? lv.note : `Get 1 star on Level ${n - 1} to open`}
              className={`flex min-w-[6.5rem] flex-col items-start rounded-xl px-3 py-2 text-left ring-1 transition ${on ? "bg-[#101B2D] text-white ring-[#101B2D]" : open ? "bg-white text-[#101B2D] ring-slate-200 hover:ring-[#FF8A36]" : "bg-slate-50 text-slate-400 ring-slate-200"} disabled:cursor-not-allowed`}
            >
              <span className="text-xs font-bold uppercase tracking-wide">
                {open ? "" : "🔒 "}Level {n} · {lv.name}
              </span>
              <StarRow n={stars[i] ?? 0} />
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-slate-600">
        <b className="text-[#101B2D]">Level {level}:</b> {cur.note}. Stars: ⭐ {fmt(t[0])} · ⭐⭐ {fmt(t[1])} · ⭐⭐⭐ {fmt(t[2])} {game.unit} {word}.
        {level < game.levels.length && !isLevelOpen(stars, level + 1) && ` Get 1 star to open Level ${level + 1}.`}
      </p>
    </div>
  );
}

export function LevelStars({ result, level, onNext }: { result: LevelResult | null; level: number; onNext?: () => void }) {
  if (!result) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl bg-[#101B2D] px-4 py-3 text-white">
      <StarRow n={result.stars} size="text-2xl" />
      <p className="text-sm font-bold">
        {result.stars === 0 ? `No star yet on Level ${level}. Try again!` : result.newStars > 0 ? `${result.newStars} new ${result.newStars === 1 ? "star" : "stars"}!` : `${result.stars} ${result.stars === 1 ? "star" : "stars"}`}
        {result.coins > 0 && <span className="ml-2 rounded-full bg-[#fde047] px-2 py-0.5 text-[#101B2D]">+{result.coins} coins</span>}
      </p>
      {result.opened && onNext && (
        <button type="button" onClick={onNext} className="ml-auto rounded-xl bg-[#4ade80] px-4 py-2 text-sm font-extrabold text-[#101B2D] active:scale-95">
          🔓 Level {result.opened} opened: play it ▶
        </button>
      )}
    </div>
  );
}
