"use client";

import { useEffect, useRef, useState } from "react";
import GameFrame from "./game-frame";
import { HOWTO } from "../lib/howto";
import { LevelPicker, LevelStars, useGameLevel, type LevelResult } from "./level-picker";
import { OnlineRanking } from "./arena-online";
import { PITCH_LEVELS } from "../lib/game-levels";
import { BestCard, BigButton, FriendsPanel, InfoCard, ResultBox, TurnBanner, friendsDone, friendsRecord, useLocalBest, type FriendsGame } from "./mini-game-kit";

/*
 * Update 43: baseball pitch speed. Tap 1 stops the power bar (speed),
 * tap 2 stops the aim marker. Inside the strike zone = STRIKE.
 * More power makes the aim marker move faster, so a 170 km/h strike is rare.
 */

const RECORD_KMH = 170.3; // Aroldis Chapman, 105.8 mph, 24 Sep 2010 (Guinness World Records / MLB Statcast)
const EACH = 3;

type Phase = "ready" | "power" | "aim" | "flying" | "done";

const kmhFrom = (p: number) => Math.round((70 + 101 * Math.pow(p, 1.6)) * 10) / 10;
const mph = (kmh: number) => kmh / 1.609344;
const fmt = (v: number) => v.toFixed(1);

// Aim marker range on the drawing (viewBox 1000 x 360).
const CX = 500;
const CY = 175;
const RX = 170;
const RY = 125;
const ZONE_W = 95; // half width
const ZONE_H = 75; // half height

