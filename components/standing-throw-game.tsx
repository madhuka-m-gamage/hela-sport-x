"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import JavelinStage, { VIEW_W, VIEW_W_COMPACT, S, type Marker } from "./javelin-stage";
import { AvatarPicture, CoinPill, Stars, useCareer } from "./career-ui";
import { ShareResult } from "./game-extras";
import GameFrame from "./game-frame";
import { HOWTO } from "../lib/howto";
import {
  ATHLETE_EVENT,
  FATIGUE_CAUTION,
  SKILLS,
  applyAthlete,
  awardMedal,
  bonusPercent,
  careerMedal,
  focusSlowdown,
  readAthlete,
  weakest,
  whatIf,
  type Athlete,
  type Medal,
} from "../lib/athlete";
import { computeThrow, flightAt, type ThrowInput, type ThrowResult } from "../lib/javelin-physics";
import { buzz, isMuted, setMuted, soundChime, soundCrowd, soundFoul, soundWhoosh } from "../lib/game-sound";
import {
  STANDING_LEVELS,
  THROWS_PER_ATTEMPT,
  athleteLook,
  isUnlocked,
  levelKey,
  recordAttempt,
  starsFor,
  type StandingLevel,
} from "../lib/game-career";

/*
 * Update 47a: Stage 1, the standing throw (no run-up).
 * One tap: power and angle move up and down together, one tap throws.
 * Classic: tap to stop the power, tap again to stop the angle.
 * 3 throws per attempt; the best one counts for stars and coins.
 */

type Phase = "ready" | "aim" | "flying" | "landed" | "done";
type Controls = "onetap" | "classic";

const RELEASE = -0.5; // standing just behind the foul line
const ANGLE_MIN = 15;
const ANGLE_MAX = 60;
const CONTROLS_KEY = "helasportx-standing-controls";

const osc = (t: number, period: number) => (1 - Math.cos((2 * Math.PI * t) / period)) / 2;

