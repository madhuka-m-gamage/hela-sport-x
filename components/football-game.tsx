"use client";

import { useEffect, useRef, useState } from "react";
import { Athlete } from "./game-art";
import GameFrame from "./game-frame";
import { HOWTO } from "../lib/howto";
import { LevelPicker, LevelStars, useGameLevel, type LevelResult } from "./level-picker";
import { OnlineRanking } from "./arena-online";
import { FOOTBALL_LEVELS } from "../lib/game-levels";
import { BestCard, BigButton, FriendsPanel, InfoCard, ResultBox, TurnBanner, friendsDone, friendsRecord, useLocalBest, type FriendsGame } from "./mini-game-kit";

/*
 * Update 43: penalty shootout. 5 shots. For each shot: tap 1 stops the
 * left-right aim, tap 2 stops the height, tap 3 stops the power.
 * Corners are hard to save, but aim too wide or too high and you miss.
 * Too much power sends the ball higher. The keeper guesses a side.
 */

const SHOTS = 5;
const EACH = 1; // one round of 5 shots each in friends mode
const GOAL_HALF = 3.66; // goal is 7.32 m wide
const BAR = 2.44; // and 2.44 m high
const PX = 68.3; // pixels per metre in the drawing
const GX = 500; // goal centre x
const GY = 250; // ground y

type Phase = "ready" | "aimX" | "aimY" | "power" | "flying" | "shot" | "done";
type Outcome = { goal: boolean; text: string; kmh: number };

const fmt0 = (v: number) => v.toFixed(0);

