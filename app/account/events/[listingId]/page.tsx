import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requirePostingListing } from "../../../../components/owner-guard";
import { locationOptions } from "../../../../data/directory-options";
import { eventTypeLabels, getManagerEventsAndJobs, sriLankaDate } from "../../../../lib/events-jobs";
import { cancelEvent, saveEvent } from "../../../events-jobs/actions";

export const metadata: Metadata = { title: "Events", robots: { index: false, follow: false } };

type Props = { params: Promise<{ listingId: string }>; searchParams: Promise<{ done?: string; error?: string }> };
const statusLabel: Record<string, string> = {
  PENDING: "Waiting for review",
  APPROVED: "In the calendar",
  REJECTED: "Not approved",
  CANCELLED: "Cancelled",
  REMOVED: "Removed",
};
const input = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal";
const label = "block text-sm font-bold text-slate-800";

async function Body({ params, searchParams }: Props) {
  const [{ listingId }, query] = await Promise.all([params, searchParams]);
  const listing = await requirePostingListing(listingId);
  const { events } = await getManagerEventsAndJobs(listingId);

  return (
    <>
      <h1 className="mt-3 font-display text-3xl font-bold">Events: {listing.name}</h1>
      <p className="mt-2 text-sm text-slate-600">
        Add races, tournaments, trials, courses or workshops. Our team checks
        each event, then it appears in the <Link href="/events" className="font-bold text-emerald-700 underline">events calendar</Link> and on your profile.
      </p>
      {query.done && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{query.done}</p>}
      {query.error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.error}</p>}

      <form action={saveEvent} className="mt-6 grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <input type="hidden" name="listing_id" value={listingId} />
        <label className={`${label} sm:col-span-2`}>Event name<input name="title" required minLength={3} maxLength={120} className={input} placeholder="Kandy Lake 10K Fun Run" /></label>
        <label className={label}>
          Type
          <select name="event_type" className={input} defaultValue="RACE">
            {Object.entries(eventTypeLabels).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </label>
        <label className={label}>Sport (optional)<input name="sport" maxLength={60} className={input} placeholder="Running" /></label>
        <label className={label}>Start date<input type="date" name="start_date" required className={input} /></label>
        <label className={label}>Start time (Sri Lanka)<input type="time" name="start_time" className={input} defaultValue="08:00" /></label>
        <label className={label}>End date (optional)<input type="date" name="end_date" className={input} /></label>
        <label className={label}>End time<input type="time" name="end_time" className={input} defaultValue="18:00" /></label>
        <label className={`${label} sm:col-span-2`}>Venue<input name="venue_name" required maxLength={150} className={input} placeholder="Bogambara Stadium" /></label>
        <label className={label}>
          District
          <select name="district" required className={input} defaultValue="">
            <option value="" disabled>Choose</option>
            {locationOptions.flatMap((l) => l.districts).sort().map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className={label}>Town (optional)<input name="city" maxLength={80} className={input} /></label>
        <label className={label}>Price (optional)<input name="price_text" maxLength={120} className={input} placeholder="Free, or LKR 1,500 entry" /></label>
        <label className={label}>Registration link (optional)<input type="url" name="registration_url" className={input} placeholder="https://" /></label>
        <label className={`${label} sm:col-span-2`}>Description (optional)<textarea name="description" rows={4} maxLength={2000} className={input} /></label>
        <label className="flex items-center gap-2 text-sm text-slate-800 sm:col-span-2">
          <input type="checkbox" name="for_kids" value="true" className="accent-emerald-700" />
          Children can take part
        </label>
        <button className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-extrabold text-white hover:bg-emerald-900 sm:col-span-2 sm:justify-self-start">
          Send for review
        </button>
      </form>

      <h2 className="mt-10 text-xl font-extrabold">Your events ({events.length})</h2>
      {events.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">No events yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {events.map((e) => (
            <li key={e.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="font-bold">{e.title}</p>
              <p className="text-sm text-slate-600">{sriLankaDate(e.starts_at)} · {e.venue_name}, {e.district}</p>
              <p className="mt-1 text-sm">
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold">{statusLabel[e.status] ?? e.status}</span>
                {e.review_message && <span className="ml-2 text-slate-700">Message from our team: {e.review_message}</span>}
              </p>
              <div className="mt-2 flex gap-3 text-sm">
                {e.status === "APPROVED" && <Link href={`/events/${e.slug}`} className="font-bold text-emerald-700 underline">View</Link>}
                {(e.status === "APPROVED" || e.status === "PENDING") && (
                  <form action={cancelEvent}>
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="listing_id" value={listingId} />
                    <button className="font-semibold text-slate-500 underline hover:text-red-700">
                      {e.status === "PENDING" ? "Withdraw" : "Cancel event"}
                    </button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function OwnerEventsPage(props: Props) {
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
