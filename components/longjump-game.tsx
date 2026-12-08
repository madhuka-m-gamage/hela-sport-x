"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Athlete } from "./game-art";
import GameFrame from "./game-frame";
import { HOWTO } from "../lib/howto";
import { LevelPicker, LevelStars, useGameLevel, type LevelResult } from "./level-picker";
import { OnlineRanking, sendOnlineScore } from "./arena-online";
import { LONGJUMP_LEVELS } from "../lib/game-levels";
import { getJumpRoomTicket, submitRoomJump } from "../app/play/longjump/rooms/actions";
import type { RoomResult } from "../app/play/rooms/actions";
import { buzz } from "../lib/haptics";
import { BestCard, BigButton, FriendsPanel, InfoCard, ResultBox, TurnBanner, friendsDone, friendsRecord, useLocalBest, type FriendsGame } from "./mini-game-kit";
import {
  ANGLE_MAX,
  ANGLE_MIN,
  BEST_ANGLE,
  RUNWAY,
  WIND_LEGAL,
  angleAfterHold,
  oneTapAngle,
  timeTo,
  computeJump,
  flightAt,
  positionAt,
  speedAt,
  type Jump,
} from "../lib/longjump-physics";

/*
 * Update 54: long jump. The athlete runs by himself.
 * PRESS at the board to take off, HOLD to raise the angle, LET GO to set it.
 * Best angle about 21 degrees. Past the white line = foul.
 * 3 jumps per series, the best counts. Saved on this device only.
 */

const WR_MEN = 8.95; // Mike Powell (USA), Tokyo, 30 Aug 1991
const WR_WOMEN = 7.52; // Galina Chistyakova (USSR), Leningrad, 11 Jun 1988
const JUMPS = 3;
const EACH = 3;
const FLIGHT_MS = 900;
const LATE = 0.6; // metres past the line before it is "no jump"
const ONE_TAP_PERIOD = [1.7, 1.35, 1.05]; // Update 57: angle speed in One tap mode (Level 1, 2, 3)
const VIEW_SPAN = 24; // metres shown on screen; the camera follows the athlete

type Phase = "ready" | "run" | "hold" | "air" | "landed" | "foul" | "done";

const fmt = (v: number) => v.toFixed(2);

/** Update 58: playing inside an online long jump room (the room page controls this). */
export type JumpWatch = { key: string; label: string; mark: number; passed: boolean; takeoff: number | null; angle: number | null; wind: number };
export type JumpRoomPlay = {
  code: string;
  level: 1 | 2 | 3;
  canThrow: boolean;
  round: number;
  rounds: number;
  waiting: string | null;
  onThrown: () => void;
  watch?: JumpWatch | null;
};

