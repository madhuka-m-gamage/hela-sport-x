"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getArenaMe, getArenaRanking, getArenaWallet, saveArenaWallet, submitArenaScore, type ArenaMe, type ArenaRow } from "../app/games/actions";
import { CAREER_EVENT, readCareer, writeCareer } from "../lib/game-career";
import { LEVEL_GAMES } from "../lib/game-levels";

/*
 * Update 57: online ranking box for every Arena mini game, and the coin wallet
 * saved to the account (so coins are not lost on a new phone).
 */

export const ARENA_ONLINE_EVENT = "helasportx-arena-online";

/*
 * Update 65: when the server says "too fast" (one online save per 5 seconds
 * per game), the best waiting score is sent again a few seconds later
 * instead of being lost.
 */
const waiting = new Map<string, { game: string; level: number; score: number; tries: number }>();
const waitTimers = new Map<string, ReturnType<typeof setTimeout>>();

function better(game: string, a: number, b: number) {
  return LEVEL_GAMES[game]?.lowerIsBetter ? a < b : a > b;
}

function retryLater(game: string, level: number, score: number, tries: number) {
  if (tries >= 3) return;
  const key = `${game}:${level}`;
  const old = waiting.get(key);
  if (!old || better(game, score, old.score)) waiting.set(key, { game, level, score, tries });
  if (waitTimers.has(key)) return;
  waitTimers.set(
    key,
    setTimeout(() => {
      waitTimers.delete(key);
      const w = waiting.get(key);
      waiting.delete(key);
      if (w) send(w.game, w.level, w.score, w.tries + 1);
    }, 6000),
  );
}

function send(game: string, level: number, score: number, tries: number) {
  submitArenaScore(game, level, score)
    .then((status) => {
      if (status === "TOO_FAST") retryLater(game, level, score, tries);
      try {
        window.dispatchEvent(new CustomEvent(ARENA_ONLINE_EVENT, { detail: { game, status } }));
      } catch {
        /* old browser */
      }
    })
    .catch(() => {
      /* offline: the score stays on the phone */
    });
}

/** Called by every game when a go is finished (not in friends mode). Never blocks the game. */
export function sendOnlineScore(game: string, level: number, score: number) {
  if (!(score > 0)) return;
  send(game, level, score, 0);
}

export function OnlineRanking({ game, level, format }: { game: string; level: number; format: (v: number) => string }) {
  const g = LEVEL_GAMES[game];
  const [rows, setRows] = useState<ArenaRow[] | null>(null);
  const [me, setMe] = useState<ArenaMe | null>(null);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState("");

  const load = useCallback(() => {
    Promise.all([getArenaRanking(game, level, 10), getArenaMe(game)])
      .then(([r, m]) => {
        setFailed(r.status !== "OK");
        setRows(r.rows);
        setMe(m);
      })
      .catch(() => setFailed(true));
  }, [game, level]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    const onScore = (e: Event) => {
      const d = (e as CustomEvent).detail as { game: string; status: string } | undefined;
      if (!d || d.game !== game) return;
      if (d.status === "OK_BEST") setNote("New online best saved!");
      else if (d.status === "TOO_FAST") setNote("Saved on this phone. It goes online in a few seconds.");
      else if (d.status === "BAD_SCORE") setNote("This score could not be checked, so it was not sent online.");
      else setNote("");
      setTimeout(load, 400);
    };
    window.addEventListener(ARENA_ONLINE_EVENT, onScore);
    return () => {
      clearTimeout(t);
      window.removeEventListener(ARENA_ONLINE_EVENT, onScore);
    };
  }, [load, game]);

  if (!g) return null;
  const mine = me?.ranks.find((r) => r.level === level);

  return (
    <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5" aria-label="Online ranking">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Online ranking · Level {level}</p>
        <button type="button" onClick={load} className="text-xs font-bold text-slate-500 hover:text-[#101B2D]">↻ Refresh</button>
      </div>
      {failed ? (
        <p className="mt-2 text-sm text-slate-500">The online ranking is not available right now. Your scores are still saved on this phone.</p>
      ) : rows === null ? (
        <p className="mt-2 text-sm text-slate-400">Loading…</p>
      ) : (
        <>
          {rows.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600">Nobody is on this level yet. Be the first!</p>
          ) : (
            <ol className="mt-3 space-y-1.5">
              {rows.map((r) => (
                <li key={`${r.rank}-${r.nickname}`} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm ${r.is_me ? "bg-orange-50 ring-1 ring-[#FF8A36]/40" : "bg-[#F5F7FA]"}`}>
                  <span className="w-8 font-display font-extrabold text-[#101B2D]">{r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : `#${r.rank}`}</span>
                  <span className="min-w-0 flex-1 truncate font-bold text-[#101B2D]">
                    {r.nickname}
                    {r.is_me && " (you)"}
                    {r.district && <span className="ml-1 font-normal text-slate-500">· {r.district}</span>}
                  </span>
                  <span className="font-display font-extrabold tabular-nums text-[#101B2D]">{format(r.best)} {g.unit === "ms" ? "" : g.unit}</span>
                </li>
              ))}
            </ol>
          )}
          <p className="mt-3 text-sm text-slate-600">
            {me?.status === "OK"
              ? mine
                ? `You (${me.nickname}): rank ${mine.rank} of ${mine.total} with ${format(mine.best)}.`
                : `You play as ${me.nickname}. Finish a go on Level ${level} to join this ranking.`
              : me?.status === "NO_PLAYER"
                ? "Choose a nickname once (18+ only) to appear in the rankings."
                : "Log in and choose a nickname (18+ only) to appear in the rankings. Anyone can play without it."}
            {(me?.status === "NO_PLAYER" || me?.status === "NOT_LOGGED_IN") && (
              <Link href={me.status === "NOT_LOGGED_IN" ? "/login?next=/games" : "/play#ranking"} className="ml-1 font-bold text-[#FF8A36]">
                {me.status === "NOT_LOGGED_IN" ? "Log in" : "Choose a nickname"}
              </Link>
            )}
          </p>
          {note && <p className="mt-1 text-xs font-semibold text-emerald-700">{note}</p>}
          {rows.length > 0 && <p className="mt-1 text-[11px] text-slate-400">Nickname and district only. Impossible scores are refused.</p>}
        </>
      )}
    </section>
  );
}

