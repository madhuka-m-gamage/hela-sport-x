"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AvatarPicture, CoinPill, useCareer } from "./career-ui";
import { athleteLook, stageStars } from "../lib/game-career";
import { ARENA_EVENT, ARENA_GAMES, gameOfTheDay, readRecent, type ArenaGame, type Recent } from "../lib/arena";
import { BADGES, colomboDate, readBadges, type BadgeId } from "../lib/game-badges";

/*
 * Update 47a: the player's own numbers on the Games homepage (this device only).
 * Update 53: Arena home pieces (dark Arena design): welcome, continue playing,
 * game of the day, recently played, personal bests, badges.
 */

type Best = { id: string; label: string; value: string | null; href: string };

function readBest(key: string): number {
  try {
    const raw = window.localStorage.getItem(key);
    const data = raw ? JSON.parse(raw) : null;
    return data && typeof data.best === "number" ? data.best : 0;
  } catch {
    return 0;
  }
}

function useRecent() {
  const [recent, setRecent] = useState<Recent[] | null>(null);
  useEffect(() => {
    const load = () => setRecent(readRecent());
    const t = setTimeout(load, 0);
    window.addEventListener(ARENA_EVENT, load);
    return () => {
      clearTimeout(t);
      window.removeEventListener(ARENA_EVENT, load);
    };
  }, []);
  return recent;
}

const byId = (id: string) => ARENA_GAMES.find((g) => g.id === id);

function ago(at: number) {
  const m = Math.round((Date.now() - at) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} day${d > 1 ? "s" : ""} ago`;
}

/* ---------- Welcome + career (hero) ---------- */

export function CareerStrip() {
  const career = useCareer();
  const recent = useRecent();
  if (!career || !recent) return <div className="h-24 animate-pulse rounded-3xl bg-white/10" aria-label="Loading" />;
  const stars = stageStars(career);
  const back = recent.length > 0;
  return (
    <Link href="/play/career" className="group flex items-center gap-3 rounded-3xl border border-white/10 bg-white/5 p-3 backdrop-blur transition hover:border-[#FF8A36] sm:p-4">
      <AvatarPicture look={athleteLook(career)} size={60} />
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold uppercase tracking-[0.16em] text-white/60">{back ? "Welcome back" : "Welcome to the Arena"}</span>
        <span className="block font-display text-lg font-extrabold text-white">{stars === 0 ? "Start your javelin career" : `Career Stage 1 · ${stars} of 9 ★`}</span>
        <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white/15">
          <span className="block h-full rounded-full bg-[#FF8A36]" style={{ width: `${Math.round((stars / 9) * 100)}%` }} />
        </span>
      </span>
      <CoinPill coins={career.coins} />
    </Link>
  );
}

/* ---------- Continue playing + game of the day ---------- */

function GameTile({ game, photo, label, big = false }: { game: ArenaGame; photo: string | null; label: string; big?: boolean }) {
  return (
    <Link
      href={game.href ?? "/games"}
      className={`group relative flex flex-col justify-end overflow-hidden rounded-3xl bg-gradient-to-br from-[#1A2840] to-[#101B2D] p-4 ring-1 ring-white/10 transition hover:ring-[#FF8A36] ${big ? "min-h-56 sm:min-h-64 sm:p-6" : "min-h-44"}`}
    >
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105" />
      ) : (
        <span aria-hidden="true" className="absolute right-5 top-5 text-6xl opacity-90">{game.icon}</span>
      )}
      <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0B1422] via-[#0B1422]/60 to-transparent" />
      <span className="relative">
        <span className="inline-flex rounded-full bg-[#FF8A36] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#101B2D]">{label}</span>
        <span className={`mt-2 block font-display font-extrabold leading-tight text-white ${big ? "text-2xl sm:text-3xl" : "text-xl"}`}>{game.name}</span>
        <span className="mt-1 block text-sm text-slate-300">{game.tagline}</span>
        <span className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#101B2D]">
          Play <span aria-hidden="true">→</span>
        </span>
      </span>
    </Link>
  );
}

