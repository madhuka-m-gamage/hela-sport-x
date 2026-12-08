"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import GameFrame from "./game-frame";
import { BestCard, BigButton, FriendsPanel, InfoCard, ResultBox, TurnBanner, friendsDone, friendsRecord, useLocalBest, type FriendsGame } from "./mini-game-kit";
import { HOWTO } from "../lib/howto";
import { LevelPicker, LevelStars, useGameLevel, type LevelResult } from "./level-picker";
import { OnlineRanking } from "./arena-online";
import { MEMORY_LEVELS } from "../lib/game-levels";
import { buzz } from "../lib/haptics";
import { FIELD_COLS, FIELD_ROWS, PADS, fieldPlayers, newDeck, nextStep, showTime, type Card } from "../lib/memory";

/*
 * Update 55: sports memory. Pairs, Sequence and Field positions.
 * Saved on this device only.
 */

type Mode = "pairs" | "sequence" | "field";
type Phase = "ready" | "show" | "input" | "over";

const EACH = 1;
const MODES: { id: Mode; name: string; icon: string; lower: boolean; unit: string }[] = [
  { id: "pairs", name: "Pairs", icon: "🃏", lower: true, unit: "turns" },
  { id: "sequence", name: "Sequence", icon: "🔁", lower: false, unit: "steps" },
  { id: "field", name: "Field positions", icon: "⚽", lower: false, unit: "levels" },
];

