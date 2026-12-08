import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { cacheLife } from "next/cache";
import JavelinGame, { type DailyInfo, type LeaderInfo, type OnlineInfo } from "../../components/javelin-game";
import { createAuthServerClient, getSignedInUser } from "../../lib/supabase/auth-server";
import { createPublicServerClient } from "../../lib/supabase/server";
import { setJavelinPlayer } from "./actions";
import { GamesGrid } from "../../components/game-page";
import LiveRefresh from "../../components/live-refresh";
import JavelinTabs from "../../components/javelin-tabs";

/* Update 40/41: HELASPORTX javelin game with the online ranking for everyone.
   Update 42: daily challenge, weekly ranking, district battle, badges, sharing.
   Update 45: the public rankings are read from the database at most once
   every 10 seconds and shared with every visitor (fast with 1,000+ players). */

export const metadata: Metadata = {
  title: "Javelin challenge: can you beat the world record?",
  description:
    "A free javelin game. Stop the power bar, pick your angle and throw. See your rank among all players in Sri Lanka. Can you beat 98.48 m?",
  alternates: { canonical: "/play" },
};

type Query = { level?: string; page?: string; q?: string; player?: string; period?: string };
type Period = "all" | "week" | "day";
type DistrictRow = { rank: number; district: string; players: number; average_m: number; best_m: number };
type Row = { rank: number; nickname: string; district: string | null; best_m: number; is_me: boolean; total: number };
type Mine = { nickname: string; district: string | null; hidden: boolean; level: number | null; best_m: number | null; rank: number | null; total: number | null };

const PAGE = 50;

/** Update 45: one shared copy of a ranking list, refreshed every 10 seconds. */
async function cachedBoard(kind: Period, level: number, limit: number, offset: number, search: string): Promise<Row[]> {
  "use cache";
  cacheLife({ stale: 10, revalidate: 10, expire: 60 });
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  const { data } =
    kind === "all"
      ? await supabase.rpc("javelin_leaderboard", { p_level: level, p_limit: limit, p_offset: offset, p_search: search || null })
      : await supabase.rpc("javelin_period_leaderboard", { p_kind: kind, p_level: level, p_limit: limit, p_offset: offset });
  return ((data ?? []) as Row[]).map((r) => ({ ...r, best_m: Number(r.best_m), is_me: false }));
}

/** Update 45: shared copy of the district battle, refreshed every 10 seconds. */
async function cachedDistricts(level: number): Promise<DistrictRow[]> {
  "use cache";
  cacheLife({ stale: 10, revalidate: 10, expire: 60 });
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  const { data } = await supabase.rpc("javelin_district_battle", { p_level: level });
  return (data ?? []) as DistrictRow[];
}
const DISTRICTS = [
  "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya", "Galle", "Matara", "Hambantota",
  "Jaffna", "Kilinochchi", "Mannar", "Mullaitivu", "Vavuniya", "Trincomalee", "Batticaloa", "Ampara",
  "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa", "Badulla", "Monaragala", "Ratnapura", "Kegalle",
  "Outside Sri Lanka",
];
const playerMessages: Record<string, string> = {
  OK: "Saved. Your solo throws now go to the online ranking.",
  NOT_ADULT: "The public ranking is for adults (18 or older) only.",
  BAD_NAME: "Nickname: 3 to 16 letters or numbers (space, dot, dash and underscore are allowed).",
  BLOCKED_NAME: "Please choose a different nickname.",
  TAKEN: "That nickname is already taken. Please choose another.",
  BAD_DISTRICT: "Please choose a district from the list.",
  NOT_LOGGED_IN: "Please log in first.",
  ERROR: "Sorry, that did not work. Please try again.",
};

function periodOf(value?: string): Period {
  return value === "week" || value === "day" ? value : "all";
}

/** Same rule as the database: daily level = 1 + (day of month % 3), Sri Lanka time. */
function dailyLevelNow() {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
  return 1 + (Number(today.slice(8, 10)) % 3);
}

function levelOf(value?: string) {
  const n = Number(value);
  return n === 2 || n === 3 ? n : 1;
}

async function loadOnline(): Promise<{ online: OnlineInfo; mine: Mine[] }> {
  const user = await getSignedInUser();
  if (!user) return { online: { signedIn: false, nickname: null, hidden: false }, mine: [] };
  const supabase = await createAuthServerClient();
  const { data } = await supabase.rpc("javelin_my_status");
  const mine = ((data ?? []) as Mine[]).filter(Boolean);
  const first = mine[0];
  return { online: { signedIn: true, nickname: first?.nickname ?? null, hidden: Boolean(first?.hidden) }, mine };
}

