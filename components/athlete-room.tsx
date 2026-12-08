"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AvatarPicture, CoinPill, useCareer } from "./career-ui";
import { CAREER_EVENT, athleteLook } from "../lib/game-career";
import {
  ATHLETE_EVENT,
  CAP_PER_TIER_M,
  FATIGUE_CAUTION,
  FATIGUE_REST,
  FOODS,
  GEAR,
  MAX_ENERGY,
  MAX_LEVEL,
  SKILLS,
  TRAININGS,
  athleteLevel,
  bestGear,
  bonusPercent,
  buyGear,
  canTrain,
  careerStars,
  coinsFor,
  fatiguePenaltyPercent,
  foodWait,
  markIntroSeen,
  pointsFor,
  readAthlete,
  sessionsFor,
  train,
  eatFood,
  weakest,
  type Athlete,
} from "../lib/athlete";

/*
 * Update 47d-1: the Avatar Room. See your athlete, train with coins,
 * buy gear, eat well and rest. Career throws only; rankings never change.
 */

function useAthlete() {
  const [a, setA] = useState<Athlete | null>(null);
  const [stars, setStars] = useState(0);
  useEffect(() => {
    const load = () => {
      setA(readAthlete());
      setStars(careerStars());
    };
    const t = setTimeout(load, 0);
    const timer = setInterval(load, 30000);
    window.addEventListener(ATHLETE_EVENT, load);
    window.addEventListener(CAREER_EVENT, load);
    return () => {
      clearTimeout(t);
      clearInterval(timer);
      window.removeEventListener(ATHLETE_EVENT, load);
      window.removeEventListener(CAREER_EVENT, load);
    };
  }, []);
  return { a, stars };
}

function Bar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <span className="block h-2 overflow-hidden rounded-full bg-slate-200">
      <span className={`block h-full rounded-full ${color}`} style={{ width: `${Math.round((Math.min(value, max) / max) * 100)}%` }} />
    </span>
  );
}

