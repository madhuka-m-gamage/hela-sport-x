"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import JavelinGame, { type RoomWatch } from "./javelin-game";
import LongJumpGame, { type JumpWatch } from "./longjump-game";
import { buzz } from "../lib/haptics";
import { ShareResult } from "./game-extras";
import {
  createRoom,
  finishRoom,
  getRoomState,
  joinRoom,
  leaveRoom,
  startRoom,
  type RoomPlayer,
  type RoomState,
  type RoomThrow,
  type RoomTurn,
} from "../app/play/rooms/actions";
import { createJumpRoom, finishJumpRoom, getJumpRoomState, joinJumpRoom, leaveJumpRoom, startJumpRoom } from "../app/play/longjump/rooms/actions";

/* Update 58: the same room pages work for javelin and long jump. */
export type RoomKind = "javelin" | "longjump";
const KINDS = {
  javelin: { base: "/play/rooms", create: createRoom, join: joinRoom, leave: leaveRoom, start: startRoom, finish: finishRoom, state: getRoomState, name: "javelin", word: "throw", words: "throws", levels: ["Beginner", "Club", "Elite"] },
  longjump: { base: "/play/longjump/rooms", create: createJumpRoom, join: joinJumpRoom, leave: leaveJumpRoom, start: startJumpRoom, finish: finishJumpRoom, state: getJumpRoomState, name: "long jump", word: "jump", words: "jumps", levels: ["Beginner", "Club", "Pro"] },
};

/*
 * Update 47c: online rooms. Create a room, send the link or code to friends,
 * everyone throws on their own phone, the scoreboard updates every few seconds.
 */

const MESSAGES: Record<string, string> = {
  NOT_LOGGED_IN: "Please log in first.",
  NO_PLAYER: "Choose a nickname first (18+ only).",
  NO_ROOM: "No room with that code. Check the 4 letters.",
  STARTED: "This competition has already started. Ask the host for a new room.",
  FULL: "This room is full (8 players).",
  TOO_MANY: "You made many rooms in the last hour. Please wait a little.",
  NEED_PLAYERS: "You need at least 2 players to start.",
  NOT_HOST: "Only the host can do this.",
  NOT_YOUR_TURN: "Wait for your turn.",
  TOO_LATE: "Your 60 seconds ran out, so that turn was passed.",
  ERROR: "Something went wrong. Check your internet and try again.",
};

function NeedLogin({ next }: { next: string }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5">
      <p className="font-display text-lg font-bold text-[#101B2D]">Log in to play online with friends</p>
      <p className="mt-1 text-sm text-slate-600">Rooms need a login and a nickname, so everyone sees who threw what. Only nicknames are shown.</p>
      <Link href={`/login?next=${encodeURIComponent(next)}`} className="mt-3 inline-flex rounded-xl bg-[#101B2D] px-5 py-3 text-sm font-bold text-white">
        Log in
      </Link>
    </div>
  );
}

function NeedNickname() {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5">
      <p className="font-display text-lg font-bold text-[#101B2D]">Choose a nickname first</p>
      <p className="mt-1 text-sm text-slate-600">Your nickname is shown in the room instead of your name (18+ only).</p>
      <Link href="/play#ranking" className="mt-3 inline-flex rounded-xl bg-[#FF8A36] px-5 py-3 text-sm font-bold text-[#101B2D]">
        Choose a nickname
      </Link>
    </div>
  );
}

/* ---------- /play/rooms: create or join ---------- */

