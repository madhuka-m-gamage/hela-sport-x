"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import GameFrame from "./game-frame";
import { BestCard, BigButton, FriendsPanel, InfoCard, ResultBox, TurnBanner, friendsDone, friendsRecord, useLocalBest, type FriendsGame } from "./mini-game-kit";
import { HOWTO } from "../lib/howto";
import { LevelPicker, LevelStars, useGameLevel, type LevelResult } from "./level-picker";
import { OnlineRanking } from "./arena-online";
import { DARTS_LEVELS } from "../lib/game-levels";
import { buzz } from "../lib/haptics";
import { MAX_DARTS, ORDER, R, newClock, newX01, numberCentre, scoreAt, spread, throwClock, throwX01, wobble, type Clock, type Hit, type X01 } from "../lib/darts";

/*
 * Update 55: darts. Touch the board and slide to aim (the cross sits a little
 * above your finger so you can see it), let go to throw. The aim wobbles.
 * 301 and Around the clock. Fewer darts is better. Saved on this device only.
 */

type Mode = "301" | "clock";
type Phase = "ready" | "play" | "over";

const CX = 450;
const CY = 260;
const S = 1.25; // px per mm
const FINGER_OFFSET = 70; // svg units the cross sits above the finger
const EACH = 1;

const toSvg = (mm: { x: number; y: number }) => ({ x: CX + mm.x * S, y: CY - mm.y * S });
const toMm = (p: { x: number; y: number }) => ({ x: (p.x - CX) / S, y: (CY - p.y) / S });

function wedge(r1: number, r2: number, a1: number, a2: number) {
  const p = (r: number, a: number) => {
    const rad = (a * Math.PI) / 180;
    return `${CX + Math.sin(rad) * r * S} ${CY - Math.cos(rad) * r * S}`;
  };
  return `M${p(r1, a1)} L${p(r2, a1)} A${r2 * S} ${r2 * S} 0 0 1 ${p(r2, a2)} L${p(r1, a2)} A${r1 * S} ${r1 * S} 0 0 0 ${p(r1, a1)} Z`;
}

function Board({ highlight }: { highlight: number | null }) {
  return (
    <g>
      <circle cx={CX} cy={CY} r={200 * S} fill="#111827" />
      {ORDER.map((n, i) => {
        const a1 = i * 18 - 9;
        const a2 = a1 + 18;
        const dark = i % 2 === 0;
        const single = dark ? "#1f2937" : "#f5f0e1";
        const ring = dark ? "#dc2626" : "#15803d";
        const hl = highlight === n;
        return (
          <g key={n}>
            <path d={wedge(R.outerBull, R.tripleIn, a1, a2)} fill={single} />
            <path d={wedge(R.tripleIn, R.tripleOut, a1, a2)} fill={ring} />
            <path d={wedge(R.tripleOut, R.doubleIn, a1, a2)} fill={single} />
            <path d={wedge(R.doubleIn, R.doubleOut, a1, a2)} fill={ring} />
            {hl && <path d={wedge(R.outerBull, R.doubleOut, a1, a2)} fill="#fde047" opacity="0.35" />}
            <text
              x={CX + Math.sin((i * 18 * Math.PI) / 180) * 186 * S}
              y={CY - Math.cos((i * 18 * Math.PI) / 180) * 186 * S + 7}
              textAnchor="middle"
              fontSize="20"
              fontWeight="800"
              fill={hl ? "#fde047" : "#f8fafc"}
            >
              {n}
            </text>
          </g>
        );
      })}
      <circle cx={CX} cy={CY} r={R.outerBull * S} fill="#15803d" />
      <circle cx={CX} cy={CY} r={R.bull * S} fill="#dc2626" />
    </g>
  );
}

