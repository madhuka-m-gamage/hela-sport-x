import Link from "next/link";
import { eventTypeLabels, getUpcomingEvents, sriLankaDate } from "../lib/events-jobs";

/* Update 28: the next events from the calendar on the home page. */
export default async function HomeUpcoming() {
  const events = (await getUpcomingEvents({ limit: 4 })).filter((e) => e.status === "APPROVED");
  if (events.length === 0) return null;
  return (
    <section className="mt-14" aria-labelledby="upcoming-heading">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="upcoming-heading" className="font-display text-3xl font-bold text-slate-950">Coming up</h2>
        <Link href="/events" className="font-bold text-emerald-700 hover:text-emerald-800">Events calendar →</Link>
      </div>
      <ul className="mt-5 grid gap-3 sm:grid-cols-2">
        {events.map((e) => (
          <li key={e.id}>
            <Link href={`/events/${e.slug}`} className="block h-full rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-emerald-400">
              <span className="text-xs font-bold uppercase tracking-wide text-emerald-700">{sriLankaDate(e.starts_at, false)}</span>
              <span className="mt-1 block font-bold text-slate-900">{e.title}</span>
              <span className="mt-0.5 block text-sm text-slate-600">
                {eventTypeLabels[e.event_type]} · {e.venue_name}, {e.district}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
