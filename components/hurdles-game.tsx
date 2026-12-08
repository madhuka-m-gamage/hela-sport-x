"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Athlete, Crowd, Floodlights } from "./game-art";
import GameFrame from "./game-frame";
import { HOWTO } from "../lib/howto";
import { LevelPicker, LevelStars, useGameLevel, type LevelResult } from "./level-picker";
import { OnlineRanking } from "./arena-online";
import { HURDLES_LEVELS } from "../lib/game-levels";
import { BestCard, BigButton, FriendsPanel, InfoCard, ResultBox, TurnBanner, friendsDone, friendsRecord, useLocalBest, type FriendsGame } from "./mini-game-kit";

/*
 * Update 43: 110 m hurdles. Tap LEFT and RIGHT one after the other to run,
 * press JUMP just before each hurdle. Hitting a hurdle slows you down a lot.
 * 10 hurdles, real spacing: first at 13.72 m, then every 9.14 m.
 */

const WR = 12.75; // Ja'Kobe Tharp (USA), Eugene, June 2026 (pending ratification in Aug 2026)
const OLD_WR = 12.8; // Aries Merritt (USA), Brussels 2012
const HURDLES = Array.from({ length: 10 }, (_, i) => 13.72 + 9.14 * i);
const VMAX = 10.3;
const TAU = 0.55;
const WINDOW = 0.8;
const EACH = 2;

type Phase = "ready" | "set" | "go" | "finished" | "false";
type Side = "L" | "R";

const fmt = (v: number) => v.toFixed(2);