export default function FootballGame() {
  const [phase, setPhase] = useState<Phase>("ready");
  const [mx, setMx] = useState(0);
  const [my, setMy] = useState(1.2);
  const [power, setPower] = useState(0);
  const [lockX, setLockX] = useState(0);
  const [lockY, setLockY] = useState(1.2);
  const [shot, setShot] = useState<{ x: number; y: number; kmh: number } | null>(null);
  const [keeper, setKeeper] = useState({ x: 0, y: 0.9 });
  const [k, setK] = useState(0);
  const [results, setResults] = useState<Outcome[]>([]);
  const [isBest, setIsBest] = useState(false);
  const [friends, setFriends] = useState<FriendsGame | null>(null);
  // Update 57: levels (Level 1 keeps the old best)
  const lv = useGameLevel("football");
  const cfg = FOOTBALL_LEVELS[lv.level - 1];
  const [levelResult, setLevelResult] = useState<LevelResult | null>(null);
  const store = useLocalBest(lv.bestKey, false);
  const live = useRef({ x: 0, y: 1.2, p: 0 });

  const goals = results.filter((r) => r.goal).length;
  const last = results[results.length - 1];
  const fastestGoal = Math.max(0, ...results.filter((r) => r.goal).map((r) => r.kmh));

  // Sweeping aim and power.
  useEffect(() => {
    if (phase !== "aimX" && phase !== "aimY" && phase !== "power") return;
    let id = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const t = (now - start) / 1000;
      if (phase === "aimX") {
        live.current.x = 4.6 * Math.sin(t * 1.9);
        setMx(live.current.x);
      } else if (phase === "aimY") {
        live.current.y = 1.55 + 1.45 * Math.sin(t * 2.3 - 1.2);
        setMy(live.current.y);
      } else {
        live.current.p = Math.abs(Math.sin(t * 2.4));
        setPower(live.current.p);
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase]);

  // Score the shot when the ball arrives.
  const scoreShot = () => {
    if (!shot) return;
    const { x, y, kmh } = shot;
    const ax = Math.abs(x);
    let outcome: Outcome;
    if (ax > GOAL_HALF + 0.11 || y > BAR + 0.11) outcome = { goal: false, text: y > BAR + 0.11 ? "Over the bar!" : "Wide! Missed the goal.", kmh };
    else if (ax >= GOAL_HALF - 0.11) outcome = { goal: false, text: "Off the post!", kmh };
    else if (y >= BAR - 0.11) outcome = { goal: false, text: "Off the crossbar!", kmh };
    else {
      const reach = (0.95 + Math.max(0, (95 - kmh) / 100) * 1.2) * cfg.reach;
      const saved = Math.hypot(x - keeper.x, y - keeper.y) <= reach;
      outcome = saved ? { goal: false, text: "Saved by the keeper!", kmh } : { goal: true, text: `GOAL! ${fmt0(kmh)} km/h`, kmh };
    }
    const next = [...results, outcome];
    setResults(next);
    if (next.length >= SHOTS) {
      const total = next.filter((r) => r.goal).length;
      if (friends && !friendsDone(friends, EACH)) setFriends(friendsRecord(friends, total, EACH));
      else if (total > 0) {
        setIsBest(store.save(total));
        setLevelResult(lv.finish(total));
      }
      setPhase("done");
    } else {
      setPhase("ready");
    }
  };
  const scoreRef = useRef(scoreShot);
  useEffect(() => {
    scoreRef.current = scoreShot;
  });

  // Ball and keeper flight.
  useEffect(() => {
    if (phase !== "flying" || !shot) return;
    let id = 0;
    const start = performance.now();
    const duration = 650 + (130 - shot.kmh) * 6;
    const loop = (now: number) => {
      const kk = Math.min(1, (now - start) / duration);
      setK(kk);
      if (kk < 1) id = requestAnimationFrame(loop);
      else scoreRef.current();
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase, shot]);

  const action = () => {
    if (phase === "ready" || phase === "done") {
      if (phase === "done" || results.length >= SHOTS) {
        if (friends && friendsDone(friends, EACH)) return;
        setResults([]);
        setIsBest(false);
        setLevelResult(null);
      }
      setShot(null);
      setK(0);
      setKeeper({ x: 0, y: 0.9 });
      setPhase("aimX");
    } else if (phase === "aimX") {
      setLockX(live.current.x);
      setPhase("aimY");
    } else if (phase === "aimY") {
      setLockY(live.current.y);
      setPhase("power");
    } else if (phase === "power") {
      const p = live.current.p;
      const kmh = Math.round(50 + 80 * Math.pow(p, 1.4));
      const y = lockY + (p > 0.92 ? (p - 0.92) * 8 : 0);
      // keeper guesses: left, middle or right
      const r = Math.random();
      const side = r < 0.42 ? -1 : r < 0.58 ? 0 : 1;
      const kx = side === 0 ? (Math.random() - 0.5) * 1.2 : side * (1.2 + Math.random() * 1.8);
      setKeeper({ x: kx, y: 0.2 + Math.random() * 1.4 });
      setShot({ x: lockX, y, kmh });
      setPhase("flying");
    }
  };

  /* Update 65: Stop: the 5 shots start again, nothing is counted. */
  const shooting = phase === "aimX" || phase === "aimY" || phase === "power" || phase === "flying";
  const stopGo = () => {
    setResults([]);
    setShot(null);
    setK(0);
    setKeeper({ x: 0, y: 0.9 });
    setPhase("ready");
  };

  const actionRef = useRef(action);
  useEffect(() => {
    actionRef.current = action;
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)) return;
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        actionRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const toX = (m: number) => GX + m * PX;
  const toY = (m: number) => GY - m * PX;
  const aimXNow = phase === "aimX" ? mx : lockX;
  const aimYNow = phase === "aimY" ? my : lockY;
  const showAim = phase === "aimX" || phase === "aimY" || phase === "power";
  const moving = shot !== null && (phase === "flying" || phase === "shot" || phase === "ready" || phase === "done");
  const ballX = moving && shot ? GX + (toX(shot.x) - GX) * k : GX;
  const ballY = moving && shot ? 330 + (toY(shot.y) - 330) * k : 330;
  const ballR = moving ? 16 - 8 * k : 16;
  const kpX = moving ? toX(keeper.x * k) : toX(0);
  const kpY = moving ? toY(0.9 + (keeper.y - 0.9) * k) : toY(0.9);
  const tilt = moving ? keeper.x * k * 22 : 0;
  const label =
    phase === "ready" ? (results.length === 0 ? "Start" : "Next shot") : phase === "aimX" ? "Stop left-right" : phase === "aimY" ? "Stop height" : phase === "power" ? "Shoot!" : phase === "done" ? "Play again" : "…";

  return (
    <div className="select-none">
      <TurnBanner game={friends} each={EACH} word="Round" />
      {/* Update 53: landscape view + full screen */}
      <LevelPicker gameId="football" level={lv.level} stars={lv.stars} disabled={phase !== "ready" && phase !== "done"} onPick={(n) => { lv.setLevel(n); setLevelResult(null); }} />
      <GameFrame playing={shooting} onStop={shooting ? stopGo : null} label="Penalty game" howto={HOWTO.football}>
      <div
        className="game-stage relative overflow-hidden rounded-3xl border border-slate-200 bg-[#101B2D] shadow-xl"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          action();
        }}
      >
        <svg viewBox="0 0 1000 360" className="block h-auto w-full touch-none" aria-hidden="true">
          <rect width="1000" height="250" fill="#1A2840" />
          <rect y="250" width="1000" height="110" fill="#2f7d3c" />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={i * 200} y="250" width="100" height="110" fill="#ffffff" opacity="0.04" />
          ))}
          {/* net */}
          <g stroke="#ffffff" strokeOpacity="0.18" strokeWidth="1">
            {Array.from({ length: 15 }, (_, i) => (
              <line key={`v${i}`} x1={toX(-GOAL_HALF) + i * 35.7} y1={toY(BAR)} x2={toX(-GOAL_HALF) + i * 35.7} y2={GY} />
            ))}
            {Array.from({ length: 5 }, (_, i) => (
              <line key={`h${i}`} x1={toX(-GOAL_HALF)} y1={toY(BAR) + i * 33.4} x2={toX(GOAL_HALF)} y2={toY(BAR) + i * 33.4} />
            ))}
          </g>
          {/* posts and bar */}
          <g stroke="#f8fafc" strokeWidth="8" strokeLinecap="round">
            <line x1={toX(-GOAL_HALF)} y1={GY} x2={toX(-GOAL_HALF)} y2={toY(BAR)} />
            <line x1={toX(GOAL_HALF)} y1={GY} x2={toX(GOAL_HALF)} y2={toY(BAR)} />
            <line x1={toX(-GOAL_HALF)} y1={toY(BAR)} x2={toX(GOAL_HALF)} y2={toY(BAR)} />
          </g>
          <ellipse cx={GX} cy="330" rx="10" ry="3" fill="#ffffff" opacity="0.6" />
          {/* keeper (Update 57: drawn athlete) */}
          <g transform={`translate(${kpX} ${kpY}) rotate(${tilt})`}>
            <Athlete x={0} y={40} scale={1.15} pose="dive" shadow={false} kit={{ vest: "#fde047", shorts: "#101B2D", shoes: "#101B2D" }} />
          </g>
          {/* aim marker */}
          {showAim && (
            <g transform={`translate(${toX(aimXNow)} ${toY(aimYNow)})`} stroke="#FF8A36" strokeWidth="3" fill="none">
              <circle r="13" />
              <line x1="-21" y1="0" x2="-6" y2="0" />
              <line x1="6" y1="0" x2="21" y2="0" />
              <line x1="0" y1="-21" x2="0" y2="-6" />
              <line x1="0" y1="6" x2="0" y2="21" />
            </g>
          )}
          {phase === "aimX" && <line x1="0" y1={toY(aimYNow)} x2="1000" y2={toY(aimYNow)} stroke="#FF8A36" strokeOpacity="0.25" strokeWidth="2" />}
          {/* ball */}
          <g>
            <circle cx={ballX} cy={ballY} r={ballR} fill="#f8fafc" stroke="#101B2D" strokeWidth="1.5" />
            <circle cx={ballX} cy={ballY} r={ballR * 0.35} fill="#101B2D" />
          </g>
          {(phase === "ready" || phase === "done") && last && results.length > 0 && (
            <g>
              <rect x="350" y="12" width="300" height="44" rx="10" fill={last.goal ? "#4ade80" : "#fde047"} />
              <text x="500" y="42" textAnchor="middle" fontSize="22" fontWeight="900" fill="#101B2D">{last.text}</text>
            </g>
          )}
        </svg>
        <div className="absolute left-3 top-3 rounded-xl bg-black/30 px-3 py-2 text-white backdrop-blur sm:left-5 sm:top-5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Goals</p>
          <p className="font-display text-2xl font-extrabold">{goals} <span className="text-sm text-white/70">/ {results.length} shots</span></p>
        </div>
        <div className="absolute right-3 top-3 flex flex-col items-center sm:right-5 sm:top-5">
          <div className="relative h-24 w-7 overflow-hidden rounded-full border-2 border-white/40 bg-white/10 sm:h-28">
            <div className="absolute inset-x-0 top-0 h-[8%] bg-red-500/50" aria-hidden="true" />
            <div className="absolute inset-x-0 bottom-0 bg-[#FF8A36]" style={{ height: `${Math.round((phase === "power" ? power : shot ? Math.min(1, (shot.kmh - 50) / 80) : 0) * 100)}%` }} />
          </div>
          <span className="mt-1 text-[10px] font-bold uppercase tracking-wide text-white/80">Power</span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <BigButton onClick={action} disabled={phase === "flying" || phase === "shot" || Boolean(phase === "done" && friends && friendsDone(friends, EACH))}>
          {label}
        </BigButton>
        <p className="text-sm text-slate-600">
          {phase === "ready" && results.length === 0 && "3 taps per shot: left-right, height, power. Aim for the corners, but not outside the posts! Space bar works too."}
          {phase === "ready" && results.length > 0 && last && `${last.text} Shot ${results.length + 1} of ${SHOTS} next.`}
          {phase === "aimX" && "Stop the marker left or right."}
          {phase === "aimY" && "Now stop the height. Low corners are hard to save."}
          {phase === "power" && "Power! The red top part sends the ball higher."}
        </p>
      </div>

      </GameFrame>

      {results.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Shots">
          {results.map((r, i) => (
            <li key={i} className={`flex h-10 w-10 items-center justify-center rounded-full text-lg ${r.goal ? "bg-[#4ade80]" : "bg-red-100"}`} title={r.text}>
              {r.goal ? "⚽" : "✕"}
            </li>
          ))}
        </ul>
      )}

      {phase === "done" && (
        <ResultBox
          label={isBest ? "New personal best!" : "Shootout finished"}
          value={`${goals} / ${SHOTS} goals`}
          lines={[fastestGoal > 0 ? `Fastest goal: ${fmt0(fastestGoal)} km/h` : "No goals this time", goals === SHOTS ? "Perfect! 5 out of 5." : `${SHOTS - goals} missed or saved`]}
          share={friends ? undefined : { game: "HELASPORTX penalty shootout", result: `${goals}/${SHOTS} goals`, detail: fastestGoal > 0 ? `fastest goal ${fmt0(fastestGoal)} km/h` : "penalty shootout" }}
          sport="football"
          showTry={!friends && goals >= 4}
        />
      )}

      <LevelStars result={levelResult} level={lv.level} onNext={() => { if (levelResult?.opened) { lv.setLevel(levelResult.opened); setLevelResult(null); } }} />
      <OnlineRanking game="football" level={lv.level} format={fmt0} />

      <FriendsPanel game={friends} setGame={setFriends} each={EACH} title="Take turns on this phone: 5 penalties each, most goals wins" unit="goals" lowerIsBetter={false} format={fmt0} />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <BestCard title={`Your best shootout (Level ${lv.level})`} best={store.best} history={store.history} format={fmt0} unit={`/ ${SHOTS} goals`} onReset={store.reset} share={{ game: "HELASPORTX penalty shootout", detail: "My best shootout" }} />
        <InfoCard title="Good to know">
          <p>A real goal is 7.32 m wide and 2.44 m high, and the penalty spot is 11 m away. This game uses the same goal size.</p>
          <p className="mt-2 text-xs text-slate-400">This is a game; the keeper and ball physics are simplified.</p>
        </InfoCard>
      </div>
    </div>
  );
}
