"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import GameFrame from "./game-frame";
import { InfoCard } from "./mini-game-kit";
import { ShareResult } from "./game-extras";
import { HOWTO } from "../lib/howto";
import { LevelPicker, LevelStars, useGameLevel, type LevelResult } from "./level-picker";
import { buzz } from "../lib/haptics";
import { aiMove, applyMove, count, isDark, legalMoves, newBoard, other, rc, status, type Board, type Level, type Move, type Side } from "../lib/daam";

/*
 * Update 55: Daam (draughts). Play the computer (Easy, Normal, Hard) or a
 * friend on the same phone. Tap a piece, then a green square.
 * Wins are saved on this device only.
 */

type Opp = "ai" | "friend";
type Snapshot = { board: Board; turn: Side; quiet: number };
type Stats = { wins: Record<Level, number>; losses: number; draws: number };

const STATS_KEY = "helasportx-daam-v1";
const SQ = 100;
const LEVEL_NAME: Record<Level, string> = { easy: "Easy", normal: "Normal", hard: "Hard" };

function readStats(): Stats {
  try {
    const d = JSON.parse(window.localStorage.getItem(STATS_KEY) ?? "null");
    if (d && d.wins) return { wins: { easy: Number(d.wins.easy) || 0, normal: Number(d.wins.normal) || 0, hard: Number(d.wins.hard) || 0 }, losses: Number(d.losses) || 0, draws: Number(d.draws) || 0 };
  } catch {
    /* storage blocked */
  }
  return { wins: { easy: 0, normal: 0, hard: 0 }, losses: 0, draws: 0 };
}

function writeStats(s: Stats) {
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(s));
  } catch {
    /* storage blocked */
  }
}

