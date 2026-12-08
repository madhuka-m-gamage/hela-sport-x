"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getJavelinTicket, submitJavelinVerified, type SubmitResult } from "../app/play/actions";
import { getRoomTicket, submitRoomThrow, type RoomResult } from "../app/play/rooms/actions";
import { awardBadges, bumpCount, colomboDate, readStreak, recordDailyFinished, type BadgeId } from "../lib/game-badges";
import { MIN_TIP_ANGLE, RUNWAY, RUN_TOP, computeThrow, flightAt, withLanding, type ThrowInput, type ThrowResult } from "../lib/javelin-physics";
import { buzz, soundChime, soundCrowd, soundFoul, soundStep, soundWhoosh } from "../lib/game-sound";
import { BadgeShelf, NewBadges, ShareBest, ShareResult, TryForReal } from "./game-extras";
import JavelinStage, { S, VIEW_W, VIEW_W_COMPACT, type Marker } from "./javelin-stage";
import { useCareer } from "./career-ui";
import GameFrame from "./game-frame";
import { HOWTO } from "../lib/howto";
import { awardMedal, medalFor, type Medal } from "../lib/athlete";
import {
  BOT_SKILLS,
  MAX_ATHLETES,
  MAX_PEOPLE,
  best as bestMark,
  botLevel,
  botMark,
  humanWonVsBots,
  currentAthlete,
  makeBots,
  missedCut,
  recordMark,
  standings as compStandings,
  startCompetition,
  type BotSkill,
  type Competition,
} from "../lib/javelin-competition";
import { athleteLook, readCareer, writeCareer } from "../lib/game-career";

/*
 * Update 40-43: HELASPORTX javelin game (power + angle, levels, friends,
 * daily challenge, online ranking, badges, sharing).
 * Update 44: "real game" version.
 *   1. RUN-UP: tap fast to build speed (faster run-up = more power).
 *   2. THROW: press before the foul line. The athlete keeps moving while you
 *      set power and angle, so if you wait too long you step over: FOUL.
 *   3. The javelin must land tip first (angle 24 degrees or more), or it is
 *      "no throw".
 *   The camera follows the javelin through a stadium, with sounds, phone
 *   vibration, slow-motion replay, a TV-style result and a rank-climb banner.
 * All the throw maths is in lib/javelin-physics.ts.
 */

const MEN_WR = 98.48; // Jan Zelezny (CZE), Jena 1996 - World Athletics
const WOMEN_WR = 72.28; // Barbora Spotakova (CZE), Stuttgart 2008 - World Athletics
const STORE = "helasportx-javelin-v2"; // new game, new personal bests

type Phase = "ready" | "runup" | "charge" | "power" | "angle" | "flying" | "landed" | "replay";
/* Update 44b: two control styles.
   simple (default): the athlete runs by himself. Press and HOLD, then let go
   to throw. Power and angle both build while you hold; let go at the right
   moment (about one second). One finger, one mouse button or the space bar.
   pro: the Update 44 controls (tap to run, THROW, stop power, stop angle). */
/* Update 44d: "classic" = the first game's 2 taps (stop power, stop angle)
   while the athlete runs by himself. It is now the default. */
/* Update 44e: "onetap" (default). One touch starts the run. While the athlete
   runs, the power bar AND the angle needle move up and down by themselves.
   ONE tap = release, using the power and angle of that moment and the spot
   where the athlete is (closer to the line = longer, over the line = foul).
   Every run has at least one moment where both are good (it glows green),
   at a different spot each time. The "Hold" style was removed from the menu. */
type Controls = "onetap" | "classic" | "simple" | "pro";
const CONTROL_LABEL: Record<Controls, string> = { onetap: "👆 One tap", classic: "🎯 Classic", simple: "✋ Hold", pro: "🏋️ Pro" };
const NEXT_CONTROLS: Record<Controls, Controls> = { onetap: "classic", classic: "pro", pro: "onetap", simple: "onetap" };
const ONE_ANGLE_SPEED: Record<Level, number> = { 1: 1.3, 2: 1.8, 3: 2.4 };
const ONE_ANGLE_SWING = 14; // degrees either side of 37.5
const ZONE_START = -12; // athlete slows into crossover steps here
const ZONE_SPEED = 4; // m/s in the throwing zone

/** Is this a "both good" moment? (glows green) */
function sweetSpot(power: number, angle: number) {
  return power > 0.85 && angle >= 31 && angle <= 44;
}

/** Same run model as the game loop, to find when the athlete reaches x. */
function timeToReach(x: number) {
  let px = -RUNWAY;
  let v = 0;
  let t = 0;
  const dt = 1 / 60;
  while (px < x && t < 20) {
    const top = px < ZONE_START ? SIMPLE_RUN * RUN_TOP : ZONE_SPEED;
    v += (top - v) * (1 - Math.exp(-dt / 0.5));
    px += v * dt;
    t += dt;
  }
  return t;
}
const CONTROLS_KEY = "helasportx-javelin-controls-v1";
const SIMPLE_RUN = 0.85; // simple mode runs at 85% of full speed
const CHARGE_SPEED: Record<Level, number> = { 1: 0.85, 2: 1.1, 3: 1.4 }; // 44c: a little slower

/** Hold curve. s = seconds held x level speed. Best moment is about 0.85-0.9. */
function chargeAt(s: number) {
  const power = s < 0.9 ? Math.pow(s / 0.9, 0.8) : Math.max(0, 1 - (s - 0.9) * 0.9); // 44c: green lasts longer
  const angle = Math.min(65, 12 + 29 * (s / 0.9));
  return { power, angle };
}
type Throw = { m: number; date: string };
type Shot = { input: ThrowInput; result: ThrowResult };


/* Update 40c: "Play with friends" on one device. Names stay in this page only.
   Update 47b: a real competition (up to 8 people plus bots, 3 or 6 rounds,
   top 8 after round 3, reverse order from round 4). Rules: lib/javelin-competition.ts */
/* Update 40d: three levels. Faster power bar and angle needle, more wind.
   bpm = how many times per minute the power bar hits the top. */
type Level = 1 | 2 | 3;
const LEVELS: Record<Level, { name: string; power: number; angle: number; wind: number; unlock: string }> = {
  1: { name: "Beginner", power: 1.8, angle: 1.6, wind: 1.0, unlock: "" },
  2: { name: "Club", power: 2.6, angle: 2.2, wind: 1.5, unlock: "Throw 60 m on Level 1 to unlock" },
  3: { name: "Elite", power: 3.6, angle: 3.0, wind: 2.5, unlock: "Throw 80 m on Level 2 to unlock" },
};
const bpm = (k: number) => Math.round((60 * k) / Math.PI);
const UNLOCK_KEY = "helasportx-javelin-unlocked-v2";

function readUnlocked(): Level {
  try {
    const v = Number(window.localStorage.getItem(UNLOCK_KEY));
    return v === 2 || v === 3 ? v : 1;
  } catch {
    return 1;
  }
}

function writeUnlocked(level: Level) {
  try {
    window.localStorage.setItem(UNLOCK_KEY, String(level));
  } catch {
    /* storage blocked */
  }
}

function randomWind(level: Level) {
  const range = LEVELS[level].wind;
  return Math.round((Math.random() * 2 * range - range) * 10) / 10;
}

function readStore(level: Level): { best: number; throws: Throw[] } {
  try {
    const raw = window.localStorage.getItem(`${STORE}-L${level}`);
    const data = raw ? JSON.parse(raw) : null;
    if (data && typeof data.best === "number" && Array.isArray(data.throws)) return { best: data.best, throws: data.throws.slice(0, 5) };
  } catch {
    /* storage blocked */
  }
  return { best: 0, throws: [] };
}

function writeStore(level: Level, best: number, throws: Throw[]) {
  try {
    window.localStorage.setItem(`${STORE}-L${level}`, JSON.stringify({ best, throws: throws.slice(0, 5) }));
  } catch {
    /* storage blocked */
  }
}

function verdict(m: number) {
  if (m > MEN_WR) return "NEW WORLD RECORD! Beyond Jan Železný's 98.48 m!";
  if (m > 90) return "World class! Only a handful of people ever threw this far.";
  if (m > WOMEN_WR) return "Past the women's world record (72.28 m). Great throw!";
  if (m > 60) return "Strong throw. A faster run-up and release near the line add metres.";
  if (m > 40) return "Good start. Release at about 34 to 42 degrees.";
  return "Warm-up throw. Tap faster in the run-up and stop the power bar near the top!";
}

/* Update 42: daily challenge. Everyone in Sri Lanka gets the same level,
   wind and target on the same day (Sri Lanka time). 5 throws a day. */
const DAILY_THROWS = 5;
const DAILY_STORE = "helasportx-javelin-daily-v1";
type Mode = "free" | "daily" | "training"; // Update 53: training = practice with your own wind, never counted
type DailyConfig = { date: string; level: Level; wind: number; target: number };

function seeded(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Same level rule as the database: 1 + (day of month % 3). */
function dailyConfig(date: string): DailyConfig {
  const day = Number(date.slice(8, 10));
  const level = (1 + (day % 3)) as Level;
  const r = seeded(`helasportx-${date}`);
  const range = LEVELS[level].wind;
  const wind = Math.round((r() * 2 * range - range) * 10) / 10;
  const target = [55, 65, 75][level - 1] + Math.floor(r() * 10);
  return { date, level, wind, target };
}

function readDaily(date: string): { throws: number; best: number } {
  try {
    const raw = window.localStorage.getItem(DAILY_STORE);
    const data = raw ? JSON.parse(raw) : null;
    if (data && data.date === date) return { throws: Number(data.throws) || 0, best: Number(data.best) || 0 };
  } catch {
    /* storage blocked */
  }
  return { throws: 0, best: 0 };
}

function writeDaily(date: string, throws: number, best: number) {
  try {
    window.localStorage.setItem(DAILY_STORE, JSON.stringify({ date, throws, best }));
  } catch {
    /* storage blocked */
  }
}


/** Update 41: online ranking state passed from the page. */
export type OnlineInfo = { signedIn: boolean; nickname: string | null; hidden: boolean };
/** Update 42: today's daily-challenge throws already used (from the database). */
export type DailyInfo = { throws: number; best: number | null };
/** Update 44: my rank per level and the leader per level (from the page). */
export type Standing = { level: number | null; rank: number | null; total: number | null; best_m: number | null };
export type LeaderInfo = { level: number; nickname: string; best_m: number };

type RankInfo = { rank: number | null; total: number | null; best: number | null };
const VIEW_M = VIEW_W / S; // metres visible on a wide screen
const FOCUS = 30; // the camera keeps the action this many metres from the left edge
const VIEW_M_COMPACT = VIEW_W_COMPACT / S; // Update 44f: phones see about 50 m
const FOCUS_COMPACT = 15;

function Confetti({ seed }: { seed: number }) {
  const pieces = useMemo(() => {
    const colours = ["#FF8A36", "#4ade80", "#facc15", "#60a5fa", "#f472b6", "#ffffff"];
    return Array.from({ length: 42 }, (_, i) => {
      const r = Math.sin(seed * 999 + i * 77.7) * 10000;
      const f = r - Math.floor(r);
      return {
        left: `${(i * 23.7 + f * 30) % 100}%`,
        delay: `${(f * 0.5).toFixed(2)}s`,
        dur: `${(1.4 + f * 1.1).toFixed(2)}s`,
        colour: colours[i % colours.length],
        size: 6 + Math.round(f * 6),
        rot: Math.round(f * 360),
      };
    });
  }, [seed]);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <style>{`
        @keyframes jvconfetti { 0% { transform: translateY(-20px) rotate(0deg); opacity: 1; } 100% { transform: translateY(520px) rotate(540deg); opacity: 0; } }
        @media (prefers-reduced-motion: reduce) { .jv-confetti { display: none; } }
      `}</style>
      {pieces.map((p, i) => (
        <span
          key={`${seed}-${i}`}
          className="jv-confetti absolute top-0 block rounded-sm"
          style={{ left: p.left, width: p.size, height: p.size * 0.5, background: p.colour, transform: `rotate(${p.rot}deg)`, animation: `jvconfetti ${p.dur} ease-in ${p.delay} forwards` }}
        />
      ))}
    </div>
  );
}

