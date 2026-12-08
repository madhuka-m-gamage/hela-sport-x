import type { Metadata } from "next";
import ArenaGameList from "../../components/arena-game-list";
import Link from "next/link";
import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { ArenaBadges, CareerStrip, ContinueAndFeatured, MyBests, RecentlyPlayed } from "../../components/games-hub";
import { ARENA_GAMES } from "../../lib/arena";
import { findSiteImage } from "../../lib/site-images";
import { createPublicServerClient } from "../../lib/supabase/server";

/*
 * Update 47a: Games homepage. Update 53: HELASPORTX Arena home.
 * Dark Arena design, the javelin stays the flagship. Only real numbers are
 * shown: the player's own (this device) and the real online rankings.
 */

export const metadata: Metadata = {
  title: "HELASPORTX Arena: free sports games",
  description: "Play 14 free sports games on HELASPORTX Arena: javelin career and online rooms, long jump, 100 m sprint, 110 m hurdles, basketball, rugby, longest six, penalties, darts, Daam and more.",
  alternates: { canonical: "/games" },
};

type Row = { rank: number; nickname: string; district: string | null; best_m: number };
type DistrictRow = { rank: number; district: string; players: number; average_m: number; best_m: number };

/** Shared copy of this week's javelin top 5 (all levels), refreshed every 30 seconds. */
async function weekTop(level: number): Promise<Row[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 30, expire: 120 });
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  const { data } = await supabase.rpc("javelin_period_leaderboard", { p_kind: "week", p_level: level, p_limit: 5, p_offset: 0 });
  return ((data ?? []) as Row[]).map((r) => ({ ...r, best_m: Number(r.best_m) }));
}

async function districtTop(level: number): Promise<DistrictRow[]> {
  "use cache";
  cacheLife({ stale: 30, revalidate: 30, expire: 120 });
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  const { data } = await supabase.rpc("javelin_district_battle", { p_level: level });
  return ((data ?? []) as DistrictRow[]).slice(0, 5);
}

async function Rankings() {
  const [week, districts] = await Promise.all([weekTop(1), districtTop(1)]);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="rounded-3xl bg-[#101B2D] p-5 ring-1 ring-white/10">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Javelin · this week · Level 1</p>
        {week.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">No ranked throws this week yet. Be the first!</p>
        ) : (
          <ol className="mt-3 space-y-1.5">
            {week.map((r) => (
              <li key={`${r.rank}-${r.nickname}`} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2">
                <span className="w-7 font-display font-extrabold text-white">{r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : `#${r.rank}`}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-bold text-white">
                  {r.nickname}
                  {r.district ? <span className="ml-1.5 text-xs font-semibold text-slate-400">{r.district}</span> : null}
                </span>
                <span className="font-display font-extrabold text-white">{r.best_m.toFixed(2)} m</span>
              </li>
            ))}
          </ol>
        )}
        <Link href="/play?period=week#ranking" className="mt-3 inline-flex text-sm font-bold text-[#FF8A36]">Full ranking →</Link>
      </div>
      <div className="rounded-3xl bg-[#101B2D] p-5 ring-1 ring-white/10">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#4ade80]">District battle · Level 1</p>
        {districts.length === 0 ? (
          <p className="mt-3 text-sm text-slate-400">No district has 2 players yet. Invite a friend from your district!</p>
        ) : (
          <ol className="mt-3 space-y-1.5">
            {districts.map((r) => (
              <li key={r.district} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2">
                <span className="w-7 font-display font-extrabold text-white">{r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : `#${r.rank}`}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-bold text-white">
                  {r.district}
                  <span className="ml-1.5 text-xs font-semibold text-slate-400">{r.players} players</span>
                </span>
                <span className="font-display font-extrabold text-white">{Number(r.average_m).toFixed(2)} m</span>
              </li>
            ))}
          </ol>
        )}
        <Link href="/play#districts" className="mt-3 inline-flex text-sm font-bold text-[#4ade80]">All districts →</Link>
      </div>
    </div>
  );
}

export default function ArenaHome() {
  const hero = (findSiteImage("game-javelin") ?? findSiteImage("sport-athletics"));
  const photos: Record<string, string | null> = {};
  for (const g of ARENA_GAMES) photos[g.id] = g.photo ? findSiteImage(g.photo) : null;
  const playable = ARENA_GAMES.filter((g) => g.href && !g.hidden).length;

  return (
    <main className="flex-1 bg-[#0B1422] text-white">
      {/* ---------- hero ---------- */}
      <section className="relative isolate overflow-hidden">
        {hero && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={hero} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-25" />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-b from-[#0B1422]/40 via-[#0B1422]/85 to-[#0B1422]" />
          </>
        )}
        <div className="mx-auto max-w-6xl px-4 pb-6 pt-8 sm:px-8 sm:pb-10 sm:pt-14">
          <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-slate-300">
            <span className="h-px w-10 bg-[#FF8A36]" aria-hidden="true" /> HELASPORTX Arena · {playable} games
          </p>
          <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
            Play. Compete. <span className="text-[#FF8A36]">Climb.</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300 sm:text-lg sm:leading-8">
            Free sports games from Sri Lanka. Start your javelin career, challenge friends online and climb the rankings.
          </p>
          <div className="mt-5 max-w-xl">
            <CareerStrip />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-12 sm:px-8">
        {/* ---------- continue + game of the day ---------- */}
        <ContinueAndFeatured photos={photos} />

        <RecentlyPlayed />

        {/* ---------- categories ---------- */}
        <section id="all-games" className="mt-12 scroll-mt-28" aria-label="All games">
          <h2 className="font-display text-2xl font-extrabold">All games</h2>
          <ArenaGameList photos={photos} />

          <p className="mt-3 text-xs text-slate-500">Game pictures are AI-generated illustrations, not photographs.</p>
        </section>

        <MyBests dark />

        <ArenaBadges />

        {/* ---------- rankings ---------- */}
        <section className="mt-10" aria-label="Rankings">
          <h2 className="font-display text-xl font-extrabold">Rankings</h2>
          <div className="mt-3">
            <Suspense fallback={<div className="h-56 animate-pulse rounded-3xl bg-white/5" aria-label="Loading" />}>
              <Rankings />
            </Suspense>
          </div>
        </section>

        <section className="mt-10 grid gap-3 sm:grid-cols-2">
          <Link href="/play/rooms" className="rounded-3xl bg-gradient-to-br from-[#FF8A36] to-[#ffb27a] p-5 text-[#101B2D]">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em]">Online with friends</p>
            <p className="mt-1 font-display text-xl font-extrabold">Create a javelin room</p>
            <p className="mt-1 text-sm font-semibold opacity-80">Send the code on WhatsApp and throw from anywhere.</p>
          </Link>
          <Link href="/directory?q=athletics" className="rounded-3xl bg-white/5 p-5 ring-1 ring-white/10 hover:ring-[#4ade80]">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#4ade80]">Play for real</p>
            <p className="mt-1 font-display text-xl font-extrabold">Find clubs and coaches</p>
            <p className="mt-1 text-sm text-slate-300">Athletics, cricket, football and more, across Sri Lanka.</p>
          </Link>
        </section>
      </div>
    </main>
  );
}