export default function StandingThrowGame() {
  const params = useSearchParams();
  const career = useCareer();
  const asked = Number(params.get("level")) || 1;

  const [levelNo, setLevelNo] = useState(1);
  const [controls, setControls] = useState<Controls>("onetap");
  const [phase, setPhase] = useState<Phase>("ready");
  const [step, setStep] = useState<"power" | "angle">("power"); // classic only
  const [power, setPower] = useState(0);
  const [angle, setAngle] = useState(ANGLE_MIN);
  const [wind, setWind] = useState(0);
  const [marks, setMarks] = useState<number[]>([]);
  const [shot, setShot] = useState<{ input: ThrowInput; result: ThrowResult } | null>(null);
  const [javelin, setJavelin] = useState<{ x: number; y: number; rot: number; landed: boolean } | null>(null);
  const [summary, setSummary] = useState<{ best: number; stars: number; newStars: number; coins: number } | null>(null);
  const [compact, setCompact] = useState(false);
  const [muted, setMutedState] = useState(false);

  const raf = useRef<number | null>(null);
  const aimStart = useRef(0);
  const powerRef = useRef(0);
  const angleRef = useRef(ANGLE_MIN);
  const lockedPower = useRef<number | null>(null);
  const settled = useRef(false);
  const marksRef = useRef<number[]>([]); // saved outside the state updater, so coins are added once
  // Update 47d-1: the athlete from the Avatar Room (career throws only)
  const [athlete, setAthlete] = useState<Athlete | null>(null);
  const athleteRef = useRef<Athlete | null>(null);
  const [lastExtra, setLastExtra] = useState<{ gain: number; medal: Medal | null; base: number } | null>(null);

  const level: StandingLevel = STANDING_LEVELS.find((l) => l.level === levelNo) ?? STANDING_LEVELS[0];

  /* ---------- first load ---------- */
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const apply = () => setCompact(mq.matches);
    const t = setTimeout(() => {
      apply();
      setMutedState(isMuted());
      try {
        const c = window.localStorage.getItem(CONTROLS_KEY);
        if (c === "classic" || c === "onetap") setControls(c);
      } catch {
        /* storage blocked */
      }
    }, 0);
    mq.addEventListener("change", apply);
    return () => {
      clearTimeout(t);
      mq.removeEventListener("change", apply);
    };
  }, []);

  // Pick the level from the link, or the highest open level.
  useEffect(() => {
    if (!career || settled.current) return;
    settled.current = true;
    const t = setTimeout(() => {
      let pick = Math.min(3, Math.max(1, asked));
      while (pick > 1 && !isUnlocked(career, pick)) pick -= 1;
      setLevelNo(pick);
      setWind(newWind(STANDING_LEVELS[pick - 1]));
    }, 0);
    return () => clearTimeout(t);
  }, [career, asked]);

  useEffect(() => () => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
  }, []);

  useEffect(() => {
    const load = () => {
      const a = readAthlete();
      athleteRef.current = a;
      setAthlete(a);
    };
    const t = setTimeout(load, 0);
    window.addEventListener(ATHLETE_EVENT, load);
    return () => {
      clearTimeout(t);
      window.removeEventListener(ATHLETE_EVENT, load);
    };
  }, []);

  /* ---------- aiming loop ---------- */
  const stopLoop = () => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
  };

  const startAim = useCallback(() => {
    stopLoop();
    lockedPower.current = null;
    setStep("power");
    setShot(null);
    setJavelin(null);
    setPhase("aim");
    aimStart.current = performance.now();
    const tick = (now: number) => {
      const t = (now - aimStart.current) / 1000;
      const period = level.period * (athleteRef.current ? focusSlowdown(athleteRef.current) : 1);
      const p = lockedPower.current ?? osc(t, period);
      const a = ANGLE_MIN + (ANGLE_MAX - ANGLE_MIN) * osc(t + 0.35, period * 1.37);
      powerRef.current = p;
      angleRef.current = a;
      setPower(p);
      setAngle(a);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  }, [level.period]);

  /* ---------- throw ---------- */
  const release = useCallback(() => {
    stopLoop();
    const input: ThrowInput = { power: powerRef.current, angle: angleRef.current, run: 0, release: RELEASE, wind };
    const result = computeThrow(input);
    setShot({ input, result });
    setPhase("flying");
    soundWhoosh();
    buzz(20);
    const dur = Math.min(1800, Math.max(900, result.tFlight * 450));
    const start = performance.now();
    const fly = (now: number) => {
      const k = Math.min(1, (now - start) / dur);
      const pos = flightAt(input, result, k);
      setJavelin({ x: pos.x, y: pos.y, rot: pos.rot, landed: k >= 1 });
      if (k < 1) {
        raf.current = requestAnimationFrame(fly);
        return;
      }
      raf.current = null;
      const base = result.distance;
      // Update 47d-1: athlete bonus (career only, at most +5 m) and a medal for good throws.
      const boosted = athleteRef.current ? applyAthlete(base, athleteRef.current) : { mark: base, gain: 0 };
      const mark = boosted.mark;
      const medal = mark > 0 ? awardMedal(careerMedal(mark, level.target)) : null;
      setLastExtra({ gain: boosted.gain, medal, base });
      if (mark <= 0) {
        soundFoul();
        buzz([60, 40, 60]);
      } else {
        soundCrowd(Math.min(1, mark / (level.target + 10)));
        if (mark >= level.target) buzz([30, 30, 30]);
      }
      const next = [...marksRef.current, mark];
      marksRef.current = next;
      setMarks(next);
      if (next.length >= THROWS_PER_ATTEMPT) {
        const best = Math.max(...next);
        const saved = recordAttempt(level, best);
        if (saved.stars > 0) soundChime();
        setSummary({ best, stars: saved.stars, newStars: saved.newStars, coins: saved.coins });
        setPhase("done");
      } else {
        setPhase("landed");
      }
    };
    raf.current = requestAnimationFrame(fly);
  }, [wind, level]);

  const tap = useCallback(() => {
    if (phase === "ready") startAim();
    else if (phase === "aim") {
      if (controls === "onetap") release();
      else if (step === "power") {
        lockedPower.current = powerRef.current;
        setStep("angle");
        buzz(10);
      } else release();
    } else if (phase === "landed") {
      setWind(newWind(level));
      setPhase("ready");
      setShot(null);
      setJavelin(null);
    }
  }, [phase, controls, step, startAim, release, level]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.code !== "Enter") return;
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, a, button")) return;
      e.preventDefault();
      tap();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tap]);

  /* Update 65: Stop before the throw: back to the start, nothing is counted. */
  const stopAim = () => {
    stopLoop();
    setStep("power");
    lockedPower.current = null;
    setPhase("ready");
  };

  const newAttempt = (lv: number) => {
    stopLoop();
    setLevelNo(lv);
    marksRef.current = [];
    setMarks([]);
    setLastExtra(null);
    setSummary(null);
    setShot(null);
    setJavelin(null);
    setPhase("ready");
    setWind(newWind(STANDING_LEVELS[lv - 1]));
  };

  const switchControls = () => {
    const next: Controls = controls === "onetap" ? "classic" : "onetap";
    setControls(next);
    try {
      window.localStorage.setItem(CONTROLS_KEY, next);
    } catch {
      /* storage blocked */
    }
    if (phase === "aim") {
      stopLoop();
      setPhase("ready");
    }
  };

  /* ---------- what to show ---------- */
  const look = career ? athleteLook(career) : undefined;
  const savedBest = career?.bests[levelKey(1, level.level)] ?? 0;
  const savedStars = career?.stars[levelKey(1, level.level)] ?? 0;
  const attemptBest = marks.length ? Math.max(...marks) : 0;
  const lastMark = marks.length ? marks[marks.length - 1] : 0;

  const markers: Marker[] = [
    { m: level.target, label: `★ ${level.target} m`, color: "#fde047", dashed: true },
    { m: level.target + 5, label: `★★ ${level.target + 5}`, color: "#fdba74", dashed: true },
    { m: level.target + 10, label: `★★★ ${level.target + 10}`, color: "#4ade80", dashed: true },
  ];
  if (savedBest > 0) markers.push({ m: savedBest, label: "Your best", color: "#ffffff", dashed: true });

  const viewM = (compact ? VIEW_W_COMPACT : VIEW_W) / S;
  const focusM = compact ? 12 : 24;
  const landedX = shot && (phase === "landed" || phase === "done") ? shot.result.landing : null;
  const focus = phase === "flying" && javelin ? javelin.x : landedX ?? RELEASE;
  const camLeft = Math.min(118 - viewM, Math.max(-focusM + 2, focus - focusM));
  const held = phase === "ready" || phase === "aim";
  const stageJavelin = held
    ? { x: RELEASE, y: 1.8, rot: 0, held: true, flat: false, landed: false }
    : javelin
      ? { ...javelin, held: false, flat: Boolean(shot?.result.flat) }
      : null;
  const noThrow = (phase === "landed" || phase === "done") && shot?.result.flat;
  const sweetAngle = angle >= 32 && angle <= 40;

  return (
    <div className="select-none">
      {/* ---------- top bar ---------- */}
      <div className="game-turn mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-[#101B2D] px-4 py-2.5 text-sm text-white">
        <span className="font-bold">Stage 1 · Level {level.level} · {level.name}</span>
        {athlete && (
          <Link href="/play/athlete" className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${athlete.fatigue >= FATIGUE_CAUTION ? "bg-amber-400 text-[#101B2D]" : "bg-white/10 text-white"}`}>
            {athlete.fatigue >= FATIGUE_CAUTION ? `⚠️ Tired ${athlete.fatigue}%` : `🏋️ Athlete +${bonusPercent(athlete)}%`}
          </Link>
        )}
        <span>Target <b className="text-[#fde047]">{level.target} m</b></span>
        <span>Throw <b>{Math.min(marks.length + (phase === "done" ? 0 : 1), THROWS_PER_ATTEMPT)}</b> of {THROWS_PER_ATTEMPT}</span>
        <span>Wind <b>{wind > 0 ? "+" : ""}{wind.toFixed(1)} m/s</b></span>
        {career && <CoinPill coins={career.coins} />}
      </div>

      {/* ---------- level and controls ---------- */}
      <div className="mb-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="Level and controls">
        {STANDING_LEVELS.map((l) => {
          const open = career ? isUnlocked(career, l.level) : l.level === 1;
          return (
            <button
              key={l.level}
              type="button"
              disabled={!open || phase === "aim" || phase === "flying"}
              aria-pressed={levelNo === l.level}
              onClick={() => newAttempt(l.level)}
              className={`rounded-full px-3.5 py-2 text-sm font-extrabold transition disabled:opacity-50 ${levelNo === l.level ? "bg-[#FF8A36] text-[#101B2D]" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}
            >
              {open ? `Level ${l.level}` : `🔒 Level ${l.level}`}
            </button>
          );
        })}
        <button type="button" onClick={switchControls} className="rounded-full bg-white px-3.5 py-2 text-sm font-bold text-slate-600 ring-1 ring-slate-200">
          Controls: {controls === "onetap" ? "One tap" : "Classic"}
        </button>
        <button
          type="button"
          onClick={() => {
            setMuted(!muted);
            setMutedState(!muted);
          }}
          aria-label={muted ? "Sound on" : "Sound off"}
          className="rounded-full bg-white px-3 py-2 text-sm ring-1 ring-slate-200"
        >
          {muted ? "🔇" : "🔊"}
        </button>
      </div>

      <GameFrame playing={phase === "aim" || phase === "flying"} onStop={phase === "aim" ? stopAim : null} label="Standing throw game" howto={HOWTO.standing}>
      {/* ---------- the stadium ---------- */}
      <div
        className={`game-stage relative aspect-[4/3] overflow-hidden rounded-3xl border bg-[#0b1324] shadow-xl sm:aspect-[16/7] ${phase === "aim" && sweetAngle && power > 0.85 ? "border-[#4ade80] ring-4 ring-[#4ade80]/60" : "border-slate-200"}`}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button, a")) return;
          e.preventDefault();
          tap();
        }}
        role="application"
        aria-label="Standing javelin throw. Tap or press space."
      >
        <JavelinStage
          camLeft={camLeft}
          athleteX={RELEASE}
          pose={phase === "aim" ? "cross" : phase === "flying" || phase === "landed" || phase === "done" ? "done" : "stand"}
          stride={0}
          javelin={stageJavelin}
          markers={markers}
          cheer={(phase === "landed" || phase === "done") && lastMark >= level.target}
          foulFlag={Boolean(noThrow)}
          landingPuff={landedX}
          throwZone={null}
          compact={compact}
          look={look}
        />

        {/* big message */}
        <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3">
          {phase === "ready" && (
            <span className="rounded-full bg-[#0B1422]/75 px-4 py-2 text-sm font-extrabold text-white backdrop-blur">
              {controls === "onetap" ? "Tap to aim, then tap again to throw" : "Tap to aim. Tap to stop power, tap to stop angle"}
            </span>
          )}
          {phase === "aim" && (
            <span className="rounded-full bg-[#FF8A36] px-4 py-2 text-sm font-extrabold text-[#101B2D]">
              {controls === "onetap" ? "Tap when power is high and angle is green!" : step === "power" ? "Tap to stop the power" : "Tap to stop the angle"}
            </span>
          )}
          {phase === "landed" && (
            <span className="rounded-2xl bg-[#0B1422]/80 px-4 py-2 text-center text-white backdrop-blur">
              <span className="block font-display text-2xl font-extrabold">{lastMark > 0 ? `${lastMark.toFixed(2)} m` : "NO THROW"}</span>
              {lastMark > 0 && lastExtra && (lastExtra.gain !== 0 || lastExtra.medal) && (
                <span className="block text-xs font-bold text-amber-200">
                  {lastExtra.medal ? `${{ bronze: "🥉", silver: "🥈", gold: "🥇" }[lastExtra.medal]} medal · ` : ""}
                  {lastExtra.gain > 0 ? `🏋️ athlete +${lastExtra.gain.toFixed(2)} m` : lastExtra.gain < 0 ? `⚠️ tired ${lastExtra.gain.toFixed(2)} m` : ""}
                </span>
              )}
              <span className="block text-xs font-semibold text-white/70">{lastMark > 0 ? (lastMark >= level.target ? "Over the target!" : "Tap for the next throw") : "Too flat: the tip must land first. Tap to go again"}</span>
            </span>
          )}
        </div>
      </div>

      {/* ---------- meters ---------- */}
      <div className="mt-2 grid grid-cols-2 gap-2 rounded-2xl bg-[#101B2D] p-3 text-white">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/60">Power</p>
          <div className="mt-1 h-3 overflow-hidden rounded-full bg-white/15">
            <div className={`h-full rounded-full ${power > 0.85 ? "bg-[#4ade80]" : "bg-[#FF8A36]"}`} style={{ width: `${Math.round(power * 100)}%` }} />
          </div>
          <p className="mt-1 text-[10px] text-white/60">green = strong</p>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/60">Angle {Math.round(angle)}°</p>
          <div className="relative mt-1 h-3 overflow-hidden rounded-full bg-white/15">
            <span
              className="absolute inset-y-0 bg-[#4ade80]/40"
              style={{ left: `${((32 - ANGLE_MIN) / (ANGLE_MAX - ANGLE_MIN)) * 100}%`, width: `${(8 / (ANGLE_MAX - ANGLE_MIN)) * 100}%` }}
            />
            <span
              className={`absolute inset-y-0 w-1.5 rounded ${sweetAngle ? "bg-[#4ade80]" : "bg-white"}`}
              style={{ left: `${((angle - ANGLE_MIN) / (ANGLE_MAX - ANGLE_MIN)) * 100}%` }}
            />
          </div>
          <p className="mt-1 text-[10px] text-white/60">best 32-40°, under 24° lands flat</p>
        </div>
      </div>

      </GameFrame>

      {/* ---------- this attempt ---------- */}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        {Array.from({ length: THROWS_PER_ATTEMPT }, (_, i) => (
          <span
            key={i}
            className={`rounded-xl px-3 py-1.5 font-bold ${marks[i] === undefined ? "bg-white text-slate-400 ring-1 ring-slate-200" : marks[i] >= level.target ? "bg-emerald-100 text-emerald-800" : marks[i] > 0 ? "bg-white text-[#101B2D] ring-1 ring-slate-200" : "bg-red-50 text-red-700"}`}
          >
            {marks[i] === undefined ? `Throw ${i + 1}` : marks[i] > 0 ? `${marks[i].toFixed(2)} m` : "X"}
          </span>
        ))}
        {attemptBest > 0 && phase !== "done" && <Stars n={starsFor(level, attemptBest)} />}
      </div>

      {/* ---------- result ---------- */}
      {phase === "done" && summary && (
        <div className="mt-4 rounded-3xl bg-gradient-to-br from-[#101B2D] to-[#1A2840] p-5 text-white shadow-xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/60">{summary.stars > 0 ? "Level cleared" : "Not this time"}</p>
          <p className="mt-1 font-display text-4xl font-extrabold">{summary.best > 0 ? `${summary.best.toFixed(2)} m` : "No mark"}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Stars n={summary.stars} size="text-3xl" />
            {summary.coins > 0 && <CoinPill coins={summary.coins} />}
            {summary.newStars > 0 && <span className="text-sm font-bold text-[#4ade80]">+{summary.newStars} new star{summary.newStars > 1 ? "s" : ""}</span>}
          </div>
          <p className="mt-2 text-sm text-white/70">
            {summary.stars === 0
              ? `Reach ${level.target} m to get 1 star.`
              : summary.stars < 3
                ? `${level.target + (summary.stars === 1 ? 5 : 10)} m gives the next star.`
                : "All 3 stars. Great throwing!"}
          </p>
          {/* Update 47d-1: show what training would do */}
          {athlete && summary.best > 0 && (() => {
            const skill = weakest(athlete);
            const info = SKILLS.find((x) => x.id === skill);
            const base = lastExtra?.base ?? summary.best;
            const better = whatIf(base, athlete, skill);
            return (
              <p className="mt-3 rounded-xl bg-white/10 px-4 py-3 text-sm">
                💡 {better ? <>With <b>{info?.name} +1</b> your last throw would be about <b>{better.toFixed(2)} m</b>. </> : null}
                <Link href="/play/athlete" className="font-bold text-[#FF8A36] underline">Train in the Avatar Room →</Link>
              </p>
            );
          })()}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => newAttempt(level.level)} className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#101B2D]">
              ↻ Try again
            </button>
            {level.level < 3 && summary.stars > 0 && (
              <button type="button" onClick={() => newAttempt(level.level + 1)} className="rounded-xl bg-[#FF8A36] px-4 py-2.5 text-sm font-extrabold text-[#101B2D]">
                Next level →
              </button>
            )}
            {level.level === 3 && summary.stars > 0 && (
              <Link href="/play/career/stage?n=2" className="rounded-xl bg-[#4ade80] px-4 py-2.5 text-sm font-extrabold text-[#101B2D]">
                Stage 2 unlocked: full run-up →
              </Link>
            )}
            <Link href="/play/career" className="rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold text-white ring-1 ring-white/25">
              Career map
            </Link>
          </div>
          {summary.best > 0 && (
            <ShareResult game="HELASPORTX standing javelin" result={`${summary.best.toFixed(2)} m`} detail={`Stage 1 · Level ${level.level} · ${"★".repeat(summary.stars) || "no stars yet"}`} />
          )}
        </div>
      )}

      {/* ---------- your record for this level ---------- */}
      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-3xl border border-slate-200 bg-white p-4">
        {look && <AvatarPicture look={look} size={52} />}
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Your best · Level {level.level}</p>
          <p className="font-display text-2xl font-extrabold text-[#101B2D]">{savedBest > 0 ? `${savedBest.toFixed(2)} m` : "–"}</p>
        </div>
        <Stars n={savedStars} size="text-xl" />
        <Link href="/play/career#avatar" className="rounded-xl bg-[#101B2D] px-3.5 py-2 text-sm font-bold text-white">
          Change avatar
        </Link>
      </div>
      <p className="mt-2 text-xs text-slate-400">Career progress, coins and avatars are saved only on this device. This is a game; the physics are simplified.</p>
    </div>
  );
}

function newWind(level: StandingLevel) {
  if (!level.wind) return 0;
  return Math.round((Math.random() * 2 - 1) * level.wind * 10) / 10;
}
