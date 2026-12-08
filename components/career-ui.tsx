"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ATHLETE_EVENT, athleteLevel, readAthlete } from "../lib/athlete";
import { RUN_STAGES, WEATHERS, stageKey, stageLock } from "../lib/career-stages";
import {
  CAREER_EVENT,
  KITS,
  SKINS,
  STANDING_LEVELS,
  athleteLook,
  buyKit,
  chooseSkin,
  isUnlocked,
  levelKey,
  readCareer,
  stageStars,
  type Career,
  type Look,
} from "../lib/game-career";

/* Update 47a: career map, avatar shop and the small avatar picture. */

/** The saved career; null until it is read from this device. */
export function useCareer() {
  const [career, setCareer] = useState<Career | null>(null);
  useEffect(() => {
    const load = () => setCareer(readCareer());
    const t = setTimeout(load, 0);
    window.addEventListener(CAREER_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      clearTimeout(t);
      window.removeEventListener(CAREER_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, []);
  return career;
}

export function AvatarPicture({ look, size = 72 }: { look: Look; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-30 -95 60 100" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="0" cy="-45" r="44" fill="#15243A" />
      <path d="M0 -34 L-5 -17 L-6 0" stroke="#1e293b" strokeWidth="7" fill="none" />
      <path d="M0 -34 L5 -17 L6 0" stroke="#0f172a" strokeWidth="7" fill="none" />
      <rect x="-7" y="-40" width="14" height="10" rx="3" fill={look.shorts} />
      <rect x="-7.5" y="-64" width="15" height="26" rx="5" fill={look.vest} />
      <rect x="-7.5" y="-56" width="15" height="4" fill={look.stripe} />
      <circle cx="1" cy="-72" r="7" fill={look.skin} />
      <path d="M-6 -75 Q1 -84 8 -75" stroke="#111827" strokeWidth="3" fill="none" />
      <path d="M0 -60 L14 -70 L22 -82" stroke={look.skin} strokeWidth="5" fill="none" />
      <path d="M0 -58 L-12 -50 L-16 -42" stroke={look.skin} strokeWidth="5" fill="none" />
      <line x1="2" y1="-74" x2="34" y2="-96" stroke="#e2e8f0" strokeWidth="3" />
    </svg>
  );
}

export function Stars({ n, size = "text-base" }: { n: number; size?: string }) {
  return (
    <span className={`${size} tracking-tight`} aria-label={`${n} of 3 stars`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={i < n ? "text-amber-400" : "text-slate-300"}>★</span>
      ))}
    </span>
  );
}

export function CoinPill({ coins }: { coins: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-3 py-1 text-sm font-extrabold text-[#101B2D]">
      🪙 {coins}
    </span>
  );
}

/* ---------- Career map ---------- */

/** Update 47d-2: athlete level (sum of the 5 skills) for stage locks. */
function useAthleteLevel() {
  const [lv, setLv] = useState({ level: 0, fatigue: 0 });
  useEffect(() => {
    const load = () => {
      const a = readAthlete();
      setLv({ level: athleteLevel(a), fatigue: a.fatigue });
    };
    const t = setTimeout(load, 0);
    window.addEventListener(ATHLETE_EVENT, load);
    return () => {
      clearTimeout(t);
      window.removeEventListener(ATHLETE_EVENT, load);
    };
  }, []);
  return lv;
}

export function CareerMap() {
  const career = useCareer();
  const { level: athleteLv, fatigue } = useAthleteLevel();
  if (!career) return <div className="h-96 animate-pulse rounded-3xl bg-slate-200/60" aria-label="Loading" />;
  const s1 = stageStars(career);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-[#101B2D] p-4 text-white sm:p-5">
        <AvatarPicture look={athleteLook(career)} size={64} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/60">Your career</p>
          <p className="font-display text-lg font-extrabold">Stage 1 · {s1} of 9 stars · Athlete level {athleteLv}</p>
        </div>
        <CoinPill coins={career.coins} />
      </div>

      <ol className="relative mt-6 space-y-4 before:absolute before:bottom-6 before:left-6 before:top-6 before:w-1 before:rounded before:bg-slate-200 sm:before:left-7">
        {/* Stage 1 */}
        <li className="relative pl-16 sm:pl-20">
          <span className="absolute left-0 top-0 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF8A36] font-display text-lg font-extrabold text-[#101B2D] shadow-lg sm:h-14 sm:w-14">1</span>
          <div className="rounded-3xl border border-slate-200 bg-white p-4 sm:p-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Stage 1</p>
            <p className="font-display text-xl font-extrabold text-[#101B2D]">Standing throw</p>
            <p className="mt-1 text-sm text-slate-600">No run-up. Learn power and angle. Clear a level with 1 star to open the next one.</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-3">
              {STANDING_LEVELS.map((l) => {
                const open = isUnlocked(career, l.level);
                const stars = career.stars[levelKey(1, l.level)] ?? 0;
                const best = career.bests[levelKey(1, l.level)] ?? 0;
                const body = (
                  <>
                    <span className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500">Level {l.level}</span>
                      {open ? <Stars n={stars} size="text-sm" /> : <span aria-label="Locked">🔒</span>}
                    </span>
                    <span className="mt-1 block font-display font-bold text-[#101B2D]">{l.name}</span>
                    <span className="block text-xs text-slate-500">
                      Target {l.target} m{best > 0 ? ` · best ${best.toFixed(2)} m` : ""}
                    </span>
                  </>
                );
                return (
                  <li key={l.level}>
                    {open ? (
                      <Link href={`/play/career/standing?level=${l.level}`} className="block rounded-2xl border border-slate-200 bg-[#F5F7FA] p-3 transition hover:border-[#FF8A36] hover:bg-white">
                        {body}
                      </Link>
                    ) : (
                      <div className="rounded-2xl border border-dashed border-slate-200 p-3 opacity-60">{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </li>

        {/* Update 47d-2: Stages 2-10 (full run-up, weather, plant ring) */}
        {RUN_STAGES.map((st) => {
          const lock = stageLock(st, athleteLv, fatigue);
          const stars = career.stars[stageKey(st.stage)] ?? 0;
          const best = career.bests[stageKey(st.stage)] ?? 0;
          return (
            <li key={st.stage} className="relative pl-16 sm:pl-20">
              <span className={`absolute left-0 top-0 flex h-12 w-12 items-center justify-center rounded-2xl font-display text-lg font-extrabold shadow-lg sm:h-14 sm:w-14 ${lock.open ? (stars > 0 ? "bg-[#4ade80] text-[#101B2D]" : "bg-[#FF8A36] text-[#101B2D]") : "bg-slate-300 text-white"}`}>
                {lock.open ? st.stage : "🔒"}
              </span>
              <div className={`rounded-3xl border bg-white p-4 sm:p-5 ${lock.open ? "border-slate-200" : "border-dashed border-slate-300 opacity-80"}`}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Stage {st.stage}{st.stage === 10 ? " · game-only" : ""}</p>
                    <p className="font-display text-xl font-extrabold text-[#101B2D]">{st.name}</p>
                  </div>
                  {lock.open && <Stars n={stars} />}
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Target {st.target} m · stage power {st.power} m · athlete bonus up to +{st.capM} m · 5 stamina per throw · {WEATHERS.filter((w) => st.weathers.includes(w.id)).map((w) => w.icon).join(" ")}
                  {best > 0 ? ` · best ${best.toFixed(2)} m` : ""}
                </p>
                {lock.open ? (
                  <Link href={`/play/career/stage?n=${st.stage}`} className="mt-3 inline-flex rounded-xl bg-[#101B2D] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1A2840]">
                    Play Stage {st.stage} →
                  </Link>
                ) : (
                  <p className="mt-2 text-xs font-semibold text-slate-500">🔒 Needs: {lock.needs.join(" · ")}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* ---------- Avatar shop ---------- */

export function AvatarShop() {
  const career = useCareer();
  const [note, setNote] = useState<string | null>(null);
  if (!career) return null;
  const look = athleteLook(career);

  return (
    <section id="avatar" className="mt-8 scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-4 sm:p-6" aria-label="Avatar">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <AvatarPicture look={look} size={64} />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Your avatar</p>
            <p className="font-display text-lg font-extrabold text-[#101B2D]">{KITS.find((k) => k.id === career.kit)?.name ?? "Sunrise orange"}</p>
          </div>
        </div>
        <CoinPill coins={career.coins} />
      </div>

      <p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Skin tone</p>
      <div className="mt-2 flex gap-2">
        {SKINS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => chooseSkin(s.id)}
            aria-label={`Skin tone ${s.id.slice(1)}`}
            aria-pressed={career.skin === s.id}
            className={`h-9 w-9 rounded-full ring-offset-2 ${career.skin === s.id ? "ring-2 ring-[#FF8A36]" : "ring-1 ring-slate-200"}`}
            style={{ background: s.color }}
          />
        ))}
      </div>

      <p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Kits</p>
      <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {KITS.map((kit) => {
          const owned = career.kits.includes(kit.id);
          const worn = career.kit === kit.id;
          const canBuy = !owned && career.coins >= kit.price;
          return (
            <li key={kit.id}>
              <button
                type="button"
                disabled={!owned && !canBuy}
                onClick={() => {
                  const next = buyKit(kit.id);
                  setNote(next ? (owned ? `Wearing ${kit.name}.` : `${kit.name} unlocked!`) : null);
                }}
                className={`flex w-full flex-col items-center rounded-2xl border p-2 text-center transition ${worn ? "border-[#FF8A36] bg-orange-50" : "border-slate-200 hover:border-slate-400"} disabled:opacity-50`}
              >
                <AvatarPicture look={{ vest: kit.vest, stripe: kit.stripe, shorts: kit.shorts, skin: look.skin }} size={52} />
                <span className="mt-1 text-[11px] font-bold leading-tight text-[#101B2D]">{kit.name}</span>
                <span className="text-[11px] font-semibold text-slate-500">{worn ? "Wearing" : owned ? "Owned" : `🪙 ${kit.price}`}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {note && <p className="mt-2 text-sm font-semibold text-emerald-700">{note}</p>}
      <p className="mt-3 text-xs text-slate-400">
        Earn coins with stars in career mode. Coins are only for avatars in this game: they cannot be bought and have no money value. Saved only on this device.
      </p>
    </section>
  );
}