/* ---------- wallet backup ---------- */

const SYNC_KEY = "helasportx-wallet-synced-v1"; // which account this phone last synced with
const LEVELS_KEY = "helasportx-levels-v1";

function readLocal(key: string): unknown {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

/**
 * Mounted once in the Arena top bar. When logged in:
 * - on a phone that has not synced with this account yet, the account's coins
 *   (and saved stars) come back to the phone; a brand-new account copies the phone's coins once (max 2,000).
 * - after that, the phone's coins are saved to the account a few seconds after they change.
 */
export function WalletSync() {
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userRef = useRef<string | null>(null);

  const save = useCallback(() => {
    if (busy.current || !userRef.current) return;
    busy.current = true;
    const c = readCareer();
    saveArenaWallet(c.coins, { levels: readLocal(LEVELS_KEY) ?? {}, careerStars: c.stars })
      .catch(() => null)
      .finally(() => {
        busy.current = false;
      });
  }, []);

  useEffect(() => {
    let alive = true;
    const first = setTimeout(() => {
      getArenaWallet()
        .then((w) => {
          if (!alive || !w.userId) return;
          userRef.current = w.userId;
          let synced: string | null = null;
          try {
            synced = window.localStorage.getItem(SYNC_KEY);
          } catch {
            /* storage blocked */
          }
          if (w.status === "OK" && synced !== w.userId) {
            // new phone (or another account): bring the account's coins and stars here
            const c = readCareer();
            const coins = Math.max(c.coins, w.coins ?? 0);
            writeCareer({ ...c, coins });
            const levels = (w.data as { levels?: unknown } | null)?.levels;
            if (levels && typeof levels === "object" && !readLocal(LEVELS_KEY)) {
              try {
                window.localStorage.setItem(LEVELS_KEY, JSON.stringify(levels));
              } catch {
                /* storage blocked */
              }
            }
          }
          if (w.status === "OK" || w.status === "EMPTY") {
            try {
              window.localStorage.setItem(SYNC_KEY, w.userId);
            } catch {
              /* storage blocked */
            }
            if (w.status === "EMPTY") save();
          }
        })
        .catch(() => null);
    }, 1500);

    const onChange = () => {
      if (!userRef.current) return;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(save, 25000);
    };
    window.addEventListener(CAREER_EVENT, onChange);
    // leaving the page: save now instead of waiting
    const onHide = () => {
      if (document.visibilityState === "hidden" && timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
        save();
      }
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      alive = false;
      clearTimeout(first);
      if (timer.current) clearTimeout(timer.current);
      window.removeEventListener(CAREER_EVENT, onChange);
    };
  }, [save]);

  return null;
}
