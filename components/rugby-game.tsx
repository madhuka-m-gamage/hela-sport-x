"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Crowd } from "./game-art";
import GameFrame from "./game-frame";
import { BestCard, BigButton, FriendsPanel, InfoCard, ResultBox, TurnBanner, friendsDone, friendsRecord, useLocalBest, type FriendsGame } from "./mini-game-kit";
import { HOWTO } from "../lib/howto";
import { LevelPicker, LevelStars, useGameLevel, type LevelResult } from "./level-picker";
import { OnlineRanking } from "./arena-online";
import { RUGBY_LEVELS } from "../lib/game-levels";
import { buzz } from "../lib/haptics";
import { AIM_MAX, HALF_GAP, KICKS, aimAt, kickDistance, kickResult, pointsFor, powerAt, randomWind, rangeFor, type KickResult } from "../lib/rugby";

/*
 * Update 55: rugby goal kick. 5 kicks from different spots.
 * Tap 1 stops the aim arrow, tap 2 stops the power bar.
 * Wind pushes the ball sideways. Longer kicks score more. Saved on this device only.
 */

const EACH = 1;
const FLIGHT_MS = 1100;
const PX_PER_M = 26; // at the posts
const POSTS_Y = 118; // crossbar on screen

type Phase = "ready" | "aim" | "power" | "flight" | "result" | "over";

