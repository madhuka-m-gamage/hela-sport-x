"use client";

import { useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import PlayBreak from "./play-break";
import HowToPlay, { type HowTo } from "./how-to-play";
import ReportProblem from "./report-problem";

/*
 * Update 53: landscape game view for every game.
 * - Phone turned sideways: only the game shows (CSS in globals.css, .game-frame).
 * - "Full screen" button where the browser allows it (Android, desktop).
 *   iPhone Safari does not allow it for websites; turning the phone still
 *   gives the big view. We never depend on locking the orientation.
 * - Upright phone: a small hint to turn the phone.
 * Put class "game-stage" on the main picture of the game inside the frame.
 *
 * Update 65, the same for all games:
 * - playing: the page does not scroll, and the toolbar turns into a Stop button.
 * - onStop: "⏸ Stop" sends the athlete back to the start. Nothing is counted.
 *   It also happens by itself when the player switches apps or locks the phone.
 * - Tap guard: while no go is running, a finger that only scrolls the page
 *   over the game no longer starts it. A real tap (touch and lift without
 *   moving) still starts it as before. Mouse and keyboard are not changed.
 * - "How to play", "Report a problem" and "Full screen" are in one ⋯ menu.
 */

/*
 * Update 64: while a tap game is running, the page must not scroll, so fast
 * taps stay on the buttons. Restores everything when the run ends.
 */
export function useLockScroll(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const html = document.documentElement;
    const body = document.body;
    const before = { html: html.style.overflow, body: body.style.overflow, over: body.style.overscrollBehavior };
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    const stop = (e: TouchEvent) => {
      // the problem box and other pop-ups may still scroll
      if ((e.target as Element | null)?.closest?.("[role='dialog']")) return;
      e.preventDefault();
    };
    document.addEventListener("touchmove", stop, { passive: false });
    return () => {
      html.style.overflow = before.html;
      body.style.overflow = before.body;
      body.style.overscrollBehavior = before.over;
      document.removeEventListener("touchmove", stop);
    };
  }, [active]);
}

const GUARDED = ".game-stage, .game-tap, .game-pad";
const MOVE_PX = 12; // more than this = the finger was scrolling
const TAP_MS = 900;

