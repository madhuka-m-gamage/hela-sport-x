"use client";

import { useEffect, useState } from "react";

/*
 * Update 55: "How to play" for every game.
 * Opens by itself the first time a game is opened on this device,
 * then only when the player taps the ❓ button.
 */

export type HowTo = { id: string; title: string; steps: { icon: string; text: string }[]; tip?: string };

const KEY = "helasportx-howto-seen-v1";

function seenList(): string[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function markSeen(id: string) {
  try {
    const list = seenList();
    if (!list.includes(id)) window.localStorage.setItem(KEY, JSON.stringify([...list, id].slice(-50)));
  } catch {
    /* storage blocked */
  }
}

export default function HowToPlay({ howto, openTick = 0, hideButton = false }: { howto: HowTo; openTick?: number; hideButton?: boolean }) {
  const [open, setOpen] = useState(false);

  // Update 65: opened from the game ⋯ menu
  useEffect(() => {
    if (!openTick) return;
    const t = setTimeout(() => setOpen(true), 0);
    return () => clearTimeout(t);
  }, [openTick]);

  useEffect(() => {
    const t = setTimeout(() => {
      if (!seenList().includes(howto.id)) setOpen(true);
    }, 0);
    return () => clearTimeout(t);
  }, [howto.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") {
        e.preventDefault();
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() {
    markSeen(howto.id);
    setOpen(false);
  }

  return (
    <>
      {!hideButton && <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full bg-[#101B2D]/90 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/20"
        aria-haspopup="dialog"
      >
        ❓ How to play
      </button>}
      {open && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={`How to play ${howto.title}`} onClick={close}>
          <div className="max-h-full w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 text-[#101B2D] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">How to play</p>
            <p className="mt-1 font-display text-2xl font-extrabold">{howto.title}</p>
            <ol className="mt-4 space-y-3">
              {howto.steps.map((s, i) => (
                <li key={i} className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F5F7FA] text-2xl" aria-hidden="true">{s.icon}</span>
                  <span className="pt-1 text-sm leading-6">
                    <b className="mr-1 text-[#FF8A36]">{i + 1}.</b>
                    {s.text}
                  </span>
                </li>
              ))}
            </ol>
            {howto.tip && <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">💡 {howto.tip}</p>}
            <button type="button" onClick={close} autoFocus className="mt-5 w-full rounded-2xl bg-[#FF8A36] py-3.5 font-display text-lg font-extrabold text-[#101B2D] active:scale-95">
              Got it, let&apos;s play!
            </button>
          </div>
        </div>
      )}
    </>
  );
}