export function RoomsLobby({ kind = "javelin" }: { kind?: RoomKind }) {
  const k = KINDS[kind];
  const router = useRouter();
  const params = useSearchParams();
  const [level, setLevel] = useState(1);
  const [rounds, setRounds] = useState<3 | 6>(6);
  const [code, setCode] = useState((params.get("code") ?? "").toUpperCase().slice(0, 4));
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setProblem(null);
    const r = await k.create(level, rounds).catch(() => ({ status: "ERROR" }) as { status: string; code?: string });
    setBusy(false);
    if (r.status === "OK" && r.code) router.push(`${k.base}/${r.code}`);
    else setProblem(r.status);
  };

  const join = async () => {
    setBusy(true);
    setProblem(null);
    const r = await k.join(code).catch(() => ({ status: "ERROR" }) as { status: string; code?: string });
    setBusy(false);
    if (r.status === "OK" && r.code) router.push(`${k.base}/${r.code}`);
    else setProblem(r.status);
  };

  if (problem === "NOT_LOGGED_IN") return <NeedLogin next={k.base} />;
  if (problem === "NO_PLAYER") return <NeedNickname />;

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="rounded-3xl bg-[#101B2D] p-5 text-white" aria-label="Create a room">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Create a room</p>
        <p className="mt-1 font-display text-xl font-extrabold">Start a competition</p>
        <p className="mt-1 text-sm text-slate-300">You get a 4-letter code and a link to send to friends.</p>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-white/60">Level</p>
        <div className="mt-1.5 flex gap-1.5">
          {[1, 2, 3].map((lv) => (
            <button
              key={lv}
              type="button"
              aria-pressed={level === lv}
              onClick={() => setLevel(lv)}
              className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-extrabold ${level === lv ? "bg-[#FF8A36] text-[#101B2D]" : "bg-white/10 text-white"}`}
            >
              L{lv} {k.levels[lv - 1]}
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-white/60">{k.words === "throws" ? "Throws" : "Jumps"} each</p>
        <div className="mt-1.5 flex gap-1.5">
          {([3, 6] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={rounds === r}
              onClick={() => setRounds(r)}
              className={`flex-1 rounded-xl px-3 py-2.5 text-sm font-extrabold ${rounds === r ? "bg-[#FF8A36] text-[#101B2D]" : "bg-white/10 text-white"}`}
            >
              {r === 3 ? "Quick: 3" : "Full: 6"}
            </button>
          ))}
        </div>
        <button type="button" disabled={busy} onClick={create} className="mt-5 w-full rounded-xl bg-[#4ade80] px-5 py-3 text-base font-extrabold text-[#101B2D] disabled:opacity-50">
          {busy ? "Please wait…" : "Create room"}
        </button>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white p-5" aria-label="Join a room">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Join a room</p>
        <p className="mt-1 font-display text-xl font-extrabold text-[#101B2D]">Got a code from a friend?</p>
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            join();
          }}
        >
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4))}
            placeholder="KX7P"
            inputMode="text"
            autoCapitalize="characters"
            aria-label="Room code"
            className="w-32 rounded-xl border border-slate-300 px-4 py-3 text-center font-display text-2xl font-extrabold tracking-[0.3em] text-[#101B2D] outline-none focus:border-[#FF8A36]"
          />
          <button disabled={busy || code.length !== 4} className="flex-1 rounded-xl bg-[#101B2D] px-5 py-3 text-base font-bold text-white disabled:opacity-40">
            Join
          </button>
        </form>
        <p className="mt-3 text-sm text-slate-600">Up to 8 players. Everyone plays on their own phone, one after another, and you watch each other live. Best {k.word} wins. The server checks every {k.word} and gives everyone the same wind in the same round.</p>
      </section>

      {problem && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700 md:col-span-2">{MESSAGES[problem] ?? MESSAGES.ERROR}</p>}
    </div>
  );
}

/* ---------- /play/rooms/[code]: the room ---------- */

function Scoreboard({ players, rounds, title }: { players: RoomPlayer[]; rounds: number; title: string }) {
  return (
    <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-4 sm:p-5" aria-label="Scoreboard">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">{title}</p>
      <ol className="mt-3 grid gap-2">
        {players.map((p, i) => {
          const top = i === 0 && p.best > 0;
          return (
            <li key={p.nickname} className={`rounded-2xl px-4 py-3 ${top ? "bg-[#101B2D] text-white" : p.is_me ? "bg-orange-50 text-[#101B2D] ring-1 ring-[#FF8A36]" : "bg-[#F5F7FA] text-[#101B2D]"}`}>
              <div className="flex items-center gap-3">
                <span className="w-8 font-display text-xl font-extrabold">{p.best > 0 ? (["🥇", "🥈", "🥉"][i] ?? `${i + 1}.`) : `${i + 1}.`}</span>
                <span className="min-w-0 flex-1 truncate font-bold">
                  {p.nickname}
                  {p.is_me ? " (you)" : ""}
                  {p.is_host ? <span className="ml-1.5 text-xs font-semibold opacity-70">host</span> : null}
                </span>
                <span className="text-xs font-semibold opacity-70">{p.marks.length}/{rounds}</span>
                <span className="font-display text-lg font-extrabold">{p.best > 0 ? `${p.best.toFixed(2)} m` : "–"}</span>
              </div>
              {p.marks.length > 0 && (
                <div className="ml-11 mt-1 flex flex-wrap gap-1">
                  {p.marks.map((m, r) => (
                    <span key={r} className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${top ? "bg-white/10" : "bg-white ring-1 ring-slate-200"} ${m === p.best && m > 0 ? "text-[#FF8A36]" : ""}`}>
                      R{r + 1} {m > 0 ? m.toFixed(2) : "X"}
                    </span>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function InviteBox({ code, kind = "javelin" }: { code: string; kind?: RoomKind }) {
  const k = KINDS[kind];
  const [note, setNote] = useState<string | null>(null);
  const [url, setUrl] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setUrl(`${window.location.origin}${k.base}/${code}`), 0);
    return () => clearTimeout(t);
  }, [code, k.base]);
  const message = `Join my HELASPORTX ${k.name} competition! Room code ${code}: ${url}`;
  return (
    <div className="rounded-3xl bg-[#101B2D] p-5 text-white">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Invite friends</p>
      <p className="mt-1 font-display text-5xl font-extrabold tracking-[0.25em]">{code}</p>
      <p className="mt-1 break-all text-xs text-slate-400">{url}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-bold text-[#101B2D]">
          💬 WhatsApp
        </a>
        <button
          type="button"
          onClick={async () => {
            try {
              if (navigator.share) {
                await navigator.share({ text: message, url });
                return;
              }
            } catch {
              return;
            }
            try {
              await navigator.clipboard.writeText(message);
              setNote("Invite copied. Paste it anywhere.");
            } catch {
              setNote(url);
            }
          }}
          className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#101B2D]"
        >
          🔗 Share or copy link
        </button>
      </div>
      {note && <p className="mt-2 text-xs text-slate-300">{note}</p>}
    </div>
  );
}

