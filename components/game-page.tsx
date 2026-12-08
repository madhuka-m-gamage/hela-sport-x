import Link from "next/link";
import type { ReactNode } from "react";

/* Update 43: the same top banner and bottom links for every game page. */

export const GAMES = [
  { href: "/play", icon: "🎯", name: "Javelin", detail: "Play, career, online rooms, daily challenge, rankings" },
  { href: "/play/sprint", icon: "👟", name: "100 m sprint", detail: "Tap left-right, race 9.58 s" },
  { href: "/play/hurdles", icon: "🚧", name: "110 m hurdles", detail: "Run and jump every hurdle" },
  { href: "/play/longjump", icon: "🦘", name: "Long jump", detail: "Hit the board, beat 8.95 m" },
  { href: "/play/agility", icon: "🔀", name: "Agility run", detail: "Dodge cones, jump hurdles" },
  { href: "/play/pitch", icon: "⚾", name: "Pitch speed", detail: "Throw a strike as fast as you can" },
  { href: "/play/cricket", icon: "🏏", name: "Longest six", detail: "Time your shot, bat one over" },
  { href: "/play/football", icon: "⚽", name: "Penalty shootout", detail: "5 shots past the keeper" },
  { href: "/play/basketball", icon: "🏀", name: "Basketball shots", detail: "60 seconds, 3-pointers, streaks" },
  { href: "/play/rugby", icon: "🏉", name: "Rugby goal kick", detail: "Kick through the posts in the wind" },
  { href: "/play/darts", icon: "🎯", name: "Darts", detail: "301 and Around the clock" },
  { href: "/play/reaction", icon: "⚡", name: "Reaction start", detail: "Beat the starter's gun" },
  { href: "/play/daam", icon: "🟤", name: "Daam", detail: "Draughts vs computer or a friend" },
  { href: "/play/memory", icon: "🧠", name: "Sports memory", detail: "Pairs, sequences, field positions" },
];

export function GamesGrid({ current }: { current?: string }) {
  return (
    <section id="games" className="mt-8 scroll-mt-24">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">More games</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {GAMES.filter((g) => g.href !== current).map((g) => (
          <li key={g.href}>
            <Link href={g.href} className="flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-4 transition hover:border-[#FF8A36] hover:shadow-md">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#101B2D] text-2xl" aria-hidden="true">{g.icon}</span>
              <span className="min-w-0">
                <span className="block font-display font-bold text-[#101B2D]">{g.name}</span>
                <span className="block text-xs text-slate-500">{g.detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function GamePage({
  kicker,
  title,
  accent,
  intro,
  current,
  sport,
  image,
  children,
}: {
  kicker: string;
  title: string;
  accent: string;
  intro: string;
  current: string;
  sport: string;
  image?: string | null; // Update 46: optional AI illustration behind the title
  children: ReactNode;
}) {
  return (
    <main className="flex-1 bg-[#F5F7FA] text-slate-900">
      <section className="relative isolate overflow-hidden bg-[#101B2D] text-white">
        {image && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-30" />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[#101B2D] via-[#101B2D]/85 to-[#101B2D]/40" />
            <span className="absolute bottom-2 right-3 text-[10px] text-slate-400">AI-generated illustration</span>
          </>
        )}
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_80%_20%,rgba(255,138,54,0.2),transparent_36%),radial-gradient(circle_at_10%_100%,rgba(74,222,128,0.16),transparent_40%)]" />
        <div className="mx-auto max-w-5xl px-5 py-3.5 sm:px-8 sm:py-14">
          <p className="hidden items-center gap-3 text-xs sm:flex font-bold uppercase tracking-[0.2em] text-slate-300">
            <span className="h-px w-10 bg-[#FF8A36]" aria-hidden="true" /> {kicker}
          </p>
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:mt-4 sm:text-6xl">
            {title} <span className="text-[#FF8A36]">{accent}</span>
          </h1>
          {/* Update 65: on phones the game comes first; the intro shows from tablets up */}
          <p className="mt-3 hidden max-w-2xl text-base leading-7 text-slate-300 sm:mt-4 sm:block sm:text-lg sm:leading-8">{intro}</p>
          <a href="#games" className="mt-5 hidden sm:inline-flex rounded-xl border border-white/20 px-4 py-2.5 text-sm font-bold text-white hover:border-[#4ade80]">
            All games ↓
          </a>
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-3 py-3 sm:px-8 sm:py-10">
        {children}
        <GamesGrid current={current} />
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6">
          <div>
            <p className="font-display text-lg font-bold text-[#101B2D]">Want to play for real?</p>
            <p className="mt-1 text-sm text-slate-600">Find {sport} clubs, coaches and grounds near you.</p>
          </div>
          <Link href={`/directory?q=${encodeURIComponent(sport)}`} className="rounded-xl bg-[#101B2D] px-5 py-3 text-sm font-bold text-white hover:bg-[#1A2840]">
            Find {sport} near me
          </Link>
        </div>
      </div>
    </main>
  );
}
