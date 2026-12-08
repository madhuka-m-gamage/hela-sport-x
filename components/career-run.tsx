"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import JavelinGame, { type CareerPlay } from "./javelin-game";
import { CoinPill, Stars } from "./career-ui";
import { ShareResult } from "./game-extras";
import { ATHLETE_EVENT, applyAthlete, athleteLevel, awardMedal, careerMedal, readAthlete, spendStamina, tiredLevel, type Athlete } from "../lib/athlete";
import StaminaPanel from "./stamina-panel";
import { CAREER_EVENT, readCareer } from "../lib/game-career";
import {
  CAREER_MAX,
  COINS,
  RUN_STAGES,
  RUN_THROWS,
  WEATHERS,
  pickWeather,
  plantFor,
  recordStage,
  stageKey,
  stageLock,
  stageMark,
  stagePower,
  tierOf,
  windFor,
  type RunStage,
  type Weather,
} from "../lib/career-stages";

/*
 * Update 47d-2: career Stages 2-10 with the full run-up, plant ring and weather.
 * Career only: these throws are never ranked and never saved as personal bests.
 */

const MEDAL_LABEL: Record<string, string> = { bronze: "🥉 Bronze", silver: "🥈 Silver", gold: "🥇 Gold" };

export default function CareerRun() {
  const params = useSearchParams();
  const n = Math.min(10, Math.max(2, Number(params.get("n")) || 2));
  const stage: RunStage = RUN_STAGES.find((s) => s.stage === n) ?? RUN_STAGES[0];

  const [athlete, setAthlete] = useState<Athlete | null>(null);
  const athleteRef = useRef<Athlete | null>(null);
  const [lockInfo, setLockInfo] = useState<{ open: boolean; needs: string[] } | null>(null);
  const [savedStars, setSavedStars] = useState(0);
  const [savedBest, setSavedBest] = useState(0);
  const [weather, setWeather] = useState<Weather>(WEATHERS[0]);
  const [wind, setWind] = useState(0);
  const [marks, setMarks] = useState<number[]>([]);
  const marksRef = useRef<number[]>([]);
  const [summary, setSummary] = useState<{ best: number; stars: number; newStars: number; coins: number; tired: number; fatigue: number; attempt: number[] } | null>(null);
  const [coinsNow, setCoinsNow] = useState(0);
  const tier = tierOf(stage.stage);

  const load = useCallback(() => {
    const a = readAthlete();
    athleteRef.current = a;
    setAthlete(a);
    setLockInfo(stageLock(stage, athleteLevel(a), a.fatigue));
    const c = readCareer();
    setCoinsNow(c.coins);
    setSavedStars(c.stars[stageKey(stage.stage)] ?? 0);
    setSavedBest(c.bests[stageKey(stage.stage)] ?? 0);
  }, [stage, setAthlete, setLockInfo, setCoinsNow, setSavedStars, setSavedBest]);

  // First load + new weather for the first attempt.
  useEffect(() => {
    const t = setTimeout(() => {
      load();
      const w = pickWeather(stage);
      setWeather(w);
      setWind(windFor(w));
      marksRef.current = [];
      setMarks([]);
      setSummary(null);
    }, 0);
    window.addEventListener(ATHLETE_EVENT, load);
    window.addEventListener(CAREER_EVENT, load);
    return () => {
      clearTimeout(t);
      window.removeEventListener(ATHLETE_EVENT, load);
      window.removeEventListener(CAREER_EVENT, load);
    };
  }, [load, stage]);


  const careerPlay: CareerPlay = useMemo(
    () => ({
      stage: stage.stage,
      name: stage.name,
      level: stage.level,
      target: stage.target,
      wind,
      weather: `${weather.icon} ${weather.name}`,
      canThrow: marks.length < RUN_THROWS,
      throwNo: marks.length + 1,
      throws: RUN_THROWS,
      waiting: "Attempt finished: see your result below",
      resolve: (base: number, release: number) => {
        const plant = plantFor(release);
        if (base <= 0) return { mark: 0, plant, gain: 0, medal: null };
        // Update 54b: scale to this stage's power first.
        const withPlant = stageMark(stagePower(base, stage), weather, plant);
        const a = athleteRef.current;
        const boosted = a ? applyAthlete(withPlant, a, stage.capM) : { mark: withPlant, gain: 0 };
        const mark = Math.round(Math.min(CAREER_MAX, boosted.mark) * 100) / 100;
        const medal = awardMedal(careerMedal(mark, stage.target));
        return { mark, plant, gain: Math.round((mark - withPlant) * 100) / 100, medal: medal ? MEDAL_LABEL[medal] : null };
      },
      onThrown: (r) => {
        // Update 58: every career throw uses stamina (never blocks)
        spendStamina();
        const next = [...marksRef.current, r.mark];
        setWind(windFor(weather));
        if (next.length >= RUN_THROWS) {
          const best = Math.max(...next);
          const saved = recordStage(stage, best);
          setSummary({ best, ...saved, attempt: next });
          // Update 58: auto-continue: the next attempt starts straight away with new weather
          const w = pickWeather(stage);
          setWeather(w);
          setWind(windFor(w));
          marksRef.current = [];
          setMarks([]);
        } else {
          marksRef.current = next;
          setMarks(next);
        }
        load();
      },
    }),
    [stage, weather, wind, marks.length, load, setWind, setSummary, setWeather, setMarks],
  );

  if (!lockInfo || !athlete) return <div className="aspect-[4/3] animate-pulse rounded-3xl bg-slate-200/60 sm:aspect-[16/7]" aria-label="Loading" />;

  // Update 54b: keep the result on screen even if the athlete just got too tired.
  if (!lockInfo.open && marks.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Stage {stage.stage} · locked 🔒</p>
        <p className="mt-1 font-display text-2xl font-extrabold text-[#101B2D]">{stage.name}</p>
        <p className="mt-2 text-sm text-slate-600">To open this stage you need:</p>
        <ul className="mt-1 list-disc pl-5 text-sm font-semibold text-[#101B2D]">
          {lockInfo.needs.map((x) => <li key={x}>{x}</li>)}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/play/career" className="rounded-xl bg-[#101B2D] px-4 py-2.5 text-sm font-bold text-white">Career map</Link>
          <Link href="/play/athlete" className="rounded-xl bg-[#FF8A36] px-4 py-2.5 text-sm font-bold text-[#101B2D]">Train your athlete</Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm ring-1 ring-slate-200">
        <span className="font-bold text-[#101B2D]">{weather.icon} {weather.name}</span>
        <span className="text-slate-500">{weather.note}</span>
        <span className="ml-auto flex items-center gap-2 text-slate-600">
          Your best <b className="text-[#101B2D]">{savedBest > 0 ? `${savedBest.toFixed(2)} m` : "–"}</b> <Stars n={savedStars} size="text-sm" />
        </span>
        <p className="w-full text-xs text-slate-500">
          🟢 <b>Plant ring:</b> release in the dark green zone (last 1.5 m before the line) for <b>+4%</b>, light green for +2%. Stage power: a perfect throw reaches about <b>{stage.power} m</b>, your athlete adds up to +{stage.capM} m. Max {CAREER_MAX} m.
        </p>
        <p className="w-full text-xs text-slate-500">
          Coins: {COINS[tier].perStar} per star, +{COINS[tier].newStar} for each new star. After 3 throws the next attempt starts by itself: just keep throwing.
        </p>
        <StaminaPanel athlete={athlete} coins={coinsNow} />
      </div>

      <JavelinGame career={{ ...careerPlay, tired: tiredLevel(athlete.fatigue) }} />

      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        {Array.from({ length: RUN_THROWS }, (_, i) => (
          <span
            key={i}
            className={`rounded-xl px-3 py-1.5 font-bold ${marks[i] === undefined ? "bg-white text-slate-400 ring-1 ring-slate-200" : marks[i] >= stage.target ? "bg-emerald-100 text-emerald-800" : marks[i] > 0 ? "bg-white text-[#101B2D] ring-1 ring-slate-200" : "bg-red-50 text-red-700"}`}
          >
            {marks[i] === undefined ? `Throw ${i + 1}` : marks[i] > 0 ? `${marks[i].toFixed(2)} m` : "X"}
          </span>
        ))}
      </div>

      {summary && (
        <div className="mt-4 rounded-3xl bg-gradient-to-br from-[#101B2D] to-[#1A2840] p-5 text-white shadow-xl">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/60">Last attempt · {summary.stars > 0 ? "Stage cleared" : "Not this time"} · Stage {stage.stage}</p>
          <p className="mt-1 font-display text-4xl font-extrabold">{summary.best > 0 ? `${summary.best.toFixed(2)} m` : "No mark"}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Stars n={summary.stars} size="text-3xl" />
            {summary.coins > 0 && <CoinPill coins={summary.coins} />}
          </div>
          <p className="mt-2 text-sm text-white/80">
            Attempt: {summary.attempt.map((m) => (m > 0 ? m.toFixed(2) : "X")).join(" · ")} · stamina now {Math.max(0, 100 - summary.fatigue)}/100
            {summary.newStars > 0 && " (+10 for the new star)"}
          </p>
          <p className="mt-2 text-sm text-white/70">
            {summary.stars === 0 ? `Reach ${stage.target} m to clear this stage.` : summary.stars < 3 ? `${stage.target + (summary.stars === 1 ? 5 : 10)} m gives the next star.` : "All 3 stars!"}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => setSummary(null)} className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#101B2D]">▶ Keep throwing (next attempt is ready)</button>
            {summary.stars > 0 && stage.stage < 10 && (
              <Link href={`/play/career/stage?n=${stage.stage + 1}`} className="rounded-xl bg-[#FF8A36] px-4 py-2.5 text-sm font-extrabold text-[#101B2D]">Next stage →</Link>
            )}
            <Link href="/play/athlete" className="rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold text-white ring-1 ring-white/25">🏋️ Train athlete</Link>
            <Link href="/play/career" className="rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold text-white ring-1 ring-white/25">Career map</Link>
          </div>
          {summary.best > 0 && (
            <ShareResult game="HELASPORTX javelin career" result={`${summary.best.toFixed(2)} m`} detail={`Stage ${stage.stage} · ${stage.name} · ${"★".repeat(summary.stars) || "no stars yet"}`} />
          )}
        </div>
      )}
      <p className="mt-3 text-xs text-slate-400">Career throws are a game with simplified physics. They are never ranked and never saved as your javelin personal best. Distances over 98.48 m (the real world record) are game-only.</p>
    </div>
  );
}
