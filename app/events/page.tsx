import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import ListFilters from "../../components/list-filters";
import { Icon } from "../../components/premium-ui";
import { locationOptions } from "../../data/directory-options";
import { homeEvents, sriLankaToday, stillOn } from "../../data/home-content";
import { eventTypeLabels, getUpcomingEvents } from "../../lib/events-jobs";
import { generalPhotoFor } from "../../lib/general-photos";

/*
 * Update 37: premium events page with a List view and a Calendar view.
 * Shows events added by organisers (database) and the real events in our
 * checked list (data/home-content.ts, each with its source).
 */

export const metadata: Metadata = {
  title: "Sports events calendar Sri Lanka",
  description: "Upcoming races, tournaments, competitions, trials, courses and workshops across Sri Lanka, added by clubs, coaches and organisers.",
  alternates: { canonical: "/events" },
};

type Query = { district?: string; type?: string; q?: string; view?: string; month?: string };
const districts: string[] = locationOptions.flatMap((l) => [...l.districts]).sort();

type Item = {
  key: string;
  title: string;
  href: string;
  external: boolean;
  start: string; // YYYY-MM-DD (Sri Lanka)
  end: string; // YYYY-MM-DD
  kind: string;
  place: string;
  organiser?: string;
  cancelled?: boolean;
  photo: string;
  fromList: boolean;
};

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const artPhoto: Record<string, string> = {
  run: "/images/sport-athletics.jpg",
  cricket: "/images/sport-cricket.jpg",
  rugby: "/images/tile-courts.jpg",
  sail: "/images/tile-pools.jpg",
};

function lkDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
}

/* Start date of a listed event from its day, month and last day. */
function listedStart(day: string, month: string, until: string) {
  const m = MONTHS.indexOf(month.toUpperCase()) + 1;
  let year = Number(until.slice(0, 4));
  const start = `${year}-${String(m).padStart(2, "0")}-${day.padStart(2, "0")}`;
  if (start > until) year -= 1;
  return `${year}-${String(m).padStart(2, "0")}-${day.padStart(2, "0")}`;
}

function niceDate(ymd: string, options: Intl.DateTimeFormatOptions) {
  return new Date(`${ymd}T12:00:00Z`).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
}

function queryString(query: Query, changes: Partial<Query>) {
  const params = new URLSearchParams();
  const merged = { ...query, ...changes };
  for (const [key, value] of Object.entries(merged)) {
    if (value) params.set(key, value);
  }
  const text = params.toString();
  return text ? `/events?${text}` : "/events";
}

async function loadItems(query: Query) {
  const district = districts.includes(query.district ?? "") ? query.district : undefined;
  const type = query.type && eventTypeLabels[query.type] ? query.type : undefined;
  const q = (query.q ?? "").slice(0, 60);
  const events = await getUpcomingEvents({ district, type, q });
  const today = sriLankaToday();

  const items: Item[] = events.map((event) => ({
    key: event.id,
    title: event.title,
    href: `/events/${event.slug}`,
    external: false,
    start: lkDate(event.starts_at),
    end: lkDate(event.ends_at ?? event.starts_at),
    kind: [eventTypeLabels[event.event_type], event.sport].filter(Boolean).join(" · "),
    place: [event.venue_name, event.city, event.district].filter(Boolean).join(", "),
    organiser: event.organiser?.name,
    cancelled: event.status === "CANCELLED",
    photo: generalPhotoFor({ name: event.title, sport_or_service: event.sport, subcategory: null, category: "Sports facility", record_type: "facility" }),
    fromList: false,
  }));

  // Our checked list has no event types, so it is left out when a type is chosen.
  if (!type) {
    for (const event of homeEvents) {
      if (!stillOn(event.until, today)) continue;
      const text = `${event.name} ${event.place}`.toLowerCase();
      if (q && !text.includes(q.toLowerCase())) continue;
      if (district && !text.includes(district.toLowerCase())) continue;
      items.push({
        key: `listed-${event.name}`,
        title: event.name,
        href: event.href,
        external: event.href.startsWith("http"),
        start: listedStart(event.day, event.month, event.until),
        end: event.until,
        kind: "Event",
        place: event.place,
        photo: artPhoto[event.art] ?? "/images/category-events-opportunities.jpg",
        fromList: true,
      });
    }
  }

  items.sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
  return { items, district, type, q, today };
}

