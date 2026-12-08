import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { employmentLabels, eventTypeLabels, getPendingEventsAndJobs, jobTypeLabels, sriLankaDate } from "../../../lib/events-jobs";
import { getMyTeam } from "../../../lib/team";
import { getSignedInUser, needsSecondStep } from "../../../lib/supabase/auth-server";
import { reviewItem } from "../../events-jobs/actions";

export const metadata: Metadata = { title: "Admin: events and jobs", robots: { index: false, follow: false } };

type Query = { done?: string; error?: string };

function ReviewForm({ kind, id }: { kind: "EVENT" | "JOB"; id: string }) {
  return (
    <form action={reviewItem} className="mt-3 flex flex-wrap items-end gap-2">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <label className="text-xs font-semibold text-slate-600">
        Reason (needed to reject; the owner sees it)
        <input name="message" maxLength={1000} className="mt-1 block w-72 rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
      </label>
      <button name="decision" value="APPROVE" className="rounded-xl bg-emerald-800 px-3 py-2 text-sm font-bold text-white">Approve</button>
      <button name="decision" value="REJECT" className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold">Reject</button>
    </form>
  );
}

async function Body({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await getSignedInUser();
  if (!user) redirect("/login?next=/admin");
  if (await needsSecondStep()) redirect("/login/verify?next=/admin");
  if (!(await getMyTeam()).moderator) notFound(); // Update 61: moderators too
  const [query, { events, jobs }] = await Promise.all([searchParams, getPendingEventsAndJobs()]);

  return (
    <>
      {query.done && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{query.done}</p>}
      {query.error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.error}</p>}

      <h2 className="mt-8 text-xl font-extrabold">Events waiting ({events.length})</h2>
      {events.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">No events waiting.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {events.map((e) => (
            <li key={e.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="font-bold">{e.title}</p>
              <p className="text-sm text-slate-600">
                {eventTypeLabels[e.event_type]} · {sriLankaDate(e.starts_at)} · {e.venue_name}, {e.district}
              </p>
              <p className="text-sm text-slate-600">
                By {e.organiser ? <Link href={`/directory/${e.organiser.slug}`} target="_blank" className="underline">{e.organiser.name}</Link> : "?"}
                {e.price_text && <> · {e.price_text}</>}
                {e.registration_url && <> · <a href={e.registration_url} target="_blank" rel="noopener noreferrer" className="underline">registration link</a></>}
              </p>
              {e.description && <p className="mt-2 whitespace-pre-line text-sm text-slate-800">{e.description}</p>}
              <p className="mt-2 text-xs text-slate-500">Check: real organiser, real venue, sensible date, no fake prizes, safe for children if marked.</p>
              <ReviewForm kind="EVENT" id={e.id} />
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-10 text-xl font-extrabold">Jobs waiting ({jobs.length})</h2>
      {jobs.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">No jobs waiting.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {jobs.map((j) => (
            <li key={j.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="font-bold">{j.title}</p>
              <p className="text-sm text-slate-600">
                {jobTypeLabels[j.job_type]} · {employmentLabels[j.employment]} · {j.district} · closes {j.closes_on}
                {j.pay_text && <> · {j.pay_text}</>}
              </p>
              <p className="text-sm text-slate-600">
                By {j.organiser ? <Link href={`/directory/${j.organiser.slug}`} target="_blank" className="underline">{j.organiser.name}</Link> : "?"}
                {" · apply: "}
                {[j.apply_url, j.apply_email, j.apply_whatsapp].filter(Boolean).join(", ")}
              </p>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-800">{j.description}</p>
              {j.requirements && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{j.requirements}</p>}
              <p className="mt-2 text-xs font-semibold text-red-800">
                Reject if it asks for any fee, deposit or payment, promises unrealistic pay, or asks for ID copies or bank details.
              </p>
              <ReviewForm kind="JOB" id={j.id} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function AdminEventsJobsPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900">
      <div className="mx-auto max-w-4xl">
        <Link href="/admin" className="text-sm font-semibold text-emerald-700">← Admin</Link>
        <h1 className="mt-3 font-display text-3xl font-bold">Events and jobs to review</h1>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <Body searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
