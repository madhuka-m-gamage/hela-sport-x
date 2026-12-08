"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Athlete, Crowd, Floodlights } from "./game-art";
import Link from "next/link";
import GameFrame from "./game-frame";
import { HOWTO } from "../lib/howto";
import { LevelPicker, LevelStars, useGameLevel, type LevelResult } from "./level-picker";
import { OnlineRanking } from "./arena-online";
import { SPRINT_LEVELS } from "../lib/game-levels";
import { awardBadges, bumpCount, type BadgeId } from "../lib/game-badges";
import { BadgeShelf, NewBadges, ShareBest, ShareResult, TryForReal } from "./game-extras";

/*
 * Update 42: HELASPORTX 100 m sprint mini-game.
 * Tap LEFT and RIGHT one after the other (or the F and J keys / arrow keys)
 * to run. The faster you alternate, the faster you go. Tapping before "GO!"
 * is a false start. Best time and friends results stay on this device.
 *
 * Simple model: running speed follows your tapping speed (about 0.95 m/s
 * per tap per second, top speed 12.4 m/s) with a short build-up, so a very
 * fast and steady tapper can get near the world record, but it is rare.
 */

const MEN_WR = 9.58; // Usain Bolt (JAM), Berlin 2009 - World Athletics
const WOMEN_WR = 10.49; // Florence Griffith-Joyner (USA), Indianapolis 1988 - World Athletics
const STORE = "helasportx-sprint-v1";
const VMAX = 12.4;
const TAU = 0.55;
const WINDOW = 0.8;
const RUNS_EACH = 2;

type Phase = "ready" | "set" | "go" | "finished" | "false";
type Side = "L" | "R";
type Run = { s: number; date: string };
type Player = { name: string; runs: number[] };
type FriendsGame = { players: Player[]; turn: number };

function readStore(key: string = STORE): { best: number; runs: Run[] } {
  try {
    const raw = window.localStorage.getItem(key);
    const data = raw ? JSON.parse(raw) : null;
    if (data && typeof data.best === "number" && Array.isArray(data.runs)) return { best: data.best, runs: data.runs.slice(0, 5) };
  } catch {
    /* storage blocked */
  }
  return { best: 0, runs: [] };
}

function writeStore(best: number, runs: Run[], key: string = STORE) {
  try {
    window.localStorage.setItem(key, JSON.stringify({ best, runs: runs.slice(0, 5) }));
  } catch {
    /* storage blocked */
  }
}

const bestOf = (p: Player) => (p.runs.length ? Math.min(...p.runs) : 0);
const done = (g: FriendsGame) => g.players.every((p) => p.runs.length >= RUNS_EACH);
const ranked = (g: FriendsGame) => [...g.players].sort((a, b) => (bestOf(a) || 999) - (bestOf(b) || 999));

function addRun(g: FriendsGame, s: number): FriendsGame {
  const players = g.players.map((p, i) => (i === g.turn ? { ...p, runs: [...p.runs, s] } : p));
  const minDone = Math.min(...players.map((p) => p.runs.length));
  let turn = g.turn;
  for (let step = 1; step <= players.length; step += 1) {
    const i = (g.turn + step) % players.length;
    if (players[i].runs.length === minDone && minDone < RUNS_EACH) {
      turn = i;
      break;
    }
  }
  return { players, turn };
}

function verdict(s: number) {
  if (s < MEN_WR) return "Faster than Usain Bolt's 9.58! Incredible fingers!";
  if (s < WOMEN_WR) return "Faster than the women's world record (10.49)!";
  if (s < 11) return "World-class speed. Keep the rhythm steady.";
  if (s < 13) return "Quick! Try to tap left-right even faster.";
  return "Good run. Alternate left and right without a pause.";
}

