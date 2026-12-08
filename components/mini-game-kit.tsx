"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ShareBest, ShareResult, TryForReal } from "./game-extras";

/*
 * Update 43: shared parts for the smaller games (hurdles, pitch, cricket,
 * football). Personal best and friends results stay in this browser only.
 */

export type Entry = { v: number; date: string };

export function useLocalBest(key: string, lowerIsBetter: boolean) {
  const [best, setBest] = useState(0);
  const [history, setHistory] = useState<Entry[]>([]);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(key);
        const data = raw ? JSON.parse(raw) : null;
        if (data && typeof data.best === "number" && Array.isArray(data.history)) {
          setBest(data.best);
          setHistory(data.history.slice(0, 5));
        } else {
          // Update 56b: switching to a level with no saved result shows an empty card
          setBest(0);
          setHistory([]);
        }
      } catch {
        /* storage blocked */
      }
    }, 0);
    return () => clearTimeout(t);
  }, [key]);

  /** Saves a result and returns true when it is a new personal best. */
  const save = useCallback((value: number) => {
    const isBest = best === 0 || (lowerIsBetter ? value < best : value > best);
    const nextBest = isBest ? value : best;
    const nextHistory = [{ v: value, date: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" }) }, ...history].slice(0, 5);
    setBest(nextBest);
    setHistory(nextHistory);
    try {
      window.localStorage.setItem(key, JSON.stringify({ best: nextBest, history: nextHistory }));
    } catch {
      /* storage blocked */
    }
    return isBest;
  }, [best, history, key, lowerIsBetter]);

  const reset = useCallback(() => {
    setBest(0);
    setHistory([]);
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* storage blocked */
    }
  }, [key]);

  // Update 64c: the same object until something really changes (safer for game loops)
  return useMemo(() => ({ best, history, save, reset }), [best, history, save, reset]);
}

/* ---------- Friends mode (one phone, take turns) ---------- */

export type FriendsGame = { players: { name: string; scores: number[] }[]; turn: number };

export function friendsDone(g: FriendsGame, each: number) {
  return g.players.every((p) => p.scores.length >= each);
}

export function friendsBest(scores: number[], lowerIsBetter: boolean) {
  if (!scores.length) return null;
  return lowerIsBetter ? Math.min(...scores) : Math.max(...scores);
}

export function friendsRecord(g: FriendsGame, score: number, each: number): FriendsGame {
  const players = g.players.map((p, i) => (i === g.turn ? { ...p, scores: [...p.scores, score] } : p));
  const minDone = Math.min(...players.map((p) => p.scores.length));
  let turn = g.turn;
  for (let step = 1; step <= players.length; step += 1) {
    const i = (g.turn + step) % players.length;
    if (players[i].scores.length === minDone && minDone < each) {
      turn = i;
      break;
    }
  }
  return { players, turn };
}

function friendsRanking(g: FriendsGame, lowerIsBetter: boolean) {
  return [...g.players].sort((a, b) => {
    const x = friendsBest(a.scores, lowerIsBetter);
    const y = friendsBest(b.scores, lowerIsBetter);
    if (x === null) return 1;
    if (y === null) return -1;
    return lowerIsBetter ? x - y : y - x;
  });
}

export function TurnBanner({ game, each, word }: { game: FriendsGame | null; each: number; word: string }) {
  if (!game || friendsDone(game, each)) return null;
  const p = game.players[game.turn];
  return (
    <div className="game-turn mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FF8A36] px-5 py-3 text-[#101B2D]">
      <p className="font-display text-lg font-extrabold">{p.name}&apos;s turn</p>
      <p className="text-sm font-bold">{word} {p.scores.length + 1} of {each}</p>
    </div>
  );
}

