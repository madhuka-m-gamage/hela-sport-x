"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BADGES, badgeById, readBadges, type BadgeId } from "../lib/game-badges";

/*
 * Update 42: things both games share.
 *   ShareResult  - makes a picture of your result and shares it (or downloads it)
 *   BadgeShelf   - all badges, earned ones in colour
 *   NewBadges    - "New badge!" strip after a throw or race
 *   TryForReal   - links into the real platform (clubs, events)
 */

type CardText = { game: string; result: string; detail: string; challenge: string };

/** Square (1080 x 1080) for chats, or story size (1080 x 1920) for Instagram and TikTok. */
function drawCard(text: CardText, story: boolean): Promise<Blob | null> {
  const W = 1080;
  const H = story ? 1920 : 1080;
  const top = story ? 360 : 0; // story: move everything down to the middle
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d");
  if (!c) return Promise.resolve(null);

  const bg = c.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#101B2D");
  bg.addColorStop(1, "#1A2840");
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  const glow = (x: number, y: number, r: number, color: string) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  };
  glow(900, 160 + top * 0.5, 560, "rgba(255,138,54,0.28)");
  glow(120, H - 80, 560, "rgba(74,222,128,0.20)");

  c.textAlign = "left";
  c.fillStyle = "#FFFFFF";
  c.font = "800 54px Sora, Inter, Arial, sans-serif";
  c.fillText("HELA", 80, 130 + (story ? 120 : 0));
  const w = c.measureText("HELA").width;
  c.fillStyle = "#FF8A36";
  c.fillText("SPORTX", 80 + w, 130 + (story ? 120 : 0));

  c.fillStyle = "#94a3b8";
  c.font = "700 34px Inter, Arial, sans-serif";
  c.fillText(text.game.toUpperCase(), 80, 300 + top);

  c.fillStyle = "#FFFFFF";
  let size = 190;
  c.font = `900 ${size}px Sora, Inter, Arial, sans-serif`;
  while (c.measureText(text.result).width > W - 140 && size > 90) {
    size -= 10;
    c.font = `900 ${size}px Sora, Inter, Arial, sans-serif`;
  }
  c.fillText(text.result, 70, 500 + top);

  c.fillStyle = "#4ade80";
  c.font = "700 44px Inter, Arial, sans-serif";
  c.fillText(text.detail, 80, 590 + top);

  c.fillStyle = "#FF8A36";
  c.beginPath();
  if (typeof c.roundRect === "function") c.roundRect(80, 700 + top, W - 160, 150, 36);
  else c.rect(80, 700 + top, W - 160, 150);
  c.fill();
  c.fillStyle = "#101B2D";
  c.font = "800 56px Sora, Inter, Arial, sans-serif";
  c.fillText(text.challenge, 130, 795 + top);

  c.fillStyle = "#cbd5e1";
  c.font = "600 34px Inter, Arial, sans-serif";
  c.fillText(window.location.host + window.location.pathname, 80, story ? H - 260 : 960);

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/*
 * Update 44: share to Instagram, TikTok, WhatsApp, Facebook, X or copy the link.
 * Instagram and TikTok do not accept posts from websites directly, so on a
 * phone we open the phone's share menu with a story-size picture (the person
 * picks Instagram or TikTok there). On a computer the picture is saved instead.
 */
export function ShareResult({ game, result, detail, challenge = "Can you beat me?" }: { game: string; result: string; detail: string; challenge?: string }) {
  const [note, setNote] = useState<string | null>(null);
  const pageUrl = typeof window === "undefined" ? "" : window.location.origin + window.location.pathname;
  const message = `${game}: ${result} (${detail}). ${challenge}`;

  async function sharePicture(story: boolean, app?: string) {
    setNote(null);
    const blob = await drawCard({ game, result, detail, challenge }, story);
    if (!blob) {
      setNote("Your browser could not make the picture.");
      return;
    }
    const file = new File([blob], story ? "helasportx-story.png" : "helasportx-result.png", { type: "image/png" });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: `${message} ${pageUrl}` });
        return;
      }
    } catch {
      return; // the person closed the share menu
    }
    download(blob, file.name);
    setNote(app ? `Picture saved. Open ${app} and post it from your photos.` : "Picture saved. Post it anywhere you like.");
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${message} ${pageUrl}`);
      setNote("Link copied. Paste it anywhere.");
    } catch {
      setNote(pageUrl);
    }
  }

  const btn = "rounded-xl px-3.5 py-2.5 text-sm font-bold transition hover:brightness-95";
  return (
    <div className="mt-4">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/60">Share</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => sharePicture(true, "Instagram")} className={`${btn} bg-gradient-to-r from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white`}>
          📷 Instagram
        </button>
        <button type="button" onClick={() => sharePicture(true, "TikTok")} className={`${btn} bg-black text-white ring-1 ring-white/30`}>
          🎵 TikTok
        </button>
        <a href={`https://wa.me/?text=${encodeURIComponent(`${message} ${pageUrl}`)}`} target="_blank" rel="noopener noreferrer" className={`${btn} bg-[#25D366] text-[#101B2D]`}>
          💬 WhatsApp
        </a>
        <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`} target="_blank" rel="noopener noreferrer" className={`${btn} bg-[#1877F2] text-white`}>
          👍 Facebook
        </a>
        <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}&url=${encodeURIComponent(pageUrl)}`} target="_blank" rel="noopener noreferrer" className={`${btn} bg-white text-[#101B2D]`}>
          ✖ X
        </a>
        <button type="button" onClick={() => sharePicture(false)} className={`${btn} bg-white/10 text-white ring-1 ring-white/25`}>
          🖼️ Picture
        </button>
        <button type="button" onClick={copyLink} className={`${btn} bg-white/10 text-white ring-1 ring-white/25`}>
          🔗 Copy link
        </button>
      </div>
      {note && <p className="mt-2 text-xs text-slate-300">{note}</p>}
    </div>
  );
}

