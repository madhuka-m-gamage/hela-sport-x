import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getAdsForAdmin } from "../../../lib/admin-safety";
import { isAdmin } from "../../../lib/provider-applications";
import { getSignedInUser, needsSecondStep } from "../../../lib/supabase/auth-server";
import { saveAd, setAdsEnabled, setAdStatus } from "../safety-actions";

export const metadata: Metadata = {
  title: "Admin: ads",
  robots: { index: false, follow: false },
};

type Query = { done?: string; error?: string };
const input = "mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 font-normal";
const placements: Record<string, string> = { HOME: "Home page", DIRECTORY: "Directory", PROFILE: "Profile pages" };

async function AdsBody({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await getSignedInUser();
  if (!user) redirect("/login?next=/admin");
  if (await needsSecondStep()) redirect("/login/verify?next=/admin");
  if (!(await isAdmin())) notFound();
  const [query, { ads, enabled }] = await Promise.all([searchParams, getAdsForAdmin()]);

  return (
    <>
      {query.done && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{query.done}</p>}
      {query.error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.error}</p>}

      <section className={`mt-6 rounded-2xl border p-5 ${enabled ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-white"}`}>
        <p className="text-lg font-extrabold">Ads are {enabled ? "ON" : "OFF"}</p>
        <p className="mt-1 text-sm text-slate-600">
          {enabled
            ? "Approved ads inside their dates show to visitors, marked \"Sponsored\"."
            : "Visitors see no ads. You can prepare ads now and switch on later."}
        </p>
        <form action={setAdsEnabled} className="mt-3">
          <input type="hidden" name="enabled" value={enabled ? "false" : "true"} />
          <button className={`rounded-xl px-4 py-2.5 text-sm font-bold ${enabled ? "border border-slate-300 text-slate-800" : "bg-emerald-800 text-white"}`}>
            {enabled ? "Switch ads OFF" : "Switch ads ON"}
          </button>
        </form>
      </section>

      <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950">
        <p className="font-bold">Ad rules</p>
        <ul className="mt-1 list-disc pl-5">
          <li>Every ad is labelled &quot;Sponsored&quot;.</li>
          <li>Paying for an ad never gives &quot;Verified&quot; and never changes the search order.</li>
          <li>No ads aimed at children. No gambling, alcohol, tobacco or unsafe supplements.</li>
          <li>Before you take money: domain, paid plans and the privacy update (PDPA) first.</li>
        </ul>
      </section>

      <h2 className="mt-8 text-xl font-extrabold">New ad</h2>
      <form action={saveAd} className="mt-3 grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <label className="text-sm font-semibold">Advertiser name<input name="advertiser_name" required minLength={2} maxLength={120} className={input} /></label>
        <label className="text-sm font-semibold">Title (2 to 80 letters)<input name="title" required minLength={2} maxLength={80} className={input} /></label>
        <label className="text-sm font-semibold sm:col-span-2">Short text (optional, 200 letters)<input name="body" maxLength={200} className={input} /></label>
        <label className="text-sm font-semibold sm:col-span-2">Link (optional, https://)<input name="link_url" type="url" className={input} /></label>
        <label className="text-sm font-semibold">
          Where
          <select name="placement" className={input} defaultValue="HOME">
            {Object.entries(placements).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-semibold">From<input name="starts_on" type="date" className={input} /></label>
          <label className="text-sm font-semibold">Until<input name="ends_on" type="date" className={input} /></label>
        </div>
        <button className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white sm:col-span-2 sm:justify-self-start">Save as draft</button>
      </form>

      <h2 className="mt-8 text-xl font-extrabold">All ads ({ads.length})</h2>
      {ads.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">No ads yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {ads.map((ad) => (
            <li key={ad.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="font-bold">
                {ad.title} <span className="text-sm font-normal text-slate-500">by {ad.advertiser_name}</span>
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {placements[ad.placement] ?? ad.placement} · {ad.starts_on ?? "any start"} to {ad.ends_on ?? "no end"} ·{" "}
                <strong>{ad.status}</strong>
              </p>
              <form action={setAdStatus} className="mt-3 flex flex-wrap gap-2">
                <input type="hidden" name="id" value={ad.id} />
                {ad.status !== "APPROVED" && <button name="status" value="APPROVED" className="rounded-xl bg-emerald-800 px-3 py-2 text-sm font-bold text-white">Approve</button>}
                {ad.status === "APPROVED" && <button name="status" value="PAUSED" className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold">Pause</button>}
                <button name="status" value="DELETE" className="rounded-xl px-3 py-2 text-sm font-bold text-slate-500 hover:text-red-700">Delete</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function AdminAdsPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900">
      <div className="mx-auto max-w-4xl">
        <Link href="/admin" className="text-sm font-semibold text-emerald-700">← Admin</Link>
        <h1 className="mt-3 font-display text-3xl font-bold">Advertisement board</h1>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <AdsBody searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
