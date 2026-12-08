"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { stillOn, sriLankaToday, type HomeEvent } from "../data/home-content";
import SportArt from "./sport-art";

const subscribeNever = () => () => {};

/* Update 22: upcoming events with a small picture. Past events hide themselves.
   Update 46: on phones each event is a compact row (date box + name), so
   4 or 5 events fit on one screen. Bigger screens keep the picture cards. */
export default function HomeEvents({ events, light = false }: { events: HomeEvent[]; light?: boolean }) {
  // null on the server, so past events are hidden only in the browser
  const today = useSyncExternalStore(subscribeNever, sriLankaToday, () => null);

  const visible = today ? events.filter((e) => stillOn(e.until, today)) : events;
  if (visible.length === 0) return null;

  return (
    <section className="mt-14" aria-labelledby="events-heading">
      <h2 id="events-heading" className={`font-display text-3xl font-bold ${light ? "text-slate-950" : "text-white"}`}>
        Upcoming events
      </h2>
      <p className={`mt-1 text-sm ${light ? "text-slate-600" : "text-slate-400"}`}>
        Real events from official calendars and news. Tap one to see the source.
      </p>
      <ul className="mt-5 grid gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
        {visible.map((event) => {
          const external = event.href.startsWith("http");
          const inside = (
            <>
              <span className="relative hidden h-28 overflow-hidden sm:block">
                <SportArt kind={event.art} className="absolute inset-0 h-full w-full" />
                <span className="absolute left-3 top-3 flex h-16 w-14 flex-col items-center justify-center rounded-xl bg-orange-500 font-display font-bold text-slate-950 shadow-lg">
                  <span className="text-2xl leading-none">{event.day}</span>
                  <span className="text-xs">{event.month}</span>
                </span>
              </span>
              <span className="flex items-center gap-3 p-3 sm:block sm:p-4">
                <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-orange-500 font-display font-bold text-slate-950 sm:hidden">
                  <span className="text-lg leading-none">{event.day}</span>
                  <span className="text-[10px]">{event.month}</span>
                </span>
                <span className="min-w-0">
                <span className={`block font-bold leading-snug ${light ? "text-slate-950" : "text-white"}`}>{event.name}</span>
                <span className={`mt-1 block text-sm ${light ? "text-slate-600" : "text-slate-400"}`}>
                  {event.place}
                  {external && <span className={light ? "text-green-700" : "text-green-400"}> · source ↗</span>}
                </span>
                </span>
              </span>
            </>
          );
          const cls = light
            ? "block h-full overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-green-600"
            : "block h-full overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 transition hover:border-green-400";
          return (
            <li key={event.name}>
              {external ? (
                <a href={event.href} target="_blank" rel="noopener noreferrer" className={cls}>
                  {inside}
                </a>
              ) : (
                <Link href={event.href} className={cls}>
                  {inside}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