/** Update 47d-2: a career stage (Stages 2-10). Career only: never ranked or saved as a best. */
export type CareerPlay = {
  stage: number;
  name: string;
  level: 1 | 2 | 3;
  target: number;
  wind: number;
  weather: string; // icon + name
  canThrow: boolean;
  throwNo: number;
  throws: number;
  waiting: string | null;
  /** Turns the physics distance into the career mark (weather, plant ring, athlete). */
  resolve: (base: number, release: number) => { mark: number; plant: "perfect" | "good" | "none"; gain: number; medal: string | null };
  onThrown: (r: { mark: number; plant: "perfect" | "good" | "none"; gain: number; medal: string | null }) => void;
  /** Update 58: 0 fresh, 1 normal, 2 tired, 3 very tired (shown on the field). */
  tired?: number;
};

/** Update 47c: playing inside an online room (the room page controls this). */
export type RoomPlay = {
  code: string;
  level: 1 | 2 | 3;
  canThrow: boolean;
  round: number;
  rounds: number;
  waiting: string | null;
  onThrown: () => void;
  /** Update 58: a friend's throw to show on this field (changes key = play it). */
  watch?: RoomWatch | null;
};
export type RoomWatch = { key: string; label: string; mark: number; passed: boolean; input: ThrowInput | null };