export default function LongJumpGame({ room }: { room?: JumpRoomPlay } = {}) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [x, setX] = useState(-RUNWAY);
  const [y, setY] = useState(0);
  const [angle, setAngle] = useState(ANGLE_MIN);
  const [wind, setWind] = useState(0);
  const [jump, setJump] = useState<Jump | null>(null);
  const [series, setSeries] = useState<number[]>([]);
  const [isBest, setIsBest] = useState(false);
  const [friends, setFriends] = useState<FriendsGame | null>(null);
  const [early, setEarly] = useState(false);
  const [speedNow, setSpeedNow] = useState(0);
  // Update 57: One tap (take-off and angle in one tap) or Hold (press, hold, let go)
  const [control, setControl] = useState<"onetap" | "hold">("onetap");
  const controlRef = useRef<"onetap" | "hold">("onetap");
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const v = window.localStorage.getItem("helasportx-longjump-control-v1");
        if (v === "hold" || v === "onetap") {
          setControl(v);
          controlRef.current = v;
        }
      } catch {
        /* storage blocked */
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);
  /** One tap: the angle starts rising when the athlete enters the green zone, so the
   *  green angle always comes while he is in the zone (just before the board). */
  const tapAngleAt = (t: number) => {
    const c = cfgRef.current;
    const tz = timeTo(-c.zone);
    const period = ONE_TAP_PERIOD[c.angleRate >= 65 ? 2 : c.angleRate >= 50 ? 1 : 0];
    return t < tz ? ANGLE_MIN : oneTapAngle(t - tz, period);
  };
  const chooseControl = (c: "onetap" | "hold") => {
    setControl(c);
    controlRef.current = c;
    try {
      window.localStorage.setItem("helasportx-longjump-control-v1", c);
    } catch {
      /* storage blocked */
    }
  };
  // Update 56b: levels (Level 1 keeps the old best)
  const lv = useGameLevel("longjump");
  const cfg = LONGJUMP_LEVELS[lv.level - 1];
  const ZONE = cfg.zone;
  const cfgRef = useRef(cfg);
  useEffect(() => {
    cfgRef.current = cfg;
  }, [cfg]);
  const [levelResult, setLevelResult] = useState<LevelResult | null>(null);
  const store = useLocalBest(lv.bestKey, false);

  const startAt = useRef(0);
  const holdAt = useRef(0);
  const takeoff = useRef({ x: 0, speed: 0 });
  const xRef = useRef(-RUNWAY);
  const phaseRef = useRef<Phase>("ready");
  const windRef = useRef(0);
  // Update 58: rooms
  const roomRef = useRef<JumpRoomPlay | undefined>(room);
  useEffect(() => {
    roomRef.current = room;
  }, [room]);
  const [ticket, setTicket] = useState<{ id: string; wind: number; round: number } | null>(null);
  const ticketRef = useRef<{ id: string; wind: number; round: number } | null>(null);
  const [roomResult, setRoomResult] = useState<RoomResult | null>(null);
  const [watching, setWatching] = useState<{ label: string; mark: number; passed: boolean; done: boolean } | null>(null);
  const watchingRef = useRef(false);
  const watchedKey = useRef<string | null>(null);

  const setP = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const record = useCallback(
    (mark: number, takeoff = 0.6, ang = BEST_ANGLE) => {
      const rm = roomRef.current;
      if (rm) {
        // Update 58: the server works out the official mark of a room jump
        const t = ticketRef.current;
        ticketRef.current = null;
        setTicket(null);
        setRoomResult(null);
        if (!t) {
          setRoomResult({ status: "NO_TICKET" });
          return;
        }
        submitRoomJump(t.id, Math.round(takeoff * 1000) / 1000, Math.round(ang * 100) / 100)
          .then((r) => setRoomResult(r))
          .catch(() => setRoomResult({ status: "ERROR" }))
          .finally(() => rm.onThrown());
        return;
      }
      if (friends && !friendsDone(friends, EACH)) {
        setFriends(friendsRecord(friends, mark, EACH));
        setIsBest(false);
      } else if (mark > 0) setIsBest(store.save(mark));
      else setIsBest(false);
      setSeries((s) => {
        const next = [...s, mark];
        // stars and coins once per series of 3 jumps (best jump counts)
        if (!friends && next.length >= JUMPS) setLevelResult(lv.finish(Math.max(...next)));
        // Update 65: every valid jump goes to the online ranking straight away
        // (before, only the end of a full series of 3 was sent, so a best jump
        // was lost when the player left after jump 1 or 2)
        else if (!friends && mark > 0) sendOnlineScore("longjump", lv.level, mark);
        return next;
      });
    },
    [friends, store, lv, setLevelResult],
  );
  const recordRef = useRef(record);
  useEffect(() => {
    recordRef.current = record;
  }, [record]);

  // Run-up loop
  useEffect(() => {
    if (phase !== "run" && phase !== "hold") return;
    let id = 0;
    const loop = (now: number) => {
      const t = (now - startAt.current) / 1000;
      if (phaseRef.current === "run") {
        const nx = positionAt(t);
        xRef.current = nx;
        setX(nx);
        setSpeedNow(speedAt(t));
        if (controlRef.current === "onetap") setAngle(tapAngleAt(t));
        if (nx > LATE) {
          // ran through the pit without jumping
          setJump(null);
          setP("foul");
          recordRef.current(0);
          return;
        }
      } else {
        setAngle(angleAfterHold((now - holdAt.current) / 1000, cfgRef.current.angleRate));
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase]);

  // Flight animation
  useEffect(() => {
    if (phase !== "air" || !jump) return;
    let id = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const k = Math.min(1, (now - t0) / FLIGHT_MS);
      const p = flightAt(jump, k);
      setX(p.x);
      setY(p.y);
      if (k >= 1) {
        setY(0);
        if (watchingRef.current) {
          // a friend's jump: just show it
          watchingRef.current = false;
          setWatching((w) => (w ? { ...w, done: true } : w));
          setP("ready");
          return;
        }
        setP(jump.foul ? "foul" : "landed");
        recordRef.current(jump.mark, jump.takeoff, jump.angle);
        return;
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase, jump]);

  /* Update 65: Stop during the run-up: back to the start, nothing is counted. */
  const stopRun = useCallback(() => {
    setJump(null);
    setX(-RUNWAY);
    xRef.current = -RUNWAY;
    setY(0);
    setAngle(ANGLE_MIN);
    setEarly(false);
    setP("ready");
  }, []);

  const seriesOver = series.length >= JUMPS;
  const friendsOver = Boolean(friends && friendsDone(friends, EACH));

  const start = useCallback(() => {
    if (friendsOver) return;
    const rm = roomRef.current;
    if (rm && (!rm.canThrow || !ticketRef.current)) return;
    if (series.length >= JUMPS) setSeries([]);
    const c = cfgRef.current;
    const w = rm && ticketRef.current ? ticketRef.current.wind : c.windMax === 0 && c.windMin === 0 ? 0 : Math.round((c.windMin + Math.random() * (c.windMax - c.windMin)) * 10) / 10;
    setRoomResult(null);
    setWatching(null);
    if (series.length >= JUMPS) setLevelResult(null);
    windRef.current = w;
    setWind(w);
    setJump(null);
    setIsBest(false);
    setX(-RUNWAY);
    xRef.current = -RUNWAY;
    setY(0);
    setAngle(ANGLE_MIN);
    setEarly(false);
    startAt.current = performance.now();
    setP("run");
  }, [friendsOver, series.length]);

  /* ---------- Update 58: rooms ---------- */
  const roomLevel = room?.level;
  useEffect(() => {
    if (!roomLevel) return;
    const t = setTimeout(() => lv.setLevel(roomLevel), 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomLevel]);

  // my turn: get the wind ticket from the server
  const roomCode = room?.code;
  const roomCan = Boolean(room?.canThrow);
  const roomRound = room?.round ?? 0;
  useEffect(() => {
    if (!roomCode || !roomCan || ticketRef.current?.round === roomRound) return;
    if (phase !== "ready" && phase !== "landed" && phase !== "foul") return;
    let alive = true;
    getJumpRoomTicket(roomCode)
      .then((r) => {
        if (!alive || r.status !== "OK" || !r.ticket) return;
        const t = { id: r.ticket, wind: Number(r.wind ?? 0), round: Number(r.round ?? roomRound) };
        ticketRef.current = t;
        setTicket(t);
        setWind(t.wind);
      })
      .catch(() => null);
    return () => {
      alive = false;
    };
  }, [roomCode, roomCan, roomRound, phase]);

  // watch a friend's jump on this runway
  const watch = room?.watch ?? null;
  useEffect(() => {
    if (!watch || watch.key === watchedKey.current) return;
    if (phase !== "ready" && phase !== "landed" && phase !== "foul") return;
    watchedKey.current = watch.key;
    const t = setTimeout(() => {
      if (watch.passed || watch.takeoff === null || watch.angle === null) {
        setWatching({ label: watch.label, mark: 0, passed: true, done: true });
        return;
      }
      const j = computeJump(watch.takeoff, speedAt(timeTo(watch.takeoff)), watch.angle, watch.wind);
      setWatching({ label: watch.label, mark: watch.mark, passed: false, done: false });
      setWind(watch.wind);
      setX(watch.takeoff);
      setY(0);
      setJump(j);
      watchingRef.current = true;
      setP("air");
    }, 0);
    return () => clearTimeout(t);
     
  }, [watch, phase]);
  useEffect(() => {
    if (!watching?.done) return;
    const t = setTimeout(() => setWatching(null), 5000);
    return () => clearTimeout(t);
  }, [watching]);

  const press = useCallback(() => {
    const p = phaseRef.current;
    if (p !== "run") return;
    // Update 56a: a press far from the board is ignored (it used to jump from there and measure 0 m).
    if (xRef.current < -cfgRef.current.zone) {
      setEarly(true);
      buzz(30);
      return;
    }
    setEarly(false);
    const t = (performance.now() - startAt.current) / 1000;
    if (controlRef.current === "onetap") {
      // one tap: take off now, with the angle shown at this moment
      const a = tapAngleAt(t);
      setAngle(a);
      setJump(computeJump(xRef.current, speedAt(t), a, windRef.current));
      setP("air");
      return;
    }
    takeoff.current = { x: xRef.current, speed: speedAt(t) };
    holdAt.current = performance.now();
    setAngle(ANGLE_MIN);
    setP("hold");
  }, []);

  const release = useCallback(() => {
    if (phaseRef.current !== "hold") return;
    const a = angleAfterHold((performance.now() - holdAt.current) / 1000, cfgRef.current.angleRate);
    setAngle(a);
    // Taking off far behind the board is allowed (you just lose distance).
    const j = computeJump(takeoff.current.x, takeoff.current.speed, a, windRef.current);
    setJump(j);
    setP("air");
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (e.code !== "Space" && e.code !== "ArrowUp") return;
      e.preventDefault();
      if (e.repeat) return;
      if (phaseRef.current === "run") press();
      else if (["ready", "landed", "foul"].includes(phaseRef.current)) start();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.code !== "ArrowUp") return;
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

  // Update 56a: the camera follows the athlete (24 m on screen), so he is always visible.
  const running = phase === "run" || phase === "hold";
  const viewFrom = running || phase === "ready" ? Math.min(-14, Math.max(-RUNWAY - 2, x - 9)) : -14;
  const X = (m: number) => ((m - viewFrom) / VIEW_SPAN) * 1000;
  const runnerX = X(x);
  const lift = y * 90;
  const stride = Math.floor((x + 100) * 1.6) % 2 === 0;
  const seriesBest = series.length ? Math.max(...series) : 0;
  const last = series.length ? series[series.length - 1] : null;
  const busy = phase === "run" || phase === "hold" || phase === "air";
  const inZone = phase === "run" && x >= -ZONE;
  const toBoard = Math.max(0, -x);

  return (
    <div className="select-none">
      <TurnBanner game={friends} each={EACH} word="Jump" />
      <div className="mb-2 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Controls">
        <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Controls</span>
        {(["onetap", "hold"] as const).map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={control === c}
            disabled={phase === "run" || phase === "hold" || phase === "air"}
            onClick={() => chooseControl(c)}
            className={`rounded-full px-4 py-1.5 text-sm font-bold ring-1 disabled:opacity-60 ${control === c ? "bg-[#FF8A36] text-[#101B2D] ring-[#FF8A36]" : "bg-white text-[#101B2D] ring-slate-200"}`}
          >
            {c === "onetap" ? "👆 One tap (easy)" : "✋ Hold (more control)"}
          </button>
        ))}
      </div>
      {!room && (<LevelPicker gameId="longjump" level={lv.level} stars={lv.stars} disabled={phase === "run" || phase === "hold" || phase === "air"} onPick={(n) => { lv.setLevel(n); setSeries([]); setLevelResult(null); setPhase("ready"); phaseRef.current = "ready"; }} />)}
      <GameFrame label="Long jump game" howto={HOWTO.longjump} playing={phase === "run" || phase === "hold" || phase === "air"} onStop={phase === "run" || phase === "hold" ? stopRun : null}>
        <div
          className="game-stage relative touch-none overflow-hidden rounded-3xl border border-slate-200 bg-[#101B2D] shadow-xl"
          onPointerDown={(e) => {
            if (phase === "run") {
              e.preventDefault();
              press();
            }
          }}
          onPointerUp={release}
          onPointerCancel={release}
          onPointerLeave={() => {
            if (phaseRef.current === "hold") release();
          }}
        >
          <svg viewBox="0 0 1000 280" className="block h-auto w-full" aria-hidden="true">
            <defs>
              <linearGradient id="lj-sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#0B1422" />
                <stop offset="1" stopColor="#1A2840" />
              </linearGradient>
              <linearGradient id="lj-grass" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#15803d" />
                <stop offset="1" stopColor="#14532d" />
              </linearGradient>
            </defs>
            <rect width="1000" height="160" fill="url(#lj-sky)" />
            {/* floodlights */}
            {[120, 880].map((fx) => (
              <g key={fx} opacity="0.9">
                <polygon points={`${fx - 60},150 ${fx + 60},150 ${fx + 14},18 ${fx - 14},18`} fill="#fef9c3" opacity="0.05" />
                <rect x={fx - 16} y="10" width="32" height="10" rx="2" fill="#fef9c3" />
              </g>
            ))}
            {/* crowd (moves a little slower than the field) */}
            <g transform={`translate(${-((viewFrom * 18) % 40)} 0)`}>
              {Array.from({ length: 4 }, (_, r) =>
                Array.from({ length: 44 }, (_, c) => (
                  <circle key={`${r}-${c}`} cx={c * 24 + (r % 2) * 12} cy={96 + r * 14} r="5" fill={["#f97316", "#fde047", "#38bdf8", "#f472b6", "#e2e8f0", "#4ade80"][(r * 7 + c * 3) % 6]} opacity="0.75" />
                )),
              )}
            </g>
            <rect y="150" width="1000" height="10" fill="#FF8A36" opacity="0.9" />
            <rect y="160" width="1000" height="120" fill="url(#lj-grass)" />
            {/* runway with a line every 5 m */}
            <rect x={X(-RUNWAY - 6)} y="198" width={X(0) - X(-RUNWAY - 6)} height="44" fill="#c2603b" />
            <line x1={X(-RUNWAY - 6)} y1="198" x2={X(0)} y2="198" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="2" />
            <line x1={X(-RUNWAY - 6)} y1="242" x2={X(0)} y2="242" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="2" />
            {Array.from({ length: 9 }, (_, i) => -(i + 1) * 5).map((m) => (
              <g key={m}>
                <line x1={X(m)} y1="198" x2={X(m)} y2="242" stroke="#ffffff" strokeOpacity="0.25" strokeWidth="2" />
                <text x={X(m)} y="262" textAnchor="middle" fontSize="12" fill="#ffffff" fillOpacity="0.6">{-m} m</text>
              </g>
            ))}
            {/* take-off zone: the only place where the jump button works */}
            <rect x={X(-ZONE)} y="198" width={X(0) - X(-ZONE)} height="44" fill="#4ade80" opacity={inZone ? 0.55 : 0.25} />
            <text x={X(-ZONE / 2)} y="190" textAnchor="middle" fontSize="12" fontWeight="800" fill="#4ade80">TAKE-OFF ZONE</text>
            {/* sand pit */}
            <rect x={X(0.3)} y="194" width={X(11) - X(0.3)} height="52" rx="8" fill="#e9cf94" />
            {/* board */}
            <rect x={X(-0.2)} y="198" width={X(0) - X(-0.2)} height="44" fill="#f8fafc" />
            <rect x={X(0)} y="198" width={X(0.1) - X(0)} height="44" fill="#7dd3fc" opacity="0.9" />
            {[6, 7, 8, 9].map((m) => (
              <g key={m}>
                <line x1={X(m)} y1="190" x2={X(m)} y2="250" stroke="#101B2D" strokeOpacity="0.35" strokeDasharray="4 4" />
                <text x={X(m)} y="266" textAnchor="middle" fontSize="13" fill="#ffffff" fillOpacity="0.8">{m} m</text>
              </g>
            ))}
            <line x1={X(WR_MEN)} y1="186" x2={X(WR_MEN)} y2="250" stroke="#fde047" strokeWidth="3" />
            <text x={X(WR_MEN)} y="180" textAnchor="middle" fontSize="12" fontWeight="800" fill="#fde047">WR 8.95</text>
            {/* landing mark */}
            {jump && !jump.foul && phase === "landed" && <circle cx={X(jump.takeoff + jump.flight)} cy="222" r="6" fill="#101B2D" />}
            {/* athlete (Update 57: shared drawn athlete) */}
            <Athlete x={runnerX} y={238 - lift} shadowY={238} scale={1} pose={phase === "air" ? "air" : phase === "landed" ? "land" : running ? (stride ? "run1" : "run2") : "stand"} kit={{ vest: "#FF8A36" }} />
            {phase === "landed" && jump && (
              <g>
                <rect x="390" y="12" width="220" height="44" rx="10" fill="#fde047" />
                <text x="500" y="43" textAnchor="middle" fontSize="26" fontWeight="900" fill="#101B2D">{fmt(jump.mark)} m</text>
              </g>
            )}
            {phase === "foul" && (
              <g>
                <rect x="400" y="12" width="200" height="44" rx="10" fill="#dc2626" />
                <text x="500" y="43" textAnchor="middle" fontSize="24" fontWeight="900" fill="#ffffff">🚩 FOUL</text>
              </g>
            )}
          </svg>

          {watching && (
            <div className="pointer-events-none absolute inset-x-0 top-12 flex justify-center px-3 sm:top-16">
              <p className="rounded-2xl bg-[#101B2D]/90 px-4 py-2 text-center text-sm font-extrabold text-white shadow-lg">
                👀 {watching.label}
                {watching.done && <span className="ml-2 text-[#fde047]">{watching.passed ? "no jump (time ran out)" : watching.mark > 0 ? `${watching.mark.toFixed(2)} m` : "foul (X)"}</span>}
              </p>
            </div>
          )}
          {/* small corner boxes only (nothing over the athlete) */}
          <div className="pointer-events-none absolute left-2 top-2 rounded-lg bg-black/35 px-2 py-1 text-white sm:left-4 sm:top-4 sm:px-3 sm:py-2">
            <p className="text-[9px] font-bold uppercase tracking-wide text-white/70 sm:text-[10px]">Jump {Math.min(series.length + (busy ? 1 : 0), JUMPS) || 1}/{JUMPS}</p>
            <p className="text-[11px] font-semibold sm:text-xs">
              Wind {wind >= 0 ? "+" : ""}{wind.toFixed(1)}{wind > WIND_LEGAL ? " (no record)" : ""}
            </p>
          </div>
          <div className="pointer-events-none absolute right-2 top-2 rounded-lg bg-black/35 px-2 py-1 text-right text-white sm:right-4 sm:top-4 sm:px-3 sm:py-2">
            <p className="text-[9px] font-bold uppercase tracking-wide text-white/70 sm:text-[10px]">{phase === "hold" || phase === "air" ? "Angle" : "To the board"}</p>
            <p className="font-display text-sm font-extrabold tabular-nums sm:text-lg">{phase === "hold" || phase === "air" ? `${angle.toFixed(0)}°` : `${toBoard.toFixed(1)} m`}</p>
          </div>
        </div>

        {/* Update 56a: guidance strip under the picture (it used to cover the athlete on phones) */}
        <div className="mt-3 rounded-2xl bg-[#101B2D] px-4 py-2.5 text-white">
          {phase === "hold" || phase === "air" || (phase === "run" && control === "onetap") ? (
            <>
              <div className="relative h-3 rounded-full bg-white/20">
                <div className="absolute top-0 h-3 rounded-full bg-[#4ade80]/80" style={{ left: `${((BEST_ANGLE - 4 - ANGLE_MIN) / (ANGLE_MAX - ANGLE_MIN)) * 100}%`, width: `${(8 / (ANGLE_MAX - ANGLE_MIN)) * 100}%` }} />
                <div className="absolute -top-1 h-5 w-1.5 rounded bg-[#fde047]" style={{ left: `${((angle - ANGLE_MIN) / (ANGLE_MAX - ANGLE_MIN)) * 100}%` }} />
              </div>
              <p className={`mt-1 text-center text-xs font-bold ${phase === "run" && inZone ? "text-[#4ade80]" : phase === "run" && early ? "text-[#FF8A36]" : ""}`}>
                {phase === "hold"
                  ? "Angle rising… let go in the green!"
                  : phase === "air"
                    ? `Flying at ${angle.toFixed(0)}°`
                    : inZone
                      ? "NOW! Tap when the angle is green"
                      : early
                        ? `Too early! Wait for the green zone (${(toBoard - ZONE).toFixed(1)} m)`
                        : `Green zone in ${(toBoard - ZONE).toFixed(1)} m · watch the angle`}
              </p>
            </>
          ) : phase === "run" ? (
            <p className={`text-center text-sm font-extrabold ${inZone ? "text-[#4ade80]" : early ? "text-[#FF8A36]" : "text-white"}`}>
              {inZone ? "NOW! Press and hold" : early ? `Too early! Wait for the green zone (${(toBoard - ZONE).toFixed(1)} m)` : `Running… ${speedNow.toFixed(1)} m/s · green zone in ${(toBoard - ZONE).toFixed(1)} m`}
            </p>
          ) : (
            <p className="text-center text-sm font-semibold text-white/85">
              {phase === "ready" && (control === "onetap" ? "The athlete runs by himself and the angle moves by itself. In the green zone, TAP ONCE when the angle is green (about 20°)." : "The athlete runs by himself. In the green zone: PRESS, HOLD for the angle, LET GO at about 20°.")}
              {phase === "foul" && "Foul: your foot was past the white line, or you did not jump. Press a little earlier in the green zone."}
              {phase === "landed" && jump && boardTip(jump)}
            </p>
          )}
        </div>

        {busy ? (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              press();
            }}
            onPointerUp={release}
            onPointerCancel={release}
            onPointerLeave={() => {
              if (phaseRef.current === "hold") release();
            }}
            className={`mt-3 w-full touch-none rounded-3xl py-7 font-display text-2xl font-extrabold shadow-lg transition-colors active:scale-95 ${inZone || phase === "hold" ? "bg-[#4ade80] text-[#101B2D]" : "bg-slate-300 text-slate-600"}`}
          >
            {phase === "hold" ? "Let go to set the angle" : phase === "air" ? "Flying…" : inZone ? (control === "onetap" ? "NOW! TAP" : "NOW! PRESS AND HOLD") : "Wait for the green zone…"}
          </button>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {room && !room.canThrow ? (
              <p className="rounded-2xl bg-[#101B2D] px-5 py-4 font-display text-lg font-extrabold text-white">{room.waiting ?? "Wait…"}</p>
            ) : (
              <BigButton onClick={start} disabled={friendsOver || Boolean(room && !ticket)}>
                {room ? (ticket ? `Your turn: jump ${room.round} of ${room.rounds}` : "Getting the wind…") : phase === "ready" ? "Start run-up" : seriesOver && !friends ? "New series" : "Next jump"}
              </BigButton>
            )}
            {room && roomResult && (
              <p className={`text-sm font-bold ${roomResult.status === "OK" ? "text-emerald-700" : "text-red-700"}`}>
                {roomResult.status === "OK"
                  ? `Saved in room ${room.code}: ${Number(roomResult.distance ?? 0) > 0 ? `${Number(roomResult.distance).toFixed(2)} m (official)` : "foul (X)"}.`
                  : roomResult.status === "TOO_LATE"
                    ? "Your 60 seconds ran out, so this turn was passed."
                    : "This jump could not be saved in the room. Check your internet."}
              </p>
            )}
            {!room && <p className="text-sm text-slate-600">Keyboard: hold space.</p>}
          </div>
        )}
      </GameFrame>

      {!room && (phase === "landed" || phase === "foul") && last !== null && (
        <ResultBox
          label={isBest ? "New personal best!" : phase === "foul" ? "Foul jump" : "Your jump"}
          value={phase === "foul" ? "X" : `${fmt(last)} m`}
          lines={[
            `Jumps this series: ${series.map((m) => (m > 0 ? fmt(m) : "X")).join(" · ")}`,
            seriesBest > 0 ? `Series best: ${fmt(seriesBest)} m` : "No valid jump yet",
            ...(jump && !jump.foul
              ? [`Take-off: ${(-jump.takeoff * 100).toFixed(0)} cm behind the line · angle ${jump.angle.toFixed(0)}°`, `World record 8.95 m: ${jump.mark > WR_MEN ? "beaten!" : `${(WR_MEN - jump.mark).toFixed(2)} m to go`}`]
              : []),
          ]}
          share={friends || phase === "foul" ? undefined : { game: "HELASPORTX long jump", result: `${fmt(last)} m`, detail: `Wind ${wind >= 0 ? "+" : ""}${wind.toFixed(1)} m/s` }}
          sport="athletics"
          showTry={!friends && last >= 7}
        />
      )}

      {!room && (
        <p className="mt-4 rounded-2xl bg-[#101B2D] px-4 py-3 text-sm text-white">
          👥 Friends in other places? <Link href="/play/longjump/rooms" className="font-bold text-[#4ade80] underline">Play an online long jump room</Link>: jump in turns and watch each other live.
        </p>
      )}
      {!room && <OnlineRanking game="longjump" level={lv.level} format={(v) => v.toFixed(2)} />}

      {!room && <FriendsPanel game={friends} setGame={setFriends} each={EACH} title={`Take turns on this phone: ${EACH} jumps each, longest wins`} unit="m" lowerIsBetter={false} format={fmt} />}

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {!room && <div className="sm:col-span-2">
          <LevelStars result={levelResult} level={lv.level} onNext={() => { if (levelResult?.opened) { lv.setLevel(levelResult.opened); setSeries([]); setLevelResult(null); } }} />
        </div>}
        {!room && <BestCard title={`Your best long jump (Level ${lv.level})`} best={store.best} history={store.history} format={fmt} unit="m" onReset={store.reset} share={{ game: "HELASPORTX long jump", detail: "My best long jump" }} />}
        <InfoCard title="The real records">
          <p>
            Men: <b className="text-[#101B2D]">{WR_MEN.toFixed(2)} m</b>, Mike Powell (USA), Tokyo 1991.
          </p>
          <p className="mt-1">
            Women: <b className="text-[#101B2D]">{WR_WOMEN.toFixed(2)} m</b>, Galina Chistyakova (USSR), Leningrad 1988.
          </p>
          <p className="mt-2 text-xs text-slate-400">
            A jump is measured from the front edge of the board, so taking off early costs you distance. Wind over +2.0 m/s does not count for records. This is a game; the jump model is simplified.
          </p>
        </InfoCard>
      </div>
    </div>
  );
}

function boardTip(j: Jump) {
  const cm = Math.round(-j.takeoff * 100);
  const board = j.board === "perfect" ? `Perfect take-off, only ${cm} cm lost!` : j.board === "good" ? `Good take-off (${cm} cm behind the line).` : `You jumped ${cm} cm before the line: press later.`;
  const ang = j.angle < BEST_ANGLE - 4 ? " Hold a little longer for a higher angle." : j.angle > BEST_ANGLE + 4 ? " Let go sooner, the angle was too high." : " Great angle.";
  return board + ang;
}
