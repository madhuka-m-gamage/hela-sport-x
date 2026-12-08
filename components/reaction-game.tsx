"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import GameFrame from "./game-frame";
import { BestCard, BigButton, FriendsPanel, InfoCard, ResultBox, TurnBanner, friendsDone, friendsRecord, useLocalBest, type FriendsGame } from "./mini-game-kit";
import { HOWTO } from "../lib/howto";
import { LevelPicker, LevelStars, useGameLevel, type LevelResult } from "./level-picker";
import { OnlineRanking } from "./arena-online";
import { REACTION_LEVELS } from "../lib/game-levels";
import { buzz } from "../lib/haptics";

/*
 * Update 55: reaction start. "On your marks", "Set", then BANG.
 * Tap as fast as you can. Under 0.100 s is a false start (World Athletics rule).
 * 5 starts; your best start counts. Saved on this device only.
 */

const STARTS = 5;
const EACH = 1;
const FALSE_LIMIT = 100; // ms

type Phase = "ready" | "marks" | "set" | "fake" | "bang" | "shown" | "over";
type Start = { ms: number | null; false: boolean };

export function reactionSummary(list: Start[]) {
  const good = list.filter((s) => !s.false && s.ms !== null).map((s) => s.ms as number);
  return { best: good.length ? Math.min(...good) : null, average: good.length ? Math.round(good.reduce((a, b) => a + b, 0) / good.length) : null, falseStarts: list.filter((s) => s.false).length };
}

