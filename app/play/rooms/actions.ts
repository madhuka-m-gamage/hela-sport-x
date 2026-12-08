"use server";

import { createAuthServerClient } from "../../../lib/supabase/auth-server";

/*
 * Update 47c: online javelin rooms. Every check (logged in, nickname, host,
 * room full, throws left, the distance itself) happens again in the database
 * functions (migration 040), so these actions cannot be used to cheat.
 */

export type RoomPlayer = { nickname: string; is_me: boolean; is_host: boolean; marks: number[]; best: number };
export type RoomState = {
  status: string;
  code?: string;
  level?: number;
  rounds?: number;
  room_status?: "open" | "live" | "done";
  expired?: boolean;
  expires_at?: string;
  is_host?: boolean;
  am_in?: boolean;
  my_throws?: number;
  players?: RoomPlayer[];
  turn?: RoomTurn | null; // Update 58: whose turn it is
  recent?: RoomThrow[]; // Update 58: the last throws (for watching them)
};
export type RoomTurn = { round: number; nickname: string; is_me: boolean; seconds_left: number };
export type RoomThrow = {
  nickname: string;
  is_me: boolean;
  round: number;
  mark: number;
  passed: boolean;
  power: number | null;
  angle: number | null;
  run: number | null;
  release: number | null;
  wind: number | null;
  takeoff?: number | null; // Update 58: long jump rooms
  thrown_at: string;
};
export type RoomResult = { status: string; code?: string; ticket?: string; wind?: number; round?: number; distance?: number; throws_left?: number };

const cleanCode = (code: string) => String(code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);

async function call(fn: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { status: "NOT_LOGGED_IN" };
  const { data, error } = await supabase.rpc(fn, args);
  if (error || !data) return { status: "ERROR" };
  return data as Record<string, unknown>;
}

export async function createRoom(level: number, rounds: number): Promise<RoomResult> {
  const lv = Math.round(Number(level));
  const rd = Number(rounds) === 3 ? 3 : 6;
  if (lv < 1 || lv > 3) return { status: "BAD_INPUT" };
  return (await call("javelin_room_create", { p_level: lv, p_rounds: rd })) as RoomResult;
}

export async function joinRoom(code: string): Promise<RoomResult> {
  const c = cleanCode(code);
  if (c.length !== 4) return { status: "NO_ROOM" };
  return (await call("javelin_room_join", { p_code: c })) as RoomResult;
}

export async function leaveRoom(code: string): Promise<RoomResult> {
  return (await call("javelin_room_leave", { p_code: cleanCode(code) })) as RoomResult;
}

export async function startRoom(code: string): Promise<RoomResult> {
  return (await call("javelin_room_start", { p_code: cleanCode(code) })) as RoomResult;
}

export async function finishRoom(code: string): Promise<RoomResult> {
  return (await call("javelin_room_finish", { p_code: cleanCode(code) })) as RoomResult;
}

export async function getRoomState(code: string): Promise<RoomState> {
  const c = cleanCode(code);
  if (c.length !== 4) return { status: "NO_ROOM" };
  const s = (await call("javelin_room_state", { p_code: c })) as RoomState;
  if (s.players) {
    s.players = s.players.map((p) => ({
      nickname: String(p.nickname),
      is_me: Boolean(p.is_me),
      is_host: Boolean(p.is_host),
      marks: (p.marks ?? []).map(Number),
      best: Number(p.best ?? 0),
    }));
  }
  if (s.turn) s.turn = { round: Number(s.turn.round), nickname: String(s.turn.nickname), is_me: Boolean(s.turn.is_me), seconds_left: Number(s.turn.seconds_left ?? 0) };
  const num = (v: unknown) => (v == null ? null : Number(v));
  s.recent = (s.recent ?? []).map((t) => ({
    nickname: String(t.nickname),
    is_me: Boolean(t.is_me),
    round: Number(t.round),
    mark: Number(t.mark),
    passed: Boolean(t.passed),
    power: num(t.power),
    angle: num(t.angle),
    run: num(t.run),
    release: num(t.release),
    wind: num(t.wind),
    thrown_at: String(t.thrown_at),
  }));
  return s;
}

export async function getRoomTicket(code: string): Promise<RoomResult> {
  const r = (await call("javelin_room_ticket", { p_code: cleanCode(code) })) as RoomResult;
  return { ...r, wind: r.wind == null ? undefined : Number(r.wind) };
}

export async function submitRoomThrow(
  ticket: string,
  input: { power: number; angle: number; run: number; release: number },
): Promise<RoomResult> {
  const nums = [input.power, input.angle, input.run, input.release];
  if (!ticket || nums.some((n) => !Number.isFinite(n))) return { status: "BAD_INPUT" };
  const r = (await call("javelin_room_throw", {
    p_ticket: ticket,
    p_power: input.power,
    p_angle: input.angle,
    p_run: input.run,
    p_release: input.release,
  })) as RoomResult;
  return { ...r, distance: r.distance == null ? undefined : Number(r.distance) };
}