export default function DaamGame() {
  const [opp, setOpp] = useState<Opp>("ai");
  const [level, setLevel] = useState<Level>("easy");
  // Update 56b: computer levels with stars (Normal opens after a win on Easy, Hard after a win on Normal)
  const lv = useGameLevel("daam");
  const [levelResult, setLevelResult] = useState<LevelResult | null>(null);
  const [board, setBoard] = useState<Board>(() => newBoard());
  const [turn, setTurn] = useState<Side>("w");
  const [quiet, setQuiet] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [lastMove, setLastMove] = useState<Move | null>(null);
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [msg, setMsg] = useState("");
  const [started, setStarted] = useState(false);
  const [stats, setStats] = useState<Stats | null>(null);
  const recorded = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => setStats(readStats()), 0);
    return () => clearTimeout(t);
  }, []);

  const moves = useMemo(() => legalMoves(board, turn), [board, turn]);
  const st = useMemo(() => status(board, turn, quiet), [board, turn, quiet]);
  const humanTurn = opp === "friend" || turn === "w";
  const movable = useMemo(() => new Set(moves.map((m) => m.from)), [moves]);
  const mustCapture = moves.length > 0 && moves[0].captures.length > 0;
  const targets = selected === null ? [] : moves.filter((m) => m.from === selected);

  const play = useCallback(
    (m: Move) => {
      setHistory((h) => [...h.slice(-40), { board, turn, quiet }]);
      const next = applyMove(board, m);
      setBoard(next);
      setLastMove(m);
      setSelected(null);
      setQuiet(m.captures.length ? 0 : quiet + 1);
      setTurn(other(turn));
      setMsg(m.captures.length ? `${m.captures.length === 1 ? "A piece" : `${m.captures.length} pieces`} taken!` : "");
      buzz(m.captures.length ? [25, 30, 25] : 12);
    },
    [board, turn, quiet],
  );

  const thinking = started && opp === "ai" && turn === "b" && !st.over;

  // Computer move
  useEffect(() => {
    if (!started || opp !== "ai" || turn !== "b" || st.over) return;
    const t = setTimeout(() => {
      const m = aiMove(board, level);
      if (m) play(m);
    }, 450);
    return () => clearTimeout(t);
  }, [started, opp, turn, st.over, board, level, play]);

  // Game over: save the result once
  useEffect(() => {
    if (!started || !st.over || recorded.current || opp !== "ai") return;
    recorded.current = true;
    const s = readStats();
    if (st.draw) s.draws += 1;
    else if (st.winner === "w") s.wins[level] += 1;
    else s.losses += 1;
    writeStats(s);
    const result = !st.draw && st.winner === "w" ? lv.finish(count(board, "w").total) : null;
    // Not cleared on re-run: `recorded` already stops this happening twice
    setTimeout(() => {
      setStats(s);
      if (result) setLevelResult(result);
    }, 0);
  }, [started, st, opp, level, lv, board]);

  const newGame = (o: Opp = opp, l: Level = level) => {
    setOpp(o);
    setLevel(l);
    setBoard(newBoard());
    setTurn("w");
    setQuiet(0);
    setSelected(null);
    setLastMove(null);
    setHistory([]);
    setMsg("");
    recorded.current = false;
    setLevelResult(null);
    setStarted(true);
  };

  const undo = () => {
    if (!history.length || thinking) return;
    // Against the computer, go back to your own last turn.
    const h = history.slice();
    let snap = h.pop();
    if (opp === "ai" && snap && snap.turn === "b" && h.length) snap = h.pop();
    if (!snap) return;
    setHistory(h);
    setBoard(snap.board);
    setTurn(snap.turn);
    setQuiet(snap.quiet);
    setSelected(null);
    setLastMove(null);
    setMsg("Move taken back.");
    recorded.current = false;
  };

  const tapSquare = (i: number) => {
    if (!started || st.over || !humanTurn || thinking) return;
    const target = targets.find((m) => m.path[m.path.length - 1] === i);
    if (target) {
      play(target);
      return;
    }
    const p = board[i];
    if (p && p.s === turn) {
      if (movable.has(i)) {
        setSelected(i);
        setMsg("");
      } else {
        setSelected(null);
        setMsg(mustCapture ? "You must take a piece! Tap a piece with a red ring." : "This piece cannot move right now.");
        buzz(40);
      }
      return;
    }
    setSelected(null);
  };

  const c = { w: count(board, "w"), b: count(board, "b") };
  const turnText = st.over
    ? st.draw
      ? "Draw: 60 moves without a capture"
      : opp === "ai"
        ? st.winner === "w"
          ? "🏆 You win!"
          : "The computer wins"
        : `🏆 ${st.winner === "w" ? "White" : "Black"} wins!`
    : thinking
      ? "Computer is thinking…"
      : opp === "ai"
        ? "Your move (white)"
        : `${turn === "w" ? "White" : "Black"} to move`;
  const lastTo = lastMove ? lastMove.path[lastMove.path.length - 1] : null;

  return (
    <div className="select-none">
      {/* Choices */}
      <div className="mb-3 flex flex-wrap gap-2">
        {(["ai", "friend"] as Opp[]).map((o) => (
          <button key={o} type="button" onClick={() => newGame(o, level)} aria-pressed={opp === o && started} className={`rounded-full px-4 py-2 text-sm font-bold ring-1 ${opp === o ? "bg-[#101B2D] text-white ring-[#101B2D]" : "bg-white text-[#101B2D] ring-slate-200"}`}>
            {o === "ai" ? "🤖 vs computer" : "👥 vs a friend"}
          </button>
        ))}
      </div>
      {opp === "ai" && (
        <LevelPicker
          gameId="daam"
          level={lv.level}
          stars={lv.stars}
          onPick={(n) => {
            lv.setLevel(n);
            setLevelResult(null);
            newGame("ai", (["easy", "normal", "hard"] as Level[])[n - 1]);
          }}
        />
      )}

      <GameFrame tapGuard={false} label="Daam game" howto={HOWTO.daam}>
        <div className="game-stage relative mx-auto aspect-square w-full max-w-[560px] overflow-hidden rounded-3xl border border-slate-200 bg-[#3f2a14] shadow-xl">
          <svg viewBox="0 0 800 800" className="block h-full w-full" role="img" aria-label={`Daam board. ${turnText}`}>
            {Array.from({ length: 64 }, (_, i) => {
              const [r, col] = rc(i);
              const dark = isDark(i);
              const isTarget = targets.some((m) => m.path[m.path.length - 1] === i);
              const wasMove = lastMove && (lastMove.from === i || lastTo === i);
              return (
                <g key={i} onPointerDown={(e) => { e.preventDefault(); tapSquare(i); }} style={{ cursor: dark ? "pointer" : "default" }}>
                  <rect x={col * SQ} y={r * SQ} width={SQ} height={SQ} fill={dark ? (wasMove ? "#8a5a2b" : "#6b4423") : "#e9d5a9"} />
                  {isTarget && <circle cx={col * SQ + 50} cy={r * SQ + 50} r="18" fill="#4ade80" opacity="0.9" />}
                </g>
              );
            })}
            {lastMove && lastMove.path.length > 1 &&
              lastMove.path.slice(0, -1).map((s) => {
                const [r, col] = rc(s);
                return <circle key={`p${s}`} cx={col * SQ + 50} cy={r * SQ + 50} r="6" fill="#fde047" pointerEvents="none" />;
              })}
            {board.map((p, i) => {
              if (!p) return null;
              const [r, col] = rc(i);
              const cx = col * SQ + 50;
              const cy = r * SQ + 50;
              const sel = selected === i;
              const canGo = humanTurn && started && !st.over && p.s === turn && movable.has(i);
              return (
                <g key={i} pointerEvents="none">
                  <circle cx={cx} cy={cy + 4} r="38" fill="#000" opacity="0.3" />
                  <circle cx={cx} cy={cy} r="38" fill={p.s === "w" ? "#f8fafc" : "#1f2937"} stroke={sel ? "#fde047" : canGo && mustCapture ? "#ef4444" : canGo ? "#4ade80" : p.s === "w" ? "#cbd5e1" : "#0f172a"} strokeWidth={sel || canGo ? 7 : 4} />
                  <circle cx={cx} cy={cy} r="26" fill="none" stroke={p.s === "w" ? "#cbd5e1" : "#374151"} strokeWidth="3" />
                  {p.k && <text x={cx} y={cy + 13} textAnchor="middle" fontSize="38">👑</text>}
                </g>
              );
            })}
          </svg>
          {!started && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/50 p-4 text-center">
              <p className="font-display text-3xl font-extrabold text-white">Daam</p>
              <button type="button" onClick={() => newGame()} className="rounded-2xl bg-[#FF8A36] px-8 py-4 font-display text-xl font-extrabold text-[#101B2D] active:scale-95">
                ▶ Start ({opp === "ai" ? `vs computer, ${LEVEL_NAME[level]}` : "vs a friend"})
              </button>
            </div>
          )}
        </div>

        <div className="mx-auto mt-3 flex max-w-[560px] flex-wrap items-center gap-2">
          <p className={`rounded-xl px-3 py-2 text-sm font-extrabold ${st.over ? "bg-[#fde047] text-[#101B2D]" : "bg-[#101B2D] text-white"}`}>{turnText}</p>
          <p className="text-sm text-slate-600">
            ⚪ {c.w.total} {c.w.kings ? `(${c.w.kings}👑)` : ""} · ⚫ {c.b.total} {c.b.kings ? `(${c.b.kings}👑)` : ""}
          </p>
          <div className="ml-auto flex gap-2">
            <button type="button" onClick={undo} disabled={!history.length || thinking || !started} className="rounded-xl bg-white px-3 py-2 text-sm font-bold text-[#101B2D] ring-1 ring-slate-200 disabled:opacity-40">↶ Undo</button>
            <button type="button" onClick={() => newGame()} className="rounded-xl bg-white px-3 py-2 text-sm font-bold text-[#101B2D] ring-1 ring-slate-200">↻ New game</button>
          </div>
          {msg && !st.over && <p className="w-full text-sm font-semibold text-[#FF8A36]">{msg}</p>}
          {mustCapture && humanTurn && !st.over && started && !msg && <p className="w-full text-sm font-semibold text-red-600">You must take: tap a piece with a red ring.</p>}
        </div>
      </GameFrame>

      {st.over && started && opp === "ai" && st.winner === "w" && (
        <div className="mt-4 rounded-3xl bg-[#101B2D] p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Victory</p>
          <p className="mt-1 font-display text-3xl font-extrabold">You beat the computer ({LEVEL_NAME[level]})!</p>
          <ShareResult game="HELASPORTX Daam" result={`Win vs ${LEVEL_NAME[level]}`} detail={`${c.w.total} pieces left`} />
          <LevelStars result={levelResult} level={lv.level} onNext={() => { if (levelResult?.opened) { lv.setLevel(levelResult.opened); setLevelResult(null); newGame("ai", (["easy", "normal", "hard"] as Level[])[levelResult.opened - 1]); } }} />
        </div>
      )}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Your record vs the computer</p>
          {stats ? (
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              {(["easy", "normal", "hard"] as Level[]).map((l) => (
                <li key={l} className="flex justify-between">
                  <span>Wins on {LEVEL_NAME[l]}</span>
                  <b className="text-[#101B2D]">{stats.wins[l]}</b>
                </li>
              ))}
              <li className="flex justify-between"><span>Losses</span><b className="text-[#101B2D]">{stats.losses}</b></li>
              <li className="flex justify-between"><span>Draws</span><b className="text-[#101B2D]">{stats.draws}</b></li>
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-400">Loading…</p>
          )}
        </div>
        <InfoCard title="Rules in this game">
          <p>8 × 8 board. Men move forward one square and can take forwards and backwards. Taking is compulsory, and you keep jumping with the same piece while you can. Reach the far side to become a king; kings move any distance.</p>
          <p className="mt-2 text-xs text-slate-400">Daam and draughts rules differ from place to place. This is the version used in this game.</p>
        </InfoCard>
      </div>
    </div>
  );
}