export function RoomView({ kind = "javelin" }: { kind?: RoomKind }) {
  const k = KINDS[kind];
  // Update 58: watch friends' throws. Throws already there when the page opens are not replayed.
  const seen = useRef<Set<string> | null>(null);
  const [watch, setWatch] = useState<RoomWatch | JumpWatch | null>(null);
  const wasMyTurn = useRef(false);
  const params = useParams<{ code: string }>();
  const code = String(params?.code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
  const [state, setState] = useState<RoomState | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const s = await k.state(code);
      setState(s);
      const recent = s.recent ?? [];
      const keyOf = (t: RoomThrow) => `${t.nickname}-${t.round}-${t.thrown_at}`;
      if (seen.current === null) {
        seen.current = new Set(recent.map(keyOf));
      } else {
        const fresh = recent.filter((t) => !t.is_me && !seen.current!.has(keyOf(t)));
        recent.forEach((t) => seen.current!.add(keyOf(t)));
        const last = fresh[fresh.length - 1];
        if (last) setWatch(toWatch(last, keyOf(last), kind));
      }
      const myTurn = Boolean(s.turn?.is_me);
      if (myTurn && !wasMyTurn.current) buzz([40, 60, 40]);
      wasMyTurn.current = myTurn;
    } catch {
      /* keep the last state; try again on the next tick */
    }
  }, [code, k, kind]);

  // Load now, then every 3 seconds while the page is open and visible.
  useEffect(() => {
    const first = setTimeout(load, 0);
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 2000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);

  const act = async (fn: (c: string) => Promise<{ status: string }>) => {
    setBusy(true);
    setProblem(null);
    const r = await fn(code).catch(() => ({ status: "ERROR" }));
    setBusy(false);
    if (r.status !== "OK") setProblem(r.status);
    load();
  };

  if (!state) return <div className="h-72 animate-pulse rounded-3xl bg-slate-200/60" aria-label="Loading" />;
  if (state.status === "NOT_LOGGED_IN") return <NeedLogin next={`${k.base}/${code}`} />;
  if (state.status !== "OK") {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-5">
        <p className="font-display text-lg font-bold text-[#101B2D]">{MESSAGES[state.status] ?? MESSAGES.ERROR}</p>
        <Link href={k.base} className="mt-3 inline-flex rounded-xl bg-[#101B2D] px-5 py-3 text-sm font-bold text-white">Create or join a room</Link>
      </div>
    );
  }

  const players = state.players ?? [];
  const rounds = state.rounds ?? 6;
  const level = (Math.min(3, Math.max(1, state.level ?? 1)) as 1 | 2 | 3);
  const myThrows = state.my_throws ?? 0;
  const status = state.room_status ?? "open";
  const me = players.find((p) => p.is_me);

  const problemBox = problem ? (
    problem === "NO_PLAYER" ? <div className="mb-4"><NeedNickname /></div> : <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">{MESSAGES[problem] ?? MESSAGES.ERROR}</p>
  ) : null;

  /* not in the room yet */
  if (!state.am_in) {
    return (
      <div>
        {problemBox}
        <div className="rounded-3xl bg-[#101B2D] p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Room {state.code} · Level {level} · {rounds} {k.words} each</p>
          <p className="mt-1 font-display text-2xl font-extrabold">{status === "open" ? "You are invited!" : "This competition has started"}</p>
          <p className="mt-1 text-sm text-slate-300">{players.length} of 8 players: {players.map((p) => p.nickname).join(", ")}</p>
          {status === "open" ? (
            <button type="button" disabled={busy || players.length >= 8} onClick={() => act(k.join)} className="mt-4 rounded-xl bg-[#4ade80] px-6 py-3 text-base font-extrabold text-[#101B2D] disabled:opacity-50">
              {players.length >= 8 ? "Room full" : busy ? "Joining…" : "Join the competition"}
            </button>
          ) : (
            <Link href={k.base} className="mt-4 inline-flex rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#101B2D]">Make your own room</Link>
          )}
        </div>
        {status !== "open" && <Scoreboard players={players} rounds={rounds} title="Live scoreboard" />}
      </div>
    );
  }

  /* waiting room */
  if (status === "open") {
    return (
      <div>
        {problemBox}
        <div className="grid gap-4 md:grid-cols-2">
          <InviteBox code={state.code ?? code} kind={kind} />
          <div className="rounded-3xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">Waiting room · Level {level} · {rounds} {k.words} each</p>
            <p className="mt-1 font-display text-xl font-extrabold text-[#101B2D]">{players.length} of 8 players</p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {players.map((p) => (
                <li key={p.nickname} className={`rounded-full px-3 py-1.5 text-sm font-bold ${p.is_me ? "bg-[#FF8A36] text-[#101B2D]" : "bg-[#F5F7FA] text-[#101B2D]"}`}>
                  {p.nickname}{p.is_host ? " · host" : ""}
                </li>
              ))}
            </ul>
            {state.is_host ? (
              <>
                <button type="button" disabled={busy || players.length < 2} onClick={() => act(k.start)} className="mt-5 w-full rounded-xl bg-[#4ade80] px-5 py-3 text-base font-extrabold text-[#101B2D] disabled:opacity-40">
                  {players.length < 2 ? "Waiting for friends to join…" : `Start the competition (${players.length} players)`}
                </button>
                <p className="mt-2 text-xs text-slate-500">After you start, nobody else can join.</p>
              </>
            ) : (
              <>
                <p className="mt-5 rounded-xl bg-[#F5F7FA] px-4 py-3 text-sm font-semibold text-slate-600">Waiting for the host to start…</p>
                <button type="button" disabled={busy} onClick={() => act(k.leave)} className="mt-2 text-sm font-bold text-slate-500 underline">Leave this room</button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* finished */
  if (status === "done") {
    const place = players.findIndex((p) => p.is_me);
    const myBest = me?.best ?? 0;
    return (
      <div>
        <div className="rounded-3xl bg-gradient-to-br from-[#101B2D] to-[#1A2840] p-5 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/60">Final result · Room {state.code}</p>
          <p className="mt-1 font-display text-3xl font-extrabold">
            {players[0] && players[0].best > 0 ? `🏆 ${players[0].nickname} wins with ${players[0].best.toFixed(2)} m!` : "Competition finished"}
          </p>
          {me && <p className="mt-1 text-sm text-slate-300">You: place {place + 1} of {players.length}{myBest > 0 ? ` with ${myBest.toFixed(2)} m` : ""}</p>}
          {myBest > 0 && (
            <ShareResult
              game={`HELASPORTX ${k.name} room`}
              result={`${myBest.toFixed(2)} m`}
              detail={`${place === 0 ? "Winner" : `Place ${place + 1}`} of ${players.length} · online room`}
              challenge="Join our next competition!"
            />
          )}
          <Link href={k.base} className="mt-4 inline-flex rounded-xl bg-[#4ade80] px-5 py-3 text-sm font-extrabold text-[#101B2D]">New room</Link>
        </div>
        <Scoreboard players={players} rounds={rounds} title="Final standings" />
      </div>
    );
  }

  /* live */
  const turn = state.turn ?? null;
  const canThrow = myThrows < rounds && Boolean(turn?.is_me);
  return (
    <div>
      {problemBox}
      {kind === "javelin" ? (
        <JavelinGame
          room={{
            code: state.code ?? code,
            level,
            canThrow,
            round: myThrows + 1,
            rounds,
            waiting: canThrow ? null : myThrows >= rounds ? "All throws used. Waiting for the others…" : turn ? `${turn.nickname}'s turn…` : "Wait…",
            onThrown: load,
            watch: watch && "input" in watch ? (watch as RoomWatch) : null,
          }}
        />
      ) : (
        <LongJumpGame
          room={{
            code: state.code ?? code,
            level,
            canThrow,
            round: myThrows + 1,
            rounds,
            waiting: canThrow ? null : myThrows >= rounds ? "All jumps used. Waiting for the others…" : turn ? `${turn.nickname}'s turn…` : "Wait…",
            onThrown: load,
            watch: watch && "takeoff" in watch ? (watch as JumpWatch) : null,
          }}
        />
      )}
      <TurnBar turn={turn} myThrows={myThrows} rounds={rounds} word={k.word} />
      <RecentThrows recent={state.recent ?? []} word={k.word} onWatch={(t) => setWatch(toWatch(t, `again-${t.nickname}-${t.round}-${Date.now()}`, kind))} />
      <Scoreboard players={players} rounds={rounds} title="Live scoreboard · updates every few seconds" />
      {state.is_host && (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            if (window.confirm("End the competition now? Players who have not finished keep the throws they made.")) act(k.finish);
          }}
          className="mt-3 text-sm font-bold text-slate-500 underline"
        >
          End the competition now (host)
        </button>
      )}
    </div>
  );
}

/* ---------- Update 58: turns and watching friends' throws ---------- */

function toWatch(t: RoomThrow, key: string, kind: RoomKind): RoomWatch | JumpWatch {
  if (kind === "longjump") {
    return { key, label: `${t.is_me ? "Your" : `${t.nickname}'s`} jump ${t.round}`, mark: t.mark, passed: t.passed, takeoff: t.takeoff ?? null, angle: t.angle ?? null, wind: t.wind ?? 0 };
  }
  const input =
    t.power != null && t.angle != null && t.run != null && t.release != null
      ? { power: t.power, angle: t.angle, run: t.run, release: t.release, wind: t.wind ?? 0 }
      : null;
  return { key, label: `${t.is_me ? "Your" : `${t.nickname}'s`} throw ${t.round}`, mark: t.mark, passed: t.passed, input };
}

function TurnBar({ turn, myThrows, rounds, word }: { turn: RoomTurn | null; myThrows: number; rounds: number; word: string }) {
  if (!turn) return null;
  return (
    <div className={`mt-3 flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 ${turn.is_me ? "bg-[#4ade80] text-[#101B2D]" : "bg-[#101B2D] text-white"}`} role="status" aria-live="polite">
      <p className="font-display text-lg font-extrabold">{turn.is_me ? `🎯 Your turn! ${word === "jump" ? "Jump" : "Throw"} now.` : `⏳ ${turn.nickname} is ${word === "jump" ? "jumping" : "throwing"}…`}</p>
      <p className="text-sm font-semibold opacity-80">
        Round {turn.round} of {rounds} · {turn.seconds_left} s left
        {!turn.is_me && myThrows < rounds && ` · you will see the ${word} here`}
      </p>
    </div>
  );
}

function RecentThrows({ recent, onWatch, word }: { recent: RoomThrow[]; onWatch: (t: RoomThrow) => void; word: string }) {
  if (!recent.length) return null;
  const list = [...recent].reverse().slice(0, 6);
  return (
    <div className="mt-3 rounded-3xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Latest {word}s</p>
      <ul className="mt-2 space-y-1.5">
        {list.map((t) => (
          <li key={`${t.nickname}-${t.round}-${t.thrown_at}`} className="flex items-center gap-3 rounded-xl bg-[#F5F7FA] px-3 py-2 text-sm">
            <span className="min-w-0 flex-1 truncate font-bold text-[#101B2D]">
              {t.is_me ? "You" : t.nickname} · {word} {t.round}
            </span>
            <span className="font-display font-extrabold tabular-nums text-[#101B2D]">{t.passed ? "passed" : t.mark > 0 ? `${t.mark.toFixed(2)} m` : "X"}</span>
            {(t.power != null || t.takeoff != null) && !t.passed && (
              <button type="button" onClick={() => onWatch(t)} className="rounded-lg bg-[#101B2D] px-2.5 py-1 text-xs font-bold text-white">
                ▶ Watch
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
