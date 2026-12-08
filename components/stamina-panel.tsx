"use client";

import { useState } from "react";
import { FOODS, eatFood, fatiguePenaltyPercent, foodWait, tiredLevel, type Athlete } from "../lib/athlete";

/*
 * Update 58: the career stamina bar with quick healthy refills.
 * Stamina = 100 - fatigue. Throws never get blocked; refills add stamina back.
 */

const QUICK = ["water", "banana", "kingcoconut", "rice", "sleep"];

export default function StaminaPanel({ athlete, coins }: { athlete: Athlete; coins: number }) {
  const [note, setNote] = useState<string | null>(null);
  const stamina = Math.max(0, 100 - athlete.fatigue);
  const lvl = tiredLevel(athlete.fatigue);
  const pen = fatiguePenaltyPercent(athlete);
  const colour = stamina > 50 ? "#4ade80" : stamina > 25 ? "#fde047" : "#f87171";
  const face = ["💪", "🙂", "😓", "😩"][lvl];
  const text =
    lvl === 0
      ? "Fresh! +2% Fresh bonus on your throws."
      : lvl === 1
        ? "Normal power."
        : lvl === 2
          ? `Getting tired: throws about ${pen.toFixed(1)}% shorter. A healthy refill helps.`
          : `Very tired: throws about ${pen.toFixed(1)}% shorter. Refill or rest, but you can keep throwing.`;

  return (
    <div className="w-full rounded-2xl bg-[#101B2D] px-4 py-3 text-white">
      <div className="flex items-center gap-3">
        <span className="text-2xl" aria-hidden="true">{face}</span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between text-xs font-bold uppercase tracking-wide text-white/70">
            <span>Stamina</span>
            <span className="tabular-nums text-white">{stamina}/100</span>
          </div>
          <div className="mt-1 h-3 overflow-hidden rounded-full bg-white/15" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={stamina} aria-label="Stamina">
            <div className="h-3 rounded-full transition-all" style={{ width: `${stamina}%`, background: colour }} />
          </div>
          <p className="mt-1 text-xs text-white/80">{text} Each throw uses 5.</p>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {QUICK.map((id) => {
          const f = FOODS.find((x) => x.id === id);
          if (!f) return null;
          const wait = foodWait(athlete, f);
          const poor = f.coins > coins;
          return (
            <button
              key={id}
              type="button"
              disabled={wait > 0 || poor || athlete.fatigue === 0}
              onClick={() => setNote(eatFood(f.id) ?? "Not possible right now.")}
              className="rounded-xl bg-white/10 px-2.5 py-1.5 text-xs font-bold ring-1 ring-white/15 hover:bg-white/20 disabled:opacity-40"
              title={f.note}
            >
              {f.icon} +{-f.fatigue} · {wait > 0 ? (wait >= 60 ? `${Math.ceil(wait / 60)} h` : `${wait} min`) : f.coins ? `🪙${f.coins}` : "free"}
            </button>
          );
        })}
      </div>
      {note && <p className="mt-1 text-xs font-semibold text-emerald-300">{note}</p>}
    </div>
  );
}
