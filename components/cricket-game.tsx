"use client";

import { useEffect, useRef, useState } from "react";
import { Athlete } from "./game-art";
import GameFrame from "./game-frame";
import { HOWTO } from "../lib/howto";
import { LevelPicker, LevelStars, useGameLevel, type LevelResult } from "./level-picker";
import { OnlineRanking } from "./arena-online";
import { CRICKET_LEVELS } from "../lib/game-levels";
import { BestCard, BigButton, FriendsPanel, InfoCard, ResultBox, TurnBanner, friendsDone, friendsRecord, useLocalBest, type FriendsGame } from "./mini-game-kit";

/*
 * Update 43: cricket "longest six". Bat one over (6 balls). Tap SWING when
 * the ball reaches the bat. Perfect timing = longest hit. Over the rope
 * (70 m) is a SIX. Your best is your longest six.
 */

const BALLS = 6;
const ROPE = 70;
const EACH = 1; // one over each in friends mode

type Phase = "ready" | "bowling" | "hit" | "result" | "over";
type Shot = { runs: number; metres: number; text: string };

const fmt0 = (v: number) => v.toFixed(0);

function shotFrom(error: number | null, window = 0.16): Shot {
  if (error === null) return { runs: 0, metres: 0, text: "Left alone. Dot ball." };
  const q = 1 - (Math.abs(error) / window) ** 2;
  if (q <= 0) return { runs: 0, metres: 0, text: error < 0 ? "Too early! Swing and a miss." : "Too late! Beaten by the ball." };
  const metres = Math.round(25 + 95 * Math.pow(q, 1.3));
  if (metres >= ROPE) return { runs: 6, metres, text: `SIX! ${metres} m` };
  if (metres >= 55) return { runs: 4, metres, text: `FOUR! ${metres} m` };
  if (metres >= 38) return { runs: 2, metres, text: `Two runs (${metres} m)` };
  return { runs: 1, metres, text: `A single (${metres} m)` };
}

