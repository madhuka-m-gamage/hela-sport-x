"use client";

import { useEffect, useState } from "react";

/*
 * Update 54b: gentle break reminder for every game.
 * After 30 minutes of playing without a 10-minute pause, a friendly coach
 * message appears once. It never blocks the game. Saved on this device only.
 */

const KEY = "helasportx-play-session-v1";
const REMIND_AFTER = 30 * 60 * 1000;
const PAUSE_RESETS = 10 * 60 * 1000;

type Session = { start: number; last: number; shown: boolean };

function readSession(now: number): Session {
  try {
    const d = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Session | null;
    if (d && typeof d.start === "number" && typeof d.last === "number" && now - d.last < PAUSE_RESETS) return { start: d.start, last: d.last, shown: Boolean(d.shown) };
  } catch {
    /* storage blocked */
  }
  return { start: now, last: now, shown: false };
}

function writeSession(s: Session) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage blocked */
  }
}

export default function PlayBreak() {
  const [show, setShow] = useState(false);
  const [minutes, setMinutes] = useState(30);

  useEffect(() => {
    const check = () => {
      const now = Date.now();
      const s = readSession(now);
      const next = { ...s, last: now };
      if (!s.shown && now - s.start >= REMIND_AFTER) {
        next.shown = true;
        setMinutes(Math.round((now - s.start) / 60000));
        setShow(true);
      }
      writeSession(next);
    };
    const first = setTimeout(check, 0);
    const id = setInterval(check, 60 * 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  if (!show) return null;
  return (
    <div role="status" className="mb-3 flex flex-wrap items-center gap-3 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 ring-1 ring-emerald-200">
      <span className="text-2xl" aria-hidden="true">🧑‍🏫</span>
      <p className="min-w-0 flex-1">
        <b>Great session! {minutes} minutes of play.</b> Real athletes rest too: drink some water, stretch, look away from the screen and come back later.
      </p>
      <button type="button" onClick={() => setShow(false)} className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">
        OK, thanks
      </button>
    </div>
  );
}