export function FriendsPanel({
  game,
  setGame,
  each,
  title,
  unit,
  lowerIsBetter,
  format,
}: {
  game: FriendsGame | null;
  setGame: (g: FriendsGame | null) => void;
  each: number;
  title: string;
  unit: string;
  lowerIsBetter: boolean;
  format: (v: number) => string;
}) {
  const [draft, setDraft] = useState("");
  const [names, setNames] = useState<string[]>([]);

  if (!game) {
    return (
      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6" aria-label="Play with friends">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Play with friends</p>
        <p className="mt-1 font-display text-xl font-bold text-[#101B2D]">{title}</p>
        <form
          className="mt-4 flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const name = draft.replace(/[<>]/g, "").trim().slice(0, 16);
            if (!name || names.length >= 8 || names.includes(name)) return;
            setNames([...names, name]);
            setDraft("");
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Player name or nickname"
            maxLength={16}
            className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-[#FF8A36]"
          />
          <button className="rounded-xl bg-[#101B2D] px-5 py-3 text-sm font-bold text-white hover:bg-[#1A2840]">Add player</button>
        </form>
        {names.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {names.map((n) => (
              <li key={n} className="flex items-center gap-2 rounded-full bg-[#F5F7FA] px-3 py-1.5 text-sm font-semibold text-[#101B2D]">
                {n}
                <button type="button" aria-label={`Remove ${n}`} onClick={() => setNames(names.filter((x) => x !== n))} className="text-slate-400 hover:text-red-600">×</button>
              </li>
            ))}
          </ul>
        )}
        <button
          type="button"
          disabled={names.length < 2}
          onClick={() => setGame({ players: names.map((name) => ({ name, scores: [] })), turn: 0 })}
          className="mt-4 rounded-xl bg-[#FF8A36] px-6 py-3 text-sm font-bold text-[#101B2D] hover:bg-[#ff9d57] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Start ({names.length} players)
        </button>
        <p className="mt-2 text-xs text-slate-400">2 to 8 players. Names are not saved or sent anywhere.</p>
      </section>
    );
  }

  const order = friendsRanking(game, lowerIsBetter);
  const over = friendsDone(game, each);
  const winner = order[0];
  const winnerBest = friendsBest(winner.scores, lowerIsBetter);
  return (
    <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6" aria-label="Friends results">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Leaderboard</p>
          <p className="mt-1 font-display text-xl font-bold text-[#101B2D]">
            {over && winnerBest !== null ? `🏆 ${winner.name} wins with ${format(winnerBest)} ${unit}!` : "Best result counts"}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setGame({ players: game.players.map((p) => ({ ...p, scores: [] })), turn: 0 })} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-[#101B2D] hover:border-[#101B2D]">Play again</button>
          <button type="button" onClick={() => { setNames(game.players.map((p) => p.name)); setGame(null); }} className="rounded-xl px-4 py-2 text-sm font-bold text-slate-500 hover:text-[#101B2D]">Change players</button>
        </div>
      </div>
      <ol className="mt-4 grid gap-2">
        {order.map((p, i) => {
          const b = friendsBest(p.scores, lowerIsBetter);
          return (
            <li key={p.name} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${i === 0 && b !== null ? "bg-[#101B2D] text-white" : "bg-[#F5F7FA] text-[#101B2D]"}`}>
              <span className="w-8 font-display text-xl font-extrabold">{["🥇", "🥈", "🥉"][i] ?? `${i + 1}.`}</span>
              <span className="min-w-0 flex-1 truncate font-bold">{p.name}</span>
              <span className="hidden text-xs opacity-70 sm:inline">{p.scores.map(format).join(" · ") || "not played yet"}</span>
              <span className="font-display text-lg font-extrabold">{b !== null ? `${format(b)} ${unit}` : "–"}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ---------- Result box and side cards ---------- */

export function ResultBox({
  label,
  value,
  lines,
  share,
  sport,
  showTry,
  children,
}: {
  label: string;
  value: string;
  lines: string[];
  share?: { game: string; result: string; detail: string };
  sport: string;
  showTry: boolean;
  children?: ReactNode;
}) {
  return (
    <div className="mt-5 rounded-3xl bg-[#101B2D] p-5 text-white sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">{label}</p>
      <p className="mt-1 font-display text-5xl font-extrabold">{value}</p>
      {children}
      {lines.length > 0 && (
        <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          {lines.map((l) => (
            <p key={l} className="rounded-xl bg-white/10 px-4 py-3">{l}</p>
          ))}
        </div>
      )}
      {share && <ShareResult game={share.game} result={share.result} detail={share.detail} />}
      {showTry && <TryForReal sport={sport} />}
    </div>
  );
}

export function BestCard({
  title,
  best,
  history,
  format,
  unit,
  onReset,
  share,
}: {
  share?: { game: string; detail: string };
  title: string;
  best: number;
  history: Entry[];
  format: (v: number) => string;
  unit: string;
  onReset: () => void;
}) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">{title}</p>
      <p className="mt-1 font-display text-3xl font-extrabold text-[#101B2D]">{best > 0 ? `${format(best)} ${unit}` : "–"}</p>
      {history.length > 0 && (
        <ul className="mt-3 space-y-1 text-sm text-slate-600">
          {history.map((h, i) => (
            <li key={`${h.date}-${i}`} className="flex justify-between">
              <span>Game {history.length - i}</span>
              <span className="font-semibold text-[#101B2D]">{format(h.v)} {unit}</span>
            </li>
          ))}
        </ul>
      )}
      {best > 0 && share && <ShareBest game={share.game} result={`${format(best)} ${unit}`} detail={share.detail} note="Your personal best, saved on this device." />}
      {best > 0 && (
        <button type="button" onClick={onReset} className="mt-3 text-xs font-bold text-slate-500 underline hover:text-red-700">
          Reset
        </button>
      )}
      <p className="mt-2 text-xs text-slate-400">Saved only on this device.</p>
    </div>
  );
}

export function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-600">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">{title}</p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

export function BigButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="min-w-44 rounded-2xl bg-[#FF8A36] px-8 py-4 font-display text-xl font-extrabold text-[#101B2D] shadow-lg shadow-orange-500/30 transition active:scale-95 hover:bg-[#ff9d57] disabled:opacity-50"
    >
      {children}
    </button>
  );
}