async function GameWithOnline() {
  const { online, mine } = await loadOnline();
  let daily: DailyInfo | null = null;
  if (online.signedIn && online.nickname) {
    const supabase = await createAuthServerClient();
    const { data } = await supabase.rpc("javelin_my_daily");
    if (data) daily = data as DailyInfo;
  }
  // Update 44: the leader of each level, for the rank bar and the field marker.
  const leaders: LeaderInfo[] = [];
  const tops = await Promise.all([1, 2, 3].map((lv) => cachedBoard("all", lv, 1, 0, "")));
  tops.forEach((list, i) => {
    const row = list[0];
    if (row) leaders.push({ level: i + 1, nickname: row.nickname, best_m: Number(row.best_m) });
  });
  const standings = mine.map((m) => ({ level: m.level, rank: m.rank, total: m.total, best_m: m.best_m }));
  return <JavelinGame online={online} daily={daily} standings={standings} leaders={leaders} />;
}

async function Ranking({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const period = periodOf(query.period);
  const level = period === "day" ? dailyLevelNow() : levelOf(query.level);
  const page = Math.max(1, Math.min(1000, Number(query.page) || 1));
  const search = period === "all" ? (query.q ?? "").slice(0, 16) : "";
  const { online, mine } = await loadOnline();

  // Update 45: shared, cached lists (no per-visitor database reads).
  const [list, top] = await Promise.all([
    cachedBoard(period, level, PAGE, (page - 1) * PAGE, search),
    cachedBoard(period, level, 1, 0, ""),
  ]);
  const myName = online.nickname;
  const rows: Row[] = list.map((r) => ({ ...r, is_me: Boolean(myName && !online.hidden && r.nickname === myName) }));
  const leader: Row | null = top[0] ?? null;
  const total = leader?.total ?? 0;
  const myLevel = mine.find((m) => m.level === level);
  const myPage = period === "all" && myLevel?.rank ? Math.ceil(myLevel.rank / PAGE) : null;
  const periodLabel = period === "week" ? "This week" : period === "day" ? "Today's challenge" : "All time";
  const pages = Math.max(1, Math.ceil((search ? rows.length + (page - 1) * PAGE : total) / PAGE));
  const href = (changes: Partial<Query>) => {
    const p = new URLSearchParams();
    const merged = { period, level: String(level), page: String(page), q: search, ...changes };
    for (const [k, v] of Object.entries(merged))
      if (v && !(k === "page" && v === "1") && !(k === "level" && v === "1") && !(k === "period" && v === "all") && !(k === "level" && merged.period === "day")) p.set(k, v);
    const text = p.toString();
    return `/play${text ? `?${text}` : ""}#ranking`;
  };

  return (
    <section id="ranking" className="mt-10 scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
            <span className="h-px w-8 bg-[#FF8A36]" aria-hidden="true" /> Sri Lanka-wide
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#101B2D]">
            Online <span className="text-[#FF8A36]">ranking</span>
          </h2>
        </div>
        <nav className="inline-flex rounded-2xl border border-slate-200 bg-white p-1" aria-label="Ranking period">
          {(["all", "week", "day"] as Period[]).map((pr) => (
            <Link
              key={pr}
              href={href({ period: pr, page: "1", q: "" })}
              aria-current={pr === period ? "page" : undefined}
              className={`rounded-xl px-3 py-2 text-sm font-bold sm:px-4 ${pr === period ? "bg-[#FF8A36] text-[#101B2D]" : "text-slate-600 hover:text-[#101B2D]"}`}
            >
              {pr === "all" ? "All time" : pr === "week" ? "This week" : "Today"}
            </Link>
          ))}
        </nav>
        {period !== "day" && (
        <nav className="inline-flex rounded-2xl border border-slate-200 bg-white p-1" aria-label="Ranking level">
          {[1, 2, 3].map((lv) => (
            <Link
              key={lv}
              href={href({ level: String(lv), page: "1", q: "" })}
              aria-current={lv === level ? "page" : undefined}
              className={`rounded-xl px-4 py-2 text-sm font-bold ${lv === level ? "bg-[#101B2D] text-white" : "text-slate-600 hover:text-[#101B2D]"}`}
            >
              Level {lv}
            </Link>
          ))}
        </nav>
        )}
      </div>
      <div className="mt-3">
        <LiveRefresh seconds={15} />
      </div>
      <p className="mt-3 text-sm text-slate-600">
        {period === "week"
          ? "Best throws since Monday. Starts again every Monday (Sri Lanka time), so everyone gets a new chance."
          : period === "day"
            ? `Today's daily challenge is on Level ${level}. 5 throws each, best counts. Play it with the "Daily challenge" button above.`
            : "Each player's best throw ever on this level."}
      </p>

      {/* Leader */}
      <div className="mt-5 flex flex-wrap items-center gap-4 rounded-3xl bg-gradient-to-r from-[#101B2D] to-[#1A2840] p-5 text-white sm:p-6">
        <span className="text-4xl" aria-hidden="true">🏆</span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Current leader · {periodLabel} · Level {level}</p>
          {leader ? (
            <p className="mt-1 font-display text-2xl font-extrabold">
              {leader.nickname}
              {leader.district ? <span className="text-base font-semibold text-slate-300"> · {leader.district}</span> : null}
              <span className="ml-2 text-[#4ade80]">{Number(leader.best_m).toFixed(2)} m</span>
            </p>
          ) : (
            <p className="mt-1 font-display text-xl font-bold">No one yet. Be the first!</p>
          )}
        </div>
        <p className="text-sm text-slate-300">{total} {total === 1 ? "player" : "players"}</p>
      </div>

      {/* My status / join */}
      <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        {query.player && playerMessages[query.player] && (
          <p className={`mb-4 rounded-xl px-4 py-3 text-sm font-semibold ${query.player === "OK" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
            {playerMessages[query.player]}
          </p>
        )}
        {!online.signedIn ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">Anyone can play. To appear in the ranking, log in and choose a nickname (18+ only).</p>
            <Link href="/login?next=/play" className="rounded-xl bg-[#101B2D] px-5 py-3 text-sm font-bold text-white hover:bg-[#1A2840]">Log in to join</Link>
          </div>
        ) : !online.nickname || query.player === "edit" ? (
          <form action={setJavelinPlayer} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <p className="text-sm font-bold text-[#101B2D] sm:col-span-3">Join the online ranking</p>
            <label className="text-sm font-bold text-slate-700">
              Nickname (shown publicly)
              <input name="nickname" required minLength={3} maxLength={16} pattern="[A-Za-z0-9 ._\-]{3,16}" defaultValue={online.nickname ?? ""} placeholder="e.g. KandyThrower" className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-base outline-none focus:border-[#FF8A36]" />
            </label>
            <label className="text-sm font-bold text-slate-700">
              District (optional)
              <select name="district" defaultValue={mine[0]?.district ?? ""} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-base outline-none focus:border-[#FF8A36]">
                <option value="">Do not show</option>
                {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
            <button className="rounded-xl bg-[#FF8A36] px-5 py-3 text-sm font-bold text-[#101B2D] hover:bg-[#ff9d57]">Save</button>
            <label className="flex items-start gap-2 text-sm text-slate-700 sm:col-span-3">
              <input type="checkbox" name="adult" value="yes" required className="mt-0.5 h-5 w-5 accent-emerald-600" />
              I am 18 or older. Only my nickname, district and best distance are shown. No real name or photo.
            </label>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-700">
              Playing as <b className="text-[#101B2D]">{online.nickname}</b>
              {online.hidden ? " (hidden by an admin)" : ""}
              {period !== "all"
                ? ""
                : myLevel?.best_m != null
                ? ` · Level ${level}: ${Number(myLevel.best_m).toFixed(2)} m${myLevel.rank ? `, rank #${myLevel.rank} of ${myLevel.total}` : ""}`
                : ` · no Level ${level} throw yet`}
            </p>
            <div className="flex flex-wrap gap-2">
              {myPage && <Link href={href({ page: String(myPage), q: "" })} className="rounded-xl bg-[#101B2D] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#1A2840]">Jump to my rank</Link>}
              <Link href="/play?player=edit#ranking" className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-[#101B2D] hover:border-[#101B2D]">Change nickname</Link>
            </div>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="mt-4 rounded-3xl border border-slate-200 bg-white p-4 sm:p-6">
        {period === "all" && (
        <form action="/play" method="get" className="flex flex-wrap gap-2">
          {level !== 1 && <input type="hidden" name="level" value={level} />}
          <input name="q" defaultValue={search} maxLength={16} placeholder="Find a nickname" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-[#FF8A36]" />
          <button className="rounded-xl bg-[#101B2D] px-4 py-2.5 text-sm font-bold text-white">Search</button>
          {search && <Link href={href({ q: "", page: "1" })} className="rounded-xl px-3 py-2.5 text-sm font-bold text-slate-500">Clear</Link>}
        </form>
        )}
        {rows.length === 0 ? (
          <p className="mt-5 text-sm text-slate-600">
            {search ? "No player found with that nickname." : period === "day" ? "No one has played today's challenge yet. Be the first!" : period === "week" ? "No throws this week yet. Be the first!" : "No throws on this level yet."}
          </p>
        ) : (
          <ol className="mt-4 divide-y divide-slate-100">
            {rows.map((r) => (
              <li key={`${r.rank}-${r.nickname}`} className={`flex items-center gap-3 px-2 py-2.5 ${r.is_me ? "rounded-xl bg-orange-50" : ""}`}>
                <span className="w-12 shrink-0 font-display text-lg font-extrabold text-[#101B2D]">
                  {r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : `#${r.rank}`}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold text-[#101B2D]">{r.nickname}{r.is_me ? " (you)" : ""}</span>
                  {r.district && <span className="block text-xs text-slate-500">{r.district}</span>}
                </span>
                <span className="font-display text-lg font-extrabold text-[#101B2D]">{Number(r.best_m).toFixed(2)} m</span>
              </li>
            ))}
          </ol>
        )}
        {!search && pages > 1 && (
          <nav className="mt-4 flex items-center justify-between text-sm font-bold" aria-label="Ranking pages">
            {page > 1 ? <Link href={href({ page: String(page - 1) })} className="text-[#FF8A36]">← Previous</Link> : <span />}
            <span className="text-slate-500">Page {page} of {pages}</span>
            {page < pages ? <Link href={href({ page: String(page + 1) })} className="text-[#FF8A36]">Next →</Link> : <span />}
          </nav>
        )}
        <p className="mt-4 text-xs text-slate-400">
          Only each player&apos;s best throw counts. Ties: whoever threw it first ranks higher.
          Friends-mode throws are not sent. Report a bad nickname through the contact page.
        </p>
      </div>
    </section>
  );
}