export default function AthleteRoom() {
  const { a, stars } = useAthlete();
  const career = useCareer();
  const [note, setNote] = useState<string | null>(null);

  if (!a || !career) return <div className="h-96 animate-pulse rounded-3xl bg-slate-200/60" aria-label="Loading" />;

  const coins = career.coins;
  const bonus = bonusPercent(a);
  const penalty = fatiguePenaltyPercent(a);
  const weak = weakest(a);
  const tired = a.fatigue >= FATIGUE_CAUTION;
  const resting = a.fatigue >= FATIGUE_REST;
  const gear = bestGear(a);

  return (
    <div>
      {/* ---------- first visit: coach intro ---------- */}
      {!a.introSeen && (
        <div className="mb-4 rounded-3xl bg-gradient-to-br from-[#FF8A36] to-[#ffb27a] p-5 text-[#101B2D]">
          <p className="text-xs font-extrabold uppercase tracking-[0.16em]">🧑‍🏫 Coach</p>
          <p className="mt-1 font-display text-xl font-extrabold">Welcome to your Avatar Room!</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm font-semibold">
            <li>Throw well in career and free play to win 🥉🥈🥇 medals. Medals give points and coins.</li>
            <li>Spend coins on training. Each session makes a skill a little better.</li>
            <li>Training makes you tired ⚠️. Eat well and rest, or your throws get shorter.</li>
            <li>Gear and skills help in <b>career throws only</b>: up to +{CAP_PER_TIER_M} m in the first stages, more in higher stages. The online ranking stays pure skill.</li>
          </ol>
          <button type="button" onClick={() => markIntroSeen()} className="mt-3 rounded-xl bg-[#101B2D] px-4 py-2 text-sm font-bold text-white">
            Got it
          </button>
        </div>
      )}

      {/* ---------- athlete card ---------- */}
      <section className="rounded-3xl bg-[#101B2D] p-5 text-white" aria-label="Your athlete">
        <div className="flex flex-wrap items-center gap-4">
          <AvatarPicture look={athleteLook(career)} size={80} />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/60">Your athlete</p>
            <p className="font-display text-2xl font-extrabold">Level {athleteLevel(a)}</p>
            <p className="text-sm text-slate-300">
              🥉 {a.medals.bronze} · 🥈 {a.medals.silver} · 🥇 {a.medals.gold} · <b className="text-white">{a.points}</b> medal points
            </p>
          </div>
          <CoinPill coins={coins} />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/5 p-3">
            <p className="text-xs font-bold text-white/60">⚡ Energy</p>
            <p className="font-display text-xl font-extrabold">{a.energy} / {MAX_ENERGY}</p>
            <p className="text-[11px] text-slate-400">+1 every 2 hours, or eat well</p>
          </div>
          <div className={`rounded-2xl p-3 ${resting ? "bg-red-500/20" : tired ? "bg-amber-400/15" : "bg-white/5"}`}>
            <p className="text-xs font-bold text-white/60">{tired ? "⚠️ " : ""}Fatigue</p>
            <p className="font-display text-xl font-extrabold">{a.fatigue}%</p>
            <p className="text-[11px] text-slate-300">
              {resting ? "Rest now: training is blocked" : tired ? `Throws ${penalty}% shorter: recover` : "Fresh and ready"}
            </p>
          </div>
          <div className="rounded-2xl bg-white/5 p-3">
            <p className="text-xs font-bold text-white/60">🏋️ Career bonus</p>
            <p className="font-display text-xl font-extrabold">+{bonus}%</p>
            <p className="text-[11px] text-slate-400">Career only: max +5 m (Stages 1-3), +10 (4-6), +15 (7-9), +20 (Legend)</p>
          </div>
        </div>
      </section>

      {note && <p className="mt-3 rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">{note}</p>}

      {/* ---------- skills ---------- */}
      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5" aria-label="Skills">
        <h2 className="font-display text-xl font-extrabold text-[#101B2D]">Skills</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {SKILLS.map((s) => {
            const lv = a.skills[s.id];
            const isWeak = s.id === weak && lv < MAX_LEVEL;
            return (
              <li key={s.id} className={`rounded-2xl p-3 ${isWeak ? "bg-amber-50 ring-1 ring-amber-300" : "bg-[#F5F7FA]"}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#101B2D]">{s.icon} {s.name}</span>
                  <span className="text-sm font-extrabold text-[#101B2D]">Lv {lv}/{MAX_LEVEL}</span>
                </div>
                <div className="mt-2">
                  <Bar value={lv} max={MAX_LEVEL} color="bg-[#FF8A36]" />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  {s.what}
                  {lv < MAX_LEVEL ? ` · next level: ${a.progress[s.id]} of ${sessionsFor(lv)} sessions` : " · top level"}
                </p>
                {isWeak && <p className="mt-1 text-xs font-bold text-amber-800">⚠️ Weakest skill: train it next</p>}
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- training centre ---------- */}
      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5" aria-label="Training centre">
        <h2 className="font-display text-xl font-extrabold text-[#101B2D]">Training centre</h2>
        <p className="mt-1 text-sm text-slate-600">Each session uses 1 energy, adds fatigue and costs coins. Higher levels also need medal points. Unlock more trainings with career stars (you have {stars} ★).</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {TRAININGS.map((t) => {
            const lv = a.skills[t.skill];
            const check = canTrain(a, t, coins, stars);
            const locked = stars < t.unlockStars;
            const skill = SKILLS.find((s) => s.id === t.skill);
            return (
              <li key={t.id} className={`rounded-2xl p-3 ring-1 ${locked ? "bg-slate-50 ring-slate-200 opacity-70" : "bg-white ring-slate-200"}`}>
                <div className="flex items-start gap-3">
                  <span className="text-3xl" aria-hidden="true">{locked ? "🔒" : t.icon}</span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-[#101B2D]">{t.name}</p>
                    <p className="text-xs text-slate-500">{skill?.icon} {skill?.name} · +{t.fatigue}% fatigue</p>
                    <p className="mt-1 text-xs font-semibold text-slate-600">
                      🪙 {coinsFor(t, lv)}{pointsFor(lv) ? ` + ${pointsFor(lv)} medal points` : ""}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!check.ok}
                  onClick={() => {
                    const r = train(t.id);
                    setNote(r ? r.msg : null);
                  }}
                  className="mt-2 w-full rounded-xl bg-[#101B2D] px-3 py-2 text-sm font-bold text-white disabled:bg-slate-200 disabled:text-slate-500"
                >
                  {check.ok ? "Train now" : check.reason}
                </button>
                {!locked && <p className="mt-1.5 text-[11px] leading-4 text-slate-500">In real life: {t.tip}</p>}
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- gear ---------- */}
      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5" aria-label="Gear shop">
        <h2 className="font-display text-xl font-extrabold text-[#101B2D]">Gear shop</h2>
        <p className="mt-1 text-sm text-slate-600">
          The best item in each slot is used automatically. Using now: {gear.length ? gear.map((g) => `${g.icon} ${g.name}`).join(", ") : "nothing yet"}.{" "}
          <Link href="/play/career#avatar" className="font-bold text-[#FF8A36] underline">Kits and skin tone →</Link>
        </p>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {GEAR.map((g) => {
            const owned = a.gear.includes(g.id);
            return (
              <li key={g.id} className={`rounded-2xl p-3 text-center ring-1 ${owned ? "bg-emerald-50 ring-emerald-300" : "bg-[#F5F7FA] ring-slate-200"}`}>
                <span className="block text-3xl" aria-hidden="true">{g.icon}</span>
                <span className="mt-1 block text-sm font-bold text-[#101B2D]">{g.name}</span>
                <span className="block text-xs text-slate-500">+{g.bonus}% · tier {g.tier}</span>
                <button
                  type="button"
                  disabled={owned || coins < g.coins}
                  onClick={() => setNote(buyGear(g.id))}
                  className="mt-2 w-full rounded-xl bg-[#FF8A36] px-2 py-1.5 text-xs font-extrabold text-[#101B2D] disabled:bg-slate-200 disabled:text-slate-500"
                >
                  {owned ? "Owned ✓" : `🪙 ${g.coins}`}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- food and recovery ---------- */}
      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5" aria-label="Food and recovery">
        <h2 className="font-display text-xl font-extrabold text-[#101B2D]">Healthy food and recovery</h2>
        <p className="mt-1 text-sm text-slate-600">Refill energy and bring fatigue down. Healthy choices only.</p>
        <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {FOODS.map((f) => {
            const wait = foodWait(a, f);
            const full = f.fatigue === 0 && a.energy >= MAX_ENERGY;
            return (
              <li key={f.id} className="rounded-2xl bg-[#F5F7FA] p-3 text-center ring-1 ring-slate-200">
                <span className="block text-3xl" aria-hidden="true">{f.icon}</span>
                <span className="mt-1 block text-sm font-bold text-[#101B2D]">{f.name}</span>
                <span className="block text-[11px] text-slate-500">
                  {[f.energy ? `+${f.energy} energy` : "", f.fatigue ? `${f.fatigue}% fatigue` : ""].filter(Boolean).join(" · ")}
                </span>
                <button
                  type="button"
                  disabled={wait > 0 || coins < f.coins || full}
                  onClick={() => setNote(eatFood(f.id))}
                  className="mt-2 w-full rounded-xl bg-[#4ade80] px-2 py-1.5 text-xs font-extrabold text-[#101B2D] disabled:bg-slate-200 disabled:text-slate-500"
                >
                  {wait > 0 ? `Again in ${wait >= 60 ? `${Math.ceil(wait / 60)} h` : `${wait} min`}` : full ? "Energy full" : f.coins ? `🪙 ${f.coins}` : "Free"}
                </button>
                <span className="mt-1 block text-[10px] leading-3 text-slate-500">{f.note}</span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- guide ---------- */}
      <section id="guide" className="mt-5 scroll-mt-28 rounded-3xl border border-slate-200 bg-white p-5" aria-label="Guide">
        <h2 className="font-display text-xl font-extrabold text-[#101B2D]">📘 How to build your athlete</h2>
        <div className="mt-3 space-y-2">
          {[
            {
              q: "1. Earn medals",
              a: "Free play and daily challenge: 70 m = 🥉 (1 point, 1 coin), 80 m = 🥈 (3 points, 2 coins), 90 m = 🥇 (6 points, 4 coins). Career: the level target = 🥉, +5 m = 🥈, +10 m = 🥇. Training and Online room throws do not give medals.",
            },
            {
              q: "2. Train smart",
              a: "Train your weakest skill first (it glows orange). Each level needs one more session than the last, and from level 3 sessions also cost medal points. Energy comes back by 1 every 2 hours.",
            },
            {
              q: "3. ⚠️ Rest is part of training",
              a: `Stamina = 100 minus fatigue. Each career throw uses 5 stamina (about 20 throws from full). A fresh athlete (stamina 80+) gets a small Fresh bonus; below 50 stamina throws get a little shorter (up to 8% when empty), but you can always keep throwing. Healthy food adds stamina back (it never wastes what you have). Water, stretching and sleep are free; stamina also comes back by itself (+10 an hour) and a new career star gives +10. At ${FATIGUE_REST}% fatigue training stops until you recover. Free play, rooms and rankings never use stamina.`,
            },
            {
              q: "4. Gear helps a little",
              a: `Better spikes, javelins, a headband and arm sleeves add a small %. Skills and gear together add at most ${CAP_PER_TIER_M} m in Stages 1-3, 10 m in Stages 4-6, 15 m in Stages 7-9 and 20 m at the Legend stage. The career maximum is 120 m (game-only).`,
            },
            {
              q: "5. Plant ring and weather (Stages 2-10)",
              a: "In career stages the runway has a green plant zone just before the foul line. Release in the dark green part for +4%, light green for +2%. Each attempt has weather: calm, breezy, tailwind, windy or rain (rain makes throws 2% shorter).",
            },
            {
              q: "6. Fair play",
              a: "Your athlete only helps in career throws. The online ranking, daily challenge and rooms are pure skill, so everyone is equal there. Coins are earned by playing only. Your athlete is saved on this device.",
            },
            {
              q: "In real life: warm up and progress slowly",
              a: "Warm up before every session, increase training step by step, and plan rest days. Pain is a signal to stop and get advice from a qualified coach, physiotherapist or doctor.",
            },
            {
              q: "In real life: eat and drink well",
              a: "Regular balanced meals (rice or bread, protein such as dhal, eggs, fish or chicken, and vegetables and fruit) and enough water support training. Energy drinks are not recommended for children and teenagers.",
            },
            {
              q: "In real life: sleep",
              a: "Sleep is when the body recovers and adapts to training. Young athletes in particular need plenty of it.",
            },
          ].map((item) => (
            <details key={item.q} className="rounded-2xl bg-[#F5F7FA] px-4 py-3">
              <summary className="cursor-pointer font-bold text-[#101B2D]">{item.q}</summary>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          This is a game, and the tips are general information, not medical or coaching advice. For real training, work with a qualified coach.{" "}
          <Link href="/categories/people-professionals/people-professionals-sports-coaches" className="font-bold text-[#FF8A36] underline">Find a real coach near you →</Link>
        </p>
      </section>
    </div>
  );
}