function EventCard({ item }: { item: Item }) {
  const inner = (
    <>
      <div className="relative h-36 overflow-hidden bg-[#101B2D]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.photo} alt="" loading="lazy" className="h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0B1422] via-[#0B1422]/30 to-transparent" />
        <span className="absolute left-4 top-4 flex flex-col items-center rounded-2xl bg-white px-3 py-1.5 text-[#101B2D] shadow-lg">
          <span className="text-[10px] font-extrabold uppercase text-[#FF8A36]">{niceDate(item.start, { month: "short" })}</span>
          <span className="font-display text-2xl font-extrabold leading-none">{niceDate(item.start, { day: "numeric" })}</span>
        </span>
        <span className="absolute bottom-2 right-3 text-[10px] font-semibold text-white/70">General photo</span>
        {item.cancelled && (
          <span className="absolute right-3 top-3 rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white">Cancelled</span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-bold uppercase tracking-wide text-[#FF8A36]">{item.kind}</p>
        <h3 className="mt-1.5 font-display text-lg font-bold leading-snug text-[#101B2D] group-hover:text-emerald-800">{item.title}</h3>
        <p className="mt-2 flex items-start gap-1.5 text-sm text-slate-600">
          <Icon name="pin" className="mt-0.5 h-4 w-4 shrink-0 text-[#FF8A36]" />
          {item.place}
        </p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
          <Icon name="calendar" className="h-4 w-4 shrink-0 text-[#FF8A36]" />
          {item.start === item.end
            ? niceDate(item.start, { weekday: "short", day: "numeric", month: "long", year: "numeric" })
            : `${niceDate(item.start, { day: "numeric", month: "short" })} to ${niceDate(item.end, { day: "numeric", month: "short", year: "numeric" })}`}
        </p>
        {item.organiser && <p className="mt-1 text-xs text-slate-500">By {item.organiser}</p>}
        <p className="mt-auto pt-4 text-sm font-bold text-emerald-700">
          {item.external ? "Organiser or source page ↗" : "View details →"}
        </p>
        {item.fromList && <p className="mt-1 text-[11px] text-slate-400">From our checked list. Confirm details with the organiser.</p>}
      </div>
    </>
  );
  const className =
    "group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#FF8A36]/60 hover:shadow-xl";
  return item.external ? (
    <a href={item.href} target="_blank" rel="noopener noreferrer" className={className}>
      {inner}
    </a>
  ) : (
    <Link href={item.href} className={className}>
      {inner}
    </Link>
  );
}

function CalendarView({ items, query, today }: { items: Item[]; query: Query; today: string }) {
  const requested = /^\d{4}-\d{2}$/.test(query.month ?? "") ? (query.month as string) : today.slice(0, 7);
  const [year, month] = requested.split("-").map(Number);
  const first = new Date(Date.UTC(year, month - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const offset = (first.getUTCDay() + 6) % 7; // Monday first
  const prev = new Date(Date.UTC(year, month - 2, 1)).toISOString().slice(0, 7);
  const next = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 7);
  const cells: (string | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => `${requested}-${String(i + 1).padStart(2, "0")}`),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const on = (day: string) => items.filter((item) => item.start <= day && item.end >= day);
  const inMonth = items.filter((item) => item.start.slice(0, 7) <= requested && item.end.slice(0, 7) >= requested);

  return (
    <section className="mt-8" aria-label="Event calendar">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl font-bold text-[#101B2D]">{niceDate(`${requested}-01`, { month: "long", year: "numeric" })}</h2>
        <div className="flex gap-2">
          <Link href={queryString(query, { month: prev })} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#101B2D] hover:border-[#101B2D]">
            ← Previous
          </Link>
          <Link href={queryString(query, { month: today.slice(0, 7) })} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#101B2D] hover:border-[#101B2D]">
            Today
          </Link>
          <Link href={queryString(query, { month: next })} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-[#101B2D] hover:border-[#101B2D]">
            Next →
          </Link>
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-7 bg-[#101B2D] text-center text-xs font-bold uppercase tracking-wide text-slate-300">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d} className="py-3">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((day, index) => {
            const list = day ? on(day) : [];
            return (
              <div
                key={day ?? `empty-${index}`}
                className={`min-h-24 border-b border-r border-slate-100 p-1.5 sm:min-h-28 sm:p-2 ${day ? "" : "bg-slate-50"} ${day === today ? "bg-orange-50" : ""}`}
              >
                {day && (
                  <>
                    <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${day === today ? "bg-[#FF8A36] text-[#101B2D]" : "text-slate-500"}`}>
                      {Number(day.slice(8))}
                    </span>
                    <ul className="mt-1 space-y-1">
                      {list.slice(0, 3).map((item) => (
                        <li key={item.key}>
                          {item.external ? (
                            <a href={item.href} target="_blank" rel="noopener noreferrer" className="block truncate rounded-md bg-[#101B2D] px-1.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1A2840]" title={item.title}>
                              {item.title}
                            </a>
                          ) : (
                            <Link href={item.href} className="block truncate rounded-md bg-[#101B2D] px-1.5 py-1 text-[11px] font-semibold text-white hover:bg-[#1A2840]" title={item.title}>
                              {item.title}
                            </Link>
                          )}
                        </li>
                      ))}
                      {list.length > 3 && <li className="text-[11px] font-bold text-slate-500">+{list.length - 3} more</li>}
                    </ul>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <h3 className="mt-10 font-display text-xl font-bold text-[#101B2D]">
        Events in {niceDate(`${requested}-01`, { month: "long" })} ({inMonth.length})
      </h3>
      {inMonth.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600">No events listed for this month yet.</p>
      ) : (
        <ul className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {inMonth.map((item) => (
            <li key={item.key}>
              <EventCard item={item} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function EventsBody({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const { items, district, type, q, today } = await loadItems(query);
  const view = query.view === "calendar" ? "calendar" : "list";
  // Update 67: chips for the filters that are on (each one removes itself)
  const chips = [
    q && { label: `"${q}"`, href: queryString(query, { q: "" }) },
    district && { label: district, href: queryString(query, { district: "" }) },
    type && { label: eventTypeLabels[type], href: queryString(query, { type: "" }) },
  ].filter((c): c is { label: string; href: string } => Boolean(c));

  return (
    <ListFilters
      action="/events"
      q={q ?? ""}
      placeholder="Marathon, cricket, Kandy…"
      hidden={{ view: view === "calendar" ? "calendar" : "" }}
      selects={[
        { name: "district", label: "District", value: district ?? "", allLabel: "All districts", options: districts.map((d) => ({ value: d, label: d })) },
        { name: "type", label: "Type", value: type ?? "", allLabel: "All types", options: Object.entries(eventTypeLabels).map(([value, label]) => ({ value, label })) },
      ]}
      chips={chips}
      clearHref={view === "calendar" ? "/events?view=calendar" : "/events"}
      resultText={`${items.length} upcoming ${items.length === 1 ? "event" : "events"}`}
    >
      <div className="mt-3 flex justify-end">
        <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1" role="group" aria-label="View">
          <Link
            href={queryString(query, { view: "", month: "" })}
            aria-current={view === "list" ? "page" : undefined}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold ${view === "list" ? "bg-[#101B2D] text-white" : "text-slate-600 hover:text-[#101B2D]"}`}
          >
            <Icon name="grid" className="h-4 w-4" /> List
          </Link>
          <Link
            href={queryString(query, { view: "calendar" })}
            aria-current={view === "calendar" ? "page" : undefined}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold ${view === "calendar" ? "bg-[#101B2D] text-white" : "text-slate-600 hover:text-[#101B2D]"}`}
          >
            <Icon name="calendar" className="h-4 w-4" /> Calendar
          </Link>
        </div>
      </div>

      {view === "calendar" ? (
        <CalendarView items={items} query={query} today={today} />
      ) : items.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-display text-lg font-bold text-[#101B2D]">No upcoming events found.</p>
          <p className="mt-2 text-sm text-slate-600">
            Organising a race, tournament or course?{" "}
            <Link href="/account" className="font-bold text-emerald-700 underline">Add it from your profile</Link>.
          </p>
        </div>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 sm:gap-5 2xl:grid-cols-3">
          {items.map((item) => (
            <li key={item.key}>
              <EventCard item={item} />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#101B2D] p-7 text-white">
        <div>
          <p className="font-display text-xl font-bold">Organising a race, tournament or course?</p>
          <p className="mt-1 text-sm text-slate-300">Add it free from your profile. It appears here and in the calendar after a quick check.</p>
        </div>
        <Link href="/account" className="rounded-xl bg-[#FF8A36] px-5 py-3 text-sm font-bold text-[#101B2D] hover:bg-[#ff9d57]">
          Add your event
        </Link>
      </div>
    </ListFilters>
  );
}

export default function EventsPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <main className="flex-1 bg-[#F5F7FA] text-slate-950">
      <section className="relative isolate overflow-hidden bg-[#101B2D] text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/home-marathon.jpg" alt="" className="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover opacity-40 lg:w-[60%]" />
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[#101B2D] via-[#101B2D]/90 to-[#101B2D]/30" />
        <div className="mx-auto max-w-7xl px-5 py-5 sm:px-8 sm:py-20">
          <p className="hidden items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-slate-300 sm:flex">
            <span className="h-px w-10 bg-[#FF8A36]" aria-hidden="true" />
            On the sports calendar
          </p>
          <h1 className="max-w-3xl font-display text-3xl font-extrabold tracking-tight sm:mt-4 sm:text-6xl">
            Find your next <span className="text-[#FF8A36]">starting line.</span>
          </h1>
          <p className="mt-5 hidden max-w-2xl text-lg leading-8 text-slate-300 sm:block">
            Races, tournaments, trials, courses and workshops across Sri Lanka. Discover what is
            coming up and confirm details directly with the organiser.
          </p>
          <div className="mt-7 hidden flex-wrap gap-2 sm:flex">
            {Object.entries(eventTypeLabels).slice(0, 5).map(([value, label]) => (
              <Link key={value} href={`/events?type=${value}`} className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200 backdrop-blur hover:border-[#4ade80] hover:text-white">
                {label}
              </Link>
            ))}
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-8 sm:py-14">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-slate-200/60" aria-label="Loading" />}>
          <EventsBody searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
