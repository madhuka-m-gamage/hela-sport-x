"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/*
 * Update 49: round buttons on top of a listing's cover photo, like an app:
 * Back, Share and Save. "Save" keeps a list on this device only (no account
 * needed, nothing sent to the server).
 */

const SAVED_KEY = "helasportx-saved-v1";
type Saved = { slug: string; name: string };

function readSaved(): Saved[] {
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((x) => x && typeof x.slug === "string") : [];
  } catch {
    return [];
  }
}

const round =
  "flex h-11 w-11 items-center justify-center rounded-2xl bg-white/90 text-[#101B2D] shadow-lg shadow-black/10 backdrop-blur transition hover:bg-white active:scale-95";

export default function ListingCoverButtons({ slug, name, url }: { slug: string; name: string; url: string }) {
  const [saved, setSaved] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setSaved(readSaved().some((s) => s.slug === slug)), 0);
    return () => clearTimeout(t);
  }, [slug]);

  const flash = (text: string) => {
    setNote(text);
    setTimeout(() => setNote(null), 2200);
  };

  const toggleSave = () => {
    const list = readSaved();
    const next = list.some((s) => s.slug === slug) ? list.filter((s) => s.slug !== slug) : [{ slug, name }, ...list].slice(0, 100);
    try {
      window.localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      /* storage blocked */
    }
    const isSaved = next.some((s) => s.slug === slug);
    setSaved(isSaved);
    flash(isSaved ? "Saved on this device" : "Removed from saved");
  };

  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: name, text: `${name} on HELASPORTX`, url });
        return;
      }
    } catch {
      return; // closed the share menu
    }
    try {
      await navigator.clipboard.writeText(url);
      flash("Link copied");
    } catch {
      window.location.hash = "share";
    }
  };

  return (
    <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex items-start justify-between sm:inset-x-5 sm:top-5">
      <Link href="/directory" aria-label="Back to the directory" className={`pointer-events-auto ${round}`}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </Link>
      <div className="pointer-events-auto flex items-center gap-2">
        {note && <span className="rounded-xl bg-[#101B2D]/90 px-3 py-2 text-xs font-bold text-white">{note}</span>}
        <button type="button" onClick={share} aria-label="Share this profile" className={round}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M12 3v13M7 8l5-5 5 5M5 14v6h14v-6" />
          </svg>
        </button>
        <button type="button" onClick={toggleSave} aria-label={saved ? "Remove from saved" : "Save this profile"} aria-pressed={saved} className={round}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill={saved ? "#ef4444" : "none"} stroke={saved ? "#ef4444" : "currentColor"} strokeWidth="2" aria-hidden="true">
            <path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-3 4.5 4.5 0 0 1 8 3c0 6-8 11-8 11z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