export default function MemoryGame() {
  const [mode, setMode] = useState<Mode>("pairs");
  const [phase, setPhase] = useState<Phase>("ready");
  const [result, setResult] = useState<number | null>(null);
  const [isBest, setIsBest] = useState(false);
  const [friends, setFriends] = useState<FriendsGame | null>(null);
  // Update 56b: levels for each mode (Level 1 keeps the old bests)
  const gPairs = useGameLevel("memory-pairs");
  const gSeq = useGameLevel("memory-seq");
  const gField = useGameLevel("memory-field");
  const g = mode === "pairs" ? gPairs : mode === "sequence" ? gSeq : gField;
  const cfg = MEMORY_LEVELS[g.level - 1];
  const cfgRef = useRef(cfg);
  useEffect(() => {
    cfgRef.current = cfg;
  }, [cfg]);
  const [levelResult, setLevelResult] = useState<LevelResult | null>(null);
  const pairsBest = useLocalBest(gPairs.bestKey, true);
  const seqBest = useLocalBest(gSeq.bestKey, false);
  const fieldBest = useLocalBest(gField.bestKey, false);
  const store = mode === "pairs" ? pairsBest : mode === "sequence" ? seqBest : fieldBest;
  const info = MODES.find((m) => m.id === mode)!;

  // pairs
  const [deck, setDeck] = useState<Card[]>(() => newDeck(() => 0.5));
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [turns, setTurns] = useState(0);
  // sequence
  const [seq, setSeq] = useState<number[]>([]);
  const [lit, setLit] = useState<number | null>(null);
  const [pos, setPos] = useState(0);
  // field
  const [level, setLevel] = useState(1);
  const [players, setPlayers] = useState<number[]>([]);
  const [picked, setPicked] = useState<number[]>([]);
  const [reveal, setReveal] = useState(false);

  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearTimers, []);
  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));

  const friendsOver = Boolean(friends && friendsDone(friends, EACH));

  const finish = useCallback(
    (score: number) => {
      clearTimers();
      setResult(score);
      setPhase("over");
      if (friends && !friendsDone(friends, EACH)) setFriends(friendsRecord(friends, score, EACH));
      else {
        setIsBest(store.save(score));
        setLevelResult(g.finish(score));
      }
    },
    [friends, store, g],
  );

  /* ---------- sequence ---------- */
  const showSequence = useCallback((list: number[]) => {
    clearTimers();
    setPhase("show");
    setPos(0);
    list.forEach((p, i) => {
      const step = cfgRef.current.seqMs;
      later(600 + i * step, () => setLit(p));
      later(600 + i * step + step * 0.64, () => setLit(null));
    });
    later(600 + list.length * cfgRef.current.seqMs, () => setPhase("input"));
  }, []);

  /* ---------- field ---------- */
  const showField = useCallback((lv: number) => {
    clearTimers();
    const ps = fieldPlayers(lv);
    setLevel(lv);
    setPlayers(ps);
    setPicked([]);
    setReveal(false);
    setPhase("show");
    later(showTime(lv) * cfgRef.current.fieldTime, () => setPhase("input"));
  }, []);

  const start = useCallback(
    (m: Mode = mode) => {
      if (friendsOver) return;
      clearTimers();
      setMode(m);
      setResult(null);
      setIsBest(false);
      setLevelResult(null);
      if (m === "pairs") {
        setDeck(newDeck(Math.random, cfg.pairs));
        setOpen([]);
        setMatched([]);
        setTurns(0);
        setPhase("input");
      } else if (m === "sequence") {
        const first = [nextStep()];
        setSeq(first);
        showSequence(first);
      } else showField(1);
    },
    [mode, friendsOver, showSequence, showField, cfg.pairs],
  );

  const flip = (i: number) => {
    if (phase !== "input" || open.length >= 2 || open.includes(i) || matched.includes(i)) return;
    const next = [...open, i];
    setOpen(next);
    buzz(10);
    if (next.length < 2) return;
    const t = turns + 1;
    setTurns(t);
    const [a, b] = next;
    if (deck[a].icon === deck[b].icon) {
      const m = [...matched, a, b];
      later(250, () => {
        setMatched(m);
        setOpen([]);
        buzz([20, 30, 20]);
        if (m.length === deck.length) finish(t);
      });
    } else later(800, () => setOpen([]));
  };

  const pad = (p: number) => {
    if (phase !== "input" || mode !== "sequence") return;
    setLit(p);
    later(180, () => setLit(null));
    if (seq[pos] !== p) {
      buzz(80);
      finish(seq.length - 1);
      return;
    }
    buzz(12);
    if (pos + 1 < seq.length) {
      setPos(pos + 1);
      return;
    }
    const longer = [...seq, nextStep()];
    setSeq(longer);
    setPhase("show");
    later(500, () => showSequence(longer));
  };

  const cell = (c: number) => {
    if (phase !== "input" || mode !== "field" || picked.includes(c)) return;
    const p = [...picked, c];
    setPicked(p);
    buzz(10);
    if (p.length < players.length) return;
    const ok = p.every((x) => players.includes(x));
    setReveal(true);
    setPhase("show");
    if (ok) {
      buzz([20, 30, 20]);
      later(900, () => showField(level + 1));
    } else {
      buzz(80);
      later(1600, () => finish(level - 1));
    }
  };

  const status =
    phase === "ready"
      ? "Choose a mode and press Start."
      : mode === "pairs"
        ? `Turns: ${turns} · Pairs found: ${matched.length / 2} of ${deck.length / 2}`
        : mode === "sequence"
          ? phase === "show"
            ? `Watch… (${seq.length} ${seq.length === 1 ? "step" : "steps"})`
            : phase === "input"
              ? `Your turn: step ${pos + 1} of ${seq.length}`
              : ""
          : phase === "show"
            ? reveal
              ? picked.every((x) => players.includes(x))
                ? "All correct! Next level…"
                : "Not quite. Green = where they were."
              : `Level ${level}: remember ${players.length} players…`
            : phase === "input"
              ? `Tap ${players.length - picked.length} more ${players.length - picked.length === 1 ? "spot" : "spots"}`
              : "";

  return (
    <div className="select-none">
      <TurnBanner game={friends} each={EACH} word="Play" />
      <div className="mb-3 flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              clearTimers();
              setMode(m.id);
              setPhase("ready");
              setResult(null);
            }}
            disabled={Boolean(friends) || phase === "show" || phase === "input"}
            aria-pressed={mode === m.id}
            className={`rounded-full px-4 py-2 text-sm font-bold ring-1 ${mode === m.id ? "bg-[#101B2D] text-white ring-[#101B2D]" : "bg-white text-[#101B2D] ring-slate-200"} disabled:opacity-60`}
          >
            {m.icon} {m.name}
          </button>
        ))}
      </div>

      <LevelPicker gameId={mode === "pairs" ? "memory-pairs" : mode === "sequence" ? "memory-seq" : "memory-field"} level={g.level} stars={g.stars} disabled={phase === "show" || phase === "input"} onPick={(n) => { g.setLevel(n); setLevelResult(null); setPhase("ready"); }} />
      <GameFrame tapGuard={false} label="Sports memory game" howto={HOWTO.memory}>
        <div className="game-stage relative overflow-hidden rounded-3xl border border-slate-200 bg-[#101B2D] p-3 shadow-xl sm:p-5">
          <p className="mb-3 text-center text-sm font-bold text-white/90" aria-live="polite">{status}</p>

          {mode === "pairs" && (
            <div className={`mx-auto grid max-w-md gap-2 sm:gap-3 ${cfg.cols === 5 ? "grid-cols-5" : "grid-cols-4"}`}>
              {deck.map((card, i) => {
                const up = open.includes(i) || matched.includes(i) || phase === "over";
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => flip(i)}
                    disabled={phase !== "input"}
                    aria-label={up ? card.icon : "Hidden card"}
                    className={`flex aspect-square items-center justify-center rounded-2xl text-3xl font-bold transition-transform duration-200 active:scale-95 sm:text-4xl ${matched.includes(i) ? "bg-emerald-200" : up ? "bg-white" : "bg-[#FF8A36]"}`}
                  >
                    {up ? card.icon : <span className="text-xl text-[#101B2D]/60">?</span>}
                  </button>
                );
              })}
            </div>
          )}

          {mode === "sequence" && (
            <div className="mx-auto grid max-w-sm grid-cols-2 gap-3">
              {PADS.map((p, i) => (
                <button
                  key={i}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    pad(i);
                  }}
                  disabled={phase !== "input"}
                  aria-label={`Pad ${i + 1}`}
                  className="flex aspect-[4/3] touch-none items-center justify-center rounded-3xl text-5xl transition-all duration-100"
                  style={{ background: p.color, opacity: lit === i ? 1 : 0.45, transform: lit === i ? "scale(1.04)" : "none", boxShadow: lit === i ? `0 0 30px ${p.color}` : "none" }}
                >
                  {p.icon}
                </button>
              ))}
            </div>
          )}

          {mode === "field" && (
            <div className="relative mx-auto max-w-lg overflow-hidden rounded-2xl bg-[#15803d] p-2 ring-4 ring-white/70">
              <div className="pointer-events-none absolute inset-y-0 left-1/2 w-0.5 bg-white/60" />
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/60" />
              <div className="relative grid gap-2" style={{ gridTemplateColumns: `repeat(${FIELD_COLS}, minmax(0, 1fr))` }}>
                {Array.from({ length: FIELD_COLS * FIELD_ROWS }, (_, c) => {
                  const isPlayer = players.includes(c);
                  const isPicked = picked.includes(c);
                  const showPlayer = (phase === "show" && !reveal && isPlayer) || (reveal && isPlayer);
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => cell(c)}
                      disabled={phase !== "input"}
                      aria-label={`Spot ${c + 1}`}
                      className={`flex aspect-square items-center justify-center rounded-xl text-2xl sm:text-3xl ${reveal && isPlayer ? "bg-[#4ade80]/80" : isPicked ? (reveal ? "bg-red-500/80" : "bg-[#fde047]/80") : "bg-white/10"}`}
                    >
                      {showPlayer ? "🧍" : isPicked ? "📍" : ""}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {phase === "over" && result !== null && (
            <p className="mt-4 text-center font-display text-2xl font-extrabold text-[#fde047]">
              {mode === "pairs" ? `All pairs in ${result} turns!` : mode === "sequence" ? `You remembered ${result} ${result === 1 ? "step" : "steps"}` : `You cleared ${result} ${result === 1 ? "level" : "levels"}`}
            </p>
          )}
        </div>

        {(phase === "ready" || phase === "over") && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <BigButton onClick={() => start()} disabled={friendsOver}>{phase === "ready" ? `Start ${info.name}` : "Play again"}</BigButton>
            <p className="text-sm text-slate-600">
              {mode === "pairs" && "Turn two cards at a time and find all 8 pairs in as few turns as you can."}
              {mode === "sequence" && "Watch the pads light up, then tap them back in the same order. One more each round."}
              {mode === "field" && "Players appear on the pitch for a moment. Then tap the spots where they stood."}
            </p>
          </div>
        )}
      </GameFrame>

      <LevelStars result={levelResult} level={g.level} onNext={() => { if (levelResult?.opened) { g.setLevel(levelResult.opened); setLevelResult(null); setPhase("ready"); } }} />
      {phase === "over" && result !== null && (
        <ResultBox
          label={isBest ? "New personal best!" : "Your result"}
          value={`${result} ${info.unit}`}
          lines={[`Mode: ${info.name}`, info.lower ? "Fewer turns is better" : "More is better"]}
          share={friends ? undefined : { game: `HELASPORTX sports memory (${info.name})`, result: `${result} ${info.unit}`, detail: info.name }}
          sport="sports"
          showTry={false}
        />
      )}

      <OnlineRanking game={mode === "pairs" ? "memory-pairs" : mode === "sequence" ? "memory-seq" : "memory-field"} level={g.level} format={(v) => String(Math.round(v))} />

      <FriendsPanel game={friends} setGame={setFriends} each={EACH} title={`Take turns on this phone: one ${info.name} game each`} unit={info.unit} lowerIsBetter={info.lower} format={(v) => String(Math.round(v))} />

      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        <BestCard title={`Best Pairs (Level ${gPairs.level})`} best={pairsBest.best} history={pairsBest.history} format={(v) => String(Math.round(v))} unit="turns" onReset={pairsBest.reset} share={{ game: "HELASPORTX sports memory pairs", detail: "My fewest turns" }} />
        <BestCard title={`Best Sequence (Level ${gSeq.level})`} best={seqBest.best} history={seqBest.history} format={(v) => String(Math.round(v))} unit="steps" onReset={seqBest.reset} share={{ game: "HELASPORTX sports memory sequence", detail: "My longest sequence" }} />
        <BestCard title={`Best Field positions (Level ${gField.level})`} best={fieldBest.best} history={fieldBest.history} format={(v) => String(Math.round(v))} unit="levels" onReset={fieldBest.reset} share={{ game: "HELASPORTX sports memory field", detail: "My highest level" }} />
      </div>
      <div className="mt-4">
        <InfoCard title="Memory in sport">
          <p>Players read patterns all the time: where team-mates stand, which move comes next. Short memory games are a fun way to practise focus.</p>
        </InfoCard>
      </div>
    </div>
  );
}
