"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";

export type ViewerStory = { id: string; body: string; photo: string | null; created_at: string };

function timeAgo(iso: string) {
  const minutes = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/*
 * Update 27: a round button (logo or highlight) that opens stories full
 * screen, like Instagram. Tap left / right or use the arrows to move.
 */
export default function StoryViewer({
  stories,
  name,
  label,
  children,
  ring = true,
}: {
  stories: ViewerStory[];
  name: string;
  label: string;
  children: ReactNode;
  ring?: boolean;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const close = useCallback(() => setIndex(null), []);
  const next = useCallback(() => setIndex((i) => (i === null ? null : i + 1 < stories.length ? i + 1 : null)), [stories.length]);
  const previous = useCallback(() => setIndex((i) => (i === null ? null : Math.max(0, i - 1))), []);

  useEffect(() => {
    if (index === null) return;
    const timer = window.setTimeout(next, 6000);
    return () => window.clearTimeout(timer);
  }, [index, next]);

  if (stories.length === 0) return <>{children}</>;
  const story = index === null ? null : stories[index];

  return (
    <>
      <button
        type="button"
        onClick={() => setIndex(0)}
        aria-label={label}
        className={`rounded-full ${ring ? "p-[3px] bg-gradient-to-tr from-emerald-500 via-lime-400 to-orange-400" : ""}`}
      >
        {children}
      </button>

      {story && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Stories from ${name}`}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-3"
          onKeyDown={(event) => {
            if (event.key === "Escape") close();
            if (event.key === "ArrowRight") next();
            if (event.key === "ArrowLeft") previous();
          }}
        >
          <div className="relative flex h-full max-h-[820px] w-full max-w-md flex-col overflow-hidden rounded-3xl bg-slate-900 text-white">
            <div className="flex gap-1 p-3">
              {stories.map((s, i) => (
                <span key={s.id} className={`h-1 flex-1 rounded-full ${i <= (index ?? 0) ? "bg-white" : "bg-white/30"}`} />
              ))}
            </div>
            <div className="flex items-center justify-between px-4 pb-2 text-sm">
              <span className="font-bold">{name}</span>
              <span className="text-white/70">{timeAgo(story.created_at)}</span>
            </div>
            <div className="relative flex flex-1 items-center justify-center">
              {story.photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={story.photo} alt="" className="max-h-full w-full object-contain" />
              ) : (
                <p className="px-8 text-center font-display text-2xl font-bold leading-snug">{story.body}</p>
              )}
              <button type="button" aria-label="Previous story" onClick={previous} className="absolute inset-y-0 left-0 w-1/3" />
              <button type="button" aria-label="Next story" onClick={next} className="absolute inset-y-0 right-0 w-1/3" />
            </div>
            {story.photo && <p className="px-5 py-4 text-base leading-6">{story.body}</p>}
            <button
              type="button"
              onClick={close}
              autoFocus
              className="absolute right-3 top-8 flex h-11 w-11 items-center justify-center rounded-full bg-black/40 text-2xl"
              aria-label="Close stories"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </>
  );
}