export default function GameFrame({
  children,
  label = "Game",
  howto,
  playing = false,
  onStop = null,
  tapGuard = true,
}: {
  children: ReactNode;
  label?: string;
  howto?: HowTo;
  /** A go is running: lock the page and show Stop (if onStop is given). */
  playing?: boolean;
  /** Back to the start without counting anything. */
  onStop?: (() => void) | null;
  /** Turn off for drag games (darts) and board games. */
  tapGuard?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [canFull, setCanFull] = useState(false);
  const [isFull, setIsFull] = useState(false);
  const [menu, setMenu] = useState(false);
  const [howTick, setHowTick] = useState(0);
  const [reportTick, setReportTick] = useState(0);
  const [stoppedNote, setStoppedNote] = useState(false);

  /*
   * Update 66b: when a go starts, make sure the Stop button is not hidden
   * under the sticky top bar (the page cannot scroll during a go). If it
   * still would be, a floating Stop button is shown just under the top bar.
   * Runs before the scroll lock below.
   */
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [floatTop, setFloatTop] = useState<number | null>(null);
  const hasStop = Boolean(onStop);
  useEffect(() => {
    if (!playing || !hasStop) {
      const t = setTimeout(() => setFloatTop(null), 0);
      return () => clearTimeout(t);
    }
    const frame = ref.current;
    const bar = toolbarRef.current;
    if (!frame || !bar || getComputedStyle(frame).position === "fixed") return; // sideways view: no top bar
    let headerBottom = 0;
    document.querySelectorAll("header").forEach((h) => {
      const pos = getComputedStyle(h).position;
      if (pos === "sticky" || pos === "fixed") headerBottom = Math.max(headerBottom, h.getBoundingClientRect().bottom);
    });
    const top = bar.getBoundingClientRect().top;
    if (top < headerBottom + 4) window.scrollBy(0, top - headerBottom - 8);
    const id = requestAnimationFrame(() => {
      const after = bar.getBoundingClientRect().top;
      setFloatTop(after < headerBottom + 4 ? headerBottom + 8 : null);
    });
    return () => cancelAnimationFrame(id);
  }, [playing, hasStop]);

  useLockScroll(playing);

  const playingRef = useRef(playing);
  const stopRef = useRef(onStop);
  useEffect(() => {
    playingRef.current = playing;
    stopRef.current = onStop;
  });

  useEffect(() => {
    const t = setTimeout(() => setCanFull(Boolean(document.fullscreenEnabled && ref.current?.requestFullscreen)), 0);
    const onChange = () => setIsFull(document.fullscreenElement === ref.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      clearTimeout(t);
      document.removeEventListener("fullscreenchange", onChange);
    };
  }, []);

  const stopNow = () => {
    const fn = stopRef.current;
    if (!fn) return;
    fn();
    setStoppedNote(true);
  };

  useEffect(() => {
    if (!stoppedNote) return;
    const t = setTimeout(() => setStoppedNote(false), 2800);
    return () => clearTimeout(t);
  }, [stoppedNote]);

  // Switching apps or locking the phone stops a running go (nothing is counted).
  // Escape on a keyboard does the same.
  const canStop = playing && Boolean(onStop);
  useEffect(() => {
    if (!canStop) return;
    const onHide = () => {
      if (document.visibilityState === "hidden") stopNow();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("[role='dialog']")) stopNow();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", stopNow);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", stopNow);
      window.removeEventListener("keydown", onKey);
    };
     
  }, [canStop]);

  /* ---------- tap guard ---------- */
  const pending = useRef<{ id: number; x: number; y: number; t: number; target: Element } | null>(null);

  const onDownCapture = (e: RPointerEvent<HTMLDivElement>) => {
    if (!tapGuard || playingRef.current) return;
    if (!e.nativeEvent.isTrusted) return; // our own replayed tap
    if (e.pointerType === "mouse") return;
    const el = e.target as Element;
    if (!el.closest?.(GUARDED) || el.closest("a, input, textarea, select, [role='dialog'], [data-no-guard]")) return;
    pending.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), target: el };
    // Wait: is it a tap or the start of a scroll?
    e.stopPropagation();
  };
  const onMoveCapture = (e: RPointerEvent<HTMLDivElement>) => {
    const p = pending.current;
    if (p && p.id === e.pointerId && Math.hypot(e.clientX - p.x, e.clientY - p.y) > MOVE_PX) pending.current = null;
  };
  const onUpCapture = (e: RPointerEvent<HTMLDivElement>) => {
    const p = pending.current;
    pending.current = null;
    if (!p || p.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - p.x, e.clientY - p.y) > MOVE_PX || performance.now() - p.t > TAP_MS) return;
    // A real tap: give the game its "finger down" now, then the finger up follows.
    try {
      p.target.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          cancelable: true,
          composed: true,
          pointerId: p.id,
          pointerType: e.pointerType,
          isPrimary: true,
          clientX: p.x,
          clientY: p.y,
          button: 0,
          buttons: 1,
        }),
      );
    } catch {
      /* very old browser: nothing happens, the button below the game still works */
    }
  };
  const onCancelCapture = () => {
    pending.current = null;
  };

  const toggleFull = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      await ref.current?.requestFullscreen();
      // Try to turn sideways; fine if the browser says no.
      const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
      await orientation.lock?.("landscape").catch(() => undefined);
    } catch {
      /* not allowed here */
    }
  };

  const pill = "rounded-full bg-[#101B2D]/90 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/20 hover:bg-[#101B2D]";
  const item = "flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-bold text-[#101B2D] hover:bg-[#F5F7FA]";

  return (
    <div
      ref={ref}
      className="game-frame relative"
      aria-label={label}
      data-playing={playing ? "1" : undefined}
      onPointerDownCapture={onDownCapture}
      onPointerMoveCapture={onMoveCapture}
      onPointerUpCapture={onUpCapture}
      onPointerCancelCapture={onCancelCapture}
    >
      <div ref={toolbarRef} className="game-toolbar relative mb-2 flex min-h-8 items-center justify-end gap-2">
        <div className={`flex items-center justify-end gap-2 ${playing ? "invisible" : ""}`}>
          {stoppedNote ? (
            <p className="rounded-full bg-amber-300 px-3 py-1.5 text-xs font-extrabold text-[#101B2D]" role="status">
              ⏸ Stopped. Nothing was counted.
            </p>
          ) : (
            <span className="game-hint items-center rounded-full bg-[#101B2D]/90 px-2.5 py-1.5 text-xs font-bold text-white" title="Turn your phone sideways for a bigger view">
              <span aria-hidden="true">🔄</span>
              <span className="sr-only">Turn your phone sideways for a bigger view</span>
            </span>
          )}
          <div className="relative">
            <button type="button" onClick={() => setMenu((m) => !m)} className={pill} aria-haspopup="menu" aria-expanded={menu}>
              ⋯ More
            </button>
            {menu && (
              <>
                <button type="button" aria-label="Close menu" className="fixed inset-0 z-[80] cursor-default" onClick={() => setMenu(false)} />
                <div role="menu" className="absolute right-0 top-full z-[81] mt-2 w-56 rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-slate-200">
                  {howto && (
                    <button type="button" role="menuitem" className={item} onClick={() => { setMenu(false); setHowTick((n) => n + 1); }}>
                      ❓ How to play
                    </button>
                  )}
                  <button type="button" role="menuitem" className={item} onClick={() => { setMenu(false); setReportTick((n) => n + 1); }}>
                    🐞 Report a problem
                  </button>
                  {canFull && (
                    <button type="button" role="menuitem" className={item} onClick={() => { setMenu(false); void toggleFull(); }}>
                      {isFull ? "✕ Exit full screen" : "⛶ Full screen"}
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
        {playing && onStop && (
          <button
            type="button"
            data-no-guard
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={stopNow}
            className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-4 py-1.5 text-sm font-extrabold text-[#101B2D] shadow-lg ring-1 ring-slate-300"
          >
            ⏸ Stop
          </button>
        )}
      </div>
      {playing && onStop && floatTop !== null && (
        <button
          type="button"
          data-no-guard
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          onClick={stopNow}
          style={{ top: floatTop }}
          className="fixed left-1/2 z-[60] -translate-x-1/2 rounded-full bg-white px-5 py-2 text-sm font-extrabold text-[#101B2D] shadow-xl ring-1 ring-slate-300"
        >
          ⏸ Stop
        </button>
      )}
      {howto && <HowToPlay howto={howto} openTick={howTick} hideButton />}
      <ReportProblem openTick={reportTick} hideButton />
      <PlayBreak />
      {children}
    </div>
  );
}