export default function SprintGame() {
  const [phase, setPhase] = useState<Phase>("ready");
  const [pos, setPos] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [clock, setClock] = useState(0);
  const [result, setResult] = useState<number | null>(null);
  const [best, setBest] = useState(0);
  const [runs, setRuns] = useState<Run[]>([]);
  const [newBest, setNewBest] = useState(false);
  const [newBadges, setNewBadges] = useState<BadgeId[]>([]);
  const [badgeTick, setBadgeTick] = useState(0);
  const [friends, setFriends] = useState<FriendsGame | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [draftNames, setDraftNames] = useState<string[]>([]);
  const [lastSide, setLastSide] = useState<Side | null>(null);

  // Update 57: levels (Level 1 keeps the old best)
  const lv = useGameLevel("sprint");
  const kRef = useRef(SPRINT_LEVELS[0].k);
  useEffect(() => {
    kRef.current = SPRINT_LEVELS[lv.level - 1].k;
  }, [lv.level]);
  const [levelResult, setLevelResult] = useState<LevelResult | null>(null);
  const taps = useRef<number[]>([]);
  const last = useRef<Side | null>(null);
  const goAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  // Update 64/65: the game frame stops page scrolling while the race is on

  useEffect(() => {
    const t = setTimeout(() => {
      const st = readStore(lv.bestKey);
      setBest(st.best);
      setRuns(st.runs);
    }, 0);
    return () => clearTimeout(t);
  }, [lv.bestKey]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const finish = useCallback(
    (time: number) => {
      const s = Math.round(time * 100) / 100;
      setResult(s);
      setPhase("finished");
      const badges: BadgeId[] = ["sprint-first"];
      if (s < 13) badges.push("sprint-13");
      if (s < 11) badges.push("sprint-11");
      if (s < MEN_WR) badges.push("sprint-wr");
      bumpCount("sprint");
      if (friends && !done(friends)) {
        setFriends(addRun(friends, s));
      } else {
        const st = readStore(lv.bestKey);
        const isBest = st.best === 0 || s < st.best;
        const nextBest = isBest ? s : st.best;
        const nextRuns = [{ s, date: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" }) }, ...st.runs].slice(0, 5);
        writeStore(nextBest, nextRuns, lv.bestKey);
        setLevelResult(lv.finish(s));
        setBest(nextBest);
        setRuns(nextRuns);
        setNewBest(isBest);
      }
      setNewBadges(awardBadges(badges));
      setBadgeTick((t) => t + 1);
    },
    [friends, lv],
  );

  // Update 64b: the running loop always calls the latest finish() without restarting
  // (before, every frame restarted the loop at 0 m, so the athlete stood still).
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  // Running loop.
  useEffect(() => {
    if (phase !== "go") return;
    let id = 0;
    let prev = performance.now();
    let x = 0;
    let v = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const t = (now - goAt.current) / 1000;
      taps.current = taps.current.filter((ts) => now - ts <= WINDOW * 1000);
      const rate = taps.current.length / WINDOW;
      const target = Math.min(VMAX, kRef.current * rate);
      v += (target - v) * (1 - Math.exp(-dt / TAU));
      x += v * dt;
      if (x >= 100) {
        // exact crossing time inside this frame
        const over = (x - 100) / Math.max(v, 0.1);
        setPos(100);
        setSpeed(v);
        setClock(t - over);
        finishRef.current(t - over);
        return;
      }
      if (t > 60) {
        setPhase("ready");
        return;
      }
      setPos(x);
      setSpeed(v);
      setClock(t);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase]);

  const start = useCallback(() => {
    if (friends && done(friends)) return;
    if (timer.current) clearTimeout(timer.current);
    taps.current = [];
    last.current = null;
    setLastSide(null);
    setPos(0);
    setSpeed(0);
    setClock(0);
    setResult(null);
    setNewBest(false);
    setNewBadges([]);
    setLevelResult(null);
    // Update 64: bring the track and the buttons into view before the race
    stageRef.current?.scrollIntoView({ block: "center" });
    setPhase("set");
    // Random wait like a real starter: 1.2 to 2.6 seconds.
    timer.current = setTimeout(() => {
      goAt.current = performance.now();
      setPhase("go");
    }, 1200 + Math.random() * 1400);
  }, [friends]);

  /* Update 65: Stop: back to the blocks, nothing is counted. */
  const stopGo = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    taps.current = [];
    last.current = null;
    setLastSide(null);
    setPos(0);
    setSpeed(0);
    setClock(0);
    setPhase("ready");
  }, []);

  const tap = useCallback(
    (side: Side) => {
      if (phase === "set") {
        if (timer.current) clearTimeout(timer.current);
        setPhase("false");
        return;
      }
      if (phase !== "go") return;
      if (last.current === side) return; // must alternate left and right
      last.current = side;
      setLastSide(side);
      taps.current.push(performance.now());
    },
    [phase],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (e.repeat) return;
      if (e.code === "KeyF" || e.code === "ArrowLeft") {
        e.preventDefault();
        tap("L");
      } else if (e.code === "KeyJ" || e.code === "ArrowRight") {
        e.preventDefault();
        tap("R");
      } else if ((e.code === "Space" || e.code === "Enter") && (phase === "ready" || phase === "finished" || phase === "false")) {
        e.preventDefault();
        start();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tap, start, phase]);

  // Track drawing: 0 m at x=60, 100 m at x=940.
  const X = (m: number) => 60 + (Math.min(Math.max(m, 0), 100) / 100) * 880;
  const ghost = (wr: number) => (phase === "go" || phase === "finished" ? Math.min(100, (clock / wr) * 100) : 0);
  const current = friends && !done(friends) ? friends.players[friends.turn] : null;
  const running = phase === "go";
  const leg = Math.floor(pos * 1.6) % 2 === 0;

  return (
    <div className="select-none">
      {current && (
        <div className="game-turn mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#FF8A36] px-5 py-3 text-[#101B2D]">
          <p className="font-display text-lg font-extrabold">{current.name}&apos;s turn</p>
          <p className="text-sm font-bold">Run {current.runs.length + 1} of {RUNS_EACH}</p>
        </div>
      )}

      <LevelPicker gameId="sprint" level={lv.level} stars={lv.stars} disabled={phase === "set" || phase === "go"} onPick={(n) => { lv.setLevel(n); setLevelResult(null); }} />
      {/* Update 53: landscape view + full screen */}
      <GameFrame playing={phase === "set" || phase === "go"} onStop={phase === "set" || phase === "go" ? stopGo : null} label="Sprint game" howto={HOWTO.sprint}>
      <div ref={stageRef} className="game-stage relative overflow-hidden rounded-3xl border border-slate-200 bg-[#101B2D] shadow-xl">
        <svg viewBox="0 0 1000 300" className="block h-auto w-full" aria-hidden="true">
          <rect width="1000" height="120" fill="#1A2840" />
          <Floodlights xs={[60, 940]} top={4} bottom={110} />
          <Crowd y={30} rows={5} gap={15} opacity={0.6} shift={pos * 6} />
          <rect y="120" width="1000" height="180" fill="#c2603b" />
          {[150, 200, 250].map((y) => (
            <line key={y} x1="0" y1={y} x2="1000" y2={y} stroke="#ffffff" strokeOpacity="0.5" strokeWidth="2" />
          ))}
          <line x1={X(0)} y1="120" x2={X(0)} y2="300" stroke="#ffffff" strokeWidth="4" />
          <line x1={X(100)} y1="120" x2={X(100)} y2="300" stroke="#ffffff" strokeWidth="6" />
          {[25, 50, 75].map((m) => (
            <text key={m} x={X(m)} y="140" textAnchor="middle" fontSize="14" fill="#ffffff" fillOpacity="0.7" fontWeight="700">{m} m</text>
          ))}
          <text x={X(100)} y="112" textAnchor="middle" fontSize="16" fill="#ffffff" fontWeight="800">FINISH</text>

          {/* ghosts at world-record pace (average speed) */}
          <g opacity="0.75">
            <circle cx={X(ghost(MEN_WR))} cy="175" r="10" fill="#4ade80" />
            <text x={X(ghost(MEN_WR)) + 16} y="180" fontSize="13" fill="#4ade80" fontWeight="800">WR 9.58</text>
            <circle cx={X(ghost(WOMEN_WR))} cy="225" r="10" fill="#FF8A36" />
            <text x={X(ghost(WOMEN_WR)) + 16} y="230" fontSize="13" fill="#FF8A36" fontWeight="800">WR 10.49</text>
          </g>

          {/* runner (Update 57: drawn athlete) */}
          <Athlete x={X(pos)} y={278} scale={0.95} pose={running ? (leg ? "run1" : "run2") : "stand"} kit={{ vest: "#FF8A36" }} />
          {phase === "finished" && result !== null && (
            <g>
              <rect x="390" y="10" width="220" height="44" rx="10" fill="#fde047" />
              <text x="500" y="41" textAnchor="middle" fontSize="26" fontWeight="900" fill="#101B2D">{result.toFixed(2)} s</text>
            </g>
          )}
        </svg>

        <div className="absolute left-3 top-3 rounded-xl bg-black/30 px-3 py-2 text-white backdrop-blur sm:left-5 sm:top-5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Time</p>
          <p className="font-display text-2xl font-extrabold tabular-nums">{clock.toFixed(2)} s</p>
        </div>
        <div className="absolute right-3 top-3 rounded-xl bg-black/30 px-3 py-2 text-right text-white backdrop-blur sm:right-5 sm:top-5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Speed</p>
          <p className="font-display text-lg font-extrabold tabular-nums">{(speed * 3.6).toFixed(1)} km/h</p>
        </div>
        {(phase === "set" || phase === "false") && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <p className={`rounded-2xl px-6 py-3 font-display text-3xl font-extrabold ${phase === "false" ? "bg-red-600 text-white" : "bg-white text-[#101B2D]"}`}>
              {phase === "false" ? "False start!" : "Set… wait for GO"}
            </p>
          </div>
        )}
        {/* Update 64: the left and right halves of the track are tap pads too */}
        {(phase === "go" || phase === "set") && (
          <div className="game-tap absolute inset-0 z-10 grid grid-cols-2">
            {(["L", "R"] as Side[]).map((side) => (
              <button
                key={side}
                type="button"
                aria-label={side === "L" ? "Left foot" : "Right foot"}
                onPointerDown={(e) => {
                  e.preventDefault();
                  tap(side);
                }}
                className="game-tap h-full w-full bg-transparent"
              />
            ))}
          </div>
        )}
        {phase === "go" && clock < 0.6 && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <p className="rounded-2xl bg-[#4ade80] px-8 py-3 font-display text-4xl font-extrabold text-[#101B2D]">GO!</p>
          </div>
        )}
      </div>

      {/* Controls */}
      {phase === "go" || phase === "set" ? (
        <div className="mt-4 grid grid-cols-2 gap-3">
          {(["L", "R"] as Side[]).map((side) => (
            <button
              key={side}
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                tap(side);
              }}
              className={`game-tap game-pad touch-none rounded-3xl py-10 font-display text-2xl font-extrabold shadow-lg transition active:scale-95 sm:py-12 ${
                lastSide === side ? "bg-slate-300 text-slate-600" : "bg-[#FF8A36] text-[#101B2D]"
              }`}
            >
              {side === "L" ? "◀ LEFT" : "RIGHT ▶"}
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={start}
            disabled={Boolean(friends && done(friends))}
            className="min-w-44 rounded-2xl bg-[#FF8A36] px-8 py-4 font-display text-xl font-extrabold text-[#101B2D] shadow-lg shadow-orange-500/30 transition active:scale-95 hover:bg-[#ff9d57] disabled:opacity-50"
          >
            {phase === "ready" ? "On your marks" : phase === "false" ? "Try again" : "Run again"}
          </button>
          {phase === "finished" && (
            <Link href="/games" className="rounded-2xl border border-slate-300 bg-white px-5 py-4 font-bold text-[#101B2D] hover:border-[#101B2D]">
              Choose another game
            </Link>
          )}
          <p className="text-sm text-slate-600">
            {phase === "ready" && "Wait for GO, then tap LEFT and RIGHT one after the other, as fast as you can. Keyboard: F and J, or the arrow keys."}
            {phase === "false" && "You tapped before GO. Wait for the green GO!"}
            {phase === "finished" && result !== null && verdict(result)}
          </p>
        </div>
      )}

      </GameFrame>

      {phase === "finished" && result !== null && (
        <div className="mt-5 rounded-3xl bg-[#101B2D] p-5 text-white sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">{newBest ? "New personal best!" : "Your time"}</p>
          <p className="mt-1 font-display text-5xl font-extrabold">{result.toFixed(2)} s</p>
          <NewBadges ids={newBadges} />
          <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            <p className="rounded-xl bg-white/10 px-4 py-3">
              Men&apos;s world record (9.58 s): <b>{result < MEN_WR ? `beaten by ${(MEN_WR - result).toFixed(2)} s` : `${(result - MEN_WR).toFixed(2)} s slower`}</b>
            </p>
            <p className="rounded-xl bg-white/10 px-4 py-3">
              Women&apos;s world record (10.49 s): <b>{result < WOMEN_WR ? `beaten by ${(WOMEN_WR - result).toFixed(2)} s` : `${(result - WOMEN_WR).toFixed(2)} s slower`}</b>
            </p>
          </div>
          {!friends && <ShareResult game="HELASPORTX 100 m sprint" result={`${result.toFixed(2)} s`} detail="100 m tap sprint" />}
          {!friends && result < 13 && <TryForReal sport="athletics" />}
        </div>
      )}

      {/* Friends */}
      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6" aria-label="Race with friends">
        {!friends ? (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Race with friends</p>
            <p className="mt-1 font-display text-xl font-bold text-[#101B2D]">Take turns on this phone: {RUNS_EACH} runs each, fastest time wins</p>
            <form
              className="mt-4 flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const name = nameDraft.replace(/[<>]/g, "").trim().slice(0, 16);
                if (!name || draftNames.length >= 8 || draftNames.includes(name)) return;
                setDraftNames([...draftNames, name]);
                setNameDraft("");
              }}
            >
              <input
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Player name or nickname"
                maxLength={16}
                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 text-base outline-none focus:border-[#FF8A36]"
              />
              <button className="rounded-xl bg-[#101B2D] px-5 py-3 text-sm font-bold text-white hover:bg-[#1A2840]">Add player</button>
            </form>
            {draftNames.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {draftNames.map((n) => (
                  <li key={n} className="flex items-center gap-2 rounded-full bg-[#F5F7FA] px-3 py-1.5 text-sm font-semibold text-[#101B2D]">
                    {n}
                    <button type="button" aria-label={`Remove ${n}`} onClick={() => setDraftNames(draftNames.filter((x) => x !== n))} className="text-slate-400 hover:text-red-600">×</button>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              disabled={draftNames.length < 2}
              onClick={() => {
                setFriends({ players: draftNames.map((name) => ({ name, runs: [] })), turn: 0 });
                setPhase("ready");
                setResult(null);
              }}
              className="mt-4 rounded-xl bg-[#FF8A36] px-6 py-3 text-sm font-bold text-[#101B2D] hover:bg-[#ff9d57] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Start the race ({draftNames.length} players)
            </button>
            <p className="mt-2 text-xs text-slate-400">2 to 8 players. Names are not saved or sent anywhere.</p>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Results</p>
                <p className="mt-1 font-display text-xl font-bold text-[#101B2D]">
                  {done(friends) ? `🏆 ${ranked(friends)[0].name} wins in ${bestOf(ranked(friends)[0]).toFixed(2)} s!` : "Fastest time counts"}
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setFriends({ players: friends.players.map((p) => ({ ...p, runs: [] })), turn: 0 })} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-[#101B2D] hover:border-[#101B2D]">Race again</button>
                <button type="button" onClick={() => { setFriends(null); setDraftNames(friends.players.map((p) => p.name)); }} className="rounded-xl px-4 py-2 text-sm font-bold text-slate-500 hover:text-[#101B2D]">Change players</button>
              </div>
            </div>
            <ol className="mt-4 grid gap-2">
              {ranked(friends).map((p, i) => (
                <li key={p.name} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${i === 0 && bestOf(p) > 0 ? "bg-[#101B2D] text-white" : "bg-[#F5F7FA] text-[#101B2D]"}`}>
                  <span className="w-8 font-display text-xl font-extrabold">{["🥇", "🥈", "🥉"][i] ?? `${i + 1}.`}</span>
                  <span className="min-w-0 flex-1 truncate font-bold">{p.name}</span>
                  <span className="hidden text-xs opacity-70 sm:inline">{p.runs.map((t) => t.toFixed(2)).join(" · ") || "no runs yet"}</span>
                  <span className="font-display text-lg font-extrabold">{bestOf(p) > 0 ? `${bestOf(p).toFixed(2)} s` : "–"}</span>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      <LevelStars result={levelResult} level={lv.level} onNext={() => { if (levelResult?.opened) { lv.setLevel(levelResult.opened); setLevelResult(null); } }} />
      <OnlineRanking game="sprint" level={lv.level} format={(v) => v.toFixed(2)} />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Your best 100 m (Level {lv.level})</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-[#101B2D]">{best > 0 ? `${best.toFixed(2)} s` : "–"}</p>
          {runs.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-slate-600">
              {runs.map((r, i) => (
                <li key={`${r.date}-${i}`} className="flex justify-between">
                  <span>Run {runs.length - i}</span>
                  <span className="font-semibold text-[#101B2D]">{r.s.toFixed(2)} s</span>
                </li>
              ))}
            </ul>
          )}
          {best > 0 && <ShareBest game="HELASPORTX 100 m sprint" result={`${best.toFixed(2)} s`} detail="My best 100 m" note="Your personal best, saved on this device." />}
          {best > 0 && (
            <button
              type="button"
              onClick={() => {
                writeStore(0, [], lv.bestKey);
                setBest(0);
                setRuns([]);
              }}
              className="mt-3 text-xs font-bold text-slate-500 underline hover:text-red-700"
            >
              Reset my times
            </button>
          )}
          <p className="mt-2 text-xs text-slate-400">Saved only on this device.</p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-600">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">The real records</p>
          <p className="mt-2">
            <b className="text-[#101B2D]">Men: 9.58 s</b>, Usain Bolt (Jamaica), Berlin 2009.
          </p>
          <p>
            <b className="text-[#101B2D]">Women: 10.49 s</b>, Florence Griffith-Joyner (USA), Indianapolis 1988.
          </p>
          <p className="mt-2 text-xs text-slate-400">Source: World Athletics. The green and orange dots run at record average speed. This is a game; the running model is simplified.</p>
        </div>
      </div>

      <BadgeShelf game="sprint" refreshKey={badgeTick} />
    </div>
  );
}