export default function CricketGame() {
  const [phase, setPhase] = useState<Phase>("ready");
  const [ballNo, setBallNo] = useState(0);
  const [shots, setShots] = useState<Shot[]>([]);
  const [ballX, setBallX] = useState(0); // 0 = bowler, 1 = bat
  const [pace, setPace] = useState(130);
  const [hitK, setHitK] = useState(0);
  const [isBest, setIsBest] = useState(false);
  const [flyShot, setFlyShot] = useState<Shot | null>(null);
  const [friends, setFriends] = useState<FriendsGame | null>(null);
  // Update 57: levels (Level 1 keeps the old best)
  const lv = useGameLevel("cricket");
  const cfg = CRICKET_LEVELS[lv.level - 1];
  const [levelResult, setLevelResult] = useState<LevelResult | null>(null);
  const store = useLocalBest(lv.bestKey, false);

  const arrive = useRef(0);
  const swung = useRef(false);
  const current = useRef<Shot | null>(null);

  const runs = shots.reduce((a, s) => a + s.runs, 0);
  const longestSix = Math.max(0, ...shots.filter((s) => s.runs === 6).map((s) => s.metres));
  const last = shots[shots.length - 1];

  // Ball coming in. Arrival time is decided when the ball is bowled.
  useEffect(() => {
    if (phase !== "bowling") return;
    let id = 0;
    const start = performance.now();
    const duration = arrive.current - start;
    const loop = (now: number) => {
      const k = (now - start) / duration;
      setBallX(Math.min(1.15, k));
      if (!swung.current && now > arrive.current + 160) {
        // not swung in time
        current.current = shotFrom(null);
        setShots((s) => [...s, current.current as Shot]);
        setPhase("result");
        return;
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase]);

  // Ball flying after a hit.
  useEffect(() => {
    if (phase !== "hit") return;
    let id = 0;
    const start = performance.now();
    const loop = (now: number) => {
      const k = Math.min(1, (now - start) / 1300);
      setHitK(k);
      if (k < 1) id = requestAnimationFrame(loop);
      else {
        setShots((s) => [...s, current.current as Shot]);
        setPhase("result");
      }
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase]);

  // End of the over.
  useEffect(() => {
    if (phase !== "result" || shots.length < BALLS) return;
    const t = setTimeout(() => {
      setPhase("over");
      const best = Math.max(0, ...shots.filter((s) => s.runs === 6).map((s) => s.metres));
      const total = shots.reduce((a, s) => a + s.runs, 0);
      if (friends && !friendsDone(friends, EACH)) setFriends(friendsRecord(friends, total, EACH));
      else if (best > 0) {
        setIsBest(store.save(best));
        setLevelResult(lv.finish(best));
      }
    }, 900);
    return () => clearTimeout(t);
  }, [phase, shots, friends, store, lv]);

  const bowl = () => {
    swung.current = false;
    current.current = null;
    const kmh = Math.round(cfg.kmhMin + Math.random() * (cfg.kmhMax - cfg.kmhMin));
    setPace(kmh);
    setBallX(0);
    setHitK(0);
    // slowed down for the game: about 0.75 to 1.05 seconds
    arrive.current = performance.now() + 1050 - (kmh - 110) * 7.5;
    setBallNo((n) => n + 1);
    setPhase("bowling");
  };

  const action = () => {
    if (phase === "ready" || phase === "over") {
      if (friends && friendsDone(friends, EACH)) return;
      setShots([]);
      setBallNo(0);
      setIsBest(false);
      setLevelResult(null);
      bowl();
    } else if (phase === "result") {
      if (shots.length < BALLS) bowl();
    } else if (phase === "bowling" && !swung.current) {
      swung.current = true;
      const error = (performance.now() - arrive.current) / 1000;
      const shot = shotFrom(error, cfg.window);
      current.current = shot;
      if (shot.runs > 0) {
        setFlyShot(shot);
        setPhase("hit");
      }
      else {
        setShots((s) => [...s, shot]);
        setPhase("result");
      }
    }
  };

  /* Update 65: Stop: the over starts again, nothing is counted. */
  const busy = phase === "bowling" || phase === "hit" || phase === "result";
  const stopGo = () => {
    swung.current = false;
    current.current = null;
    setShots([]);
    setBallNo(0);
    setBallX(0);
    setHitK(0);
    setFlyShot(null);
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

  // Drawing: side view. Batter at x=120. Bowler at x=360. Field 0-120 m from x=120 to x=970.
  const FX = (m: number) => 120 + (m / 120) * 850;
  const flying = phase === "hit" && flyShot !== null;
  const shotM = flying && flyShot ? flyShot.metres : 0;
  const k = Math.min(1.15, ballX);
  const bx = flying ? FX(shotM * hitK) : 370 - (370 - 140) * k;
  // bowled ball: down to a bounce on the pitch, then up to the bat
  const by = flying ? 235 - Math.sin(Math.PI * hitK) * (60 + shotM * 1.4) : k < 0.6 ? 215 + 43 * (k / 0.6) : 258 - 23 * ((k - 0.6) / 0.4);
  const label =
    phase === "ready" ? "Start the over" : phase === "bowling" ? "SWING!" : phase === "hit" ? "…" : phase === "result" ? (shots.length < BALLS ? "Next ball" : "…") : "Bat again";

  return (
    <div className="select-none">
      <TurnBanner game={friends} each={EACH} word="Over" />
      {/* Update 53: landscape view + full screen */}
      <LevelPicker gameId="cricket" level={lv.level} stars={lv.stars} disabled={phase === "bowling" || phase === "hit" || phase === "result"} onPick={(n) => { lv.setLevel(n); setLevelResult(null); }} />
      <GameFrame playing={phase === "bowling" || phase === "hit"} onStop={busy && shots.length < BALLS ? stopGo : null} label="Cricket game" howto={HOWTO.cricket}>
      <div
        className="game-stage relative overflow-hidden rounded-3xl border border-slate-200 bg-[#101B2D] shadow-xl"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          action();
        }}
      >
        <svg viewBox="0 0 1000 320" className="block h-auto w-full touch-none" aria-hidden="true">
          <rect width="1000" height="260" fill="#1e3a5f" />
          <rect y="260" width="1000" height="60" fill="#2f7d3c" />
          <rect x="110" y="256" width="270" height="8" fill="#d6b26e" />
          {/* boundary rope */}
          <line x1={FX(ROPE)} y1="200" x2={FX(ROPE)} y2="265" stroke="#f8fafc" strokeWidth="4" strokeDasharray="8 6" />
          <text x={FX(ROPE)} y="192" textAnchor="middle" fontSize="14" fill="#f8fafc" fontWeight="800">Rope {ROPE} m</text>
          {[40, 100, 120].map((m) => (
            <text key={m} x={FX(m)} y="300" textAnchor="middle" fontSize="14" fill="#ffffff" fillOpacity="0.7" fontWeight="700">{m} m</text>
          ))}
          {/* stumps */}
          <g stroke="#f8fafc" strokeWidth="3">
            <line x1="100" y1="228" x2="100" y2="258" />
            <line x1="106" y1="228" x2="106" y2="258" />
            <line x1="380" y1="228" x2="380" y2="258" />
            <line x1="386" y1="228" x2="386" y2="258" />
          </g>
          {/* batter (Update 57: drawn athlete) */}
          <Athlete x={128} y={256} scale={0.9} pose={phase === "hit" || (phase === "result" && last && last.runs > 0) ? "throw" : "bat"} kit={{ vest: "#f8fafc", shorts: "#e2e8f0", hair: "#101B2D", shoes: "#cbd5e1" }}>
            <line x1="0" y1="0" x2={phase === "hit" || (phase === "result" && last && last.runs > 0) ? 34 : 6} y2={phase === "hit" || (phase === "result" && last && last.runs > 0) ? -36 : 34} stroke="#d6b26e" strokeWidth="7" strokeLinecap="round" />
          </Athlete>
          {/* bowler */}
          <Athlete x={400} y={256} scale={0.9} flip pose={phase === "bowling" ? "throw" : "stand"} kit={{ vest: "#cbd5e1", shorts: "#e2e8f0", shoes: "#94a3b8" }} />
          {(phase === "bowling" || phase === "hit") && <circle cx={bx} cy={by} r="7" fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />}
          {phase === "result" && last && (
            <g>
              <rect x="350" y="16" width="300" height="44" rx="10" fill={last.runs === 6 ? "#4ade80" : last.runs === 4 ? "#fde047" : "#f8fafc"} />
              <text x="500" y="46" textAnchor="middle" fontSize="22" fontWeight="900" fill="#101B2D">{last.text}</text>
            </g>
          )}
        </svg>
        <div className="absolute left-3 top-3 rounded-xl bg-black/30 px-3 py-2 text-white backdrop-blur sm:left-5 sm:top-5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Score</p>
          <p className="font-display text-2xl font-extrabold">{runs} <span className="text-sm text-white/70">({Math.min(ballNo, BALLS)}/{BALLS} balls)</span></p>
        </div>
        <div className="absolute right-3 top-3 rounded-xl bg-black/30 px-3 py-2 text-right text-white backdrop-blur sm:right-5 sm:top-5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Bowler</p>
          <p className="font-display text-lg font-extrabold">{phase === "ready" ? "–" : `${pace} km/h`}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <BigButton onClick={action} disabled={phase === "hit" || (phase === "result" && shots.length >= BALLS) || Boolean(friends && friendsDone(friends, EACH) && (phase === "ready" || phase === "over"))}>
          {label}
        </BigButton>
        <p className="text-sm text-slate-600">
          {phase === "ready" && "Tap SWING (or the space bar) when the ball reaches your bat. Perfect timing hits it furthest."}
          {phase === "bowling" && "Wait for it… swing when it reaches the bat!"}
          {phase === "result" && last && last.text}
        </p>
      </div>

      </GameFrame>

      {shots.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="This over">
          {shots.map((s, i) => (
            <li key={i} className={`flex h-10 w-10 items-center justify-center rounded-full font-display font-extrabold ${s.runs === 6 ? "bg-[#4ade80] text-[#101B2D]" : s.runs === 4 ? "bg-amber-300 text-[#101B2D]" : s.runs === 0 ? "bg-slate-200 text-slate-500" : "bg-white text-[#101B2D] ring-1 ring-slate-200"}`}>
              {s.runs === 0 ? "•" : s.runs}
            </li>
          ))}
        </ul>
      )}

      {phase === "over" && (
        <ResultBox
          label={longestSix > 0 ? (isBest ? "New longest six!" : "Longest six this over") : "Over finished"}
          value={longestSix > 0 ? `${longestSix} m` : `${runs} runs`}
          lines={[`Runs this over: ${runs} from 6 balls`, `Sixes: ${shots.filter((s) => s.runs === 6).length} · Fours: ${shots.filter((s) => s.runs === 4).length}`]}
          share={friends ? undefined : { game: "HELASPORTX longest six", result: longestSix > 0 ? `${longestSix} m six` : `${runs} runs`, detail: `${runs} runs in one over` }}
          sport="cricket"
          showTry={!friends && runs >= 18}
        />
      )}

      <LevelStars result={levelResult} level={lv.level} onNext={() => { if (levelResult?.opened) { lv.setLevel(levelResult.opened); setLevelResult(null); } }} />
      <OnlineRanking game="cricket" level={lv.level} format={fmt0} />

      <FriendsPanel game={friends} setGame={setFriends} each={EACH} title="Take turns on this phone: one over each, most runs wins" unit="runs" lowerIsBetter={false} format={fmt0} />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <BestCard title={`Your longest six (Level ${lv.level})`} best={store.best} history={store.history} format={fmt0} unit="m" onReset={store.reset} share={{ game: "HELASPORTX longest six", detail: "My longest six" }} />
        <InfoCard title="Good to know">
          <p>There is no official world record for the longest six, because hits are rarely measured the same way. In this game the rope is at {ROPE} m.</p>
          <p className="mt-2 text-xs text-slate-400">This is a game; the timing and distances are simplified.</p>
        </InfoCard>
      </div>
    </div>
  );
}