export function ContinueAndFeatured({ photos }: { photos: Record<string, string | null> }) {
  const recent = useRecent();
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setToday(colomboDate()), 0);
    return () => clearTimeout(t);
  }, []);
  if (!recent || !today) return <div className="h-56 animate-pulse rounded-3xl bg-white/5" aria-label="Loading" />;

  const last = recent.map((r) => byId(r.id)).find((g): g is ArenaGame => Boolean(g?.href));
  const featured = gameOfTheDay(today);
  const showFeatured = !last || last.id !== featured.id ? featured : gameOfTheDay(`${today}-b`);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {last ? (
        <GameTile game={last} photo={photos[last.id] ?? null} label="Continue playing" big />
      ) : (
        <GameTile game={byId("javelin") ?? featured} photo={photos.javelin ?? null} label="Start here" big />
      )}
      <GameTile game={showFeatured} photo={photos[showFeatured.id] ?? null} label="Game of the day" big />
    </div>
  );
}

export function RecentlyPlayed() {
  const recent = useRecent();
  if (!recent || recent.length === 0) return null;
  return (
    <section className="mt-10" aria-label="Recently played">
      <h2 className="font-display text-xl font-extrabold text-white">Recently played</h2>
      <ul className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
        {recent.map((r) => {
          const g = byId(r.id);
          if (!g?.href) return null;
          return (
            <li key={r.id} className="shrink-0">
              <Link href={g.href} className="flex items-center gap-2.5 rounded-2xl bg-white/5 px-3.5 py-2.5 ring-1 ring-white/10 hover:ring-[#FF8A36]">
                <span className="text-2xl" aria-hidden="true">{g.icon}</span>
                <span>
                  <span className="block text-sm font-bold text-white">{g.name}</span>
                  <span className="block text-[11px] text-slate-400">{ago(r.at)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------- Personal bests ---------- */

export function MyBests({ dark = false }: { dark?: boolean }) {
  const [bests, setBests] = useState<Best[] | null>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      const jav = Math.max(...[1, 2, 3, 4, 5].map((l) => readBest(`helasportx-javelin-v2-L${l}`)));
      const sprint = readBest("helasportx-sprint-v1");
      const hurdles = readBest("helasportx-hurdles-v1");
      const lj = readBest("helasportx-longjump-v1");
      const agility = readBest("helasportx-agility-v1");
      const pitch = readBest("helasportx-pitch-v1");
      const basket = readBest("helasportx-basketball-v1");
      const rugby = readBest("helasportx-rugby-v1");
      const d301 = readBest("helasportx-darts301-v1");
      const react = readBest("helasportx-reaction-v1");
      const pairs = readBest("helasportx-memory-pairs-v1");
      let daamWins = 0;
      try {
        const d = JSON.parse(window.localStorage.getItem("helasportx-daam-v1") ?? "null");
        if (d && d.wins) daamWins = (Number(d.wins.easy) || 0) + (Number(d.wins.normal) || 0) + (Number(d.wins.hard) || 0);
      } catch {
        /* storage blocked */
      }
      const six = readBest("helasportx-cricket-six-v1");
      const pens = readBest("helasportx-penalty-v1");
      setBests([
        { id: "javelin", label: "Javelin", value: jav > 0 ? `${jav.toFixed(2)} m` : null, href: "/play" },
        { id: "sprint", label: "100 m sprint", value: sprint > 0 ? `${sprint.toFixed(2)} s` : null, href: "/play/sprint" },
        { id: "hurdles", label: "110 m hurdles", value: hurdles > 0 ? `${hurdles.toFixed(2)} s` : null, href: "/play/hurdles" },
        { id: "longjump", label: "Long jump", value: lj > 0 ? `${lj.toFixed(2)} m` : null, href: "/play/longjump" },
        { id: "agility", label: "Agility run", value: agility > 0 ? `${Math.round(agility)} m` : null, href: "/play/agility" },
        { id: "pitch", label: "Pitch speed", value: pitch > 0 ? `${pitch.toFixed(1)} km/h` : null, href: "/play/pitch" },
        { id: "cricket", label: "Longest six", value: six > 0 ? `${Math.round(six)} m` : null, href: "/play/cricket" },
        { id: "football", label: "Penalties", value: pens > 0 ? `${Math.round(pens)} / 5` : null, href: "/play/football" },
        { id: "basketball", label: "Basketball", value: basket > 0 ? `${Math.round(basket)} pts` : null, href: "/play/basketball" },
        { id: "rugby", label: "Rugby kicks", value: rugby > 0 ? `${Math.round(rugby)} pts` : null, href: "/play/rugby" },
        { id: "darts", label: "Darts 301", value: d301 > 0 ? `${Math.round(d301)} darts` : null, href: "/play/darts" },
        { id: "reaction", label: "Reaction", value: react > 0 ? `${(react / 1000).toFixed(3)} s` : null, href: "/play/reaction" },
        { id: "daam", label: "Daam wins", value: daamWins > 0 ? String(daamWins) : null, href: "/play/daam" },
        { id: "memory", label: "Memory pairs", value: pairs > 0 ? `${Math.round(pairs)} turns` : null, href: "/play/memory" },
      ]);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  return (
    <section className="mt-10" aria-label="Your personal bests">
      <h2 className={`font-display text-xl font-extrabold ${dark ? "text-white" : "text-[#101B2D]"}`}>Your personal bests</h2>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {(bests ?? []).map((b) => (
          <li key={b.label}>
            <Link
              href={b.href}
              className={`block rounded-2xl p-3 transition ${dark ? "bg-white/5 ring-1 ring-white/10 hover:ring-[#FF8A36]" : "border border-slate-200 bg-white hover:border-[#FF8A36]"}`}
            >
              <span className={`block text-xs font-semibold ${dark ? "text-slate-400" : "text-slate-500"}`}>{b.label}</span>
              <span className={`block font-display text-lg font-extrabold ${b.value ? (dark ? "text-white" : "text-[#101B2D]") : dark ? "text-slate-600" : "text-slate-300"}`}>{b.value ?? "Not played"}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-slate-500">Saved only on this device. Javelin ranking bests are on the javelin page.</p>
    </section>
  );
}

/* ---------- Badges (all games) ---------- */

export function ArenaBadges() {
  const [have, setHave] = useState<BadgeId[] | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setHave(readBadges()), 0);
    return () => clearTimeout(t);
  }, []);
  if (!have) return null;
  const got = BADGES.filter((b) => have.includes(b.id));
  const next = BADGES.filter((b) => !have.includes(b.id)).slice(0, Math.max(0, 6 - got.length) || 3);
  return (
    <section className="mt-10" aria-label="Badges">
      <div className="flex items-end justify-between gap-3">
        <h2 className="font-display text-xl font-extrabold text-white">Badges</h2>
        <span className="text-sm font-bold text-slate-400">{got.length} of {BADGES.length}</span>
      </div>
      <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {got.slice(0, 12).map((b) => (
          <li key={b.id} title={b.how} className="rounded-2xl bg-amber-300/10 p-3 text-center ring-1 ring-amber-300/40">
            <span className="block text-2xl" aria-hidden="true">{b.icon}</span>
            <span className="mt-1 block text-[11px] font-bold leading-tight text-amber-100">{b.name}</span>
          </li>
        ))}
        {next.map((b) => (
          <li key={b.id} title={b.how} className="rounded-2xl bg-white/5 p-3 text-center ring-1 ring-white/10">
            <span className="block text-2xl grayscale" aria-hidden="true">🔒</span>
            <span className="mt-1 block text-[11px] font-bold leading-tight text-slate-300">{b.name}</span>
            <span className="block text-[10px] leading-tight text-slate-500">{b.how}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