export function NewBadges({ ids }: { ids: BadgeId[] }) {
  if (!ids.length) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-amber-300 px-4 py-3 text-[#101B2D]">
      <span className="text-sm font-extrabold">New badge{ids.length > 1 ? "s" : ""}!</span>
      {ids.map((id) => {
        const b = badgeById(id);
        return b ? (
          <span key={id} className="rounded-full bg-white/70 px-3 py-1 text-sm font-bold">
            {b.icon} {b.name}
          </span>
        ) : null;
      })}
    </div>
  );
}

export function BadgeShelf({ game, refreshKey }: { game: "javelin" | "sprint"; refreshKey?: number }) {
  const [have, setHave] = useState<BadgeId[]>([]);
  useEffect(() => {
    const timer = setTimeout(() => setHave(readBadges()), 0);
    return () => clearTimeout(timer);
  }, [refreshKey]);
  const list = BADGES.filter((b) => b.game === game);
  const count = list.filter((b) => have.includes(b.id)).length;
  return (
    <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6" aria-label="Badges">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Badges</p>
          <p className="mt-1 font-display text-xl font-bold text-[#101B2D]">
            {count} of {list.length} earned
          </p>
        </div>
        <p className="text-xs text-slate-400">Saved only on this device.</p>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {list.map((b) => {
          const got = have.includes(b.id);
          return (
            <li
              key={b.id}
              title={b.how}
              className={`rounded-2xl border px-3 py-3 ${got ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-slate-50 opacity-60"}`}
            >
              <span className={`block text-2xl ${got ? "" : "grayscale"}`} aria-hidden="true">{got ? b.icon : "🔒"}</span>
              <span className="mt-1 block text-sm font-bold text-[#101B2D]">{b.name}</span>
              <span className="block text-[11px] leading-tight text-slate-500">{b.how}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function TryForReal({ sport = "athletics" }: { sport?: string }) {
  return (
    <div className="mt-4 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm">
      <p className="font-bold text-white">Good enough to try it for real?</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link href={`/directory?q=${encodeURIComponent(sport)}`} className="rounded-xl bg-[#4ade80] px-4 py-2 text-sm font-bold text-[#101B2D] hover:brightness-95">
          Find {sport} clubs and coaches
        </Link>
        <Link href="/events" className="rounded-xl border border-white/25 px-4 py-2 text-sm font-bold text-white hover:border-[#4ade80]">
          See sports events
        </Link>
      </div>
    </div>
  );
}

/*
 * Update 51: share your personal best at any time, not only right after a
 * throw or a race. It makes the same picture as ShareResult, with the real
 * best that is saved (the server ranking, or this device).
 */
export function ShareBest({ game, result, detail, note }: { game: string; result: string; detail: string; note?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-xl bg-[#FF8A36] px-4 py-2.5 text-sm font-extrabold text-[#101B2D] shadow-sm transition hover:bg-[#ff9d57]"
      >
        📤 {open ? "Close sharing" : "Share my best"}
      </button>
      {open && (
        <div className="mt-3 rounded-2xl bg-[#101B2D] p-4 text-white">
          <p className="text-sm font-bold">
            {result} <span className="font-semibold text-white/60">· {detail}</span>
          </p>
          {note && <p className="mt-1 text-xs text-white/60">{note}</p>}
          <ShareResult game={game} result={result} detail={detail} challenge="Beat my best!" />
        </div>
      )}
    </div>
  );
}
