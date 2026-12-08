import Link from "next/link";
import { eventTypeLabels, getListingEventsAndJobs, jobTypeLabels, sriLankaDate } from "../lib/events-jobs";

/* Update 28: events and jobs of one profile. Shows nothing when empty. */
export default async function ProfileEventsJobs({ listingId }: { listingId: string | null }) {
  const { events, jobs } = await getListingEventsAndJobs(listingId);
  if (events.length === 0 && jobs.length === 0) return null;
  return (
    <section id="events" className="scroll-mt-28 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6" aria-labelledby="events-heading">
      <h2 id="events-heading" className="text-lg font-extrabold text-slate-900">Events and jobs</h2>
      {events.length > 0 && (
        <ul className="mt-4 space-y-2">
          {events.map((e) => (
            <li key={e.id}>
              <Link href={`/events/${e.slug}`} className="block rounded-2xl border border-slate-200 p-3 hover:border-emerald-400">
                <span className="block font-bold text-slate-900">
                  {e.title}
                  {e.status === "CANCELLED" && <span className="ml-2 text-xs font-bold text-red-700">Cancelled</span>}
                </span>
                <span className="text-sm text-slate-600">
                  {eventTypeLabels[e.event_type]} · {sriLankaDate(e.starts_at)} · {e.venue_name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {jobs.length > 0 && (
        <>
          <h3 className="mt-5 text-sm font-bold text-slate-800">Open jobs</h3>
          <ul className="mt-2 space-y-2">
            {jobs.map((j) => (
              <li key={j.id}>
                <Link href={`/jobs/${j.slug}`} className="block rounded-2xl border border-slate-200 p-3 hover:border-emerald-400">
                  <span className="block font-bold text-slate-900">{j.title}</span>
                  <span className="text-sm text-slate-600">{jobTypeLabels[j.job_type]} · closes {j.closes_on}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export async function countEventsAndJobs(listingId: string | null) {
  const { events, jobs } = await getListingEventsAndJobs(listingId);
  return events.length + jobs.length;
}
