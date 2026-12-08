"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { stillOn, sriLankaToday, type HomeSlide } from "../data/home-content";
import SportArt from "./sport-art";

const tones = {
  orange: "bg-orange-500",
  green: "bg-green-400",
  yellow: "bg-yellow-400",
} as const;

/** A slide plus the web address of its photo (null = use the drawing). */
export type SlideWithPhoto = HomeSlide & { photoUrl: string | null };

const subscribeNever = () => () => {};

/* Sliding story banner: changes every 6 seconds, pauses on hover.
 * Update 22: pictures on every slide, and past events hide themselves. */
export default function HomeSlider({ slides: allSlides }: { slides: SlideWithPhoto[] }) {
  const [rawIndex, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  // null on the server, so past events are hidden only in the browser
  const today = useSyncExternalStore(subscribeNever, sriLankaToday, () => null);

  const slides = today ? allSlides.filter((s) => stillOn(s.until, today)) : allSlides;
  const count = slides.length;
  const index = count ? rawIndex % count : 0;

  useEffect(() => {
    if (paused || count < 2) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % count), 6000);
    return () => clearInterval(timer);
  }, [paused, count]);

  if (count === 0) return null;
  const slide = slides[index];
  const tag = tones[slide.tone];
  const external = slide.href.startsWith("http");

  return (
    <section
      aria-roledescription="carousel"
      aria-label="News and events"
      className="relative overflow-hidden rounded-3xl border border-slate-800 bg-slate-900"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex min-h-72 flex-wrap" aria-live="polite">
        <div className="flex flex-[1_1_420px] flex-col justify-center gap-4 px-6 pb-20 pt-8 sm:px-10">
          <span
            className={`self-start rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-950 ${tag}`}
          >
            {slide.tag}
          </span>
          <h2 className="font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
            {slide.title}
          </h2>
          <p className="max-w-xl text-lg leading-7 text-slate-300">{slide.text}</p>
          {external ? (
            <a
              href={slide.href}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 self-start rounded-2xl bg-orange-500 px-6 py-3.5 font-bold text-slate-950 transition hover:bg-orange-400"
            >
              {slide.cta} ↗
            </a>
          ) : (
            <Link
              href={slide.href}
              className="mt-1 self-start rounded-2xl bg-orange-500 px-6 py-3.5 font-bold text-slate-950 transition hover:bg-orange-400"
            >
              {slide.cta}
            </Link>
          )}
        </div>
        <div
          className="relative order-first h-44 w-full overflow-hidden sm:order-none sm:h-auto sm:min-h-72 sm:w-auto sm:flex-[1_1_320px]"
          aria-hidden="true"
        >
          {slide.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={slide.photoUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          ) : (
            <SportArt kind={slide.art} className="absolute inset-0 h-full w-full" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent sm:bg-gradient-to-r sm:from-slate-900 sm:via-transparent" />
        </div>
      </div>

      {count > 1 && (
        <div className="absolute bottom-5 left-6 flex items-center gap-2 sm:left-10">
          <button
            type="button"
            onClick={() => setIndex((index + count - 1) % count)}
            aria-label="Previous slide"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-lg text-white hover:border-green-400"
          >
            ‹
          </button>
          {slides.map((item, i) => (
            <button
              key={item.title}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`Slide ${i + 1}: ${item.title}`}
              aria-current={i === index}
              className={`h-2.5 rounded-full transition-all ${
                i === index ? "w-7 bg-green-400" : "w-2.5 bg-slate-600 hover:bg-slate-400"
              }`}
            />
          ))}
          <button
            type="button"
            onClick={() => setIndex((index + 1) % count)}
            aria-label="Next slide"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-950 text-lg text-white hover:border-green-400"
          >
            ›
          </button>
        </div>
      )}
    </section>
  );
}
