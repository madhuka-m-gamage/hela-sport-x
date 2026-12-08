"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

/*
 * Update 50: swipeable feature slider for phones.
 * Swipe with a finger, or it moves by itself every 5 seconds.
 * It stops moving while touched and for people who prefer less motion.
 * Every slide links to a real page; no invented numbers or offers.
 */

export type FeatureSlide = {
  tag: string;
  title: string;
  text: string;
  cta: string;
  href: string;
  photo: string | null;
};

export default function HomeFeatureSlider({ slides }: { slides: FeatureSlide[] }) {
  const rowRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  // Which slide is showing (works for swipes and for auto moves).
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const onScroll = () => {
      const width = row.clientWidth || 1;
      setActive(Math.max(0, Math.min(count - 1, Math.round(row.scrollLeft / width))));
    };
    row.addEventListener("scroll", onScroll, { passive: true });
    return () => row.removeEventListener("scroll", onScroll);
  }, [count]);

  // Move by itself every 5 seconds.
  useEffect(() => {
    if (paused || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      const row = rowRef.current;
      if (!row || document.hidden) return;
      const next = (Math.round(row.scrollLeft / (row.clientWidth || 1)) + 1) % count;
      row.scrollTo({ left: next * row.clientWidth, behavior: "smooth" });
    }, 5000);
    return () => clearInterval(timer);
  }, [paused, count]);

  if (count === 0) return null;

  const goTo = (index: number) => {
    const row = rowRef.current;
    if (row) row.scrollTo({ left: index * row.clientWidth, behavior: "smooth" });
  };

  return (
    <section aria-roledescription="carousel" aria-label="Featured on HELASPORTX" className="relative">
      <ul
        ref={rowRef}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-3xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setTimeout(() => setPaused(false), 4000)}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {slides.map((slide, index) => (
          <li
            key={slide.href}
            className="relative w-full shrink-0 snap-start"
            aria-roledescription="slide"
            aria-label={`${index + 1} of ${count}`}
          >
            <Link href={slide.href} className="relative flex aspect-[16/11] flex-col justify-end overflow-hidden bg-[#15243A] p-5 text-white">
              {slide.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={slide.photo}
                  alt=""
                  loading={index === 0 ? "eager" : "lazy"}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0B1422] via-[#0B1422]/55 to-transparent" />
              <span className="relative">
                <span className="inline-flex rounded-full bg-[#FF8A36] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#101B2D]">
                  {slide.tag}
                </span>
                <span className="mt-2 block font-display text-2xl font-extrabold leading-tight drop-shadow">{slide.title}</span>
                <span className="mt-1 block text-sm leading-5 text-slate-200">{slide.text}</span>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#101B2D]">
                  {slide.cta} <span aria-hidden="true">→</span>
                </span>
              </span>
              <span className="absolute right-3 top-3 rounded-full bg-[#0B1422]/50 px-2 py-0.5 text-[9px] text-white/70 backdrop-blur">
                AI-generated illustration
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {count > 1 && (
        <div className="mt-3 flex justify-center gap-1.5">
          {slides.map((slide, index) => (
            <button
              key={slide.href}
              type="button"
              onClick={() => goTo(index)}
              aria-label={`Show slide ${index + 1}`}
              aria-current={index === active ? "true" : undefined}
              className={`h-2 rounded-full transition-all ${index === active ? "w-6 bg-[#FF8A36]" : "w-2 bg-slate-300"}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
