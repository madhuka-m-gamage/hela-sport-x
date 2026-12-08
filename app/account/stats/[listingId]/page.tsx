import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireMyListing } from "../../../../components/owner-guard";
import { Stars } from "../../../../components/listing-reviews";
import { STAT_KINDS, STAT_LABELS, getFollowerCount, getListingReviews, getWeeklyStats, summarise, type StatKind } from "../../../../lib/reviews";

export const metadata: Metadata = { title: "Statistics and reviews", robots: { index: false, follow: false } };

/*
 * Update 60: owner dashboard. Weekly numbers only (views and taps), followers and reviews.
 * Visits by the profile's own managers are not counted.
 */

type Props = { params: Promise<{ listingId: string }> };

function mondayOf(d: Date) {
  const day = (d.getUTCDay() + 6) % 7;
  const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  return m.toISOString().slice(0, 10);
}

function weekLabel(iso: string) {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

async function Body({ params }: Props) {
  const { listingId } = await params;
  const listing = await requireMyListing(listingId);
  const [{ rows, error }, followers, reviewData] = await Promise.all([
    getWeeklyStats(listingId, 8),
    getFollowerCount(listingId),
    getListingReviews(listingId),
  ]);

  // Sri Lanka "today" (UTC+5:30), then the last 8 Mondays
  const now = new Date(new Date().getTime() + 5.5 * 3600 * 1000);
  const thisWeek = mondayOf(now);
  const weeks: string[] = [];
  for (let i = 7; i >= 0; i -= 1) {
    const d = new Date(thisWeek + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - 7 * i);
    weeks.push(d.toISOString().slice(0, 10));
  }
  const value = (week: string, kind: StatKind) => rows.find((r) => r.week_start === week && r.kind === kind)?.hits ?? 0;
  const lastWeek = weeks[weeks.length - 2];
  const summary = summarise(reviewData.reviews);
  const maxViews = Math.max(1, ...weeks.map((w) => value(w, "VIEW")));

  return (
    <>
      <h1 className="mt-3 font-display text-3xl font-bold">Statistics: <span translate="no" className="notranslate">{listing.name}</span></h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        How many people looked at your profile and tapped your buttons, week by week (Monday to Sunday, Sri Lanka time).
        Only numbers are kept, never who the visitors are. Your own visits are not counted.
      </p>
      {error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">The numbers could not be loaded right now. Please try again later.</p>}

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Views this week</p>
          <p className="mt-1 font-display text-3xl font-extrabold">{value(thisWeek, "VIEW")}</p>
          <p className="text-xs text-slate-500">Last week: {value(lastWeek, "VIEW")}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Contact taps this week</p>
          <p className="mt-1 font-display text-3xl font-extrabold">
            {(["WHATSAPP", "CALL", "DIRECTIONS", "WEBSITE"] as StatKind[]).reduce((t, k) => t + value(thisWeek, k), 0)}
          </p>
          <p className="text-xs text-slate-500">WhatsApp, Call, Directions, website and social</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Followers</p>
          <p className="mt-1 font-display text-3xl font-extrabold">{followers ?? "–"}</p>
          <p className="text-xs text-slate-500">People who follow your profile</p>
        </div>
      </div>

      <h2 className="mt-8 text-xl font-extrabold">Profile views, last 8 weeks</h2>
      <div className="mt-3 flex h-40 items-end gap-2 rounded-2xl border border-slate-200 bg-white p-4" role="img" aria-label="Profile views per week">
        {weeks.map((w) => {
          const v = value(w, "VIEW");
          return (
            <div key={w} className="flex flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[11px] font-bold text-slate-700">{v}</span>
              <span className="w-full rounded-t-md bg-emerald-500" style={{ height: `${Math.max(2, (v / maxViews) * 90)}px` }} />
              <span className="text-[10px] text-slate-500">{weekLabel(w)}</span>
            </div>
          );
        })}
      </div>

      <h2 className="mt-8 text-xl font-extrabold">All numbers</h2>
      <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full min-w-[36rem] text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
              <th className="p-3">Week from</th>
              {STAT_KINDS.map((k) => <th key={k} className="p-3 text-right">{STAT_LABELS[k]}</th>)}
            </tr>
          </thead>
          <tbody>
            {[...weeks].reverse().map((w) => (
              <tr key={w} className="border-b border-slate-100 last:border-0">
                <td className="p-3 font-semibold">{weekLabel(w)}{w === thisWeek && <span className="ml-1 text-xs font-normal text-emerald-700">(this week)</span>}</td>
                {STAT_KINDS.map((k) => <td key={k} className="p-3 text-right tabular-nums">{value(w, k)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Counting started with Update 60, so earlier weeks show 0. A view is counted once per visit, and some visits
        (for example with blockers or translation) may not be counted, so treat these as a guide.
      </p>

      <h2 className="mt-8 text-xl font-extrabold">Reviews</h2>
      {summary ? (
        <p className="mt-2 flex items-center gap-2 text-sm">
          <Stars value={summary.avg} /> <strong>{summary.avg.toFixed(1)}</strong> from {summary.count} review{summary.count === 1 ? "" : "s"}
        </p>
      ) : (
        <p className="mt-2 text-sm text-slate-600">No reviews yet. Share your profile link with your members and ask them for an honest review.</p>
      )}
      {reviewData.reviews.slice(0, 5).map((r) => (
        <div key={r.id} className="mt-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm">
          <p className="flex flex-wrap items-center gap-2"><Stars value={r.rating} /> <strong translate="no" className="notranslate">{r.shown_name}</strong>{!r.owner_reply && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-900">No reply yet</span>}</p>
          {r.body && <p className="mt-1 line-clamp-3 text-slate-700">{r.body}</p>}
        </div>
      ))}
      <Link href={`/directory/${listing.slug}#reviews`} className="mt-4 inline-flex rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800">
        Open my profile to reply to reviews
      </Link>
      <p className="mt-3 text-xs leading-5 text-slate-500">
        You cannot delete reviews. If a review is fake, rude or shows personal details, press &quot;Report&quot; under it and our team will check it.
      </p>
    </>
  );
}

export default function OwnerStatsPage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <Link href="/account" className="text-sm font-semibold text-emerald-700">← My account</Link>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <Body {...props} />
        </Suspense>
      </div>
    </main>
  );
}
