"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { Athlete, Crowd, Floodlights } from "./game-art";
import GameFrame from "./game-frame";
import { BestCard, BigButton, FriendsPanel, InfoCard, ResultBox, TurnBanner, friendsDone, friendsRecord, useLocalBest, type FriendsGame } from "./mini-game-kit";
import { HOWTO } from "../lib/howto";
import { LevelPicker, LevelStars, useGameLevel, type LevelResult } from "./level-picker";
import { OnlineRanking } from "./arena-online";
import { BASKETBALL_LEVELS } from "../lib/game-levels";
import { buzz } from "../lib/haptics";
import { FIRE_STREAK, GAME_SECONDS, SPOT_SETS, idealPower, powerAt, shoot, zoneHalf, type Shot } from "../lib/basketball";

/*
 * Update 55: basketball shots. 60 seconds.
 * PRESS AND HOLD to fill the power bar, LET GO in the green zone.
 * 3 baskets in a row = on fire (+1 point per basket). Saved on this device only.
 */

const EACH = 1;
const FLIGHT_MS = 850;
const HOOP_X = 880;
const RIM_Y = 112;

type Phase = "ready" | "play" | "over";

export default function BasketballGame() {
  const [phase, setPhase] = useState<Phase>("ready");
  const [left, setLeft] = useState(GAME_SECONDS);
  const [score, setScore] = useState(0);
  const [shots, setShots] = useState(0);
  const [made, setMade] = useState(0);
  const [streak, setStreak] = useState(0);
  const [spotNo, setSpotNo] = useState(0);
  const [power, setPower] = useState(0);
  const [holding, setHolding] = useState(false);
  const [ball, setBall] = useState<{ x: number; y: number } | null>(null);
  const [last, setLast] = useState<Shot | null>(null);
  const [isBest, setIsBest] = useState(false);
  const [friends, setFriends] = useState<FriendsGame | null>(null);
  // Update 56b: levels (Level 1 keeps the old best)
  const lv = useGameLevel("basketball");
  const cfg = BASKETBALL_LEVELS[lv.level - 1];
  const [levelResult, setLevelResult] = useState<LevelResult | null>(null);
  const store = useLocalBest(lv.bestKey, false);

  const endAt = useRef(0);
  const holdAt = useRef(0);
  const flying = useRef(false);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const phaseRef = useRef<Phase>("ready");

  const spot = SPOT_SETS[lv.level - 1][spotNo % SPOT_SETS[lv.level - 1].length];
  const shooterX = HOOP_X - spot.d * 80;

  const finish = useCallback(() => {
    phaseRef.current = "over";
    setPhase("over");
    setHolding(false);
    const s = scoreRef.current;
    if (friends && !friendsDone(friends, EACH)) setFriends(friendsRecord(friends, s, EACH));
    else {
      setIsBest(store.save(s));
      setLevelResult(lv.finish(s));
    }
  }, [friends, store, lv]);
  const finishRef = useRef(finish);
  useEffect(() => {
    finishRef.current = finish;
  }, [finish]);

  // Clock
  useEffect(() => {
    if (phase !== "play") return;
    const id = setInterval(() => {
      const l = Math.max(0, (endAt.current - performance.now()) / 1000);
      setLeft(l);
      if (l <= 0 && !flying.current) {
        clearInterval(id);
        finishRef.current();
      }
    }, 100);
    return () => clearInterval(id);
  }, [phase]);

  // Power bar while holding
  useEffect(() => {
    if (!holding) return;
    let id = 0;
    const loop = (now: number) => {
      setPower(powerAt((now - holdAt.current) / 1000, cfg.fill));
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [holding, cfg.fill]);

  const friendsOver = Boolean(friends && friendsDone(friends, EACH));

  const start = useCallback(() => {
    if (friendsOver) return;
    scoreRef.current = 0;
    streakRef.current = 0;
    flying.current = false;
    setScore(0);
    setShots(0);
    setMade(0);
    setStreak(0);
    setSpotNo(0);
    setLast(null);
    setBall(null);
    setIsBest(false);
    setLeft(GAME_SECONDS);
    endAt.current = performance.now() + GAME_SECONDS * 1000;
    phaseRef.current = "play";
    setPhase("play");
    setLevelResult(null);
  }, [friendsOver]);

  /* Update 65: Stop: back to the start, nothing is counted. */
  const stopGo = useCallback(() => {
    phaseRef.current = "ready";
    flying.current = false;
    scoreRef.current = 0;
    streakRef.current = 0;
    setHolding(false);
    setBall(null);
    setScore(0);
    setShots(0);
    setMade(0);
    setStreak(0);
    setLast(null);
    setLeft(GAME_SECONDS);
    setPhase("ready");
  }, []);

  const press = useCallback(() => {
    if (phaseRef.current !== "play" || flying.current) return;
    holdAt.current = performance.now();
    setPower(0);
    setHolding(true);
  }, []);

  const release = useCallback(() => {
    if (!holding) return;
    setHolding(false);
    if (phaseRef.current !== "play" || flying.current) return;
    const p = powerAt((performance.now() - holdAt.current) / 1000, cfg.fill);
    setPower(p);
    const sp = SPOT_SETS[lv.level - 1][spotNo % SPOT_SETS[lv.level - 1].length];
    const r = shoot(sp, p, streakRef.current, cfg.zone);
    flying.current = true;
    setLast(null);
    const sx = HOOP_X - sp.d * 80 + 14;
    const sy = 168;
    const ex = r.made ? HOOP_X : HOOP_X + (r.miss === "short" ? -34 - Math.min(80, -r.off * 400) : 22 + Math.min(40, r.off * 200));
    const peak = 70 + sp.d * 9;
    const t0 = performance.now();
    const anim = (now: number) => {
      const k = Math.min(1, (now - t0) / FLIGHT_MS);
      const x = sx + (ex - sx) * k;
      const y = sy + (RIM_Y - 8 - sy) * k - peak * 4 * k * (1 - k);
      setBall({ x, y });
      if (k < 1) {
        requestAnimationFrame(anim);
        return;
      }
      // after the rim
      const t1 = performance.now();
      const drop = (n2: number) => {
        const j = Math.min(1, (n2 - t1) / 350);
        if (r.made) setBall({ x: HOOP_X, y: RIM_Y + j * 90 });
        else setBall({ x: ex + (r.miss === "short" ? -40 : 50) * j, y: RIM_Y - 8 + 120 * j * j - 30 * j });
        if (j < 1) {
          requestAnimationFrame(drop);
          return;
        }
        // Update 65: the go was stopped while the ball was in the air
        if (phaseRef.current !== "play") {
          flying.current = false;
          setBall(null);
          return;
        }
        if (r.made) {
          scoreRef.current += r.points;
          streakRef.current += 1;
          setMade((m) => m + 1);
          buzz(r.swish ? [20, 30, 20] : 25);
        } else {
          streakRef.current = 0;
          buzz(60);
        }
        setScore(scoreRef.current);
        setStreak(streakRef.current);
        setShots((s) => s + 1);
        setLast(r);
        setBall(null);
        setSpotNo((n) => n + 1);
        flying.current = false;
        if (endAt.current - performance.now() <= 0) finishRef.current();
      };
      requestAnimationFrame(drop);
    };
    requestAnimationFrame(anim);
  }, [holding, spotNo, cfg]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (e.code !== "Space") return;
      e.preventDefault();
      if (e.repeat) return;
      if (phaseRef.current === "play") press();
      else start();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      e.preventDefault();
      release();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [press, release, start]);

  const ideal = idealPower(spot);
  const half = zoneHalf(spot, cfg.zone);
  const onFire = streak >= FIRE_STREAK;
  const holdProps = {
    onPointerDown: (e: RPointerEvent) => {
      e.preventDefault();
      press();
    },
    onPointerUp: release,
    onPointerCancel: release,
    onPointerLeave: () => {
      if (holding) release();
    },
  };

  return (
    <div className="select-none">
      <TurnBanner game={friends} each={EACH} word="Shoot" />
      <LevelPicker gameId="basketball" level={lv.level} stars={lv.stars} disabled={phase === "play"} onPick={(n) => { lv.setLevel(n); setLevelResult(null); }} />
      <GameFrame playing={phase === "play"} onStop={phase === "play" ? stopGo : null} label="Basketball game" howto={HOWTO.basketball}>
        <div className="game-stage relative touch-none overflow-hidden rounded-3xl border border-slate-200 bg-[#101B2D] shadow-xl" {...(phase === "play" ? holdProps : {})}>
          <svg viewBox="0 0 1000 280" className="block h-auto w-full" aria-hidden="true">
            <rect width="1000" height="200" fill="#1A2840" />
            <Crowd y={40} rows={5} gap={16} opacity={0.55} />
            <Floodlights xs={[90, 520]} top={4} bottom={60} />
            <rect y="200" width="1000" height="80" fill="#b45309" />
            {Array.from({ length: 12 }, (_, i) => (
              <line key={i} x1={i * 90} y1="200" x2={i * 90 + 30} y2="280" stroke="#000" strokeOpacity="0.12" />
            ))}
            {/* 3-point line mark */}
            <line x1={HOOP_X - 6.75 * 80} y1="200" x2={HOOP_X - 6.75 * 80} y2="280" stroke="#ffffff" strokeOpacity="0.5" strokeWidth="3" />
            <text x={HOOP_X - 6.75 * 80 - 6} y="272" textAnchor="end" fontSize="12" fill="#ffffff" fillOpacity="0.7">3-point line</text>
            {/* backboard + pole */}
            <rect x={HOOP_X + 26} y="210" width="8" height="70" fill="#64748b" />
            <rect x={HOOP_X + 24} y="56" width="10" height="160" fill="#64748b" />
            <rect x={HOOP_X + 18} y="54" width="10" height="80" fill="#f8fafc" />
            <rect x={HOOP_X + 18} y="88" width="10" height="26" fill="none" stroke="#FF8A36" strokeWidth="2" />
            {/* rim + net */}
            <line x1={HOOP_X - 24} y1={RIM_Y} x2={HOOP_X + 18} y2={RIM_Y} stroke="#FF8A36" strokeWidth="5" strokeLinecap="round" />
            <path d={`M${HOOP_X - 22} ${RIM_Y} L${HOOP_X - 12} ${RIM_Y + 34} L${HOOP_X + 8} ${RIM_Y + 34} L${HOOP_X + 16} ${RIM_Y}`} fill="none" stroke="#f8fafc" strokeOpacity="0.8" strokeWidth="2" />
            {/* shooter */}
            <Athlete x={shooterX} y={238} scale={1.15} pose={holding ? "shoot" : "stand"} kit={{ vest: "#FF8A36", shorts: "#FF8A36" }} />
            {/* ball in hands or in the air */}
            <circle cx={ball ? ball.x : shooterX + (holding ? 11 : 10)} cy={ball ? ball.y : holding ? 144 : 184} r="11" fill="#ea580c" stroke="#7c2d12" strokeWidth="2" />
            {onFire && phase === "play" && <text x={shooterX} y="140" textAnchor="middle" fontSize="22">🔥</text>}
          </svg>

          <div className="pointer-events-none absolute left-2 top-2 rounded-lg bg-black/30 px-2 py-1 sm:px-3 sm:py-2 text-white backdrop-blur sm:left-5 sm:top-5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Points</p>
            <p className="font-display text-base font-extrabold tabular-nums sm:text-2xl">{score}</p>
            <p className="text-[11px] font-semibold text-white/80">{spot.name} · {spot.pts} pts</p>
          </div>
          <div className="pointer-events-none absolute right-2 top-2 rounded-lg bg-black/30 px-2 py-1 sm:px-3 sm:py-2 text-right text-white backdrop-blur sm:right-5 sm:top-5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Time</p>
            <p className={`font-display text-base font-extrabold tabular-nums sm:text-2xl ${left < 10 && phase === "play" ? "text-[#FF8A36]" : ""}`}>{Math.ceil(left)} s</p>
          </div>

          {phase === "over" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30">
              <p className="rounded-2xl bg-[#fde047] px-6 py-3 font-display text-3xl font-extrabold text-[#101B2D]">{score} points</p>
            </div>
          )}
        </div>

        {/* Update 56a: power bar under the picture (it covered the shooter on phones) */}
          {phase === "play" && (
          <div className="mt-3 rounded-2xl bg-[#101B2D] px-4 py-2.5 text-white">
            <div className="relative h-4 rounded-full bg-white/20">
              <div className="absolute top-0 h-4 rounded-full bg-[#4ade80]/85" style={{ left: `${(ideal - half) * 100}%`, width: `${half * 200}%` }} />
              <div className="absolute -top-1 h-6 w-1.5 rounded bg-[#fde047]" style={{ left: `calc(${power * 100}% - 3px)` }} />
            </div>
            <p className="mt-1 text-center text-[11px] font-bold">
              {holding ? "Let go in the green!" : last ? (last.made ? (last.swish ? `Swish! +${last.points}` : `Basket! +${last.points}`) : last.miss === "short" ? "Too short: hold a bit longer" : "Too long: let go sooner") : "Press and hold to shoot"}
            </p>
          </div>
        )}
        {phase === "play" ? (
          <button
            type="button"
            {...holdProps}
            className={`mt-4 w-full touch-none rounded-3xl py-8 font-display text-2xl font-extrabold shadow-lg active:scale-95 ${holding ? "bg-[#fde047] text-[#101B2D]" : "bg-[#FF8A36] text-[#101B2D]"}`}
          >
            {holding ? "Let go to shoot" : "PRESS AND HOLD 🏀"}
          </button>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <BigButton onClick={start} disabled={friendsOver}>{phase === "ready" ? "Start 60 seconds" : "Play again"}</BigButton>
            <p className="text-sm text-slate-600">
              {phase === "ready" && "Press and hold, let go in the green zone. The spot changes after every shot. Keyboard: hold space."}
              {phase === "over" && `${made} of ${shots} shots in.`}
            </p>
          </div>
        )}
      </GameFrame>

      {phase === "over" && (
        <ResultBox
          label={isBest ? "New personal best!" : "Your score"}
          value={`${score} points`}
          lines={[`Baskets: ${made} of ${shots}`, `Shooting: ${shots ? Math.round((made / shots) * 100) : 0}%`]}
          share={friends ? undefined : { game: "HELASPORTX basketball shots", result: `${score} points`, detail: `${made} of ${shots} baskets in 60 s` }}
          sport="basketball"
          showTry={!friends && score >= 30}
        />
      )}

      <OnlineRanking game="basketball" level={lv.level} format={(v) => String(Math.round(v))} />

      <FriendsPanel game={friends} setGame={setFriends} each={EACH} title="Take turns on this phone: 60 seconds each, most points wins" unit="pts" lowerIsBetter={false} format={(v) => String(Math.round(v))} />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <LevelStars result={levelResult} level={lv.level} onNext={() => { if (levelResult?.opened) { lv.setLevel(levelResult.opened); setLevelResult(null); } }} />
        </div>
        <BestCard title={`Your best basketball score (Level ${lv.level})`} best={store.best} history={store.history} format={(v) => String(Math.round(v))} unit="pts" onReset={store.reset} share={{ game: "HELASPORTX basketball shots", detail: "My best in 60 seconds" }} />
        <InfoCard title="Real basketball">
          <p>The basket is 3.05 m high. A shot from behind the 3-point line (6.75 m in FIBA rules) is worth 3 points; other shots are worth 2.</p>
          <p className="mt-2 text-xs text-slate-400">This is a game; the shooting model is simplified.</p>
        </InfoCard>
      </div>
    </div>
  );
}