export default function PitchGame() {
  const [phase, setPhase] = useState<Phase>("ready");
  const [power, setPower] = useState(0);
  const [locked, setLocked] = useState(0);
  const [aim, setAim] = useState({ x: CX, y: CY });
  const [target, setTarget] = useState({ x: CX, y: CY });
  const [ball, setBall] = useState({ x: CX, y: 330, r: 16 });
  const [speed, setSpeed] = useState<number | null>(null);
  const [strike, setStrike] = useState(false);
  const [isBest, setIsBest] = useState(false);
  const [friends, setFriends] = useState<FriendsGame | null>(null);
  // Update 57: levels (Level 1 keeps the old best)
  const lv = useGameLevel("pitch");
  const cfg = PITCH_LEVELS[lv.level - 1];
  const ZW = ZONE_W * cfg.zone;
  const ZH = ZONE_H * cfg.zone;
  const [levelResult, setLevelResult] = useState<LevelResult | null>(null);
  const store = useLocalBest(lv.bestKey, false);
  const aimRef = useRef({ x: CX, y: CY });

  useEffect(() => {
    if (phase !== "power") return;
    let id = 0;
    const start = performance.now();
    const loop = (now: number) => {
      setPower(Math.abs(Math.sin(((now - start) / 1000) * 2.4)));
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== "aim") return;
    let id = 0;
    const start = performance.now();
    const pace = (1 + locked * 1.2) * cfg.pace;
    const loop = (now: number) => {
      const t = ((now - start) / 1000) * pace;
      const next = { x: CX + RX * Math.sin(t * 2.2), y: CY + RY * Math.sin(t * 3.1 + 1) };
      aimRef.current = next;
      setAim(next);
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase, locked]);

  useEffect(() => {
    if (phase !== "flying" || speed === null) return;
    let id = 0;
    const start = performance.now();
    const duration = (18.44 / (speed / 3.6)) * 1000 * 1.8;
    const loop = (now: number) => {
      const k = Math.min(1, (now - start) / duration);
      setBall({ x: CX + (target.x - CX) * k, y: 330 + (target.y - 330) * k - Math.sin(Math.PI * k) * 20, r: 16 - 9 * k });
      if (k < 1) id = requestAnimationFrame(loop);
      else setPhase("done");
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase, speed, target]);

  const action = () => {
    if (phase === "ready" || phase === "done") {
      if (friends && friendsDone(friends, EACH)) return;
      setSpeed(null);
      setStrike(false);
      setIsBest(false);
      setLevelResult(null);
      setBall({ x: CX, y: 330, r: 16 });
      setPhase("power");
    } else if (phase === "power") {
      setLocked(power);
      setPhase("aim");
    } else if (phase === "aim") {
      const a = aimRef.current;
      const kmh = kmhFrom(locked);
      const inZone = Math.abs(a.x - CX) <= ZW && Math.abs(a.y - CY) <= ZH;
      setTarget(a);
      setSpeed(kmh);
      setStrike(inZone);
      const score = inZone ? kmh : 0;
      if (friends && !friendsDone(friends, EACH)) setFriends(friendsRecord(friends, score, EACH));
      else if (inZone) {
        setIsBest(store.save(kmh));
        setLevelResult(lv.finish(kmh));
      }
      setPhase("flying");
    }
  };

  /* Update 65: Stop before the pitch: back to the start, nothing is counted. */
  const aiming = phase === "power" || phase === "aim";
  const stopGo = () => {
    setPower(0);
    setLocked(0);
    setBall({ x: CX, y: 330, r: 16 });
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

  const shownPower = phase === "power" ? power : locked;
  const label =
    phase === "ready" ? "Start" : phase === "power" ? "Stop power!" : phase === "aim" ? "Pitch!" : phase === "flying" ? "…" : "Pitch again";

  return (
    <div className="select-none">
      <TurnBanner game={friends} each={EACH} word="Pitch" />
      {/* Update 53: landscape view + full screen */}
      <LevelPicker gameId="pitch" level={lv.level} stars={lv.stars} disabled={phase === "power" || phase === "aim" || phase === "flying"} onPick={(n) => { lv.setLevel(n); setLevelResult(null); }} />
      <GameFrame playing={aiming || phase === "flying"} onStop={aiming ? stopGo : null} label="Pitch game" howto={HOWTO.pitch}>
      <div
        className="game-stage relative overflow-hidden rounded-3xl border border-slate-200 bg-[#101B2D] shadow-xl"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          action();
        }}
      >
        <svg viewBox="0 0 1000 360" className="block h-auto w-full touch-none" aria-hidden="true">
          <rect width="1000" height="360" fill="#14253d" />
          <rect y="250" width="1000" height="110" fill="#2f7d3c" />
          <path d="M380 360 L470 250 L530 250 L620 360 Z" fill="#c2603b" opacity="0.8" />
          {/* batter silhouette and catcher (simple shapes) */}
          <g fill="#334155">
            <circle cx="300" cy="120" r="16" />
            <rect x="286" y="138" width="28" height="80" rx="10" />
            <rect x="314" y="110" width="70" height="6" rx="3" transform="rotate(-30 314 110)" fill="#94a3b8" />
            <ellipse cx="500" cy="262" rx="46" ry="22" />
          </g>
          {/* strike zone */}
          <rect x={CX - ZW} y={CY - ZH} width={ZW * 2} height={ZH * 2} fill="#ffffff" fillOpacity="0.06" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="3" strokeDasharray="8 6" />
          <text x={CX} y={CY - ZH - 10} textAnchor="middle" fontSize="14" fill="#ffffff" fillOpacity="0.8" fontWeight="800">STRIKE ZONE</text>
          {/* aim marker */}
          {(phase === "aim" || phase === "flying" || phase === "done") && (
            <g transform={`translate(${phase === "aim" ? aim.x : target.x} ${phase === "aim" ? aim.y : target.y})`} stroke="#FF8A36" strokeWidth="3" fill="none">
              <circle r="14" />
              <line x1="-22" y1="0" x2="-6" y2="0" />
              <line x1="6" y1="0" x2="22" y2="0" />
              <line x1="0" y1="-22" x2="0" y2="-6" />
              <line x1="0" y1="6" x2="0" y2="22" />
            </g>
          )}
          {/* ball */}
          {(phase === "flying" || phase === "done") && (
            <g>
              <circle cx={ball.x} cy={ball.y} r={ball.r} fill="#f8fafc" />
              <path d={`M${ball.x - ball.r * 0.6} ${ball.y - ball.r * 0.5} q${ball.r * 0.6} ${ball.r * 0.5} 0 ${ball.r}`} stroke="#ef4444" strokeWidth="2" fill="none" />
            </g>
          )}
          {phase === "done" && speed !== null && (
            <g>
              <rect x="380" y="16" width="240" height="44" rx="10" fill={strike ? "#4ade80" : "#fde047"} />
              <text x="500" y="47" textAnchor="middle" fontSize="24" fontWeight="900" fill="#101B2D">{strike ? "STRIKE!" : "BALL"} · {fmt(speed)} km/h</text>
            </g>
          )}
        </svg>
        <div className="absolute left-3 top-3 flex flex-col items-center sm:left-5 sm:top-5">
          <div className="relative h-28 w-7 overflow-hidden rounded-full border-2 border-white/40 bg-white/10 sm:h-36 sm:w-8">
            <div className={`absolute inset-x-0 bottom-0 ${shownPower > 0.9 ? "bg-emerald-400" : "bg-[#FF8A36]"}`} style={{ height: `${Math.round(shownPower * 100)}%` }} />
          </div>
          <span className="mt-1 text-[10px] font-bold uppercase tracking-wide text-white/80">Power</span>
        </div>
        <div className="absolute right-3 top-3 rounded-xl bg-black/30 px-3 py-2 text-right text-white backdrop-blur sm:right-5 sm:top-5">
          <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Speed</p>
          <p className="font-display text-lg font-extrabold">{phase === "ready" ? "–" : `${fmt(kmhFrom(shownPower))} km/h`}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <BigButton onClick={action} disabled={phase === "flying" || Boolean(friends && friendsDone(friends, EACH) && (phase === "ready" || phase === "done"))}>
          {label}
        </BigButton>
        <p className="text-sm text-slate-600">
          {phase === "ready" && "Tap 1 sets the speed, tap 2 aims. Hit the strike zone! Space bar works too."}
          {phase === "power" && "Stop near the top for more speed (the aim gets harder)."}
          {phase === "aim" && "Tap when the marker is inside the strike zone."}
          {phase === "done" && speed !== null && (strike ? (speed >= RECORD_KMH ? "Faster than the fastest pitch ever recorded!" : "Strike! Only strikes count for your best.") : "Ball. Outside the zone, it does not count.")}
        </p>
      </div>

      </GameFrame>

      {phase === "done" && speed !== null && (
        <ResultBox
          label={strike ? (isBest ? "New personal best!" : "Strike") : "Ball (not counted)"}
          value={`${fmt(speed)} km/h`}
          lines={[`${fmt(mph(speed))} mph`, `Fastest pitch ever (170.3 km/h): ${speed >= RECORD_KMH ? "beaten!" : `${fmt(RECORD_KMH - speed)} km/h to go`}`]}
          share={!friends && strike ? { game: "HELASPORTX pitch speed", result: `${fmt(speed)} km/h`, detail: "Strike!" } : undefined}
          sport="baseball"
          showTry={!friends && strike && speed >= 130}
        />
      )}

      <LevelStars result={levelResult} level={lv.level} onNext={() => { if (levelResult?.opened) { lv.setLevel(levelResult.opened); setLevelResult(null); } }} />
      <OnlineRanking game="pitch" level={lv.level} format={fmt} />

      <FriendsPanel game={friends} setGame={setFriends} each={EACH} title={`Take turns on this phone: ${EACH} pitches each, fastest strike wins`} unit="km/h" lowerIsBetter={false} format={fmt} />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <BestCard title={`Your fastest strike (Level ${lv.level})`} best={store.best} history={store.history} format={fmt} unit="km/h" onReset={store.reset} share={{ game: "HELASPORTX pitch speed", detail: "My fastest pitch" }} />
        <InfoCard title="The real record">
          <p>
            <b className="text-[#101B2D]">105.8 mph (170.3 km/h)</b>, Aroldis Chapman (Cuba), Cincinnati Reds, 24 September 2010.
          </p>
          <p className="mt-2 text-xs text-slate-400">Source: Guinness World Records and MLB Statcast. Pitching distance 18.44 m. This is a game; the physics are simplified.</p>
        </InfoCard>
      </div>
    </div>
  );
}