export default function RugbyGame() {
  const [phase, setPhase] = useState<Phase>("ready");
  const [kickNo, setKickNo] = useState(0);
  const [wind, setWind] = useState(0);
  const [aim, setAim] = useState(0);
  const [power, setPower] = useState(0);
  const [ball, setBall] = useState<{ x: number; y: number; r: number } | null>(null);
  const [results, setResults] = useState<KickResult[]>([]);
  const [isBest, setIsBest] = useState(false);
  const [friends, setFriends] = useState<FriendsGame | null>(null);
  // Update 56b: levels (Level 1 keeps the old best)
  const lv = useGameLevel("rugby");
  const cfg = RUGBY_LEVELS[lv.level - 1];
  const [levelResult, setLevelResult] = useState<LevelResult | null>(null);
  const store = useLocalBest(lv.bestKey, false);

  const t0 = useRef(0);
  const aimRef = useRef(0);
  const phaseRef = useRef<Phase>("ready");
  const resultsRef = useRef<KickResult[]>([]);

  const setP = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const baseKick = KICKS[Math.min(kickNo, KICKS.length - 1)];
  const kick = { d: Math.round(baseKick.d * cfg.dist), x: Math.round(baseKick.x * cfg.dist) };
  const total = results.reduce((s, r) => s + r.points, 0);
  const goals = results.filter((r) => r.goal).length;

  const finish = useCallback(
    (list: KickResult[]) => {
      const pts = list.reduce((s, r) => s + r.points, 0);
      setP("over");
      if (friends && !friendsDone(friends, EACH)) setFriends(friendsRecord(friends, pts, EACH));
      else {
        setIsBest(store.save(pts));
        setLevelResult(lv.finish(pts));
      }
    },
    [friends, store, lv],
  );

  // Moving aim arrow / power bar
  useEffect(() => {
    if (phase !== "aim" && phase !== "power") return;
    let id = 0;
    const loop = (now: number) => {
      const t = (now - t0.current) / 1000;
      if (phaseRef.current === "aim") setAim(aimAt(t));
      else setPower(powerAt(t));
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase]);

  const friendsOver = Boolean(friends && friendsDone(friends, EACH));

  const beginKick = useCallback((n: number) => {
    setKickNo(n);
    setWind(Math.round(randomWind() * (cfg.wind / 4) * 10) / 10);
    if (n === 0) setLevelResult(null);
    setAim(0);
    setPower(0);
    setBall(null);
    t0.current = performance.now();
    setP("aim");
  }, [cfg.wind]);

  const start = useCallback(() => {
    if (friendsOver) return;
    resultsRef.current = [];
    setResults([]);
    setIsBest(false);
    beginKick(0);
  }, [friendsOver, beginKick]);

  const tap = useCallback(() => {
    const p = phaseRef.current;
    if (p === "aim") {
      const a = aimAt((performance.now() - t0.current) / 1000);
      aimRef.current = a;
      setAim(a);
      t0.current = performance.now();
      setP("power");
      buzz(15);
      return;
    }
    if (p === "power") {
      const pw = powerAt((performance.now() - t0.current) / 1000);
      setPower(pw);
      const r = kickResult(kick, aimRef.current, pw, wind);
      setP("flight");
      const D = r.D;
      const travel = Math.min(1, r.range / D); // share of the way to the posts
      const start = performance.now();
      const anim = (now: number) => {
        if (phaseRef.current !== "flight") return; // Update 65: stopped
        const k = Math.min(1, (now - start) / FLIGHT_MS);
        const along = k * Math.max(travel, 0.35);
        // sideways drift grows along the flight
        const x = 500 + r.lateral * PX_PER_M * along;
        const hBar = r.short ? 0.55 : 1.15; // how high compared with the bar
        const ground = 252;
        const y = ground - (ground - POSTS_Y) * along - 160 * hBar * Math.sin(Math.PI * Math.min(1, k * (r.short ? 1 : 0.8))) * 0.6;
        setBall({ x, y: r.short && k > 0.8 ? y + (k - 0.8) * 300 : y, r: 12 - 7 * along });
        if (k < 1) {
          requestAnimationFrame(anim);
          return;
        }
        const next = [...resultsRef.current, r];
        resultsRef.current = next;
        setResults(next);
        buzz(r.goal ? [25, 40, 25] : 60);
        setP("result");
      };
      requestAnimationFrame(anim);
      return;
    }
    if (p === "result") {
      if (resultsRef.current.length >= KICKS.length) finish(resultsRef.current);
      else beginKick(resultsRef.current.length);
      return;
    }
    if (p === "ready" || p === "over") start();
  }, [kick, wind, finish, beginKick, start]);

  /* Update 65: Stop: the kicks start again, nothing is counted. */
  const kicking = phase === "aim" || phase === "power" || phase === "flight";
  const stopGo = useCallback(() => {
    resultsRef.current = [];
    setResults([]);
    setBall(null);
    setAim(0);
    setPower(0);
    setKickNo(0);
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

  const D = kickDistance(kick);
  const last = results[results.length - 1];
  const needPower = Math.min(1, Math.max(0, (D + 2 - rangeFor(0)) / (rangeFor(1) - rangeFor(0))));
  const busy = phase === "aim" || phase === "power" || phase === "flight" || phase === "result";

  return (
    <div className="select-none">
      <TurnBanner game={friends} each={EACH} word="Kick" />
      <LevelPicker gameId="rugby" level={lv.level} stars={lv.stars} disabled={phase === "aim" || phase === "power" || phase === "flight" || phase === "result"} onPick={(n) => { lv.setLevel(n); setLevelResult(null); }} />
      <GameFrame playing={kicking} onStop={kicking ? stopGo : null} label="Rugby goal kick game" howto={HOWTO.rugby}>
        <div
          className="game-stage relative touch-none overflow-hidden rounded-3xl border border-slate-200 bg-[#101B2D] shadow-xl"
          onPointerDown={(e) => {
            if (busy) {
              e.preventDefault();
              tap();
            }
          }}
        >
          <svg viewBox="0 0 1000 280" className="block h-auto w-full" aria-hidden="true">
            <rect width="1000" height="150" fill="#93c5fd" />
            <Crowd y={104} rows={3} gap={12} opacity={0.5} />
            <rect y="150" width="1000" height="130" fill="#15803d" />
            {[0, 1, 2, 3].map((i) => (
              <rect key={i} y={150 + i * 34} width="1000" height="17" fill="#16a34a" opacity="0.5" />
            ))}
            {/* posts (H shape) */}
            <g stroke="#f8fafc" strokeWidth="6" strokeLinecap="round">
              <line x1={500 - HALF_GAP * PX_PER_M} y1="18" x2={500 - HALF_GAP * PX_PER_M} y2="168" />
              <line x1={500 + HALF_GAP * PX_PER_M} y1="18" x2={500 + HALF_GAP * PX_PER_M} y2="168" />
              <line x1={500 - HALF_GAP * PX_PER_M} y1={POSTS_Y} x2={500 + HALF_GAP * PX_PER_M} y2={POSTS_Y} />
            </g>
            {/* aim arrow */}
            {(phase === "aim" || phase === "power") && (
              <g transform={`translate(500 252) rotate(${(aim / AIM_MAX) * 30})`}>
                <line x1="0" y1="0" x2="0" y2="-80" stroke="#fde047" strokeWidth="6" strokeLinecap="round" />
                <polygon points="-11,-74 11,-74 0,-96" fill="#fde047" />
              </g>
            )}
            {/* ball */}
            <ellipse cx={ball ? ball.x : 500} cy={ball ? ball.y : 252} rx={ball ? ball.r * 0.8 : 10} ry={ball ? ball.r : 13} fill="#f5f5f4" stroke="#78350f" strokeWidth="2" />
            {phase === "result" && last && (
              <g>
                <rect x="380" y="200" width="240" height="44" rx="10" fill={last.goal ? "#4ade80" : "#f87171"} />
                <text x="500" y="230" textAnchor="middle" fontSize="24" fontWeight="900" fill="#101B2D">{last.goal ? `GOAL! +${last.points}` : last.text}</text>
              </g>
            )}
          </svg>

          <div className="pointer-events-none absolute left-2 top-2 rounded-lg bg-black/35 px-2 py-1 sm:px-3 sm:py-2 text-white backdrop-blur sm:left-5 sm:top-5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Kick {Math.min(kickNo + 1, KICKS.length)} / {KICKS.length}</p>
            <p className="font-display text-sm font-extrabold sm:text-lg">{D.toFixed(0)} m{kick.x !== 0 ? `, ${Math.abs(kick.x)} m ${kick.x < 0 ? "left" : "right"}` : ", straight"}</p>
            <p className="text-[11px] font-semibold text-white/80">Goal = {pointsFor(kick)} pts · total {total}</p>
          </div>
          <div className="pointer-events-none absolute right-2 top-2 rounded-lg bg-black/35 px-2 py-1 sm:px-3 sm:py-2 text-right text-white backdrop-blur sm:right-5 sm:top-5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Wind</p>
            <p className="font-display text-sm font-extrabold sm:text-lg">
              {wind === 0 ? "No wind" : `${wind < 0 ? "⬅️" : "➡️"} ${Math.abs(wind).toFixed(1)} m/s`}
            </p>
          </div>

          {phase === "over" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30">
              <p className="rounded-2xl bg-[#fde047] px-6 py-3 font-display text-3xl font-extrabold text-[#101B2D]">{total} points</p>
            </div>
          )}
        </div>

        {/* Update 56a: aim and power help under the picture (it covered the ball on phones) */}
        <div className="mt-3 rounded-2xl bg-[#101B2D] px-4 py-2.5 text-white">
          {phase === "power" ? (
            <>
              <div className="relative h-4 rounded-full bg-white/20">
                <div className="absolute top-0 h-4 rounded-r-full bg-[#4ade80]/70" style={{ left: `${needPower * 100}%`, right: 0 }} />
                <div className="absolute -top-1 h-6 w-1.5 rounded bg-[#fde047]" style={{ left: `calc(${power * 100}% - 3px)` }} />
              </div>
              <p className="mt-1 text-center text-xs font-bold">Tap in the green: enough power to clear the bar</p>
            </>
          ) : (
            <p className="text-center text-sm font-bold">
              {phase === "aim" ? `Tap to stop the arrow. ${wind === 0 ? "No wind: aim straight." : `Wind blows ${wind < 0 ? "left" : "right"}: aim a little ${wind < 0 ? "right" : "left"}.`}` : phase === "flight" ? "🏉 …" : phase === "result" && last ? (last.goal ? `GOAL! +${last.points} points` : `${last.text}. ${last.short ? "Use more power." : "Aim more against the wind."}`) : phase === "over" ? `${goals} of ${KICKS.length} kicks over.` : "5 kicks. Stop the arrow, then the power. Watch the wind."}
            </p>
          )}
        </div>
        {busy ? (
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              tap();
            }}
            disabled={phase === "flight"}
            className="mt-4 w-full touch-none rounded-3xl bg-[#FF8A36] py-8 font-display text-2xl font-extrabold text-[#101B2D] shadow-lg active:scale-95 disabled:opacity-60"
          >
            {phase === "aim" ? "TAP: set aim ➡️" : phase === "power" ? "TAP: set power 💪" : phase === "flight" ? "🏉 …" : results.length >= KICKS.length ? "See your score" : "Next kick ▶"}
          </button>
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <BigButton onClick={start} disabled={friendsOver}>{phase === "ready" ? "Start kicking" : "Play again"}</BigButton>
            <p className="text-sm text-slate-600">
              {phase === "ready" && "Tap 1 stops the aim arrow, tap 2 stops the power. Watch the wind arrow. Keyboard: space."}
              {phase === "over" && `${goals} of ${KICKS.length} kicks over.`}
            </p>
          </div>
        )}
      </GameFrame>

      {phase === "over" && (
        <ResultBox
          label={isBest ? "New personal best!" : "Your score"}
          value={`${total} points`}
          lines={[`Goals: ${goals} of ${KICKS.length}`, results.map((r) => (r.goal ? "✔" : "✘")).join(" ")]}
          share={friends ? undefined : { game: "HELASPORTX rugby goal kick", result: `${total} points`, detail: `${goals} of ${KICKS.length} kicks over` }}
          sport="rugby"
          showTry={!friends && goals >= 4}
        />
      )}

      <OnlineRanking game="rugby" level={lv.level} format={(v) => String(Math.round(v))} />

      <FriendsPanel game={friends} setGame={setFriends} each={EACH} title={`Take turns on this phone: ${KICKS.length} kicks each, most points wins`} unit="pts" lowerIsBetter={false} format={(v) => String(Math.round(v))} />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <LevelStars result={levelResult} level={lv.level} onNext={() => { if (levelResult?.opened) { lv.setLevel(levelResult.opened); setLevelResult(null); } }} />
        </div>
        <BestCard title={`Your best goal kicking (Level ${lv.level})`} best={store.best} history={store.history} format={(v) => String(Math.round(v))} unit="pts" onReset={store.reset} share={{ game: "HELASPORTX rugby goal kick", detail: "My best 5 kicks" }} />
        <InfoCard title="Real rugby goal kicks">
          <p>The posts are 5.6 m apart and the crossbar is 3 m high. A conversion is worth 2 points and a penalty goal 3 points in rugby union.</p>
          <p className="mt-2 text-xs text-slate-400">In this game, longer kicks give more points. The kicking model is simplified.</p>
        </InfoCard>
      </div>
    </div>
  );
}