export default function ReactionGame() {
  const [phase, setPhase] = useState<Phase>("ready");
  const [starts, setStarts] = useState<Start[]>([]);
  const [isBest, setIsBest] = useState(false);
  const [friends, setFriends] = useState<FriendsGame | null>(null);
  // Update 56b: levels (Level 1 keeps the old best). Levels 2-3 add red fake flashes.
  const lv = useGameLevel("reaction");
  const cfg = REACTION_LEVELS[lv.level - 1];
  const [levelResult, setLevelResult] = useState<LevelResult | null>(null);
  const store = useLocalBest(lv.bestKey, true);

  const phaseRef = useRef<Phase>("ready");
  const bangAt = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const startsRef = useRef<Start[]>([]);

  const setP = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const friendsOver = Boolean(friends && friendsDone(friends, EACH));

  const finish = useCallback(
    (list: Start[]) => {
      setP("over");
      const { best } = reactionSummary(list);
      const score = best ?? 999;
      if (friends && !friendsDone(friends, EACH)) setFriends(friendsRecord(friends, score, EACH));
      else if (best !== null) {
        setIsBest(store.save(best));
        setLevelResult(lv.finish(best));
      }
      else setIsBest(false);
    },
    [friends, store, lv],
  );

  const runStart = useCallback(() => {
    clearTimers();
    setP("marks");
    const wait = cfg.waitMin + Math.random() * (cfg.waitMax - cfg.waitMin);
    timers.current.push(setTimeout(() => setP("set"), 1300));
    // a red fake flash before the real gun: do not move!
    if (Math.random() < cfg.fake) {
      const at = 1300 + wait * (0.3 + Math.random() * 0.4);
      timers.current.push(
        setTimeout(() => setP("fake"), at),
        setTimeout(() => setP("set"), at + 450),
      );
    }
    timers.current.push(
      setTimeout(() => {
        bangAt.current = performance.now();
        setP("bang");
        buzz(40);
      }, 1300 + wait + 500),
    );
  }, [cfg]);

  const begin = useCallback(() => {
    if (friendsOver) return;
    startsRef.current = [];
    setStarts([]);
    setIsBest(false);
    setLevelResult(null);
    runStart();
  }, [friendsOver, runStart]);

  const record = useCallback(
    (s: Start) => {
      const next = [...startsRef.current, s];
      startsRef.current = next;
      setStarts(next);
      setP("shown");
      if (next.length >= STARTS) {
        timers.current.push(setTimeout(() => finish(next), 900));
      }
    },
    [finish],
  );

  const tap = useCallback(() => {
    const p = phaseRef.current;
    if (p === "marks" || p === "set" || p === "fake") {
      clearTimers();
      buzz([60, 40, 60]);
      record({ ms: null, false: true });
      return;
    }
    if (p === "bang") {
      const ms = Math.round(performance.now() - bangAt.current);
      if (ms < FALSE_LIMIT) {
        buzz([60, 40, 60]);
        record({ ms, false: true });
      } else record({ ms, false: false });
      return;
    }
    if (p === "shown" && startsRef.current.length < STARTS) {
      runStart();
      return;
    }
    if (p === "ready" || p === "over") begin();
  }, [record, runStart, begin]);

  /* Update 65: Stop: the 5 starts begin again, nothing is counted. */
  const waiting = phase === "marks" || phase === "set" || phase === "fake" || phase === "bang";
  const stopGo = useCallback(() => {
    clearTimers();
    startsRef.current = [];
    setStarts([]);
    setP("ready");
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (e.code !== "Space" || e.repeat) return;
      e.preventDefault();
      tap();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tap]);

  const last = starts[starts.length - 1];
  const sum = reactionSummary(starts);
  const bg = phase === "bang" ? "bg-[#4ade80]" : phase === "fake" ? "bg-red-700" : phase === "set" ? "bg-[#FF8A36]" : phase === "marks" ? "bg-[#1A2840]" : last?.false && phase === "shown" ? "bg-red-600" : "bg-[#101B2D]";
  const big =
    phase === "marks" ? "On your marks…" : phase === "fake" ? "HOLD! Not yet!" : phase === "set" ? "Set…" : phase === "bang" ? "BANG! TAP!" : phase === "shown" && last ? (last.false ? (last.ms !== null ? `False start (${last.ms} ms)` : "False start!") : `${(last.ms! / 1000).toFixed(3)} s`) : phase === "over" ? (sum.best !== null ? `Best ${(sum.best / 1000).toFixed(3)} s` : "All false starts") : "Tap to start";
  const small =
    phase === "shown" ? (starts.length < STARTS ? `Start ${starts.length} of ${STARTS}. Tap for the next start.` : "Done!") : phase === "ready" ? `${STARTS} starts. Wait for BANG, then tap anywhere here.` : phase === "over" ? "Tap to play again" : phase === "fake" ? "That was a fake. Do not tap!" : "Keep still…";

  return (
    <div className="select-none">
      <TurnBanner game={friends} each={EACH} word="Start" />
      <LevelPicker gameId="reaction" level={lv.level} stars={lv.stars} disabled={!["ready", "over"].includes(phase)} onPick={(n) => { lv.setLevel(n); setLevelResult(null); }} />
      <GameFrame playing={waiting} onStop={waiting ? stopGo : null} label="Reaction start game" howto={HOWTO.reaction}>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            tap();
          }}
          disabled={phase === "over" && friendsOver}
          className={`game-stage flex aspect-[16/7] w-full touch-none flex-col items-center justify-center rounded-3xl border border-slate-200 px-4 text-center text-white shadow-xl transition-colors duration-75 ${bg}`}
          aria-live="assertive"
        >
          <span className="text-5xl" aria-hidden="true">{phase === "bang" ? "🔫" : phase === "fake" ? "✋" : phase === "set" ? "🧎" : phase === "marks" ? "🧎" : "⚡"}</span>
          <span className={`mt-2 font-display font-extrabold ${phase === "bang" ? "text-5xl text-[#101B2D] sm:text-6xl" : "text-3xl sm:text-5xl"}`}>{big}</span>
          <span className={`mt-2 text-sm font-semibold ${phase === "bang" ? "text-[#101B2D]" : "text-white/80"}`}>{small}</span>
        </button>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {Array.from({ length: STARTS }, (_, i) => {
            const s = starts[i];
            return (
              <span key={i} className={`rounded-xl px-3 py-1.5 font-bold ${!s ? "bg-white text-slate-400 ring-1 ring-slate-200" : s.false ? "bg-red-50 text-red-700" : "bg-emerald-100 text-emerald-800"}`}>
                {!s ? `Start ${i + 1}` : s.false ? "False" : `${s.ms} ms`}
              </span>
            );
          })}
        </div>
      </GameFrame>

      {phase === "over" && (
        <>
          <div className="mt-4">
            <BigButton onClick={begin} disabled={friendsOver}>Play again</BigButton>
          </div>
          <ResultBox
            label={isBest ? "New personal best!" : "Your starts"}
            value={sum.best !== null ? `${(sum.best / 1000).toFixed(3)} s` : "No valid start"}
            lines={[sum.average !== null ? `Average: ${(sum.average / 1000).toFixed(3)} s` : "Average: no valid start", `False starts: ${sum.falseStarts} of ${STARTS}`]}
            share={friends || sum.best === null ? undefined : { game: "HELASPORTX reaction start", result: `${(sum.best / 1000).toFixed(3)} s`, detail: `Best of ${STARTS} starts` }}
            sport="athletics"
            showTry={false}
          />
        </>
      )}

      <OnlineRanking game="reaction" level={lv.level} format={(v) => `${(v / 1000).toFixed(3)} s`} />

      <FriendsPanel game={friends} setGame={setFriends} each={EACH} title={`Take turns on this phone: ${STARTS} starts each, fastest start wins`} unit="ms" lowerIsBetter format={(v) => String(Math.round(v))} />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <LevelStars result={levelResult} level={lv.level} onNext={() => { if (levelResult?.opened) { lv.setLevel(levelResult.opened); setLevelResult(null); } }} />
        </div>
        <BestCard title={`Your fastest start (Level ${lv.level})`} best={store.best} history={store.history} format={(v) => (v / 1000).toFixed(3)} unit="s" onReset={store.reset} share={{ game: "HELASPORTX reaction start", detail: "My fastest start" }} />
        <InfoCard title="Real sprint starts">
          <p>In athletics, a reaction faster than 0.100 s after the gun counts as a false start, because people are not thought to react that fast. Top sprinters often react in about 0.13 to 0.17 s.</p>
          <p className="mt-2 text-xs text-slate-400">Phones and screens add a small delay, so compare your times on the same device.</p>
        </InfoCard>
      </div>
    </div>
  );
}
