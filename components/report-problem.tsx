"use client";

import { useEffect, useState } from "react";
import { sendProblemReport } from "../app/contact/actions";

/*
 * Update 64c: "Report a problem".
 * Update 65: opens a small box on the same page (no new page), so a player
 * stays in the game. The page address and the kind of device are added
 * automatically. Nothing is sent until the person presses "Send".
 */

const CONTACT_KEY = "helasportx-report-contact-v1"; // name and email, only on this device

function pageInfo() {
  const page = window.location.href.replace(/[?#].*$/, "");
  const ua = navigator.userAgent;
  const device = /iPhone|iPad/.test(ua) ? "iPhone/iPad" : /Android/.test(ua) ? "Android" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : "Other";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /Firefox\//.test(ua) ? "Firefox" : "Other";
  const title = document.title.replace(/\s*\|\s*HELASPORTX$/, "").slice(0, 120);
  return { page, title, device: `${device}, ${browser}, screen ${window.innerWidth}x${window.innerHeight}` };
}

export default function ReportProblem({
  className = "",
  label = "🐞 Report a problem",
  openTick = 0,
  hideButton = false,
}: {
  className?: string;
  label?: string;
  /** Change this number to open the box from outside (the game ⋯ menu). */
  openTick?: number;
  hideButton?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [text, setText] = useState("");
  const [trap, setTrap] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const show = () => {
    setError("");
    setSent(false);
    try {
      const saved = JSON.parse(window.localStorage.getItem(CONTACT_KEY) ?? "null") as { name?: string; email?: string } | null;
      if (saved?.name) setName((n) => n || String(saved.name));
      if (saved?.email) setEmail((m) => m || String(saved.email));
    } catch {
      /* storage blocked */
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!openTick) return;
    const t = setTimeout(show, 0);
    return () => clearTimeout(t);
     
  }, [openTick]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const send = async () => {
    if (busy) return;
    const info = pageInfo();
    setBusy(true);
    setError("");
    try {
      const r = await sendProblemReport({
        name,
        email,
        subject: `Problem on ${info.title}`,
        message: [text.trim(), "", `Page: ${info.page}`, `Device: ${info.device}`].join("\n"),
        page: info.page,
        website: trap,
      });
      if (r.ok) {
        setSent(true);
        setText("");
        try {
          window.localStorage.setItem(CONTACT_KEY, JSON.stringify({ name, email }));
        } catch {
          /* storage blocked */
        }
      } else setError(r.error ?? "The message could not be sent. Please try again.");
    } catch {
      setError("No connection. Please try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  const field = "mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-base text-[#101B2D] outline-none focus:border-[#FF8A36]";

  return (
    <>
      {!hideButton && (
        <button type="button" onClick={show} className={className} aria-haspopup="dialog">
          {label}
        </button>
      )}
      {open && (
        <div
          className="fixed inset-0 z-[95] flex items-end justify-center bg-black/60 p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="Report a problem"
          onClick={() => setOpen(false)}
          // keep taps in this box away from the game underneath
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
        >
          <div className="max-h-full w-full max-w-md select-text overflow-y-auto rounded-3xl bg-white p-5 text-[#101B2D] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Report a problem</p>
                <p className="mt-1 font-display text-xl font-extrabold">What went wrong?</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rounded-full bg-[#F5F7FA] px-3 py-1.5 text-sm font-bold" aria-label="Close">
                ✕
              </button>
            </div>
            {sent ? (
              <div className="mt-4">
                <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">✓ Thank you! Your message was sent to the HELASPORTX team.</p>
                <button type="button" onClick={() => setOpen(false)} className="mt-4 w-full rounded-xl bg-[#101B2D] px-4 py-3 text-sm font-bold text-white">
                  Back to the page
                </button>
              </div>
            ) : (
              <form
                className="mt-3 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  void send();
                }}
              >
                <label className="block text-sm font-bold">
                  What happened?
                  <textarea value={text} onChange={(e) => setText(e.target.value)} required minLength={5} maxLength={3500} rows={4} className={field} placeholder="For example: the athlete stops running after the third tap." />
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-sm font-bold">
                    Your name
                    <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={120} autoComplete="name" className={field} />
                  </label>
                  <label className="block text-sm font-bold">
                    Your email
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={200} autoComplete="email" className={field} />
                  </label>
                </div>
                {/* hidden from people; robots fill it in */}
                <input value={trap} onChange={(e) => setTrap(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" name="website" />
                <p className="text-xs text-slate-500">The page address and your kind of device are added automatically. Only the HELASPORTX team can read this. See the <a href="/privacy" className="underline">Privacy page</a>.</p>
                {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-700">{error}</p>}
                <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#FF8A36] px-4 py-3 text-sm font-extrabold text-[#101B2D] disabled:opacity-60">
                  {busy ? "Sending…" : "Send"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
