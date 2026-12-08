import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireMyListing } from "../../../../components/owner-guard";
import { locationOptions } from "../../../../data/directory-options";
import { ageGroupLabels, athleteGroupLabels, getManagerSupportRequests, needKindLabels } from "../../../../lib/support";
import { finishSupportRequest, saveSupportRequest } from "../../../support/actions";

export const metadata: Metadata = { title: "Support for athletes", robots: { index: false, follow: false } };

type Props = { params: Promise<{ listingId: string }>; searchParams: Promise<{ done?: string; error?: string }> };
const statusLabel: Record<string, string> = {
  PENDING: "Waiting for review",
  APPROVED: "On the Support athletes page",
  REJECTED: "Not approved",
  COMPLETED: "Completed",
  CLOSED: "Closed",
  REMOVED: "Removed by our team",
};
const input = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal";
const label = "block text-sm font-bold text-slate-800";
const tick = "flex items-start gap-2 text-sm text-slate-800";

function maxClose() {
  const d = new Date();
  d.setDate(d.getDate() + 120);
  return d.toISOString().slice(0, 10);
}

async function Body({ params, searchParams }: Props) {
  const [{ listingId }, query] = await Promise.all([params, searchParams]);
  const listing = await requireMyListing(listingId);
  const { requests, blocker } = await getManagerSupportRequests(listingId);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <h1 className="mt-3 font-display text-3xl font-bold">Support for athletes: {listing.name}</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Ask for equipment, kit, travel or fees for your athletes. Our team checks
        each request, then it appears on the{" "}
        <Link href="/support" className="font-bold text-emerald-700 underline">Support athletes page</Link> and on your
        profile. Sponsors contact your organisation directly.
      </p>
      {query.done && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{query.done}</p>}
      {query.error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.error}</p>}

      <div className="mt-5 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-950">
        <p className="font-bold">Child safety rules</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>Do not write any child&apos;s name, school, home address or phone number. Write &quot;our under 14 girls team&quot; instead.</li>
          <li>There are no photos in requests, so no child can be recognised.</li>
          <li>Ask parents or guardians before you post.</li>
          <li>Support must go to your organisation&apos;s official bank account, never to a coach&apos;s or parent&apos;s private account. Do not write account numbers here; give them when a sponsor contacts you.</li>
        </ul>
      </div>

      {blocker ? (
        <p className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-950">
          {blocker}{" "}
          {blocker.includes("phone") && <Link href="/account/security" className="underline">Go to Security</Link>}
        </p>
      ) : (
        <form action={saveSupportRequest} className="mt-6 grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
          <input type="hidden" name="listing_id" value={listingId} />
          <label className={`${label} sm:col-span-2`}>
            Short title
            <input name="title" required minLength={5} maxLength={100} className={input} placeholder="Running spikes for our under 16 sprint squad" />
          </label>
          <label className={label}>Sport<input name="sport" required maxLength={60} className={input} placeholder="Athletics" /></label>
          <label className={label}>
            What is needed
            <select name="need_kind" className={input} defaultValue="EQUIPMENT">
              {Object.entries(needKindLabels).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
            </select>
          </label>
          <label className={label}>
            Age group
            <select name="age_group" required className={input} defaultValue="">
              <option value="" disabled>Choose</option>
              {Object.entries(ageGroupLabels).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
            </select>
          </label>
          <label className={label}>
            Athletes
            <select name="athlete_group" className={input} defaultValue="MIXED">
              {Object.entries(athleteGroupLabels).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
            </select>
          </label>
          <label className={label}>How many athletes<input type="number" name="athletes_count" required min={1} max={200} className={input} /></label>
          <label className={label}>
            District
            <select name="district" required className={input} defaultValue="">
              <option value="" disabled>Choose</option>
              {locationOptions.flatMap((l) => l.districts).sort().map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className={`${label} sm:col-span-2`}>
            Explain what is needed and why (at least 30 letters)
            <textarea name="need_details" required minLength={30} maxLength={2000} rows={4} className={input} placeholder="Eight sprinters need spikes for the provincial meet in March. Each pair costs about LKR 15,000." />
          </label>
          <label className={`${label} sm:col-span-2`}>
            Results so far (optional, no names)
            <textarea name="achievements" maxLength={1500} rows={3} className={input} placeholder="2025 district relay champions, 3 athletes selected for the provincial team" />
          </label>
          <label className={label}>About how much in LKR (optional)<input name="amount_lkr" inputMode="numeric" className={input} placeholder="120000" /></label>
          <label className={label}>Open until<input type="date" name="closes_on" required min={today} max={maxClose()} className={input} /></label>
          <fieldset className="space-y-3 rounded-2xl bg-slate-50 p-4 sm:col-span-2">
            <legend className="text-sm font-bold text-slate-800">Please confirm</legend>
            <label className={tick}>
              <input type="checkbox" name="parent_consent" value="true" className="mt-1 accent-emerald-700" />
              Parents or guardians of the athletes agreed to this request (needed for every group under 18).
            </label>
            <label className={tick}>
              <input type="checkbox" name="no_child_details" value="true" required className="mt-1 accent-emerald-700" />
              The request has no names, photos, schools, addresses or phone numbers of children.
            </label>
            <label className={tick}>
              <input type="checkbox" name="funds_to_organisation" value="true" required className="mt-1 accent-emerald-700" />
              Any money goes only to the organisation&apos;s official account, and we give sponsors a receipt.
            </label>
          </fieldset>
          <button className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-extrabold text-white hover:bg-emerald-900 sm:col-span-2 sm:justify-self-start">
            Send for review
          </button>
        </form>
      )}

      <h2 className="mt-10 text-xl font-extrabold">Your requests ({requests.length})</h2>
      {requests.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">No requests yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {requests.map((r) => {
            const live = r.status === "APPROVED" && r.closes_on >= today;
            return (
              <li key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="font-bold">{r.title}</p>
                <p className="text-sm text-slate-600">
                  {needKindLabels[r.need_kind]} · {r.sport} · {ageGroupLabels[r.age_group]} · open until {r.closes_on}
                </p>
                <p className="mt-1 text-sm">
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold">
                    {r.status === "APPROVED" && !live ? "Closed (date passed)" : statusLabel[r.status] ?? r.status}
                  </span>
                  {r.review_message && <span className="ml-2 text-slate-700">Message from our team: {r.review_message}</span>}
                </p>
                <div className="mt-3 flex flex-wrap items-start gap-3 text-sm">
                  {(live || r.status === "COMPLETED") && (
                    <Link href={`/support/${r.slug}`} className="font-bold text-emerald-700 underline">View</Link>
                  )}
                  {live && (
                    <form action={finishSupportRequest} className="flex flex-wrap items-end gap-2">
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="listing_id" value={listingId} />
                      <input type="hidden" name="how" value="COMPLETED" />
                      <label className="text-xs font-semibold text-slate-600">
                        Thank-you note (optional, shown publicly)
                        <input name="note" maxLength={500} className="mt-1 block w-64 rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" placeholder="Thank you to a local business for the spikes." />
                      </label>
                      <button className="rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white">Mark as completed</button>
                    </form>
                  )}
                  {(r.status === "PENDING" || r.status === "APPROVED" || r.status === "COMPLETED") && (
                    <form action={finishSupportRequest}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="listing_id" value={listingId} />
                      <input type="hidden" name="how" value="CLOSED" />
                      <button className="font-semibold text-slate-500 underline hover:text-red-700">
                        {r.status === "COMPLETED" ? "Hide from website" : "Close request"}
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function OwnerSupportPage(props: Props) {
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
