"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ARENA_GAMES, CATEGORIES, type ArenaCategory } from "../lib/arena";

/*
 * Update 55: find a game fast. Category chips + search box.
 * With "All" and no search: every category in its own row (as before).
 */

export default function ArenaGameList({ photos }: { photos: Record<string, string | null> }) {
  const [cat, setCat] = useState<ArenaCategory | "all">("all");
  const [q, setQ] = useState("");

  const query = q.trim().toLowerCase();
  const games = useMemo(
    () =>
      ARENA_GAMES.filter((g) => !g.hidden)
        .filter((g) => cat === "all" || g.category === cat)
        .filter((g) => !query || `${g.name} ${g.tagline} ${g.keywords ?? ""} ${CATEGORIES.find((c) => c.id === g.category)?.name ?? ""}`.toLowerCase().includes(query)),
    [cat, query],
  );
  const grouped = cat === "all" && !query;

  const card = (g: (typeof ARENA_GAMES)[number], wide: boolean) => {
    const photo = photos[g.id];
    const soon = !g.href;
    const body = (
      <>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <span aria-hidden="true" className={`absolute right-4 top-4 text-5xl ${soon ? "opacity-40 grayscale" : ""}`}>{g.icon}</span>
        )}
        <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0B1422] via-[#0B1422]/55 to-transparent" />
        <span className="absolute left-3 top-3 flex gap-1">
          <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold backdrop-blur ${soon ? "bg-white/10 text-slate-300" : g.tag === "New" ? "bg-[#4ade80] text-[#101B2D]" : "bg-[#0B1422]/60 text-white"}`}>{g.tag}</span>
          {g.time && <span className="rounded-full bg-[#0B1422]/60 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur">⏱ {g.time}</span>}
        </span>
        <span className="relative">
          <span className={`block font-display text-lg font-extrabold leading-tight ${soon ? "text-slate-400" : "text-white"}`}>{g.name}</span>
          <span className="mt-0.5 block text-xs leading-4 text-slate-400">{g.tagline}</span>
        </span>
      </>
    );
    const cls = "group relative flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-3xl bg-gradient-to-br from-[#1A2840] to-[#101B2D] p-3 ring-1 ring-white/10 sm:aspect-[4/3] sm:p-4";
    return (
      <li key={g.id} className={wide ? "w-[62%] shrink-0 snap-start sm:w-auto" : ""}>
        {soon ? (
          <div className={`${cls} opacity-80`} aria-label={`${g.name}: coming soon`}>{body}</div>
        ) : (
          <Link href={g.href ?? "/games"} className={`${cls} transition hover:-translate-y-0.5 hover:ring-[#FF8A36] active:scale-[0.98]`}>{body}</Link>
        )}
      </li>
    );
  };

  return (
    <>
      <div className="mt-3 flex flex-col gap-3">
        <label className="relative block">
          <span className="sr-only">Search games</span>
          <span aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">🔎</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search games: jump, dart, ball…"
            className="w-full rounded-2xl bg-white/5 py-3 pl-11 pr-4 text-base text-white ring-1 ring-white/10 placeholder:text-slate-500 focus:outline-none focus:ring-[#FF8A36]"
          />
        </label>
        <div role="tablist" aria-label="Categories" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
          {[{ id: "all" as const, name: "All", icon: "✨" }, ...CATEGORIES].map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={cat === c.id}
              onClick={() => setCat(c.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ring-1 transition ${cat === c.id ? "bg-[#FF8A36] text-[#101B2D] ring-[#FF8A36]" : "bg-white/5 text-slate-200 ring-white/10 hover:ring-[#FF8A36]"}`}
            >
              {c.icon} {c.name}
            </button>
          ))}
        </div>
      </div>

      {grouped ? (
        CATEGORIES.map((c) => {
          const list = games.filter((g) => g.category === c.id);
          if (!list.length) return null;
          return (
            <div key={c.id} id={`cat-${c.id}`} className="mt-8 scroll-mt-28">
              <div className="flex items-baseline gap-3">
                <h3 className="font-display text-lg font-extrabold">
                  <span aria-hidden="true">{c.icon}</span> {c.name}
                </h3>
                <span className="text-sm text-slate-400">{c.blurb}</span>
              </div>
              <ul className="-mx-4 mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:snap-none sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
                {list.map((g) => card(g, true))}
              </ul>
            </div>
          );
        })
      ) : games.length ? (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{games.map((g) => card(g, false))}</ul>
      ) : (
        <p className="mt-6 rounded-2xl bg-white/5 px-4 py-6 text-center text-sm text-slate-300">
          No game found for &quot;{q}&quot;.{" "}
          <button type="button" onClick={() => { setQ(""); setCat("all"); }} className="font-bold text-[#FF8A36]">Show all games</button>
        </p>
      )}
    </>
  );
}
