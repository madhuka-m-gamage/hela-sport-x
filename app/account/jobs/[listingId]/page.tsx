import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireMyListing } from "../../../../components/owner-guard";
import { locationOptions } from "../../../../data/directory-options";
import { employmentLabels, getManagerEventsAndJobs, jobTypeLabels } from "../../../../lib/events-jobs";
import { closeJob, saveJob } from "../../../events-jobs/actions";

export const metadata: Metadata = { title: "Jobs", robots: { index: false, follow: false } };

type Props = { params: Promise<{ listingId: string }>; searchParams: Promise<{ done?: string; error?: string }> };
const statusLabel: Record<string, string> = {
  PENDING: "Waiting for review",
  APPROVED: "On the Jobs page",
  REJECTED: "Not approved",
  CLOSED: "Closed",
  REMOVED: "Removed",
};
const input = "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-normal";
const label = "block text-sm font-bold text-slate-800";

function maxClose() {
  const d = new Date();
  d.setDate(d.getDate() + 60);
  return d.toISOString().slice(0, 10);
}

async function Body({ params, searchParams }: Props) {
  const [{ listingId }, query] = await Promise.all([params, searchParams]);
  const listing = await requireMyListing(listingId);
  const { jobs } = await getManagerEventsAndJobs(listingId);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <h1 className="mt-3 font-display text-3xl font-bold">Jobs: {listing.name}</h1>
      <p className="mt-2 text-sm text-slate-600">
        Coaching jobs, internships, scholarships or trials. Our team checks each
        one, then it appears on the <Link href="/jobs" className="font-bold text-emerald-700 underline">Jobs page</Link> and on your profile.
        People apply directly to you.
      </p>
      {query.done && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{query.done}</p>}
      {query.error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.error}</p>}

      <form action={saveJob} className="mt-6 grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <input type="hidden" name="listing_id" value={listingId} />
        <label className={`${label} sm:col-span-2`}>Job title<input name="title" required minLength={3} maxLength={120} className={input} placeholder="Part-time swimming coach" /></label>
        <label className={label}>
          Type
          <select name="job_type" className={input} defaultValue="COACH">
            {Object.entries(jobTypeLabels).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </label>
        <label className={label}>
          Hours
          <select name="employment" className={input} defaultValue="PART_TIME">
            {Object.entries(employmentLabels).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </label>
        <label className={label}>
          District
          <select name="district" required className={input} defaultValue="">
            <option value="" disabled>Choose</option>
            {locationOptions.flatMap((l) => l.districts).sort().map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className={label}>Town (optional)<input name="city" maxLength={80} className={input} /></label>
        <label className={`${label} sm:col-span-2`}>About the role (at least 30 letters)<textarea name="description" required minLength={30} rows={4} maxLength={3000} className={input} /></label>
        <label className={`${label} sm:col-span-2`}>What you are looking for (optional)<textarea name="requirements" rows={3} maxLength={1500} className={input} placeholder="Qualifications, experience, languages" /></label>
        <label className={label}>Pay (optional, recommended)<input name="pay_text" maxLength={120} className={input} placeholder="LKR 40,000 a month" /></label>
        <label className={label}>Closing date<input type="date" name="closes_on" required min={today} max={maxClose()} className={input} /></label>
        <fieldset className="grid gap-3 rounded-2xl bg-slate-50 p-4 sm:col-span-2 sm:grid-cols-3">
          <legend className="text-sm font-bold text-slate-800">How to apply (at least one)</legend>
          <label className={label}>Link<input type="url" name="apply_url" className={input} placeholder="https://" /></label>
          <label className={label}>Email<input type="email" name="apply_email" className={input} /></label>
          <label className={label}>WhatsApp<input type="tel" name="apply_whatsapp" className={input} placeholder="077 123 4567" /></label>
        </fieldset>
        <label className="flex items-center gap-2 text-sm text-slate-800 sm:col-span-2">
          <input type="checkbox" name="works_with_children" value="true" className="accent-emerald-700" />
          This role works with children (we show a safety note)
        </label>
        <label className="flex items-start gap-2 text-sm text-slate-800 sm:col-span-2">
          <input type="checkbox" name="no_fee" value="true" required className="mt-1 accent-emerald-700" />
          I confirm applicants never pay anything to apply, register, train or start.
        </label>
        <button className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-extrabold text-white hover:bg-emerald-900 sm:col-span-2 sm:justify-self-start">
          Send for review
        </button>
      </form>

      <h2 className="mt-10 text-xl font-extrabold">Your jobs ({jobs.length})</h2>
      {jobs.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">No jobs yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {jobs.map((j) => (
            <li key={j.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="font-bold">{j.title}</p>
              <p className="text-sm text-slate-600">{jobTypeLabels[j.job_type]} · {j.district} · closes {j.closes_on}</p>
              <p className="mt-1 text-sm">
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold">
                  {j.status === "APPROVED" && j.closes_on < today ? "Closed (date passed)" : statusLabel[j.status] ?? j.status}
                </span>
                {j.review_message && <span className="ml-2 text-slate-700">Message from our team: {j.review_message}</span>}
              </p>
              <div className="mt-2 flex gap-3 text-sm">
                {j.status === "APPROVED" && j.closes_on >= today && <Link href={`/jobs/${j.slug}`} className="font-bold text-emerald-700 underline">View</Link>}
                {(j.status === "APPROVED" || j.status === "PENDING") && (
                  <form action={closeJob}>
                    <input type="hidden" name="id" value={j.id} />
                    <input type="hidden" name="listing_id" value={listingId} />
                    <button className="font-semibold text-slate-500 underline hover:text-red-700">Close job</button>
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

export default function OwnerJobsPage(props: Props) {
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