export default function HurdlesGame() {
  const [phase, setPhase] = useState<Phase>("ready");
  // Update 64/65: the game frame stops page scrolling while the race is on
  const [pos, setPos] = useState(0);
  const [height, setHeight] = useState(0);
  const [clock, setClock] = useState(0);
  const [hits, setHits] = useState(0);
  const [knocked, setKnocked] = useState<number[]>([]);
  const [result, setResult] = useState<number | null>(null);
  const [isBest, setIsBest] = useState(false);
  const [lastSide, setLastSide] = useState<Side | null>(null);
  const [friends, setFriends] = useState<FriendsGame | null>(null);
  // Update 57: levels (Level 1 keeps the old best)
  const lv = useGameLevel("hurdles");
  const cfgRef = useRef(HURDLES_LEVELS[0]);
  useEffect(() => {
    cfgRef.current = HURDLES_LEVELS[lv.level - 1];
  }, [lv.level]);
  const [levelResult, setLevelResult] = useState<LevelResult | null>(null);
  const store = useLocalBest(lv.bestKey, true);

  const taps = useRef<number[]>([]);
  const last = useRef<Side | null>(null);
  const airUntil = useRef(0);
  const goAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const finish = useCallback(
    (time: number, hitCount: number) => {
      const s = Math.round(time * 100) / 100;
      setResult(s);
      setHits(hitCount);
      setPhase("finished");
      if (friends && !friendsDone(friends, EACH)) setFriends(friendsRecord(friends, s, EACH));
      else {
        setIsBest(store.save(s));
        setLevelResult(lv.finish(s));
      }
    },
    [friends, store, lv],
  );
  // The running loop always calls the latest finish() without restarting.
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  useEffect(() => {
    if (phase !== "go") return;
    let id = 0;
    let prev = performance.now();
    let x = 0;
    let v = 0;
    let wasAir = false;
    let hitCount = 0;
    const passed = new Set<number>();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const t = (now - goAt.current) / 1000;
      const inAir = now < airUntil.current;
      if (inAir) {
        const k = 1 - (airUntil.current - now) / (cfgRef.current.air * 1000);
        setHeight(Math.sin(Math.PI * k));
      } else {
        if (wasAir) v *= 0.9; // landing
        setHeight(0);
        taps.current = taps.current.filter((ts) => now - ts <= WINDOW * 1000);
        const target = Math.min(VMAX, (cfgRef.current.k * taps.current.length) / WINDOW);
        v += (target - v) * (1 - Math.exp(-dt / TAU));
      }
      wasAir = inAir;
      const nx = x + v * dt;
      HURDLES.forEach((h, i) => {
        if (!passed.has(i) && x < h && nx >= h) {
          passed.add(i);
          if (!inAir) {
            v *= 0.45;
            hitCount += 1;
            setKnocked((k) => [...k, i]);
          }
        }
      });
      x = nx;
      if (x >= 110) {
        const over = (x - 110) / Math.max(v, 0.1);
        setPos(110);
        setClock(t - over);
        finishRef.current(t - over, hitCount);
        return;
      }
      if (t > 60) {
        setPhase("ready");
        return;
      }
      setPos(x);
      setClock(t);
      setHits(hitCount);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase]);

  const start = useCallback(() => {
    if (friends && friendsDone(friends, EACH)) return;
    if (timer.current) clearTimeout(timer.current);
    taps.current = [];
    last.current = null;
    airUntil.current = 0;
    setLastSide(null);
    setPos(0);
    setHeight(0);
    setClock(0);
    setHits(0);
    setKnocked([]);
    setResult(null);
    setIsBest(false);
    setLevelResult(null);
    setPhase("set");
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
    airUntil.current = 0;
    setLastSide(null);
    setPos(0);
    setHeight(0);
    setClock(0);
    setHits(0);
    setKnocked([]);
    setPhase("ready");
  }, []);

  const tap = useCallback(
    (side: Side) => {
      if (phase === "set") {
        if (timer.current) clearTimeout(timer.current);
        setPhase("false");
        return;
      }
      if (phase !== "go" || last.current === side) return;
      last.current = side;
      setLastSide(side);
      taps.current.push(performance.now());
    },
    [phase],
  );

  const jump = useCallback(() => {
    if (phase === "set") {
      if (timer.current) clearTimeout(timer.current);
      setPhase("false");
      return;
    }
    if (phase !== "go") return;
    const now = performance.now();
    if (now < airUntil.current) return;
    airUntil.current = now + cfgRef.current.air * 1000;
  }, [phase]);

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
      } else if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        if (phase === "go" || phase === "set") jump();
        else start();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tap, jump, start, phase]);

  const X = (m: number) => 50 + (Math.min(Math.max(m, 0), 110) / 110) * 900;
  const running = phase === "go";
  const leg = Math.floor(pos * 1.6) % 2 === 0;
  const lift = height * 38;

  return (
    <div className="select-none">
      <TurnBanner game={friends} each={EACH} word="Run" />
      {/* Update 53: landscape view + full screen */}
      <LevelPicker gameId="hurdles" level={lv.level} stars={lv.stars} disabled={phase === "set" || phase === "go"} onPick={(n) => { lv.setLevel(n); setLevelResult(null); }} />
      <GameFrame playing={phase === "set" || phase === "go"} onStop={phase === "set" || phase === "go" ? stopGo : null} label="Hurdles game" howto={HOWTO.hurdles}>
      <div className="game-stage relative overflow-hidden rounded-3xl border border-slate-200 bg-[#101B2D] shadow-xl">
        <svg viewBox="0 0 1000 280" className="block h-auto w-full" aria-hidden="true">
          <rect width="1000" height="110" fill="#1A2840" />
          <Floodlights xs={[60, 940]} top={4} bottom={100} />
          <Crowd y={30} rows={4} gap={15} opacity={0.6} shift={pos * 6} />
          <rect y="110" width="1000" height="170" fill="#c2603b" />
          {[150, 260].map((y) => (
            <line key={y} x1="0" y1={y} x2="1000" y2={y} stroke="#ffffff" strokeOpacity="0.5" strokeWidth="2" />
          ))}
          <line x1={X(0)} y1="110" x2={X(0)} y2="280" stroke="#ffffff" strokeWidth="4" />
          <line x1={X(110)} y1="110" x2={X(110)} y2="280" stroke="#ffffff" strokeWidth="6" />
          <text x={X(110)} y="100" textAnchor="middle" fontSize="16" fill="#ffffff" fontWeight="800">FINISH</text>
          {HURDLES.map((h, i) => {
            const down = knocked.includes(i);
            return (
              <g key={h} transform={`translate(${X(h)} 245)`}>
                {down ? (
                  <line x1="-14" y1="10" x2="14" y2="14" stroke="#f8fafc" strokeWidth="5" />
                ) : (
                  <>
                    <line x1="-6" y1="0" x2="-6" y2="16" stroke="#cbd5e1" strokeWidth="3" />
                    <line x1="6" y1="0" x2="6" y2="16" stroke="#cbd5e1" strokeWidth="3" />
                    <rect x="-10" y="-4" width="20" height="6" fill="#f8fafc" />
                  </>
                )}
              </g>
            );
          })}
          <Athlete x={X(pos)} y={266 - lift} shadowY={266} scale={0.85} pose={height > 0 ? "hurdle" : running ? (leg ? "run1" : "run2") : "stand"} kit={{ vest: "#38bdf8" }} />
          {phase === "finished" && result !== null && (
            <g>
              <rect x="390" y="10" width="220" height="44" rx="10" fill="#fde047" />
              <text x="500" y="41" textAnchor="middle" fontSize="26" fontWeight="900" fill="#101B2D">{fmt(result)} s</text>
            </g>
          )}
        </svg>
        <div className="absolute left-3 top-3 rounded-xl bg-black/30 px-3 py-2 text-white backdrop-blur sm:left-5 sm:top-5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Time</p>
          <p className="font-display text-2xl font-extrabold tabular-nums">{clock.toFixed(2)} s</p>
        </div>
        <div className="absolute right-3 top-3 rounded-xl bg-black/30 px-3 py-2 text-right text-white backdrop-blur sm:right-5 sm:top-5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Hurdles hit</p>
          <p className="font-display text-lg font-extrabold">{hits} / 10</p>
        </div>
        {(phase === "set" || phase === "false") && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <p className={`rounded-2xl px-6 py-3 font-display text-3xl font-extrabold ${phase === "false" ? "bg-red-600 text-white" : "bg-white text-[#101B2D]"}`}>
              {phase === "false" ? "False start!" : "Set… wait for GO"}
            </p>
          </div>
        )}
        {phase === "go" && clock < 0.6 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <p className="rounded-2xl bg-[#4ade80] px-8 py-3 font-display text-4xl font-extrabold text-[#101B2D]">GO!</p>
          </div>
        )}
      </div>

      {phase === "go" || phase === "set" ? (
        <div className="mt-4 grid grid-cols-3 gap-3">
          <button type="button" onPointerDown={(e) => { e.preventDefault(); tap("L"); }} className={`game-tap game-pad touch-none rounded-3xl py-10 font-display text-xl font-extrabold shadow-lg active:scale-95 ${lastSide === "L" ? "bg-slate-300 text-slate-600" : "bg-[#FF8A36] text-[#101B2D]"}`}>◀ LEFT</button>
          <button type="button" onPointerDown={(e) => { e.preventDefault(); jump(); }} className="game-tap game-pad touch-none rounded-3xl bg-[#4ade80] py-10 font-display text-xl font-extrabold text-[#101B2D] shadow-lg active:scale-95">JUMP ▲</button>
          <button type="button" onPointerDown={(e) => { e.preventDefault(); tap("R"); }} className={`game-tap game-pad touch-none rounded-3xl py-10 font-display text-xl font-extrabold shadow-lg active:scale-95 ${lastSide === "R" ? "bg-slate-300 text-slate-600" : "bg-[#FF8A36] text-[#101B2D]"}`}>RIGHT ▶</button>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <BigButton onClick={start} disabled={Boolean(friends && friendsDone(friends, EACH))}>
            {phase === "ready" ? "On your marks" : phase === "false" ? "Try again" : "Run again"}
          </BigButton>
          <p className="text-sm text-slate-600">
            {phase === "ready" && "Wait for GO. Tap LEFT and RIGHT one after the other to run, press JUMP just before each hurdle. Keyboard: F and J to run, space to jump."}
            {phase === "false" && "You moved before GO. Wait for the green GO!"}
            {phase === "finished" && result !== null && (hits === 0 ? "Clean run, no hurdles hit!" : `You hit ${hits} ${hits === 1 ? "hurdle" : "hurdles"}. Jump a little earlier.`)}
          </p>
        </div>
      )}

      </GameFrame>

      {phase === "finished" && result !== null && (
        <ResultBox
          label={isBest ? "New personal best!" : "Your time"}
          value={`${fmt(result)} s`}
          lines={[
            `World record 12.75 s: ${result < WR ? `beaten by ${(WR - result).toFixed(2)} s` : `${(result - WR).toFixed(2)} s slower`}`,
            `Hurdles hit: ${hits} of 10`,
          ]}
          share={friends ? undefined : { game: "HELASPORTX 110 m hurdles", result: `${fmt(result)} s`, detail: `${hits} hurdles hit` }}
          sport="athletics"
          showTry={!friends && result < 16}
        />
      )}

      <LevelStars result={levelResult} level={lv.level} onNext={() => { if (levelResult?.opened) { lv.setLevel(levelResult.opened); setLevelResult(null); } }} />
      <OnlineRanking game="hurdles" level={lv.level} format={fmt} />

      <FriendsPanel game={friends} setGame={setFriends} each={EACH} title={`Take turns on this phone: ${EACH} runs each, fastest wins`} unit="s" lowerIsBetter format={fmt} />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <BestCard title={`Your best 110 m hurdles (Level ${lv.level})`} best={store.best} history={store.history} format={fmt} unit="s" onReset={store.reset} share={{ game: "HELASPORTX 110 m hurdles", detail: "My best 110 m hurdles" }} />
        <InfoCard title="The real record">
          <p>
            <b className="text-[#101B2D]">12.75 s</b>, Ja&apos;Kobe Tharp (USA), Eugene, June 2026. In August 2026 it was still waiting for official approval by World Athletics.
          </p>
          <p className="mt-1">Before that: <b className="text-[#101B2D]">{OLD_WR.toFixed(2)} s</b>, Aries Merritt (USA), Brussels 2012.</p>
          <p className="mt-2 text-xs text-slate-400">Real hurdle spacing: first hurdle at 13.72 m, then every 9.14 m. This is a game; the running model is simplified.</p>
        </InfoCard>
      </div>
    </div>
  );
}