export default function DartsGame() {
  const [mode, setMode] = useState<Mode>("301");
  const [phase, setPhase] = useState<Phase>("ready");
  const [x01, setX01] = useState<X01>(() => newX01());
  const [clock, setClock] = useState<Clock>(() => newClock());
  const [aim, setAim] = useState<{ x: number; y: number } | null>(null); // svg units
  const [marks, setMarks] = useState<{ x: number; y: number }[]>([]);
  const [lastHit, setLastHit] = useState<Hit | null>(null);
  const [msg, setMsg] = useState("");
  const [isBest, setIsBest] = useState(false);
  const [friends, setFriends] = useState<FriendsGame | null>(null);
  // Update 56b: levels for each mode (Level 1 keeps the old bests)
  const lv301 = useGameLevel("darts301");
  const lvClock = useGameLevel("dartsclock");
  const lv = mode === "301" ? lv301 : lvClock;
  const cfg = DARTS_LEVELS[lv.level - 1];
  const cfgRef = useRef(cfg);
  useEffect(() => {
    cfgRef.current = cfg;
  }, [cfg]);
  const [levelResult, setLevelResult] = useState<LevelResult | null>(null);
  const best301 = useLocalBest(lv301.bestKey, true);
  const bestClock = useLocalBest(lvClock.bestKey, true);
  const store = mode === "301" ? best301 : bestClock;

  const svgRef = useRef<SVGSVGElement>(null);
  const finger = useRef<{ x: number; y: number } | null>(null);
  const holdAt = useRef(0);
  const holding = useRef(false);

  const darts = mode === "301" ? x01.darts : clock.darts;
  const friendsOver = Boolean(friends && friendsDone(friends, EACH));

  // Wobbling aim while the finger is down
  useEffect(() => {
    if (phase !== "play") return;
    let id = 0;
    const loop = (now: number) => {
      if (holding.current && finger.current) {
        const w0 = wobble((now - holdAt.current) / 1000);
        const w = { x: w0.x * cfgRef.current.wobble, y: w0.y * cfgRef.current.wobble };
        setAim({ x: finger.current.x + w.x * S, y: finger.current.y - FINGER_OFFSET - w.y * S });
      }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [phase]);

  const svgPoint = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!svg || !m) return null;
    const pt = new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
    return { x: pt.x, y: pt.y };
  };

  const start = useCallback(
    (m: Mode = mode) => {
      if (friendsOver) return;
      setMode(m);
      setX01(newX01());
      setClock(newClock());
      setMarks([]);
      setLastHit(null);
      setMsg(m === "301" ? "Score 301 down to exactly 0." : "Hit number 1 first.");
      setIsBest(false);
      setLevelResult(null);
      setAim(null);
      setPhase("play");
    },
    [mode, friendsOver],
  );

  const end = useCallback(
    (used: number) => {
      setPhase("over");
      setAim(null);
      if (friends && !friendsDone(friends, EACH)) setFriends(friendsRecord(friends, used, EACH));
      else {
        setIsBest(store.save(used));
        setLevelResult(lv.finish(used));
      }
    },
    [friends, store, lv],
  );

  const throwDart = useCallback(() => {
    if (!aim) return;
    const s0 = spread();
    const s = { x: s0.x * cfg.spread, y: s0.y * cfg.spread };
    const mm = toMm(aim);
    const at = { x: mm.x + s.x, y: mm.y + s.y };
    const hit = scoreAt(at.x, at.y);
    const p = toSvg(at);
    setLastHit(hit);
    buzz(hit.ring === "miss" ? 60 : hit.ring === "bull" || hit.ring === "triple" ? [20, 30, 20] : 20);
    if (mode === "301") {
      const g = throwX01(x01, hit);
      setX01(g);
      // keep this turn's darts on the board; clear them when the next turn starts
      setMarks((ms) => (x01.dartsInTurn === 0 ? [p] : [...ms, p]));
      if (g.bust) setMsg(`Bust! Too much. Back to ${g.left}.`);
      else if (g.done) setMsg("Checkout! Exactly 0.");
      else setMsg(`${hit.label}. ${g.left} left.${g.dartsInTurn === 0 ? " New turn." : ""}`);
      if (g.done) end(g.darts);
      else if (g.darts >= MAX_DARTS) end(MAX_DARTS);
    } else {
      const g = throwClock(clock, hit);
      setClock(g);
      setMarks((ms) => [...ms.slice(-2), p]);
      if (g.done) setMsg("All 20 numbers done!");
      else setMsg(g.target !== clock.target ? `Yes! Now hit ${g.target}.` : `${hit.label}. You need ${g.target}.`);
      if (g.done) end(g.darts);
      else if (g.darts >= MAX_DARTS) end(MAX_DARTS);
    }
  }, [aim, mode, x01, clock, end, cfg]);

  const onDown = (e: RPointerEvent) => {
    if (phase !== "play") return;
    e.preventDefault();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const p = svgPoint(e.clientX, e.clientY);
    if (!p) return;
    finger.current = p;
    holdAt.current = performance.now();
    holding.current = true;
    setAim({ x: p.x, y: p.y - FINGER_OFFSET });
  };
  const onMove = (e: RPointerEvent) => {
    if (!holding.current) return;
    const p = svgPoint(e.clientX, e.clientY);
    if (p) finger.current = p;
  };
  const onUp = () => {
    if (!holding.current) return;
    holding.current = false;
    throwDart();
  };

  const target = mode === "clock" && phase === "play" ? clock.target : null;
  const tc = target ? toSvg(numberCentre(target)) : null;

  return (
    <div className="select-none">
      <TurnBanner game={friends} each={EACH} word="Throw" />
      <LevelPicker gameId={mode === "301" ? "darts301" : "dartsclock"} level={lv.level} stars={lv.stars} disabled={phase === "play"} onPick={(n) => { lv.setLevel(n); setLevelResult(null); }} />
      <div className="mb-3 flex flex-wrap gap-2">
        {(["301", "clock"] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => (phase === "play" ? undefined : setMode(m))}
            disabled={phase === "play"}
            aria-pressed={mode === m}
            className={`rounded-full px-4 py-2 text-sm font-bold ring-1 ${mode === m ? "bg-[#101B2D] text-white ring-[#101B2D]" : "bg-white text-[#101B2D] ring-slate-200"} disabled:opacity-60`}
          >
            {m === "301" ? "🎯 301" : "🕐 Around the clock"}
          </button>
        ))}
      </div>

      <GameFrame tapGuard={false} label="Darts game" howto={HOWTO.darts}>
        <div className="game-stage relative touch-none overflow-hidden rounded-3xl border border-slate-200 bg-[#0f172a] shadow-xl">
          <svg
            ref={svgRef}
            viewBox="0 0 900 520"
            className="block h-auto w-full"
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            role="img"
            aria-label="Dartboard"
          >
            <rect width="900" height="520" fill="#0f172a" />
            <Board highlight={target} />
            {tc && <circle cx={tc.x} cy={tc.y} r="10" fill="none" stroke="#fde047" strokeWidth="3" strokeDasharray="4 4" />}
            {marks.map((m, i) => (
              <g key={i}>
                <circle cx={m.x} cy={m.y} r="6" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="2" />
                <line x1={m.x} y1={m.y} x2={m.x + 14} y2={m.y + 14} stroke="#38bdf8" strokeWidth="3" />
              </g>
            ))}
            {aim && (
              <g stroke="#fde047" strokeWidth="3">
                <circle cx={aim.x} cy={aim.y} r="14" fill="none" />
                <line x1={aim.x - 22} y1={aim.y} x2={aim.x + 22} y2={aim.y} />
                <line x1={aim.x} y1={aim.y - 22} x2={aim.x} y2={aim.y + 22} />
              </g>
            )}
          </svg>

          <div className="pointer-events-none absolute left-3 top-3 rounded-xl bg-black/40 px-3 py-2 text-white backdrop-blur sm:left-5 sm:top-5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">{mode === "301" ? "Left" : "Next number"}</p>
            <p className="font-display text-3xl font-extrabold tabular-nums">{mode === "301" ? x01.left : clock.done ? "✔" : clock.target}</p>
            {mode === "301" && phase === "play" && <p className="text-[11px] font-semibold text-white/80">Dart {x01.dartsInTurn + 1} of 3 this turn</p>}
          </div>
          <div className="pointer-events-none absolute right-3 top-3 rounded-xl bg-black/40 px-3 py-2 text-right text-white backdrop-blur sm:right-5 sm:top-5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-white/70">Darts used</p>
            <p className="font-display text-2xl font-extrabold tabular-nums">{darts}</p>
          </div>
          {phase === "over" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30">
              <p className="rounded-2xl bg-[#fde047] px-6 py-3 font-display text-3xl font-extrabold text-[#101B2D]">{darts} darts</p>
            </div>
          )}
        </div>

        {/* Update 56a: messages under the board (they covered the bottom numbers on phones) */}
        {phase === "play" && (
          <p className={`mt-3 rounded-2xl px-4 py-2.5 text-center text-sm font-bold ${lastHit?.ring === "miss" || msg.startsWith("Bust") ? "bg-red-600 text-white" : "bg-[#101B2D] text-white"}`}>
            {msg || "Touch and slide to aim, let go to throw"}
          </p>
        )}
        {phase !== "play" && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <BigButton onClick={() => start()} disabled={friendsOver}>{phase === "ready" ? `Start ${mode === "301" ? "301" : "Around the clock"}` : "Play again"}</BigButton>
            <p className="text-sm text-slate-600">
              {phase === "ready" && "Touch the board and slide your finger: the yellow cross (a little above your finger) is where you aim. Let go to throw."}
              {phase === "over" && "Fewer darts is better. Try again!"}
            </p>
          </div>
        )}
        {phase === "play" && (
          <div className="mt-3 flex justify-end">
            <button type="button" onClick={() => setPhase("ready")} className="rounded-xl bg-white px-4 py-2 text-sm font-bold text-[#101B2D] ring-1 ring-slate-200">
              ✕ Stop this game
            </button>
          </div>
        )}
      </GameFrame>

      {phase === "over" && (
        <ResultBox
          label={isBest ? "New personal best!" : "Finished"}
          value={`${darts} darts`}
          lines={[mode === "301" ? "301 down to exactly 0" : "Around the clock: 1 to 20", darts >= MAX_DARTS ? "Stopped at 99 darts" : `About ${Math.ceil(darts / 3)} turns of 3 darts`]}
          share={friends ? undefined : { game: `HELASPORTX darts ${mode === "301" ? "301" : "around the clock"}`, result: `${darts} darts`, detail: mode === "301" ? "301 checkout" : "1 to 20 in order" }}
          sport="darts"
          showTry={false}
        />
      )}

      <OnlineRanking game={mode === "301" ? "darts301" : "dartsclock"} level={lv.level} format={(v) => String(Math.round(v))} />

      <FriendsPanel game={friends} setGame={setFriends} each={EACH} title={`Take turns on this phone: one ${mode === "301" ? "301" : "Around the clock"} game each, fewest darts wins`} unit="darts" lowerIsBetter format={(v) => String(Math.round(v))} />

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <LevelStars result={levelResult} level={lv.level} onNext={() => { if (levelResult?.opened) { lv.setLevel(levelResult.opened); setLevelResult(null); } }} />
        </div>
        <BestCard title={`Your best 301 (Level ${lv301.level})`} best={best301.best} history={best301.history} format={(v) => String(Math.round(v))} unit="darts" onReset={best301.reset} share={{ game: "HELASPORTX darts 301", detail: "My fewest darts for 301" }} />
        <BestCard title={`Your best Around the clock (Level ${lvClock.level})`} best={bestClock.best} history={bestClock.history} format={(v) => String(Math.round(v))} unit="darts" onReset={bestClock.reset} share={{ game: "HELASPORTX darts around the clock", detail: "My fewest darts, 1 to 20" }} />
        <InfoCard title="Real darts">
          <p>The board hangs 1.73 m high (to the bull&apos;s-eye) and you throw from 2.37 m. The outer ring doubles the number, the thin middle ring triples it. The best single dart is triple 20 = 60.</p>
          <p className="mt-2 text-xs text-slate-400">In real 301 you must finish on a double. Here any dart that reaches exactly 0 wins, to keep it simple.</p>
        </InfoCard>
      </div>
    </div>
  );
}
