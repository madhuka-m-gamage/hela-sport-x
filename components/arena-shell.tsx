"use client";

import Link from "next/link";
import { WalletSync } from "./arena-online";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import UserMenu from "./user-menu";
import { LogoMark, Wordmark } from "./brand-logo";
import { AvatarPicture, useCareer } from "./career-ui";
import { athleteLook } from "../lib/game-career";
import { gameForPath, isArenaPath, recordRecent } from "../lib/arena";
import { isMuted, setMuted } from "../lib/game-sound";
import { buzz, canVibrate, isVibrateOff, setVibrateOff } from "../lib/haptics";

/*
 * Update 53: HELASPORTX Arena shell.
 * Inside /games and /play the normal website header, footer and phone tab
 * bar are hidden, and the Arena top bar is shown instead.
 */

/** Shows its children everywhere except inside the Arena. */
export function HideInArena({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (isArenaPath(pathname)) return null;
  return <>{children}</>;
}

const NAV = [
  { href: "/games", label: "Arena home", match: (p: string) => p === "/games" },
  // Update 53c: career and rooms are tabs inside the Javelin game
  { href: "/play", label: "Javelin", match: (p: string) => p === "/play" || p.startsWith("/play/career") || p.startsWith("/play/rooms") || p.startsWith("/play/athlete") },
  { href: "/games#all-games", label: "All games", match: () => false },
];

const CALM_KEY = "helasportx-arena-calm-v1";

export function ArenaTopBar() {
  const pathname = usePathname();
  const career = useCareer();
  const [muted, setMutedState] = useState(false);
  const [calm, setCalm] = useState(false);
  const [vibe, setVibe] = useState<"on" | "off" | "none">("none");
  const inArena = isArenaPath(pathname);

  // Recently played + saved settings.
  useEffect(() => {
    if (!inArena || !pathname) return;
    const t = setTimeout(() => {
      const game = gameForPath(pathname);
      if (game) recordRecent(game.id);
      setMutedState(isMuted());
      setVibe(canVibrate() ? (isVibrateOff() ? "off" : "on") : "none");
      let c = false;
      try {
        c = window.localStorage.getItem(CALM_KEY) === "1";
      } catch {
        /* storage blocked */
      }
      setCalm(c);
      document.documentElement.classList.toggle("arena-calm", c);
    }, 0);
    return () => clearTimeout(t);
  }, [inArena, pathname]);

  // Leaving the Arena: remove the calm class.
  useEffect(() => {
    if (inArena) return;
    document.documentElement.classList.remove("arena-calm");
  }, [inArena]);

  if (!inArena || !pathname) return null;
  const current = gameForPath(pathname);

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0B1422]/95 pt-[env(safe-area-inset-top)] text-white backdrop-blur-xl">
      <WalletSync />
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-2.5 sm:gap-3 sm:px-6">
        <Link href="/games" className="flex shrink-0 items-center gap-2" aria-label="HELASPORTX Arena home">
          <LogoMark size={32} />
          <span className="hidden min-[400px]:inline">
            <Wordmark className="text-[15px] sm:text-[17px]" />
          </span>
          <span className="rounded-md bg-[#FF8A36] px-1.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#101B2D]">Arena</span>
        </Link>

        <nav aria-label="Arena" className="ml-4 hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={n.match(pathname) ? "page" : undefined}
              className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${n.match(pathname) ? "bg-white/10 text-white" : "text-slate-300 hover:text-white"}`}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {career && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2.5 py-1 text-xs font-extrabold text-[#101B2D]" title="Coins (saved on this device, only for avatar kits)">
              🪙 {career.coins}
            </span>
          )}
          {career && (
            <Link href="/play/career#avatar" aria-label="Your avatar" className="hidden rounded-full ring-1 ring-white/20 sm:block">
              <AvatarPicture look={athleteLook(career)} size={34} />
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              setMuted(!muted);
              setMutedState(!muted);
            }}
            aria-label={muted ? "Turn game sound on" : "Turn game sound off"}
            title={muted ? "Sound off" : "Sound on"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-base"
          >
            {muted ? "🔇" : "🔊"}
          </button>
          {vibe !== "none" && (
            <button
              type="button"
              onClick={() => {
                const off = vibe === "on";
                setVibrateOff(off);
                setVibe(off ? "off" : "on");
                if (!off) buzz(30);
              }}
              aria-pressed={vibe === "on"}
              aria-label={vibe === "on" ? "Turn vibration off" : "Turn vibration on"}
              title={vibe === "on" ? "Vibration on" : "Vibration off"}
              className={`flex h-9 w-9 items-center justify-center rounded-full border text-base ${vibe === "on" ? "border-white/15" : "border-white/15 opacity-50"}`}
            >
              📳
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const next = !calm;
              setCalm(next);
              document.documentElement.classList.toggle("arena-calm", next);
              try {
                window.localStorage.setItem(CALM_KEY, next ? "1" : "0");
              } catch {
                /* storage blocked */
              }
            }}
            aria-pressed={calm}
            aria-label="Reduce motion"
            title={calm ? "Reduced motion: on" : "Reduced motion: off"}
            className={`hidden h-9 items-center justify-center rounded-full border px-2.5 text-xs font-bold sm:flex ${calm ? "border-[#4ade80] text-[#4ade80]" : "border-white/15 text-slate-300"}`}
          >
            {calm ? "Calm ✓" : "Calm"}
          </button>
          <UserMenu />
          <Link href="/" className="hidden rounded-full border border-white/15 px-3 py-2 text-xs font-bold text-slate-200 hover:text-white md:inline-flex" title="Back to the HELASPORTX website">
            ← HELASPORTX
          </Link>
        </div>
      </div>

      {/* Phones and tablets: one slim row (Update 65: no repeated links) */}
      <nav aria-label="Arena" className="flex gap-1.5 overflow-x-auto px-3 pb-2 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden">
        {pathname === "/games" ? (
          <Link href="/" className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-xs font-bold text-slate-300">
            ← HELASPORTX website
          </Link>
        ) : (
          <>
            <Link href="/games#all-games" className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-xs font-bold text-slate-200">
              ← All games
            </Link>
            {current && current.href && (
              <Link href={current.href} aria-current="page" className="shrink-0 rounded-full bg-[#FF8A36] px-3 py-1.5 text-xs font-bold text-[#101B2D]">
                {current.icon} {current.name}
              </Link>
            )}
          </>
        )}
      </nav>
    </header>
  );
}

export function ArenaFooter() {
  const pathname = usePathname();
  if (!isArenaPath(pathname)) return null;
  return (
    <footer className="border-t border-white/10 bg-[#0B1422] px-4 py-6 text-xs text-slate-400">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2">
        <Link href="/" className="flex items-center gap-2 font-bold text-slate-200">
          <LogoMark size={22} /> Back to HELASPORTX
        </Link>
        <Link href="/directory">Find clubs and coaches</Link>
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/contact">Contact</Link>
        <span className="ml-auto">Games are for fun; the physics are simplified. Pictures are AI-generated illustrations.</span>
      </div>
    </footer>
  );
}