export default function JavelinGame({
  online,
  daily,
  standings,
  leaders,
  room,
  career,
}: {
  online?: OnlineInfo;
  daily?: DailyInfo | null;
  standings?: Standing[];
  leaders?: LeaderInfo[];
  room?: RoomPlay;
  career?: CareerPlay;
}) {
  const router = useRouter();
  const onlineReady = Boolean(online?.signedIn && online.nickname);
  const [onlineResult, setOnlineResult] = useState<SubmitResult | null>(null);
  const [roomResult, setRoomResult] = useState<RoomResult | null>(null);

  // game state
  const [phase, setPhase] = useState<Phase>("ready");
  const [athleteX, setAthleteX] = useState(-RUNWAY);
  const [stride, setStride] = useState(0);
  const [runSpeed, setRunSpeed] = useState(0);
  const [power, setPower] = useState(0);
  const [angle, setAngle] = useState(25);
  const [lockedPower, setLockedPower] = useState(0);
  const [javelin, setJavelin] = useState<{ x: number; y: number; rot: number; landed: boolean } | null>(null);
  const [shot, setShot] = useState<Shot | null>(null);
  const [bestShot, setBestShot] = useState<Shot | null>(null);
  // Update 67b: the shot being replayed (so a replay never shows the last foul)
  const [replayOf, setReplayOf] = useState<Shot | null>(null);
  const [stepFoul, setStepFoul] = useState(false); // crossed the line before releasing
  const [distance, setDistance] = useState<number | null>(null);
  const [wind, setWind] = useState(0);
  // Update 45: ranked throws use a server ticket (the server picks the wind).
  const [ticket, setTicket] = useState<{ id: string; wind: number; key: string } | null>(null);
  const [ticketFailed, setTicketFailed] = useState(false);
  const fetchingKey = useRef<string | null>(null);
  const [cheer, setCheer] = useState(false);
  const [confetti, setConfetti] = useState(0);
  const [climb, setClimb] = useState<string | null>(null);
  const [compact, setCompact] = useState(false);
  const [thrownRun, setThrownRun] = useState(0);

  // Update 44f: phones get a closer camera and a bigger athlete.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const apply = () => setCompact(mq.matches);
    const t = setTimeout(apply, 0);
    mq.addEventListener("change", apply);
    return () => {
      clearTimeout(t);
      mq.removeEventListener("change", apply);
    };
  }, []);
  const [controls, setControls] = useState<Controls>("onetap");

  // scores and modes
  const [best, setBest] = useState(0);
  const [throws, setThrows] = useState<Throw[]>([]);
  const [newBest, setNewBest] = useState(false);
  const [trainingLast, setTrainingLast] = useState<number | null>(null); // Update 53: "ghost" line of the last training throw
  const [lastMedal, setLastMedal] = useState<Medal | null>(null);
  const [careerResult, setCareerResult] = useState<ReturnType<CareerPlay["resolve"]> | null>(null); // Update 47d-2 // Update 47d-1: medals for the Avatar Room (never changes rankings)
  const [friends, setFriends] = useState<Competition | null>(null);
  const [botCount, setBotCount] = useState(0);
  const [botSkill, setBotSkill] = useState<BotSkill>("smart");
  const [compReward, setCompReward] = useState<string | null>(null);
  const rewarded = useRef<Competition | null>(null);
  const [compRounds, setCompRounds] = useState<3 | 6>(6);
  const [botNote, setBotNote] = useState<string | null>(null);
  const [level, setLevel] = useState<Level>(1);
  const [unlocked, setUnlocked] = useState<Level>(1);
  const [justUnlocked, setJustUnlocked] = useState<Level | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [draftNames, setDraftNames] = useState<string[]>([]);
  const [mode, setMode] = useState<Mode>("free");
  const [cfg, setCfg] = useState<DailyConfig | null>(null);
  const [dailyUsed, setDailyUsed] = useState(0);
  const [dailyBest, setDailyBest] = useState(0);
  const [streak, setStreak] = useState(0);
  const [newBadges, setNewBadges] = useState<BadgeId[]>([]);
  const [badgeTick, setBadgeTick] = useState(0);
  const [myRanks, setMyRanks] = useState<Record<number, RankInfo>>({});
  // Update 55b: the career mark is worked out at release, so the javelin flies to the same mark it is measured at.
  const careerPending = useRef<ReturnType<CareerPlay["resolve"]> | null>(null);
  const careerLook = useCareer(); // Update 47a: the avatar chosen in career mode (47d-2: renamed; "career" is now the stage prop)

  const xRef = useRef(-RUNWAY);
  const vRef = useRef(0);
  const taps = useRef<number[]>([]);
  const runAtThrow = useRef(0);
  const angleRef = useRef(25);
  const powerRef = useRef(0);
  // set by the sync effect below, once `release` exists
  const releaseRef = useRef<(p: number) => void>(() => {});
  const phaseOffsets = useRef({ p: 0, a: 0 });
  const [sweet, setSweet] = useState(false);
  const flightRaf = useRef<number | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const landedAt = useRef(0);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  };

  useEffect(() => {
    const t = setTimeout(() => {
      const s = readStore(1);
      setBest(s.best);
      setThrows(s.throws);
      setUnlocked(readUnlocked());
      setWind(randomWind(1));
      try {
        const saved = window.localStorage.getItem(CONTROLS_KEY);
        if (saved === "pro" || saved === "classic" || saved === "onetap") setControls(saved);
      } catch {
        /* storage blocked */
      }
    }, 0);
    const list = timers.current;
    return () => {
      clearTimeout(t);
      list.forEach(clearTimeout);
      if (flightRaf.current !== null) cancelAnimationFrame(flightRaf.current);
    };
  }, []);

  // Update 43b: only re-read daily numbers when they really change.
  const serverDailyThrows = daily?.throws ?? 0;
  const serverDailyBest = Number(daily?.best ?? 0);
  useEffect(() => {
    const t = setTimeout(() => {
      const today = colomboDate();
      const local = readDaily(today);
      setCfg(dailyConfig(today));
      setDailyUsed(Math.min(DAILY_THROWS, Math.max(local.throws, serverDailyThrows)));
      setDailyBest(Math.max(local.best, serverDailyBest));
      setStreak(readStreak(today));
    }, 0);
    return () => clearTimeout(t);
  }, [serverDailyThrows, serverDailyBest]);

  // My rank per level, from the page (it refreshes every few seconds).
  const standingsKey = JSON.stringify(standings ?? []);
  useEffect(() => {
    const t = setTimeout(() => {
      const list = JSON.parse(standingsKey) as Standing[];
      const map: Record<number, RankInfo> = {};
      list.forEach((s) => {
        if (s.level) map[s.level] = { rank: s.rank, total: s.total, best: s.best_m == null ? null : Number(s.best_m) };
      });
      setMyRanks(map);
    }, 0);
    return () => clearTimeout(t);
  }, [standingsKey]);

  const leader = (leaders ?? []).find((l) => l.level === level) ?? null;
  const myRank = myRanks[level];
  const officialBest = myRank?.best ?? 0;

  const resetStage = () => {
    if (flightRaf.current !== null) cancelAnimationFrame(flightRaf.current);
    flightRaf.current = null;
    xRef.current = -RUNWAY;
    vRef.current = 0;
    taps.current = [];
    setAthleteX(-RUNWAY);
    setRunSpeed(0);
    setPower(0);
    setJavelin(null);
    setStepFoul(false);
    setDistance(null);
    setNewBest(false);
    setNewBadges([]);
    setOnlineResult(null);
    setClimb(null);
    setCheer(false);
    setJustUnlocked(null);
  };

  const chooseMode = (next: Mode) => {
    if (phase !== "ready" && phase !== "landed") return;
    if (next === mode) return; // Update 53: tapping the same mode again changes nothing (no new wind)
    resetStage();
    setShot(null);
    setPhase("ready");
    setMode(next);
    setFriends(null);
    setTrainingLast(null);
    if (next === "daily" && cfg) {
      setLevel(cfg.level);
      setWind(cfg.wind);
    } else {
      const st = readStore(1);
      setLevel(1);
      setBest(st.best);
      setThrows(st.throws);
      // Training starts with no wind; free play gets a wind (the server's when ranked, see below).
      setWind(next === "training" ? 0 : randomWind(1));
    }
  };

  const chooseLevel = (lv: Level) => {
    if (phase !== "ready" && phase !== "landed") return;
    if (lv === level) return; // Update 53: same level again = same wind
    resetStage();
    setShot(null);
    setLevel(lv);
    const st = readStore(lv);
    setBest(st.best);
    setThrows(st.throws);
    if (mode !== "training") setWind(randomWind(lv));
    else setWind((w) => Math.max(-LEVELS[lv].wind, Math.min(LEVELS[lv].wind, w)));
    setTrainingLast(null);
    setPhase("ready");
  };

  /* ---------- scoring (runs once per throw) ---------- */
  const score = (s: Shot | null, crossed: boolean) => {
    const mark = s && !crossed ? s.result.distance : 0;
    const noMark = crossed || !s || s.result.foul || s.result.flat;
    setDistance(mark);
    setPhase("landed");
    landedAt.current = performance.now();

    // Update 53: training throws are never saved, ranked or rewarded.
    if (mode === "training") {
      setNewBest(false);
      if (noMark) {
        soundFoul();
        buzz([80, 60, 80]);
        setTrainingLast(null);
      } else {
        soundCrowd(mark / 95);
        setTrainingLast(mark);
      }
      return;
    }

    // Update 47d-2: career stage throw. Never ranked, never a saved best.
    if (career) {
      const pending = careerPending.current;
      careerPending.current = null;
      const r = !noMark && pending ? pending : career.resolve(noMark ? 0 : mark, s && !crossed ? s.input.release : 1);
      setDistance(r.mark);
      setNewBest(false);
      setCareerResult(r);
      if (r.mark <= 0) {
        soundFoul();
        buzz([80, 60, 80]);
      } else {
        soundCrowd(Math.min(1, r.mark / 110));
        if (r.plant === "perfect") buzz([30, 30, 30]);
      }
      career.onThrown(r);
      return;
    }

    const earnedBadges: BadgeId[] = ["first-throw"];
    const count = bumpCount("javelin");
    if (count >= 10) earnedBadges.push("throws-10");
    if (count >= 50) earnedBadges.push("throws-50");

    if (noMark) {
      soundFoul();
      buzz([80, 60, 80]);
    } else {
      if (mark >= 60) earnedBadges.push("m60");
      if (mark >= 80) earnedBadges.push("m80");
      if (mark >= 90) earnedBadges.push("m90");
      if (mark > WOMEN_WR) earnedBadges.push("wr-women");
      if (mark > MEN_WR) earnedBadges.push("wr-men");
      soundCrowd(mark / 95);
      if (mark >= 60) {
        setCheer(true);
        later(() => setCheer(false), 2600);
      }
      if (s && (!bestShot || mark > bestShot.result.distance)) setBestShot(s);
    }

    // Update 47d-1: medal points for the Avatar Room. Only free play and the daily
    // challenge; nothing here changes the ranking, bests or the daily result.
    setLastMedal(!room && !career && !friends && (mode === "free" || mode === "daily") && !noMark ? awardMedal(medalFor(mark, 70)) : null);

    // Update 47c: room throw. The server works out the mark; a foul uses up the throw.
    if (room) {
      const input = s && !crossed
        ? { power: s.input.power, angle: s.input.angle, run: s.input.run, release: s.input.release }
        : { power: 0, angle: 30, run: 0, release: 1 };
      if (!ticket) {
        setRoomResult({ status: "NO_TICKET" });
      } else {
        const tk = ticket.id;
        setTicket(null);
        setRoomResult(null);
        submitRoomThrow(tk, input)
          .then((res) => {
            setRoomResult(res);
            room.onThrown();
          })
          .catch(() => setRoomResult({ status: "ERROR" }));
      }
      setNewBadges(awardBadges(earnedBadges));
      setBadgeTick((t) => t + 1);
      return;
    }

    // Daily challenge: every attempt counts, fouls included.
    if (mode === "daily" && cfg) {
      const used = Math.min(DAILY_THROWS, dailyUsed + 1);
      const todayBest = Math.max(dailyBest, mark);
      writeDaily(cfg.date, used, todayBest);
      setDailyUsed(used);
      setDailyBest(todayBest);
      if (!noMark && mark >= cfg.target) earnedBadges.push("daily-target");
      if (used >= DAILY_THROWS) {
        earnedBadges.push("daily-done");
        const st = recordDailyFinished(cfg.date);
        setStreak(st);
        if (st >= 3) earnedBadges.push("streak-3");
        if (st >= 7) earnedBadges.push("streak-7");
      }
      if (onlineReady && !(s && ticket)) setOnlineResult({ status: s ? "NO_TICKET" : "NO_MARK" });
      if (onlineReady && s && ticket) {
        const tk = ticket.id;
        setTicket(null);
        submitJavelinVerified(tk, { power: s.input.power, angle: s.input.angle, run: s.input.run, release: s.input.release })
          .then((res) => {
            setOnlineResult(res);
            if (typeof res.throws_left === "number") setDailyUsed(DAILY_THROWS - res.throws_left);
            if (res.status === "OK") router.refresh();
          })
          .catch(() => setOnlineResult({ status: "ERROR" }));
      }
      setNewBadges(awardBadges(earnedBadges));
      setBadgeTick((t) => t + 1);
      return;
    }

    if (friends && !friends.done && recordMark(friends, mark).done) earnedBadges.push("friends-game");
    setFriends((g) => (g && !g.done ? recordMark(g, mark) : g));
    setBotNote(null);

    if (onlineReady && !friends && !(s && ticket)) setOnlineResult({ status: s ? "NO_TICKET" : "NO_MARK" });
    if (onlineReady && !friends && s && ticket) {
      const before = myRanks[level]?.rank ?? null;
      const tk = ticket.id;
      setTicket(null);
      submitJavelinVerified(tk, { power: s.input.power, angle: s.input.angle, run: s.input.run, release: s.input.release })
        .then((res) => {
          setOnlineResult(res);
          if (res.status === "OK") {
            const now = res.rank ?? null;
            if (now !== null) {
              if (before === null) setClimb(`🎉 You entered the ranking at #${now} of ${res.total}!`);
              else if (now < before) setClimb(`⬆ You climbed from #${before} to #${now}!`);
              if (before === null || now < before) {
                soundChime();
                buzz([40, 40, 40]);
                setConfetti((c) => c + 1);
              }
              setMyRanks((m) => ({ ...m, [level]: { rank: now, total: res.total ?? null, best: res.best != null ? Number(res.best) : (m[level]?.best ?? null) } }));
            }
            router.refresh();
          }
        })
        .catch(() => setOnlineResult({ status: "ERROR" }));
    }

    if (!noMark) {
      const date = colomboDate();
      const stored = readStore(level);
      const isBest = mark > stored.best;
      const nextBest = isBest ? mark : stored.best;
      const nextThrows = [{ m: mark, date }, ...stored.throws].slice(0, 5);
      writeStore(level, nextBest, nextThrows);
      setBest(nextBest);
      setThrows(nextThrows);
      setNewBest(isBest);
      if (isBest && !friends) {
        soundChime();
        buzz([60, 40, 120]);
        setConfetti((c) => c + 1);
      }
      const have = readUnlocked();
      const earned: Level | null = level === 1 && mark >= 60 && have < 2 ? 2 : level === 2 && mark >= 80 && have < 3 ? 3 : null;
      if (earned) {
        writeUnlocked(earned);
        setUnlocked(earned);
        setJustUnlocked(earned);
      }
      if (Math.max(have, earned ?? 1) >= 2) earnedBadges.push("level-2");
      if (Math.max(have, earned ?? 1) >= 3) earnedBadges.push("level-3");
    }
    setNewBadges(awardBadges(earnedBadges));
    setBadgeTick((t) => t + 1);
  };
  const scoreRef = useRef(score);
  useEffect(() => {
    scoreRef.current = score;
  });

  /* ---------- javelin flight (also used for slow-motion replays) ---------- */
  const fly = useCallback((s: Shot, slow: boolean, onDone: () => void) => {
    if (flightRaf.current !== null) cancelAnimationFrame(flightRaf.current);
    const duration = (900 + s.result.tFlight * 420) / (slow ? 0.35 : 1);
    const start = performance.now();
    const loop = (now: number) => {
      const k = Math.min(1, (now - start) / duration);
      const pos = flightAt(s.input, s.result, k);
      setJavelin({ ...pos, landed: k >= 1 });
      if (k < 1) flightRaf.current = requestAnimationFrame(loop);
      else {
        flightRaf.current = null;
        setJavelin({ x: s.result.landing, y: 0, rot: s.result.flat ? 0 : Math.min(-25, pos.rot), landed: true });
        onDone();
      }
    };
    flightRaf.current = requestAnimationFrame(loop);
  }, []);

  /* ---------- Update 58: watch a friend's room throw on this field ---------- */
  const [watching, setWatching] = useState<{ label: string; mark: number; passed: boolean; done: boolean } | null>(null);
  const watchedKey = useRef<string | null>(null);
  const watch = room?.watch ?? null;
  useEffect(() => {
    if (!watch || watch.key === watchedKey.current) return;
    if (phase !== "ready" && phase !== "landed") return; // never interrupt my own throw
    watchedKey.current = watch.key;
    const t = setTimeout(() => {
      if (!watch.input || watch.passed) {
        setWatching({ label: watch.label, mark: 0, passed: true, done: true });
        return;
      }
      resetStage();
      setShot(null);
      setWatching({ label: watch.label, mark: watch.mark, passed: false, done: false });
      setPhase("replay");
      const s: Shot = { input: watch.input, result: computeThrow(watch.input) };
      fly(s, false, () => {
        setWatching((w) => (w ? { ...w, done: true } : w));
        setPhase("ready");
      });
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [watch, phase]);
  useEffect(() => {
    if (!watching?.done) return;
    const t = setTimeout(() => setWatching(null), 5000);
    return () => clearTimeout(t);
  }, [watching]);

  /* ---------- run-up, crossover (power) and release (angle) ---------- */
  useEffect(() => {
    if (phase !== "runup" && phase !== "charge" && phase !== "power" && phase !== "angle") return;
    let id = 0;
    let prev = performance.now();
    const start = prev;
    let stepDist = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      const t = (now - start) / 1000;
      let v = vRef.current;
      if (phase === "runup") {
        taps.current = taps.current.filter((ts) => now - ts <= 800);
        const auto = controls !== "pro";
        const target =
          controls === "onetap"
            ? xRef.current < ZONE_START
              ? SIMPLE_RUN * RUN_TOP
              : ZONE_SPEED
            : auto
              ? SIMPLE_RUN * RUN_TOP
              : Math.min(RUN_TOP, (0.9 * taps.current.length) / 0.8);
        v += (target - v) * (1 - Math.exp(-dt / (controls === "onetap" ? 0.5 : auto ? 0.6 : 0.4)));
      } else {
        v = runAtThrow.current * RUN_TOP * (phase === "power" ? 0.35 : phase === "charge" || controls === "classic" ? 0.15 : 0.25) + 0.6; // 44c: slower steps while holding
      }
      vRef.current = v;
      xRef.current += v * dt;
      stepDist += v * dt;
      if (stepDist > 1.7) {
        stepDist = 0;
        soundStep();
      }
      setAthleteX(xRef.current);
      setStride((sv) => sv + v * dt * 1.9);
      setRunSpeed(v);
      if (phase === "power") setPower(Math.abs(Math.sin(t * LEVELS[level].power)));
      if (phase === "runup" && controls === "onetap") {
        // one tap: power and angle both move; the player picks the moment
        const pw = Math.abs(Math.sin(t * LEVELS[level].power + phaseOffsets.current.p));
        const an = 37.5 + ONE_ANGLE_SWING * Math.sin(t * ONE_ANGLE_SPEED[level] + phaseOffsets.current.a);
        powerRef.current = pw;
        angleRef.current = an;
        setPower(pw);
        setAngle(an);
        setSweet(sweetSpot(pw, an));
      }
      if (phase === "runup" && controls === "classic") {
        // classic: the power bar goes up and down while the athlete runs
        const pw = Math.abs(Math.sin(t * LEVELS[level].power));
        powerRef.current = pw;
        setPower(pw);
      }
      if (phase === "charge") {
        const held = t * CHARGE_SPEED[level];
        const c = chargeAt(held);
        powerRef.current = c.power;
        angleRef.current = c.angle;
        setPower(c.power);
        setAngle(c.angle);
        if (held > 2) {
          // held far too long: it lets go by itself
          releaseRef.current(c.power);
          return;
        }
      }
      if (phase === "angle") {
        // starts low (10°) so a quick double tap is not an easy perfect angle
        const a = 37.5 - 27.5 * Math.cos(t * LEVELS[level].angle);
        angleRef.current = a;
        setAngle(a);
      }
      if (xRef.current > 0.35) {
        // Stepped over the foul line before letting go.
        setStepFoul(true);
        scoreRef.current(null, true);
        return;
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase, level, controls]);

  const dailyOver = mode === "daily" && dailyUsed >= DAILY_THROWS;
  const onlineRanked = onlineReady && !friends && !room && !career && mode !== "training";
  const roomKey = room ? `room-${room.code}-${room.round}` : "";
  const roomActive = Boolean(room?.canThrow);
  const ticketKey = room ? roomKey : `${mode}-${level}`;
  const waitingTicket = (onlineRanked || roomActive) && !ticketFailed && (!ticket || ticket.key !== ticketKey);

  // Update 53: the wind on screen is always the server's wind for ranked throws.
  const ticketWind = ticket && (onlineRanked || roomActive) && ticket.key === ticketKey ? ticket.wind : null;
  useEffect(() => {
    if (ticketWind === null) return;
    const t = setTimeout(() => setWind(ticketWind), 0);
    return () => clearTimeout(t);
  }, [ticketWind, phase]);

  // Update 47c: the room level is fixed by the room (47d-2: or by the career stage).
  const roomLevel = room?.level ?? career?.level;
  useEffect(() => {
    if (!roomLevel) return;
    const t = setTimeout(() => setLevel(roomLevel), 0);
    return () => clearTimeout(t);
  }, [roomLevel]);

  // Update 47d-2: career weather decides the wind for each throw.
  const careerWind = career?.wind;
  useEffect(() => {
    if (careerWind === undefined || (phase !== "ready" && phase !== "landed")) return;
    const t = setTimeout(() => setWind(careerWind), 0);
    return () => clearTimeout(t);
  }, [careerWind, phase]);

  // Update 47c: room throw ticket (the server picks the wind, the same for everyone in a round).
  useEffect(() => {
    if (!room || !roomActive || (phase !== "ready" && phase !== "landed")) return;
    if (ticket && ticket.key === roomKey) return;
    if (fetchingKey.current === roomKey) return;
    fetchingKey.current = roomKey;
    getRoomTicket(room.code)
      .then((res) => {
        fetchingKey.current = null;
        if (res.status === "OK" && res.ticket && typeof res.wind === "number") {
          setTicket({ id: res.ticket, wind: res.wind, key: roomKey });
          setWind(res.wind);
          setTicketFailed(false);
        } else {
          setTicketFailed(true);
        }
      })
      .catch(() => {
        fetchingKey.current = null;
        setTicketFailed(true);
      });
  }, [room, roomActive, roomKey, phase, ticket]);

  // Update 45: fetch the ticket (and its wind) before each ranked throw.
  useEffect(() => {
    if (!onlineRanked || (phase !== "ready" && phase !== "landed")) return;
    if (ticket && ticket.key === ticketKey) return;
    if (fetchingKey.current === ticketKey) return;
    fetchingKey.current = ticketKey;
    getJavelinTicket(mode === "daily" ? "daily" : "free", level)
      .then((res) => {
        fetchingKey.current = null;
        if (res.status === "OK" && res.ticket && typeof res.wind === "number") {
          setTicket({ id: res.ticket, wind: res.wind, key: ticketKey });
          setWind(res.wind);
          setTicketFailed(false);
        } else {
          setTicketFailed(true);
        }
      })
      .catch(() => {
        fetchingKey.current = null;
        setTicketFailed(true);
      });
  }, [onlineRanked, phase, ticket, ticketKey, mode, level]);
  const friendsOver = Boolean(friends && friends.done);
  const upNow = friends ? currentAthlete(friends) : null;
  const botUp = Boolean(upNow?.bot);
  const friendsBlocked = friendsOver || botUp;

  // Update 47b: bots throw by themselves, one after another.
  useEffect(() => {
    if (!friends || friends.done) return;
    const who = currentAthlete(friends);
    if (!who?.bot) return;
    if (phase !== "ready" && phase !== "landed") return;
    const skill = who.bot;
    const timer = setTimeout(() => {
      const m = botMark(who, friends.round);
      setBotNote(m > 0 ? `🤖 ${who.name}: ${m.toFixed(2)} m` : `🤖 ${who.name}: foul`);
      setFriends((g) => (g && !g.done && currentAthlete(g)?.id === who.id ? recordMark(g, m) : g));
    }, 1100);
    return () => clearTimeout(timer);
  }, [friends, phase]);

  // Update 47b-fix: rewards for beating real bots (not Club bots), once per competition.
  useEffect(() => {
    if (!friends?.done || rewarded.current === friends) return;
    rewarded.current = friends;
    const t = setTimeout(() => {
      const won = humanWonVsBots(friends);
      const lvl = botLevel(friends);
      const ids: BadgeId[] = ["friends-game"];
      let coins = 0;
      if (won && lvl === "smart") { ids.push("bots-smart"); coins = 15; }
      if (won && lvl === "national") { ids.push("bots-national"); coins = 10; }
      if (won && lvl === "elite") { ids.push("bots-elite"); coins = 30; }
      const fresh = awardBadges(ids);
      if (fresh.length) setNewBadges(fresh);
      if (coins > 0) {
        const c = readCareer();
        writeCareer({ ...c, coins: c.coins + coins });
      }
      setCompReward(won && lvl && lvl !== "club" ? `🪙 +${coins} coins for beating ${BOT_SKILLS[lvl].label}s` : won && lvl === "club" ? "Club bots are for practice: beat Smart, National or Elite bots to earn coins and badges." : null);
      setBadgeTick((n) => n + 1);
    }, 0);
    return () => clearTimeout(t);
  }, [friends]);

  const start = () => {
    if (dailyOver || friendsBlocked || waitingTicket || (room && !room.canThrow) || (career && !career.canThrow)) return;
    // A quick extra tap right after landing should not skip the result.
    if (phase === "landed" && performance.now() - landedAt.current < 900) return;
    const wasLanded = phase === "landed";
    resetStage();
    if (wasLanded && mode === "free" && !onlineRanked && !room && !career) setWind(randomWind(level));
    setShot(null);
    setSweet(false);
    if (controls === "onetap") {
      // Line up one "both good" moment at a random spot 2.5 to 7 m before the line.
      const T = timeToReach(-2.5 - Math.random() * 4.5);
      const kp = LEVELS[level].power;
      const ka = ONE_ANGLE_SPEED[level];
      phaseOffsets.current = { p: Math.PI / 2 - kp * T, a: (Math.random() < 0.5 ? 0 : Math.PI) - ka * T };
    }
    setPhase("runup");
  };

  const runTap = () => {
    if (phase === "runup") taps.current.push(performance.now());
  };

  const throwNow = () => {
    if (phase !== "runup") return;
    runAtThrow.current = Math.min(1, vRef.current / RUN_TOP);
    setThrownRun(runAtThrow.current);
    setPhase("power");
  };

  const beginCharge = () => {
    if (phase !== "runup") return;
    runAtThrow.current = Math.min(1, vRef.current / RUN_TOP);
    setThrownRun(runAtThrow.current);
    setPhase("charge");
  };

  const release = (p: number) => {
    const input: ThrowInput = { power: p, angle: angleRef.current, run: runAtThrow.current, release: xRef.current, wind };
    let result = computeThrow(input);
    careerPending.current = null;
    if (career && !result.foul && !result.flat && result.distance > 0) {
      const r = career.resolve(result.distance, input.release);
      careerPending.current = r;
      result = withLanding(input, result, r.mark);
    }
    const s: Shot = { input, result };
    setShot(s);
    setPhase("flying");
    soundWhoosh();
    buzz(30);
    fly(s, false, () => scoreRef.current(s, false));
  };

  const replay = (s: Shot | null) => {
    if (!s || phase !== "landed") return;
    setReplayOf(s);
    setPhase("replay");
    fly(s, true, () => {
      setReplayOf(null);
      setPhase("landed");
      // back to how the last throw ended (nothing on the field after a step foul)
      if (shot && !stepFoul) setJavelin({ x: shot.result.landing, y: 0, rot: shot.result.flat ? 0 : -30, landed: true });
      else setJavelin(null);
    });
  };

  const action = () => {
    if (phase === "ready" || phase === "landed") start();
    else if (phase === "runup") runTap();
    else if (phase === "power") {
      setLockedPower(power);
      setPhase("angle");
    } else if (phase === "angle") release(lockedPower);
  };

  /* one tap: tap = start, tap = release (power + angle of that moment) */
  const oneTap = () => {
    if (phase === "ready" || phase === "landed") start();
    else if (phase === "runup") {
      runAtThrow.current = SIMPLE_RUN;
      setThrownRun(runAtThrow.current);
      setSweet(false);
      release(powerRef.current);
    }
  };

  /* classic controls: tap = start, tap = stop power, tap = release */
  const classicTap = () => {
    if (phase === "ready" || phase === "landed") start();
    else if (phase === "runup") {
      runAtThrow.current = Math.min(1, vRef.current / RUN_TOP);
      setThrownRun(runAtThrow.current);
      setLockedPower(powerRef.current);
      setPhase("angle");
    } else if (phase === "angle") release(lockedPower);
  };

  /* simple controls: press = start / begin holding, let go = throw */
  const press = () => {
    if (phase === "ready" || phase === "landed") start();
    else if (phase === "runup") beginCharge();
  };
  const letGo = () => {
    if (phase === "charge") release(powerRef.current);
  };

  /* Update 65: Stop during the run-up: back to the start, nothing is counted (free in every mode). */
  const stoppable = phase === "runup" || phase === "power" || phase === "angle" || phase === "charge";
  const stopRun = () => {
    resetStage();
    setShot(null);
    setSweet(false);
    setPhase("ready");
  };

  const actionRef = useRef(action);
  const throwRef = useRef(throwNow);
  const pressRef = useRef(press);
  const classicRef = useRef(classicTap);
  const oneTapRef = useRef(oneTap);
  const letGoRef = useRef(letGo);
  const controlsRef = useRef(controls);
  useEffect(() => {
    actionRef.current = action;
    throwRef.current = throwNow;
    pressRef.current = press;
    classicRef.current = classicTap;
    oneTapRef.current = oneTap;
    letGoRef.current = letGo;
    releaseRef.current = release;
    controlsRef.current = controls;
  });

  // Letting go anywhere on the screen throws (simple controls).
  useEffect(() => {
    const up = () => letGoRef.current();
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(el.tagName)) return;
      if (controlsRef.current === "onetap") {
        if (e.code === "Space" || e.code === "Enter") {
          e.preventDefault();
          if (!e.repeat) oneTapRef.current();
        }
        return;
      }
      if (controlsRef.current === "classic") {
        if (e.code === "Space" || e.code === "Enter") {
          e.preventDefault();
          if (!e.repeat) classicRef.current();
        }
        return;
      }
      if (controlsRef.current === "simple") {
        if (e.code === "Space" || e.code === "Enter") {
          e.preventDefault();
          if (!e.repeat) pressRef.current();
        }
        return;
      }
      if (e.code === "Enter" || e.code === "ArrowUp") {
        e.preventDefault();
        throwRef.current();
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) actionRef.current();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (controlsRef.current === "simple" && (e.code === "Space" || e.code === "Enter")) {
        e.preventDefault();
        letGoRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  /* ---------- what to show ---------- */
  const shownBest = mode === "daily" ? dailyBest : best;
  const current = upNow && !upNow.bot ? upNow : null;
  const markers: Marker[] = [
    { m: MEN_WR, label: "WR 98.48", color: "#facc15" },
    { m: WOMEN_WR, label: "WR women 72.28", color: "#fdba74" },
  ];
  if (mode === "daily" && cfg) markers.push({ m: cfg.target, label: `Target ${cfg.target}`, color: "#fde047", dashed: true });
  if (shownBest > 0) markers.push({ m: shownBest, label: mode === "daily" ? "Today" : "Your best", color: "#ffffff", dashed: true });
  if (mode === "free" && leader) markers.push({ m: Number(leader.best_m), label: `#1 ${leader.nickname}`, color: "#4ade80" });
  if (mode === "training" && trainingLast) markers.push({ m: trainingLast, label: "Last throw", color: "#93c5fd", dashed: true });

  const flying = phase === "flying" || phase === "replay";
  const focus = flying && javelin ? javelin.x : phase === "landed" && shot && !stepFoul ? shot.result.landing : athleteX;
  const viewM = compact ? VIEW_M_COMPACT : VIEW_M;
  const focusM = compact ? FOCUS_COMPACT : FOCUS;
  const camLeft = Math.min(118 - viewM, Math.max(-RUNWAY - focusM + 4, focus - focusM));
  const replaying = phase === "replay" && replayOf !== null;
  const pose = replaying ? "done" : stepFoul ? "foul" : phase === "runup" ? "run" : phase === "power" || phase === "angle" || phase === "charge" ? "cross" : flying || phase === "landed" ? "done" : "stand";
  const held = phase === "ready" || phase === "runup" || phase === "charge" || phase === "power" || phase === "angle";
  const stageJavelin = held
    ? { x: athleteX, y: 1.8, rot: 0, held: true, flat: false, landed: false }
    : replaying
      ? javelin
        ? { ...javelin, held: false, flat: Boolean(replayOf?.result.flat) }
        : null
    : stepFoul
      ? { x: athleteX + 1, y: 0, rot: 0, held: false, flat: true, landed: true }
      : javelin
        ? { ...javelin, held: false, flat: Boolean(shot?.result.flat) }
        : null;
  const mapPct = (m: number) => `${Math.min(100, Math.max(0, ((m + RUNWAY) / (110 + RUNWAY)) * 100))}%`;
  const noMark = phase === "landed" && distance === 0;
  const reason = stepFoul || shot?.result.foul ? "FOUL" : shot?.result.flat ? "NO THROW" : null;
  const fieldTap = phase === "ready" || phase === "landed" || phase === "runup" || phase === "power" || phase === "angle";
  const moving = phase === "runup" || phase === "charge" || phase === "power" || phase === "angle";
  // One tap: in the throwing zone the athlete slows into throwing steps, but the
  // run-up speed that counts for the throw stays the same, so show that one.
  const inZoneCounted = controls === "onetap" && phase === "runup" && athleteX >= ZONE_START;
  const shownRun = phase === "runup" ? (inZoneCounted ? SIMPLE_RUN * RUN_TOP : runSpeed) : thrownRun * RUN_TOP;

  return (
    <div className="select-none">
      {/* ---------- rank bar (Update 47c: room bar inside a room) ---------- */}
      {career ? (
        <div className="game-turn mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-[#101B2D] px-4 py-2.5 text-sm text-white">
          <span className="font-bold">🗺️ Stage {career.stage} · {career.name}</span>
          <span>Target <b className="text-[#fde047]">{career.target} m</b></span>
          <span>Throw <b className="text-[#FF8A36]">{Math.min(career.throwNo, career.throws)}</b> of {career.throws}</span>
          <span>{career.weather}</span>
          {(career.tired ?? 1) !== 1 && (
            <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${career.tired === 0 ? "bg-emerald-400/20 text-emerald-200" : "bg-amber-400/20 text-amber-200"}`}>
              {career.tired === 0 ? "💪 Fresh +2%" : career.tired === 2 ? "😓 Tired" : "😩 Very tired"}
            </span>
          )}
        </div>
      ) : room ? (
        <div className="game-turn mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-[#101B2D] px-4 py-2.5 text-sm text-white">
          <span className="font-bold">🏟️ Room {room.code}</span>
          <span>Level {room.level}</span>
          <span>Throw <b className="text-[#FF8A36]">{Math.min(room.round, room.rounds)}</b> of {room.rounds}</span>
          <span className="text-[11px] font-bold text-[#4ade80]" title="The server checks every throw and picks the wind">✓ Fair play</span>
        </div>
      ) : (
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl bg-[#101B2D] px-4 py-2.5 text-sm text-white">
        {mode === "training" ? (
          <>
            <span className="font-bold">🧪 Training · Level {level}</span>
            <span>Your own wind, <b className="text-[#FF8A36]">not counted</b> for ranking, badges or coins</span>
          </>
        ) : mode === "daily" && cfg ? (
          <>
            <span className="font-bold">📅 Today · Level {cfg.level}</span>
            <span>Target <b className="text-[#fde047]">{cfg.target} m</b></span>
            <span>Throws left <b>{Math.max(0, DAILY_THROWS - dailyUsed)}</b></span>
            <span>{streak > 0 ? `🔥 ${streak}-day streak` : "Start a streak"}</span>
          </>
        ) : (
          <>
            <span className="min-w-0 truncate">
              🏆 <b className="text-[#4ade80]">{leader ? `${leader.nickname} ${Number(leader.best_m).toFixed(2)} m` : "No leader yet"}</b>
            </span>
            <span>
              {onlineReady ? (
                myRank?.rank ? (
                  <>You <b className="text-[#FF8A36]">#{myRank.rank}</b> of {myRank.total}</>
                ) : (
                  "You: no ranked throw yet"
                )
              ) : online?.signedIn ? (
                <a href="#ranking" className="font-bold text-[#FF8A36] underline">Pick a nickname to get a rank</a>
              ) : (
                <Link href="/login?next=/play" className="font-bold text-[#FF8A36] underline">Log in to get a rank</Link>
              )}
            </span>
            <span className="text-white/60">Level {level}</span>
            {onlineRanked && <span className="text-[11px] font-bold text-[#4ade80]" title="The server checks every ranked throw">✓ Fair play</span>}
            {(best > 0 || (myRank?.best ?? 0) > 0) && (
              <a href="#my-best" className="rounded-full bg-[#FF8A36] px-2.5 py-0.5 text-[11px] font-extrabold text-[#101B2D]">📤 Share my best</a>
            )}
          </>
        )}
      </div>

      )}

      {/* ---------- modes and levels, one slim row ---------- */}
      <div className="mb-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="Game mode and level">
        {!room && !career && (["free", "daily", "training"] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            disabled={(phase !== "ready" && phase !== "landed") || (m === "daily" && !cfg)}
            // chooseMode touches refs only when clicked; the rule misreads it inside map()
            // eslint-disable-next-line react-hooks/refs
            onClick={() => chooseMode(m)}
            className={`rounded-full px-3.5 py-2 text-sm font-extrabold transition ${mode === m ? "bg-[#FF8A36] text-[#101B2D]" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-[#101B2D]"}`}
          >
            {m === "free" ? "🎮 Free play" : m === "training" ? "🧪 Training" : `📅 Daily (${Math.max(0, DAILY_THROWS - dailyUsed)} left)`}
          </button>
        ))}
        {(mode === "free" || mode === "training") && !room && !career && (
          <>
            <span className="mx-1 h-5 w-px bg-slate-300" aria-hidden="true" />
            {([1, 2, 3] as Level[]).map((lv) => {
              const locked = lv > unlocked;
              return (
                <button
                  key={lv}
                  type="button"
                  aria-pressed={lv === level}
                  disabled={locked || (phase !== "ready" && phase !== "landed")}
                  title={locked ? LEVELS[lv].unlock : `${LEVELS[lv].name} · ${bpm(LEVELS[lv].power)} bpm`}
                  onClick={() => chooseLevel(lv)}
                  className={`rounded-full px-3 py-2 text-sm font-extrabold transition ${lv === level ? "bg-[#101B2D] text-white" : locked ? "bg-slate-100 text-slate-400" : "bg-white text-[#101B2D] ring-1 ring-slate-200 hover:ring-[#101B2D]"}`}
                >
                  {locked ? "🔒 " : ""}L{lv} <span className="hidden font-semibold sm:inline">{LEVELS[lv].name}</span>
                </button>
              );
            })}
          </>
        )}
        <button
          type="button"
          disabled={phase !== "ready" && phase !== "landed"}
          onClick={() => {
            const next: Controls = NEXT_CONTROLS[controls];
            setControls(next);
            try {
              window.localStorage.setItem(CONTROLS_KEY, next);
            } catch {
              /* storage blocked */
            }
          }}
          title="One tap: tap once to throw. Classic: tap to stop power, tap to release. Pro: tap to run, then THROW, power and angle."
          className="ml-auto rounded-full bg-white px-3 py-2 text-sm font-extrabold text-[#101B2D] ring-1 ring-slate-200 hover:ring-[#101B2D]"
        >
          {CONTROL_LABEL[controls]}
        </button>
        {/* Update 65: the sound button is only in the Arena top bar now */}
      </div>

      {/* Update 53: Training wind slider */}
      {mode === "training" && !room && (
        <div className="mb-2 flex flex-wrap items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-slate-200">
          <label htmlFor="training-wind" className="text-sm font-bold text-[#101B2D]">
            Wind <span className="font-display">{wind > 0 ? "+" : ""}{wind.toFixed(1)} m/s</span>
            <span className="ml-1.5 text-xs font-semibold text-slate-500">{wind > 0 ? "tailwind →" : wind < 0 ? "← headwind" : "no wind"}</span>
          </label>
          <input
            id="training-wind"
            type="range"
            min={-LEVELS[level].wind}
            max={LEVELS[level].wind}
            step={0.5}
            value={wind}
            disabled={phase !== "ready" && phase !== "landed"}
            onChange={(e) => setWind(Number(e.target.value))}
            className="min-w-40 flex-1 accent-[#FF8A36]"
          />
          <button type="button" onClick={() => setWind(0)} disabled={phase !== "ready" && phase !== "landed"} className="rounded-full bg-[#F5F7FA] px-3 py-1.5 text-xs font-bold text-slate-600">
            No wind
          </button>
          <p className="w-full text-xs text-slate-500">Try the same wind again and again to learn. The blue line shows your last training throw.</p>
        </div>
      )}

      {justUnlocked && (
        <p className="game-turn mb-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-white">
          🔓 Level {justUnlocked} unlocked! Faster bars and stronger wind.
        </p>
      )}
      {friends && !friends.done && upNow && (
        <div className={`game-turn mb-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 ${upNow.bot ? "bg-[#1A2840] text-white" : "bg-[#FF8A36] text-[#101B2D]"}`}>
          <p className="font-display text-lg font-extrabold">{upNow.bot ? `🤖 ${upNow.name} is throwing…` : `${upNow.name}'s turn`}</p>
          <p className="text-sm font-bold">
            Round {friends.round} of {friends.rounds}
            {friends.round >= 4 && friends.finalists ? " · Final" : ""}
          </p>
        </div>
      )}
      {friends && botNote && <p className="game-turn mb-2 rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#101B2D] ring-1 ring-slate-200">{botNote}</p>}

      {/* Update 53: the game frame (landscape view + full screen) */}
      <GameFrame label="Javelin game" howto={HOWTO.javelin} playing={stoppable || phase === "flying" || phase === "replay"} onStop={stoppable ? stopRun : null}>
      {/* ---------- the stadium ---------- */}
      <div
        className={`game-stage relative aspect-[4/3] overflow-hidden rounded-3xl border bg-[#0b1324] shadow-xl transition sm:aspect-[16/7] ${sweet && phase === "runup" ? "border-[#4ade80] ring-4 ring-[#4ade80]/70" : "border-slate-200"}`}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          if (controls === "onetap") {
            e.preventDefault();
            oneTap();
          } else if (controls === "classic") {
            e.preventDefault();
            classicTap();
          } else if (controls === "simple") {
            e.preventDefault();
            press();
          } else if (fieldTap) action();
        }}
        role="application"
        aria-label={controls === "simple" ? "Javelin game. Press and hold, then let go to throw. Space bar works too." : "Javelin game. Tap or press space to run, Enter to throw."}
      >
        <JavelinStage
          camLeft={camLeft}
          athleteX={replaying && replayOf ? replayOf.input.release : athleteX}
          pose={pose}
          stride={stride}
          javelin={stageJavelin}
          markers={markers}
          cheer={cheer}
          foulFlag={phase === "landed" && reason === "FOUL"}
          landingPuff={phase === "landed" && shot && !stepFoul ? shot.result.landing : null}
          compact={compact}
          look={careerLook ? athleteLook(careerLook) : undefined}
          plantZone={career ? { perfect: [-1.5, 0], good: [-3, -1.5] } : null}
          throwZone={phase === "runup" || phase === "ready" ? (controls === "onetap" ? [ZONE_START, -0.5] : controls === "simple" ? [-11, -2.5] : controls === "classic" ? [-11, -3] : [-13, -7]) : null}
        />

        {/* mini map */}
        <div className="pointer-events-none absolute inset-x-3 top-2 sm:inset-x-5 sm:top-3">
          <div className="relative h-1.5 rounded-full bg-white/15">
            <span className="absolute top-0 h-1.5 w-px bg-white" style={{ left: mapPct(0) }} />
            {markers.map((mk) => (
              <span key={mk.label} className="absolute -top-0.5 h-2.5 w-0.5 rounded" style={{ left: mapPct(mk.m), background: mk.color }} />
            ))}
            <span
              className="absolute -top-1 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-white bg-[#FF8A36]"
              style={{ left: mapPct(flying && javelin ? javelin.x : phase === "landed" && shot && !stepFoul ? shot.result.landing : athleteX) }}
            />
          </div>
        </div>

        {/* wind */}
        <div className="pointer-events-none absolute left-3 top-5 rounded-lg bg-black/40 px-2 py-1 text-white backdrop-blur sm:left-5 sm:top-7 sm:px-2.5 sm:py-1.5">
          <p className="font-display text-xs font-extrabold sm:text-base">
            <span className="mr-1 text-[9px] font-bold uppercase tracking-wide text-white/70 sm:text-[10px]">Wind</span>
            {wind > 0 ? "→" : wind < 0 ? "←" : "•"} {wind > 0 ? "+" : ""}{wind.toFixed(1)} m/s
          </p>
        </div>

        {/* Update 53: training label */}
        {mode === "training" && !room && (
          <span className="pointer-events-none absolute bottom-2 left-2 rounded-full bg-[#0B1422]/75 px-2.5 py-1 text-[10px] font-bold text-sky-200 backdrop-blur sm:text-xs">
            🧪 Training · not counted
          </span>
        )}

        {/* Update 47b: TV scoreboard during a competition */}
        {friends && (
          <div className="pointer-events-none absolute right-2 top-5 w-36 rounded-xl bg-[#0B1422]/75 p-2 text-white backdrop-blur sm:right-5 sm:top-7 sm:w-48 sm:p-2.5">
            <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-[#FF8A36] sm:text-[10px]">
              {friends.done ? "Final result" : `Round ${friends.round}/${friends.rounds}`}
            </p>
            <ol className="mt-1 space-y-0.5">
              {compStandings(friends).slice(0, 3).map((a, i) => (
                <li key={a.id} className="flex items-center gap-1.5 text-[10px] sm:text-xs">
                  <span className="w-3 font-extrabold text-white/60">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-bold">{a.bot ? "🤖 " : ""}{a.name}</span>
                  <span className="font-display font-extrabold">{bestMark(a) > 0 ? bestMark(a).toFixed(2) : "–"}</span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {career && (career.tired ?? 1) >= 2 && (
          <p className="pointer-events-none absolute bottom-3 left-3 rounded-lg bg-black/40 px-2 py-1 text-xs font-bold text-amber-200 sm:bottom-5 sm:left-5" aria-live="polite">
            {career.tired === 3 ? "😩 Heavy breathing… refill soon" : "😓 Your athlete is sweating"}
          </p>
        )}
        {phase === "replay" && !watching && (
          <p className="pointer-events-none absolute right-3 top-6 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-extrabold tracking-wider text-white sm:right-5 sm:top-8">
            {replayOf && replayOf === bestShot && replayOf !== shot ? `★ REPLAY: BEST ${replayOf.result.distance.toFixed(2)} m` : "▶ REPLAY"}
          </p>
        )}
        {watching && (
          <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center px-3 sm:top-5">
            <p className="rounded-2xl bg-[#101B2D]/90 px-4 py-2 text-center text-sm font-extrabold text-white shadow-lg sm:text-base">
              👀 {watching.label}
              {watching.done && <span className="ml-2 text-[#fde047]">{watching.passed ? "no throw (time ran out)" : watching.mark > 0 ? `${watching.mark.toFixed(2)} m` : "foul (X)"}</span>}
            </p>
          </div>
        )}

        {/* big hint */}
        {(phase === "ready" || moving) && (
          <p className="pointer-events-none absolute inset-x-0 top-[38%] text-center font-display text-2xl font-extrabold text-white/90 drop-shadow sm:text-4xl">
            {phase === "ready" && (career && !career.canThrow ? (career.waiting ?? "Attempt finished") : room && !room.canThrow ? (room.waiting ?? "Wait…") : room && waitingTicket ? "Getting wind…" : dailyOver ? "Come back tomorrow" : friendsOver ? "Competition finished" : botUp ? "Bots are throwing…" : "Tap to start")}
            {phase === "runup" && (controls === "onetap" ? (sweet ? "NOW!" : athleteX < ZONE_START ? "Get ready…" : "Wait for green…") : controls === "simple" ? "HOLD in the yellow zone…" : controls === "classic" ? "STOP THE POWER!" : "TAP TAP TAP!")}
            {phase === "charge" && (power > 0.9 ? "LET GO!" : "HOLD…")}
            {phase === "power" && "STOP THE POWER!"}
            {phase === "angle" && "RELEASE!"}
          </p>
        )}

        {/* TV result board */}
        {phase === "landed" && distance !== null && (
          <div className="pointer-events-none absolute inset-x-0 top-[22%] flex flex-col items-center">
            <div className={`rounded-2xl border-2 px-6 py-2 text-center shadow-2xl ${reason ? "border-red-400 bg-red-700/90" : "border-[#facc15] bg-black/80"}`}>
              <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/70">{reason ? "Judge" : newBest ? "New personal best" : "Distance"}</p>
              <p className={`font-mono text-4xl font-black tabular-nums sm:text-6xl ${reason ? "text-white" : "text-[#facc15]"}`}>
                {reason ? (reason === "FOUL" ? "✗ FOUL" : "✗ NO THROW") : `${distance.toFixed(2)} m`}
              </p>
              {reason === "NO THROW" && <p className="text-xs text-white/90">Landed flat. Release at {MIN_TIP_ANGLE}° or more so the tip lands first.</p>}
              {reason === "FOUL" && <p className="text-xs text-white/90">{stepFoul ? "You stepped over the foul line. Press THROW earlier." : "Released past the line."}</p>}
              {!reason && shot && (
                <p className="text-[11px] text-white/80">
                  {Math.round(shot.input.angle)}° · {(shot.result.speed * 3.6).toFixed(0)} km/h release · {(-shot.input.release).toFixed(1)} m behind line
                </p>
              )}
            </div>
          </div>
        )}
        {climb && phase === "landed" && (
          <p className="pointer-events-none absolute inset-x-4 bottom-4 rounded-2xl bg-[#4ade80] px-4 py-2.5 text-center font-display text-lg font-extrabold text-[#101B2D] shadow-xl sm:text-xl">
            {climb}
          </p>
        )}
        {confetti > 0 && phase === "landed" && <Confetti seed={confetti} />}
      </div>

      {/* ---------- Update 44f: meters under the stadium, so the field stays clear ---------- */}
      <div className="mt-2 grid grid-cols-3 gap-2 rounded-2xl bg-[#101B2D] p-2 text-white" aria-live="off">
        <div className="rounded-xl bg-white/5 px-2.5 py-2">
          <p className="flex items-baseline justify-between text-[10px] font-bold uppercase tracking-wide text-white/60">
            <span>Run-up</span>
            <span className="text-white">{moving ? `${Math.round(shownRun * 3.6)} km/h` : "–"}</span>
          </p>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full rounded-full bg-[#4ade80]" style={{ width: `${moving ? Math.round(Math.min(1, shownRun / RUN_TOP) * 100) : 0}%` }} />
          </div>
          <p className="mt-1 truncate text-[10px] text-white/60">{moving ? `${Math.max(0, -athleteX).toFixed(1)} m to the line${inZoneCounted ? " ✓" : ""}` : "to the line"}</p>
        </div>
        <div className="rounded-xl bg-white/5 px-2.5 py-2">
          {(() => {
            const shown = phase === "angle" ? lockedPower : moving ? power : 0;
            return (
              <>
                <p className="flex items-baseline justify-between text-[10px] font-bold uppercase tracking-wide text-white/60">
                  <span>Power</span>
                  <span className="text-white">{moving ? `${Math.round(shown * 100)}%` : "–"}</span>
                </p>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
                  <div className={`h-full rounded-full ${shown > 0.85 ? "bg-[#4ade80]" : "bg-[#FF8A36]"}`} style={{ width: `${Math.round(shown * 100)}%` }} />
                </div>
                <p className="mt-1 text-[10px] text-white/60">green = best</p>
              </>
            );
          })()}
        </div>
        <div className="rounded-xl bg-white/5 px-2.5 py-2">
          {(() => {
            const live = phase === "angle" || phase === "charge" || (phase === "runup" && controls === "onetap");
            const good = angle >= 31 && angle <= 44;
            return (
              <>
                <p className="flex items-baseline justify-between text-[10px] font-bold uppercase tracking-wide text-white/60">
                  <span>Angle</span>
                  <span className={live ? (good ? "text-[#4ade80]" : angle < MIN_TIP_ANGLE ? "text-red-300" : "text-white") : "text-white"}>{live ? `${Math.round(angle)}°` : "–"}</span>
                </p>
                <div className="relative mt-1.5 h-2 rounded-full bg-white/15">
                  <span className="absolute inset-y-0 rounded-full bg-[#4ade80]/35" style={{ left: `${((31 - 10) / 55) * 100}%`, width: `${(13 / 55) * 100}%` }} />
                  {live && <span className="absolute -top-0.5 h-3 w-1.5 -translate-x-1/2 rounded bg-white" style={{ left: `${Math.min(100, Math.max(0, ((angle - 10) / 55) * 100))}%` }} />}
                </div>
                <p className="mt-1 text-[10px] text-white/60">best 34-42°</p>
              </>
            );
          })()}
        </div>
      </div>

      {/* ---------- big controls, within thumb reach ---------- */}
      <div className="game-compact">
      {controls === "onetap" ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              oneTap();
            }}
            onKeyDown={(e) => {
              if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                e.preventDefault();
                oneTap();
              }
            }}
            disabled={flying || ((phase === "ready" || phase === "landed") && (dailyOver || friendsBlocked))}
            className={`min-w-56 flex-1 touch-none select-none rounded-3xl px-8 py-6 font-display text-2xl font-extrabold shadow-lg transition active:scale-95 disabled:opacity-50 sm:flex-none ${
              phase === "runup" && sweet ? "bg-[#4ade80] text-[#101B2D]" : "bg-[#FF8A36] text-[#101B2D] shadow-orange-500/30"
            }`}
          >
            {phase === "runup" ? (sweet ? "THROW NOW!" : "THROW") : flying ? "…" : dailyOver ? "Come back tomorrow" : waitingTicket ? "Getting wind…" : phase === "landed" ? "▶ Throw again" : "▶ Start"}
          </button>
          {/* Update 67c: Stop right next to the throw button, only during the run-up */}
          {stoppable && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={stopRun}
              className="rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-[#101B2D] ring-2 ring-slate-300 hover:ring-[#101B2D]"
            >
              ✕ Stop
            </button>
          )}
          {phase === "landed" && shot && !stepFoul && (
            <button type="button" onClick={() => replay(shot)} className="rounded-2xl bg-white px-4 py-3 text-sm font-bold text-[#101B2D] ring-1 ring-slate-200 hover:ring-[#101B2D]">
              ▶ Slow-mo replay
            </button>
          )}
          {phase === "landed" && bestShot && bestShot !== shot && (
            <button type="button" onClick={() => replay(bestShot)} className="rounded-2xl bg-white px-4 py-3 text-sm font-bold text-[#101B2D] ring-1 ring-slate-200 hover:ring-[#101B2D]">
              ★ Replay my best ({bestShot.result.distance.toFixed(2)} m)
            </button>
          )}
        </div>
      ) : controls === "classic" ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              classicTap();
            }}
            onKeyDown={(e) => {
              if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                e.preventDefault();
                classicTap();
              }
            }}
            disabled={flying || ((phase === "ready" || phase === "landed") && (dailyOver || friendsBlocked))}
            className={`min-w-56 flex-1 touch-none select-none rounded-3xl px-8 py-6 font-display text-2xl font-extrabold shadow-lg transition active:scale-95 disabled:opacity-50 sm:flex-none ${
              phase === "runup" && power > 0.9 ? "bg-[#4ade80] text-[#101B2D]" : "bg-[#FF8A36] text-[#101B2D] shadow-orange-500/30"
            }`}
          >
            {phase === "runup" ? "STOP POWER" : phase === "angle" ? "RELEASE!" : flying ? "…" : dailyOver ? "Come back tomorrow" : waitingTicket ? "Getting wind…" : phase === "landed" ? "▶ Throw again" : "▶ Start"}
          </button>
          {/* Update 67c: Stop right next to the throw button, only during the run-up */}
          {stoppable && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={stopRun}
              className="rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-[#101B2D] ring-2 ring-slate-300 hover:ring-[#101B2D]"
            >
              ✕ Stop
            </button>
          )}
          {phase === "landed" && shot && !stepFoul && (
            <button type="button" onClick={() => replay(shot)} className="rounded-2xl bg-white px-4 py-3 text-sm font-bold text-[#101B2D] ring-1 ring-slate-200 hover:ring-[#101B2D]">
              ▶ Slow-mo replay
            </button>
          )}
          {phase === "landed" && bestShot && bestShot !== shot && (
            <button type="button" onClick={() => replay(bestShot)} className="rounded-2xl bg-white px-4 py-3 text-sm font-bold text-[#101B2D] ring-1 ring-slate-200 hover:ring-[#101B2D]">
              ★ Replay my best ({bestShot.result.distance.toFixed(2)} m)
            </button>
          )}
        </div>
      ) : controls === "simple" ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              press();
            }}
            onKeyDown={(e) => {
              if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                e.preventDefault();
                press();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                letGo();
              }
            }}
            disabled={flying || ((phase === "ready" || phase === "landed") && (dailyOver || friendsBlocked))}
            className={`min-w-56 flex-1 touch-none select-none rounded-3xl px-8 py-6 font-display text-2xl font-extrabold shadow-lg transition active:scale-95 disabled:opacity-50 sm:flex-none ${
              phase === "charge" && power > 0.9 ? "bg-[#4ade80] text-[#101B2D]" : "bg-[#FF8A36] text-[#101B2D] shadow-orange-500/30"
            }`}
          >
            {phase === "runup"
              ? "✋ HOLD to throw"
              : phase === "charge"
                ? power > 0.9
                  ? "LET GO!"
                  : "Holding…"
                : flying
                  ? "…"
                  : dailyOver
                    ? "Come back tomorrow"
                    : phase === "landed"
                      ? "▶ Throw again"
                      : "▶ Start"}
          </button>
          {/* Update 67c: Stop right next to the throw button, only during the run-up */}
          {stoppable && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={stopRun}
              className="rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-[#101B2D] ring-2 ring-slate-300 hover:ring-[#101B2D]"
            >
              ✕ Stop
            </button>
          )}
          {phase === "landed" && shot && !stepFoul && (
            <button type="button" onClick={() => replay(shot)} className="rounded-2xl bg-white px-4 py-3 text-sm font-bold text-[#101B2D] ring-1 ring-slate-200 hover:ring-[#101B2D]">
              ▶ Slow-mo replay
            </button>
          )}
          {phase === "landed" && bestShot && bestShot !== shot && (
            <button type="button" onClick={() => replay(bestShot)} className="rounded-2xl bg-white px-4 py-3 text-sm font-bold text-[#101B2D] ring-1 ring-slate-200 hover:ring-[#101B2D]">
              ★ Replay my best ({bestShot.result.distance.toFixed(2)} m)
            </button>
          )}
        </div>
      ) : phase === "runup" ? (
        <div className="mt-3 grid grid-cols-5 gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              runTap();
            }}
            className="col-span-3 touch-none rounded-3xl bg-[#FF8A36] py-7 font-display text-2xl font-extrabold text-[#101B2D] shadow-lg shadow-orange-500/30 active:scale-95"
          >
            RUN 👟
            <span className="block text-xs font-bold opacity-80">tap fast</span>
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              throwNow();
            }}
            className="col-span-2 touch-none rounded-3xl bg-[#4ade80] py-7 font-display text-2xl font-extrabold text-[#101B2D] shadow-lg active:scale-95"
          >
            THROW
            <span className="block text-xs font-bold opacity-80">before the line</span>
          </button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onPointerDown={(e) => {
              if (phase === "power" || phase === "angle") {
                e.preventDefault();
                action();
              }
            }}
            onClick={() => {
              if (phase === "ready" || phase === "landed") action();
            }}
            disabled={flying || ((phase === "ready" || phase === "landed") && (dailyOver || friendsBlocked))}
            className="min-w-48 flex-1 touch-none rounded-3xl bg-[#FF8A36] px-8 py-5 font-display text-2xl font-extrabold text-[#101B2D] shadow-lg shadow-orange-500/30 transition active:scale-95 disabled:opacity-50 sm:flex-none"
          >
            {phase === "power" ? "STOP POWER" : phase === "angle" ? "RELEASE!" : flying ? "…" : dailyOver ? "Come back tomorrow" : waitingTicket ? "Getting wind…" : phase === "landed" ? "Throw again" : "Start"}
          </button>
          {/* Update 67c: Stop right next to the throw button, only during the run-up */}
          {stoppable && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={stopRun}
              className="rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-[#101B2D] ring-2 ring-slate-300 hover:ring-[#101B2D]"
            >
              ✕ Stop
            </button>
          )}
          {phase === "landed" && shot && !stepFoul && (
            <button type="button" onClick={() => replay(shot)} className="rounded-2xl bg-white px-4 py-3 text-sm font-bold text-[#101B2D] ring-1 ring-slate-200 hover:ring-[#101B2D]">
              ▶ Slow-mo replay
            </button>
          )}
          {phase === "landed" && bestShot && bestShot !== shot && (
            <button type="button" onClick={() => replay(bestShot)} className="rounded-2xl bg-white px-4 py-3 text-sm font-bold text-[#101B2D] ring-1 ring-slate-200 hover:ring-[#101B2D]">
              ★ Replay my best ({bestShot.result.distance.toFixed(2)} m)
            </button>
          )}
        </div>
      )}
      </div>
      </GameFrame>
      <p className="mt-2 text-sm text-slate-600">
        {phase === "ready" && !dailyOver && controls === "onetap" && "Tap Start. The athlete runs by himself while the power bar and angle go up and down. Tap ONCE to throw, best when the screen glows green (power high, angle in the green zone, best 34-42°), close to the line but not over it!"}
        {phase === "runup" && controls === "onetap" && "One tap = throw. Closer to the line = more metres. Over the line = foul."}
        {phase === "ready" && !dailyOver && controls === "classic" && "Tap Start. The athlete runs by himself. Tap once to stop the power bar (green is best) in the yellow zone, then tap again to release at 34 to 42°. Space bar works too."}
        {phase === "runup" && controls === "classic" && "Stop the power near the top, in the yellow zone."}
        {phase === "angle" && controls === "classic" && "Release between 34 and 42°, before the foul line!"}
        {phase === "ready" && !dailyOver && controls === "simple" && "Tap Start. The athlete runs by himself. In the yellow zone, press and HOLD (finger, mouse or space bar), then LET GO when the power bar turns green. That's it!"}
        {phase === "ready" && !dailyOver && controls === "pro" && "Pro: 1. Tap RUN fast. 2. Press THROW before the foul line. 3. Stop the power bar near the top. 4. Release at 34 to 42°. Keyboard: space to run, Enter to throw."}
        {phase === "runup" && controls === "simple" && "Wait for the yellow zone, then press and hold."}
        {phase === "charge" && "Power and angle grow while you hold. Let go when the bar is green (about one second). You have a little time, no rush."}
        {phase === "runup" && controls === "pro" && "Faster run-up = longer throw. Press THROW in the yellow zone."}
        {phase === "power" && "You are still moving! Stop the bar quickly, near the top."}
        {phase === "angle" && controls === "pro" && "Let go between 34 and 42 degrees. Below 24 it lands flat."}
        {phase === "landed" && distance !== null && !noMark && verdict(distance)}
        {phase === "landed" && noMark && "No mark this time. It happens to the best throwers too!"}
      </p>

      {/* ---------- result card ---------- */}
      {phase === "landed" && distance !== null && (
        <div className="mt-4 rounded-3xl bg-[#101B2D] p-5 text-white sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">
            {lastMedal && !noMark ? `${{ bronze: "🥉", silver: "🥈", gold: "🥇" }[lastMedal]} ` : ""}
            {noMark ? "No mark" : career ? `Stage ${career.stage} · throw ${Math.max(1, career.throwNo - 1)}` : room ? `Room ${room.code} · throw ${Math.max(1, room.round - 1)}` : mode === "daily" ? "Daily challenge throw" : mode === "training" ? "Training throw (not counted)" : newBest ? "New personal best!" : "Your throw"}
          </p>
          <p className="mt-1 font-display text-5xl font-extrabold">{noMark ? (reason === "FOUL" ? "Foul" : "No throw") : `${distance.toFixed(2)} m`}</p>
          <NewBadges ids={newBadges} />
          {mode === "daily" && cfg && (
            <p className="mt-3 rounded-xl bg-white/10 px-4 py-3 text-sm">
              {noMark ? "This attempt counts as one of your 5." : distance >= cfg.target ? `🎯 Target of ${cfg.target} m beaten!` : `${(cfg.target - distance).toFixed(2)} m short of today's target (${cfg.target} m).`}
              {" "}{dailyOver ? "That was your last throw today." : `${DAILY_THROWS - dailyUsed} throws left.`}
              <br />
              {noMark ? null : !onlineReady ? (
                online?.signedIn ? (
                  <a href="#ranking" className="font-bold text-[#4ade80] underline">Choose a nickname to join today&apos;s ranking ↓</a>
                ) : (
                  <Link href="/login?next=/play" className="font-bold text-[#4ade80] underline">Log in to join today&apos;s Sri Lanka-wide ranking</Link>
                )
              ) : onlineResult === null ? (
                "Sending to today's ranking…"
              ) : onlineResult.status === "OK" ? (
                <>
                  <b>Today&apos;s ranking:</b>{" "}
                  {online?.hidden || onlineResult.rank == null
                    ? `best ${Number(onlineResult.best).toFixed(2)} m (your name is hidden)`
                    : `you are #${onlineResult.rank} of ${onlineResult.total} with ${Number(onlineResult.best).toFixed(2)} m`}
                </>
              ) : onlineResult.status === "NO_THROWS_LEFT" ? (
                "You already used all 5 online throws today (maybe on another device)."
              ) : onlineResult.status === "TOO_FAST" ? (
                "Too fast: wait 2 seconds between throws."
              ) : (
                "This throw could not be added to today's ranking."
              )}
            </p>
          )}
          {career && careerResult && !noMark && (
            <p className="mt-2 flex flex-wrap gap-2 text-sm font-semibold">
              {careerResult.medal && <span className="rounded-full bg-amber-300 px-2.5 py-0.5 text-[#101B2D]">{careerResult.medal}</span>}
              <span className={`rounded-full px-2.5 py-0.5 ${careerResult.plant === "perfect" ? "bg-[#22c55e] text-[#101B2D]" : careerResult.plant === "good" ? "bg-[#86efac] text-[#101B2D]" : "bg-white/10"}`}>
                {careerResult.plant === "perfect" ? "🟢 PERFECT plant +4%" : careerResult.plant === "good" ? "🟡 Good plant +2%" : "⚪ Plant missed: release in the green zone"}
              </span>
              {careerResult.gain !== 0 && (
                <span className="rounded-full bg-white/10 px-2.5 py-0.5">{careerResult.gain > 0 ? `🏋️ athlete +${careerResult.gain.toFixed(2)} m` : `⚠️ tired ${careerResult.gain.toFixed(2)} m`}</span>
              )}
            </p>
          )}
          {lastMedal && !noMark && (
            <p className="mt-2 text-sm font-semibold text-amber-200">
              {{ bronze: "🥉 Bronze", silver: "🥈 Silver", gold: "🥇 Gold" }[lastMedal]} medal: +{{ bronze: 1, silver: 3, gold: 6 }[lastMedal]} medal points.{" "}
              <Link href="/play/athlete" className="font-bold text-[#FF8A36] underline">Train your athlete →</Link>
            </p>
          )}
          {room && (
            <p className="mt-3 rounded-xl bg-white/10 px-4 py-3 text-sm">
              {roomResult === null
                ? "Sending to the room…"
                : roomResult.status === "OK"
                  ? `Saved in room ${room.code}: ${Number(roomResult.distance ?? 0) > 0 ? `${Number(roomResult.distance).toFixed(2)} m (official mark)` : "foul (X)"}. ${roomResult.throws_left ? `${roomResult.throws_left} throw${roomResult.throws_left > 1 ? "s" : ""} left.` : "That was your last throw."}`
                  : roomResult.status === "TOO_LATE"
                    ? "Your 60 seconds ran out, so this turn was passed. Be quicker next round!"
                    : roomResult.status === "NOT_LIVE"
                    ? "The competition has ended, so this throw was not saved."
                    : roomResult.status === "NO_TICKET"
                      ? "Not saved: the game could not get the wind from the server. Check your internet and throw again."
                      : "This throw could not be saved in the room. Check your internet and throw again."}
            </p>
          )}
          {mode === "free" && !friends && !noMark && !room && !career && (
            <p className="mt-3 rounded-xl bg-white/10 px-4 py-3 text-sm">
              {!onlineReady ? (
                online?.signedIn ? (
                  <a href="#ranking" className="font-bold text-[#4ade80] underline">Choose a nickname to join the online ranking ↓</a>
                ) : (
                  <Link href="/login?next=/play" className="font-bold text-[#4ade80] underline">Log in to join the Sri Lanka-wide ranking</Link>
                )
              ) : onlineResult === null ? (
                "Sending to the online ranking…"
              ) : onlineResult.status === "OK" ? (
                <>
                  <b>Online ranking, Level {level}:</b>{" "}
                  {online?.hidden || onlineResult.rank == null
                    ? `best ${Number(onlineResult.best).toFixed(2)} m (your name is hidden)`
                    : `you are #${onlineResult.rank} of ${onlineResult.total} with ${Number(onlineResult.best).toFixed(2)} m`}
                  {onlineResult.improved ? " · new best saved!" : ""}
                  {onlineResult.week_best != null ? ` · this week: ${Number(onlineResult.week_best).toFixed(2)} m` : ""}
                  {onlineResult.distance != null && Math.abs(Number(onlineResult.distance) - distance) >= 0.01 ? ` · official mark ${Number(onlineResult.distance).toFixed(2)} m` : ""}
                </>
              ) : onlineResult.status === "TOO_FAST" ? (
                "Too fast: wait 2 seconds between throws for the online ranking."
              ) : onlineResult.status === "NO_TICKET" ? (
                "Not ranked: the game could not get a throw ticket from the server. Check your internet and throw again."
              ) : onlineResult.status === "EXPIRED" ? (
                "Not ranked: this throw ticket was too old (15 minutes). The next throw will count."
              ) : (
                "This throw could not be added to the online ranking."
              )}
            </p>
          )}
          {!noMark && (
            <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              <p className="rounded-xl bg-white/10 px-4 py-3">
                Men&apos;s world record (98.48 m):{" "}
                <b>{distance >= MEN_WR ? `beaten by ${(distance - MEN_WR).toFixed(2)} m` : `${(MEN_WR - distance).toFixed(2)} m to go`}</b>
              </p>
              <p className="rounded-xl bg-white/10 px-4 py-3">
                Women&apos;s world record (72.28 m):{" "}
                <b>{distance >= WOMEN_WR ? `beaten by ${(distance - WOMEN_WR).toFixed(2)} m` : `${(WOMEN_WR - distance).toFixed(2)} m to go`}</b>
              </p>
            </div>
          )}
          {!friends && !noMark && !room && !career && mode !== "training" && (
            <ShareResult
              game="HELASPORTX javelin challenge"
              result={`${distance.toFixed(2)} m`}
              detail={mode === "daily" ? `Daily challenge · Level ${level}` : `Level ${level} · ${LEVELS[level].name}`}
            />
          )}
          {!friends && !noMark && !room && !career && mode !== "training" && distance >= 60 && <TryForReal sport="athletics" />}
        </div>
      )}

      {/* ---------- Play with friends ---------- */}
      {mode === "free" && !room && !career && (
      <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6" aria-label="Play with friends">
        {!friends ? (
          <>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Competition on this phone</p>
            <p className="mt-1 font-display text-xl font-bold text-[#101B2D]">Up to {MAX_PEOPLE} people take turns, plus bots if you like</p>
            <p className="mt-1 text-sm text-slate-600">Like a real meet: 3 rounds for everyone, then with more than 8 athletes only the top 8 get 3 more throws. From round 4 the leader throws last.</p>
            <p className="mt-2 text-sm font-semibold text-[#101B2D]">
              Friends in other places? <Link href="/play/rooms" className="font-bold text-[#FF8A36] underline">Play in an online room →</Link>
            </p>
            <form
              className="mt-4 flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const name = nameDraft.replace(/[<>]/g, "").trim().slice(0, 16);
                if (!name || draftNames.length >= MAX_PEOPLE || draftNames.includes(name) || /^bot\b/i.test(name)) return;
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

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <label className="text-sm font-bold text-[#101B2D]">
                Bots
                <select
                  value={botCount}
                  onChange={(e) => setBotCount(Number(e.target.value))}
                  className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base font-semibold"
                >
                  {Array.from({ length: MAX_ATHLETES - Math.max(1, draftNames.length) + 1 }, (_, i) => (
                    <option key={i} value={i}>{i === 0 ? "No bots" : `${i} bot${i > 1 ? "s" : ""}`}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-bold text-[#101B2D]">
                Bot level
                <select
                  value={botSkill}
                  onChange={(e) => setBotSkill(e.target.value as BotSkill)}
                  disabled={botCount === 0}
                  className="mt-1 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base font-semibold disabled:opacity-50"
                >
                  {(Object.keys(BOT_SKILLS) as BotSkill[]).map((k) => (
                    <option key={k} value={k}>{k === "smart" ? "Smart bot (close to your best)" : `${BOT_SKILLS[k].label} (about ${BOT_SKILLS[k].mean} m)`}</option>
                  ))}
                </select>
              </label>
              <div className="text-sm font-bold text-[#101B2D]">
                Rounds
                <div className="mt-1 flex gap-1.5">
                  {([3, 6] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={compRounds === r}
                      onClick={() => setCompRounds(r)}
                      className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-extrabold ${compRounds === r ? "bg-[#FF8A36] text-[#101B2D]" : "bg-[#F5F7FA] text-slate-600"}`}
                    >
                      {r === 3 ? "Quick: 3" : "Full: 6"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {(() => {
              const total = draftNames.length + Math.min(botCount, MAX_ATHLETES - draftNames.length);
              const ok = draftNames.length >= 1 && total >= 2;
              return (
                <button
                  type="button"
                  disabled={!ok}
                  onClick={() => {
                    resetStage();
                    setShot(null);
                    setBotNote(null);
                    const bots = makeBots(Math.min(botCount, MAX_ATHLETES - draftNames.length), botSkill, draftNames, Math.max(best, officialBest));
                    setCompReward(null);
                    setFriends(startCompetition(draftNames, bots, compRounds));
                    setPhase("ready");
                  }}
                  className="mt-4 rounded-xl bg-[#FF8A36] px-6 py-3 text-sm font-bold text-[#101B2D] hover:bg-[#ff9d57] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Start the competition ({total} athlete{total === 1 ? "" : "s"})
                </button>
              );
            })()}
            <p className="mt-2 text-xs text-slate-400">1 to {MAX_PEOPLE} people and up to {MAX_ATHLETES} athletes with bots. Bots are computer players, not real people. Names are not saved or sent anywhere.</p>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">{friends.done ? "Final standings" : `Standings after round ${friends.index === 0 ? friends.round - 1 : friends.round}`}</p>
                <p className="mt-1 font-display text-xl font-bold text-[#101B2D]">
                  {friends.done
                    ? `🏆 ${compStandings(friends)[0].bot ? "🤖 " : ""}${compStandings(friends)[0].name} wins with ${bestMark(compStandings(friends)[0]).toFixed(2)} m!`
                    : `Round ${friends.round} of ${friends.rounds} · Level ${level}`}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBotNote(null);
                    setFriends(startCompetition(
                      friends.athletes.filter((a) => !a.bot).map((a) => a.name),
                      friends.athletes.filter((a) => a.bot).map((a) => ({ ...a, marks: [] })),
                      friends.rounds,
                    ));
                  }}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-bold text-[#101B2D] hover:border-[#101B2D]"
                >
                  Play again
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDraftNames(friends.athletes.filter((a) => !a.bot).map((a) => a.name));
                    setFriends(null);
                    setBotNote(null);
                  }}
                  className="rounded-xl px-4 py-2 text-sm font-bold text-slate-500 hover:text-[#101B2D]"
                >
                  Change players
                </button>
              </div>
            </div>
            <ol className="mt-4 grid gap-2">
              {compStandings(friends).map((a, i) => {
                const cut = missedCut(friends, a.id);
                const top = i === 0 && bestMark(a) > 0;
                return (
                  <li key={a.id} className={`rounded-2xl px-4 py-3 ${top ? "bg-[#101B2D] text-white" : cut ? "bg-[#F5F7FA] text-slate-400" : "bg-[#F5F7FA] text-[#101B2D]"}`}>
                    <div className="flex items-center gap-3">
                      <span className="w-8 font-display text-xl font-extrabold">{["🥇", "🥈", "🥉"][i] ?? `${i + 1}.`}</span>
                      <span className="min-w-0 flex-1 truncate font-bold">
                        {a.bot ? "🤖 " : ""}{a.name}
                        {cut && <span className="ml-2 text-xs font-semibold">out after round 3</span>}
                      </span>
                      <span className="font-display text-lg font-extrabold">{bestMark(a) > 0 ? `${bestMark(a).toFixed(2)} m` : "–"}</span>
                    </div>
                    {a.marks.length > 0 && (
                      <div className="ml-11 mt-1 flex flex-wrap gap-1">
                        {a.marks.map((m, r) => (
                          <span key={r} className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${top ? "bg-white/10" : "bg-white ring-1 ring-slate-200"} ${m === bestMark(a) && m > 0 ? "text-[#FF8A36]" : ""}`}>
                            R{r + 1} {m > 0 ? m.toFixed(2) : "X"}
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
            {friends.done && compReward && <p className="mt-4 rounded-2xl bg-amber-100 px-4 py-3 text-sm font-bold text-amber-900">{compReward}</p>}
            {friends.done && (() => {
              const ranked = compStandings(friends);
              const human = ranked.findIndex((a) => !a.bot && bestMark(a) > 0);
              if (human < 0) return null;
              const h = ranked[human];
              return (
                <div className="mt-4 rounded-2xl bg-[#101B2D] p-4 text-white">
                  <p className="text-sm font-bold">{h.name}: place {human + 1} of {ranked.length}</p>
                  <ShareResult
                    game="HELASPORTX javelin competition"
                    result={`${bestMark(h).toFixed(2)} m`}
                    detail={`${human === 0 ? "Winner" : `Place ${human + 1}`} of ${ranked.length}${botLevel(friends) ? ` · vs ${BOT_SKILLS[botLevel(friends) ?? "club"].label}s` : ""}`}
                    challenge="Join our next competition!"
                  />
                </div>
              );
            })()}
          </>
        )}
      </section>
      )}

      {!room && !career && (
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div id="my-best" className="scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">{mode === "daily" ? "Your best today" : `Your best · Level ${level}`}</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-[#101B2D]">{shownBest > 0 ? `${shownBest.toFixed(2)} m` : "–"}</p>
          {mode === "free" && throws.length > 0 && (
            <ul className="mt-3 space-y-1 text-sm text-slate-600">
              {throws.map((t, i) => (
                <li key={`${t.date}-${i}`} className="flex justify-between">
                  <span>Throw {throws.length - i}</span>
                  <span className="font-semibold text-[#101B2D]">{t.m.toFixed(2)} m</span>
                </li>
              ))}
            </ul>
          )}
          {/* Update 51: share the best at any time */}
          {mode === "daily" && dailyBest > 0 && (
            <ShareBest game="HELASPORTX javelin challenge" result={`${dailyBest.toFixed(2)} m`} detail={`My best today · Daily challenge`} />
          )}
          {mode === "free" && officialBest > 0 && (
            <ShareBest
              game="HELASPORTX javelin challenge"
              result={`${officialBest.toFixed(2)} m`}
              detail={myRank?.rank ? `Ranked #${myRank.rank} of ${myRank.total} · Level ${level}` : `My ranked best · Level ${level}`}
              note="Your official best on the ranking (checked by the server)."
            />
          )}
          {mode === "free" && officialBest <= 0 && best > 0 && (
            <ShareBest game="HELASPORTX javelin challenge" result={`${best.toFixed(2)} m`} detail={`My best · Level ${level} · ${LEVELS[level].name}`} note="Your personal best, saved on this device." />
          )}
          {mode === "free" && best > 0 && (
            <button
              type="button"
              onClick={() => {
                writeStore(level, 0, []);
                setBest(0);
                setThrows([]);
              }}
              className="mt-3 text-xs font-bold text-slate-500 underline hover:text-red-700"
            >
              Reset my scores
            </button>
          )}
          <p className="mt-2 text-xs text-slate-400">Saved only on this device.</p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-5 text-sm leading-6 text-slate-600">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">The real records</p>
          <p className="mt-2">
            <b className="text-[#101B2D]">Men: 98.48 m</b>, Jan Železný (Czech Republic), 1996.
          </p>
          <p>
            <b className="text-[#101B2D]">Women: 72.28 m</b>, Barbora Špotáková (Czech Republic), 2008.
          </p>
          <p className="mt-2 text-xs text-slate-400">Source: World Athletics. This is a game; the physics are simplified. Like real competitions, distance is measured from the foul line.</p>
        </div>
      </div>
      )}

      {!room && !career && <BadgeShelf game="javelin" refreshKey={badgeTick} />}
    </div>
  );
}
