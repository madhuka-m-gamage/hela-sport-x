"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Athlete, Crowd } from "./game-art";
import GameFrame from "./game-frame";
import { HOWTO } from "../lib/howto";
import { LevelPicker, LevelStars, useGameLevel, type LevelResult } from "./level-picker";
import { OnlineRanking } from "./arena-online";
import { AGILITY_LEVELS } from "../lib/game-levels";
import { BestCard, BigButton, FriendsPanel, InfoCard, ResultBox, TurnBanner, friendsDone, friendsRecord, useLocalBest, type FriendsGame } from "./mini-game-kit";
import { JUMP_TIME, LIVES, doJump, moveLane, newRun, step, type Run } from "../lib/agility";

/*
 * Update 54: agility run. 3 lanes, the speed keeps rising.
 * Orange cones: change lane. White hurdles: jump or change lane.
 * 3 hits and the run is over. Score = metres run. Saved on this device only.
 */

const EACH = 2;
const LANE_Y = [118, 176, 234];
const RUNNER_X = 150;
const PX_PER_M = 21;

type Phase = "ready" | "count" | "run" | "over";

export default function AgilityGame() {
  const [phase, setPhase] = useState<Phase>("ready");
  const [run, setRun] = useState<Run>(() => newRun());
  const [count, setCount] = useState(3);
  const [result, setResult] = useState<number | null>(null);
  const [isBest, setIsBest] = useState(false);
  const [friends, setFriends] = useState<FriendsGame | null>(null);
  // Update 56b: levels (Level 1 keeps the old best)
  const lv = useGameLevel("agility");
  const cfg = AGILITY_LEVELS[lv.level - 1];
  const [levelResult, setLevelResult] = useState<LevelResult | null>(null);
  const store = useLocalBest(lv.bestKey, false);

  const runRef = useRef<Run>(run);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  const finish = useCallback(
    (r: Run) => {
      const m = Math.round(r.dist);
      setResult(m);
      setPhase("over");
      if (friends && !friendsDone(friends, EACH)) setFriends(friendsRecord(friends, m, EACH));
      else {
        setIsBest(store.save(m));
        setLevelResult(lv.finish(m));
      }
    },
    [friends, store, lv],
  );
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  useEffect(() => {
    if (phase !== "run") return;
    let id = 0;
    let prev = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const r = step(runRef.current, dt);
      runRef.current = r;
      setRun(r);
      if (r.over) {
        finishRef.current(r);
        return;
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase]);

  const friendsOver = Boolean(friends && friendsDone(friends, EACH));

  const start = useCallback(() => {
    if (friendsOver) return;
    if (timer.current) clearInterval(timer.current);
    const r = newRun(cfg.start, cfg.max, cfg.accel);
    setLevelResult(null);
    runRef.current = r;
    setRun(r);
    setResult(null);
    setIsBest(false);
    setCount(3);
    setPhase("count");
    let n = 3;
    timer.current = setInterval(() => {
      n -= 1;
      setCount(n);
      if (n <= 0) {
        if (timer.current) clearInterval(timer.current);
        setPhase("run");
      }
    }, 600);
  }, [friendsOver, cfg]);

  /* Update 65: Stop: back to the start, nothing is counted. */
  const stopGo = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    const r = newRun(cfg.start, cfg.max, cfg.accel);
    runRef.current = r;
    setRun(r);
    setResult(null);
    setPhase("ready");
  }, [cfg]);

  const act = useCallback(
    (a: "up" | "down" | "jump") => {
      if (phase !== "run") return;
      const r = runRef.current;
      const next = a === "jump" ? doJump(r) : moveLane(r, a === "up" ? -1 : 1);
      runRef.current = next;
      setRun(next);
    },
    [phase],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (e.repeat) return;
      if (e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        act("up");
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        act("down");
      } else if (e.code === "Space") {
        e.preventDefault();
        if (phase === "run") act("jump");
        else if (phase === "ready" || phase === "over") start();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [act, start, phase]);

  const inAir = run.t < run.airUntil;
  const jumpK = inAir ? 1 - (run.airUntil - run.t) / JUMP_TIME : 0;
  const lift = inAir ? Math.sin(Math.PI * jumpK) * 34 : 0;
  const blink = run.t < run.safeUntil && Math.floor(run.t * 10) % 2 === 0;
  const leg = Math.floor(run.dist * 1.5) % 2 === 0;
  const offset = (run.dist * PX_PER_M) % 60;

  return (
    <div className="select-none">
      <TurnBanner game={friends} each={EACH} word="Run" />
      <LevelPicker gameId="agility" level={lv.level} stars={lv.stars} disabled={phase === "run" || phase === "count"} onPick={(n) => { lv.setLevel(n); setLevelResult(null); setPhase("ready"); }} />
      <GameFrame playing={phase === "count" || phase === "run"} onStop={phase === "count" || phase === "run" ? stopGo : null} label="Agility run game" howto={HOWTO.agility}>
        <div
          className="game-stage relative touch-none overflow-hidden rounded-3xl border border-slate-200 bg-[#101B2D] shadow-xl"
          onPointerDown={(e) => {
            swipe.current = { x: e.clientX, y: e.clientY };
          }}
          onPointerUp={(e) => {
            const s = swipe.current;
            swipe.current = null;
            if (!s || phase !== "run") return;
            const dy = e.clientY - s.y;
            if (dy < -25) act("up");
            else if (dy > 25) act("down");
            else act("jump");
          }}
        >
          <svg viewBox="0 0 1000 280" className="block h-auto w-full" aria-hidden="true">
            <rect width="1000" height="88" fill="#1A2840" />
            <Crowd y={22} rows={4} gap={14} opacity={0.55} shift={run.dist * 8} />
            <rect y="88" width="1000" height="192" fill="#166534" />
            {LANE_Y.map((y) => (
              <rect key={y} x="0" y={y - 24} width="1000" height="48" fill="#15803d" stroke="#ffffff" strokeOpacity="0.35" strokeWidth="2" />
            ))}
            {Array.from({ length: 18 }, (_, i) => (
              <line key={i} x1={i * 60 - offset} y1="94" x2={i * 60 - offset} y2="262" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="2" />
            ))}
            {run.obstacles.map((o) => {
              const px = RUNNER_X + o.x * PX_PER_M;
              if (px < -30 || px > 1030) return null;
              const y = LANE_Y[o.lane] + 14;
              return o.kind === "cone" ? (
                <g key={o.id} transform={`translate(${px} ${y})`} opacity={o.hit ? 0.35 : 1}>
                  <polygon points="-11,0 11,0 3,-28 -3,-28" fill="#FF8A36" />
                  <rect x="-7" y="-17" width="14" height="4" fill="#ffffff" />
                  <rect x="-14" y="-2" width="28" height="4" rx="1" fill="#c2410c" />
                </g>
              ) : (
                <g key={o.id} transform={`translate(${px} ${y})`} opacity={o.hit ? 0.35 : 1}>
                  <line x1="-12" y1="0" x2="-12" y2="-20" stroke="#cbd5e1" strokeWidth="3" />
                  <line x1="12" y1="0" x2="12" y2="-20" stroke="#cbd5e1" strokeWidth="3" />
                  <rect x="-16" y="-24" width="32" height="6" fill="#f8fafc" />
                </g>
              );
            })}
            {!blink && (
              <Athlete x={RUNNER_X} y={LANE_Y[run.lane] + 20 - lift} shadowY={LANE_Y[run.lane] + 20} scale={0.72} pose={inAir ? "hurdle" : phase === "run" ? (leg ? "run1" : "run2") : "stand"} kit={{ vest: "#fde047", shorts: "#101B2D" }} />
            )}
          </svg>

          <div className="pointer-events-none absolute left-2 top-2 rounded-lg bg-black/30 px-2 py-1 sm:px-3 sm:py-2 text-white backdrop-blur sm:left-5 sm:top-5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Distance</p>
            <p className="font-display text-base font-extrabold tabular-nums sm:text-2xl">{Math.round(run.dist)} m</p>
          </div>
          <div className="pointer-events-none absolute right-2 top-2 rounded-lg bg-black/30 px-2 py-1 sm:px-3 sm:py-2 text-right text-white backdrop-blur sm:right-5 sm:top-5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Lives · speed</p>
            <p className="font-display text-sm font-extrabold sm:text-lg">
              {"❤️".repeat(Math.max(0, run.lives))}
              {"🤍".repeat(Math.max(0, LIVES - run.lives))} <span className="text-sm">{run.speed.toFixed(1)} m/s</span>
            </p>
          </div>
          {phase === "count" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/40">
              <p className="rounded-2xl bg-white px-8 py-3 font-display text-4xl font-extrabold text-[#101B2D]">{count > 0 ? count : "GO!"}</p>
            </div>
          )}
          {phase === "over" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30">
              <p className="rounded-2xl bg-[#fde047] px-6 py-3 font-display text-3xl font-extrabold text-[#101B2D]">{result} m</p>
            </div>
          )}
        </div>

        {phase === "run" || phase === "count" ? (
          <div className="mt-4 grid grid-cols-3 gap-3">
            <button type="button" onPointerDown={(e) => { e.preventDefault(); act("up"); }} className="touch-none rounded-3xl bg-[#FF8A36] py-8 font-display text-xl font-extrabold text-[#101B2D] shadow-lg active:scale-95">▲ LANE UP</button>
            <button type="button" onPointerDown={(e) => { e.preventDefault(); act("jump"); }} className="touch-none rounded-3xl bg-[#4ade80] py-8 font-display text-xl font-extrabold text-[#101B2D] shadow-lg active:scale-95">JUMP</button>
            <button type="button" onPointerDown={(e) => { e.preventDefault(); act("down"); }} className="touch-none rounded-3xl bg-[#FF8A36] py-8 font-display text-xl font-extrabold text-[#101B2D] shadow-lg active:scale-95">LANE DOWN ▼</button>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <BigButton onClick={start} disabled={friendsOver}>{phase === "ready" ? "Start run" : "Run again"}</BigButton>
            <p className="text-sm text-slate-600">
              {phase === "ready" && "Orange cones: change lane. White hurdles: JUMP or change lane. 3 hits and the run ends. Swipe up or down on the picture, tap it to jump. Keyboard: arrows and space."}
              {phase === "over" && result !== null && `You cleared ${run.cleared} obstacles. Look ahead and move early!`}
            </p>
          </div>
        )}
      </GameFrame>

      {phase === "over" && result !== null && (
        <ResultBox
          label={isBest ? "New personal best!" : "Your run"}
          value={`${result} m`}
          lines={[`Obstacles cleared: ${run.cleared}`, `Top speed: ${run.speed.toFixed(1)} m/s`]}
          share={friends ? undefined : { game: "HELASPORTX agility run", result: `${result} m`, detail: `${run.cleared} obstacles cleared` }}
          sport="athletics"
          showTry={!friends && result >= 300}
        />
      )}

      <OnlineRanking game="agility" level={lv.level} format={(v) => String(Math.round(v))} />

      <FriendsPanel game={friends} setGame={setFriends} each={EACH} title={`Take turns on this phone: ${EACH} runs each, longest wins`} unit="m" lowerIsBetter={false} format={(v) => String(Math.round(v))} />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <LevelStars result={levelResult} level={lv.level} onNext={() => { if (levelResult?.opened) { lv.setLevel(levelResult.opened); setLevelResult(null); setPhase("ready"); } }} />
        </div>
        <BestCard title={`Your best agility run (Level ${lv.level})`} best={store.best} history={store.history} format={(v) => String(Math.round(v))} unit="m" onReset={store.reset} share={{ game: "HELASPORTX agility run", detail: "My best agility run" }} />
        <InfoCard title="Agility in real sport">
          <p>Agility means changing direction fast while staying in control. Footballers, rugby, netball, cricket and badminton players all train it.</p>
          <p className="mt-1">Coaches use cone drills (like the T-test or the 5-10-5 shuttle) and ladder drills. Warm up first and train on a safe, flat surface.</p>
          <p className="mt-2 text-xs text-slate-400">This is a game; it does not measure your real agility.</p>
        </InfoCard>
      </div>
    </div>
  );
}
