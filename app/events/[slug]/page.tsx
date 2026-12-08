import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { eventTypeLabels, getEventBySlug, sriLankaDate } from "../../../lib/events-jobs";
import { siteInfo } from "../../../lib/site-info";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) return { title: "Event not found" };
  return {
    title: `${event.title}, ${event.district}`,
    description: `${eventTypeLabels[event.event_type]} on ${sriLankaDate(event.starts_at, false)} at ${event.venue_name}, ${event.district}.`,
    alternates: { canonical: `/events/${slug}` },
  };
}

function googleCalendarLink(title: string, startIso: string, endIso: string | null, place: string) {
  const fmt = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = endIso ?? new Date(new Date(startIso).getTime() + 2 * 3600 * 1000).toISOString();
  const params = new URLSearchParams({ action: "TEMPLATE", text: title, dates: `${fmt(startIso)}/${fmt(end)}`, location: place });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

async function EventBody({ params }: Props) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  const place = [event.venue_name, event.city, event.district, "Sri Lanka"].filter(Boolean).join(", ");
  const structured = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: event.title,
    startDate: event.starts_at,
    ...(event.ends_at && { endDate: event.ends_at }),
    eventStatus: event.status === "CANCELLED" ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: event.venue_name,
      address: {
        "@type": "PostalAddress",
        ...(event.city && { addressLocality: event.city }),
        addressRegion: event.district,
        addressCountry: "LK",
      },
    },
    ...(event.description && { description: event.description.slice(0, 500) }),
    ...(event.organiser && { organizer: { "@type": "Organization", name: event.organiser.name, url: `${siteInfo.url}/directory/${event.organiser.slug}` } }),
    url: `${siteInfo.url}/events/${event.slug}`,
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
      <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
        {[eventTypeLabels[event.event_type], event.sport].filter(Boolean).join(" · ")}
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">{event.title}</h1>
      {event.status === "CANCELLED" && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 font-bold text-red-800">This event was cancelled by the organiser.</p>
      )}

      <dl className="mt-6 grid gap-3 rounded-3xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <div>
          <dt className="text-xs font-bold uppercase text-slate-500">When</dt>
          <dd className="mt-1 font-semibold">
            {sriLankaDate(event.starts_at)}
            {event.ends_at && <> to {sriLankaDate(event.ends_at)}</>}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-bold uppercase text-slate-500">Where</dt>
          <dd className="mt-1 font-semibold">{place}</dd>
        </div>
        {event.price_text && (
          <div>
            <dt className="text-xs font-bold uppercase text-slate-500">Price</dt>
            <dd className="mt-1 font-semibold">{event.price_text}</dd>
          </div>
        )}
        {event.organiser && (
          <div>
            <dt className="text-xs font-bold uppercase text-slate-500">Organiser</dt>
            <dd className="mt-1 font-semibold">
              <Link href={`/directory/${event.organiser.slug}`} className="text-emerald-800 underline">{event.organiser.name}</Link>
            </dd>
          </div>
        )}
      </dl>

      {event.description && <p className="mt-6 whitespace-pre-line text-base leading-7 text-slate-700">{event.description}</p>}

      {event.for_kids && (
        <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Children can take part. Parents: check the organiser and stay with your child where possible.
        </p>
      )}

      {event.status !== "CANCELLED" && (
        <div className="mt-6 flex flex-wrap gap-3">
          {event.registration_url && (
            <a href={event.registration_url} target="_blank" rel="noopener noreferrer nofollow" className="rounded-2xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800">
              Register (organiser&apos;s website)
            </a>
          )}
          <a href={googleCalendarLink(event.title, event.starts_at, event.ends_at, place)} target="_blank" rel="noopener noreferrer" className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:border-emerald-600">
            Add to Google Calendar
          </a>
          <a href={`/events/${event.slug}/calendar.ics`} className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:border-emerald-600">
            Add to phone calendar
          </a>
          <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`} target="_blank" rel="noopener noreferrer" className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:border-emerald-600">
            Directions
          </a>
        </div>
      )}

      <p className="mt-8 text-xs leading-5 text-slate-500">
        Added by the organiser and checked by HELASPORTX. Dates and prices can
        change: please confirm with the organiser. Something wrong?{" "}
        {event.organiser && (
          <Link href={`/report/listing/${event.organiser.slug}`} className="underline">Report it</Link>
        )}
      </p>
    </article>
  );
}

export default function EventPage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-10 text-slate-900 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <Link href="/events" className="text-sm font-semibold text-emerald-700">← All events</Link>
        <div className="mt-4">
          <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading" />}>
            <EventBody {...props} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