async function DistrictBattle({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const level = levelOf(query.level);
  const rows = await cachedDistricts(level);
  const top = rows[0]?.average_m ? Number(rows[0].average_m) : 0;
  return (
    <section id="districts" className="mt-10 scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">District battle · Level {level}</p>
      <h2 className="mt-1 font-display text-2xl font-bold text-[#101B2D]">Which district throws furthest?</h2>
      <p className="mt-2 text-sm text-slate-600">
        Score = average of the district&apos;s 5 best players. A district needs at least 2 players to enter.
        Choose your district when you set your nickname, and help your district climb.
      </p>
      {rows.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-[#F5F7FA] px-4 py-4 text-sm text-slate-600">
          No district has 2 players on this level yet. Invite a friend from your district!
        </p>
      ) : (
        <ol className="mt-4 grid gap-2">
          {rows.slice(0, 25).map((r) => (
            <li key={r.district} className="rounded-2xl bg-[#F5F7FA] px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="w-10 font-display text-lg font-extrabold text-[#101B2D]">{r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : `#${r.rank}`}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold text-[#101B2D]">{r.district}</span>
                  <span className="block text-xs text-slate-500">{r.players} players · best {Number(r.best_m).toFixed(2)} m</span>
                </span>
                <span className="font-display text-lg font-extrabold text-[#101B2D]">{Number(r.average_m).toFixed(2)} m</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white" aria-hidden="true">
                <div className="h-full rounded-full bg-[#FF8A36]" style={{ width: `${top ? Math.max(4, Math.round((Number(r.average_m) / top) * 100)) : 0}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default function PlayPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <main className="flex-1 bg-[#F5F7FA] text-slate-900">
      {/* Update 44: short title bar so the game is on screen straight away */}
      <section className="bg-[#101B2D] text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-8 sm:py-4">
          <h1 className="shrink-0 font-display text-xl font-extrabold tracking-tight sm:text-3xl">
            <span className="text-[#FF8A36]">Javelin</span>
          </h1>
          {/* Update 53c: one Javelin game with tabs */}
          <JavelinTabs active="play" />
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-3 py-3 sm:px-8 sm:py-6">
        <Suspense fallback={<JavelinGame />}>
          <GameWithOnline />
        </Suspense>
        <Suspense fallback={<div className="mt-10 h-64 animate-pulse rounded-3xl bg-slate-200/60" aria-label="Loading ranking" />}>
          <Ranking searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={<div className="mt-10 h-40 animate-pulse rounded-3xl bg-slate-200/60" aria-label="Loading district battle" />}>
          <DistrictBattle searchParams={searchParams} />
        </Suspense>
        <GamesGrid current="/play" />
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6">
          <div>
            <p className="font-display text-lg font-bold text-[#101B2D]">Want to throw for real?</p>
            <p className="mt-1 text-sm text-slate-600">Find athletics clubs and coaches near you.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/directory?q=athletics" className="rounded-xl bg-[#101B2D] px-5 py-3 text-sm font-bold text-white hover:bg-[#1A2840]">Find athletics clubs</Link>
            <Link href="/my-check" className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-[#101B2D] hover:border-[#101B2D]">Check my fitness</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
