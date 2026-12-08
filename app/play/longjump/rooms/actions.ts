"use server";

import { createAuthServerClient } from "../../../../lib/supabase/auth-server";
import type { RoomResult, RoomState } from "../../rooms/actions";

/*
 * Update 58: online long jump rooms (friends only, turns, watch each jump).
 * Every check (logged in, nickname, host, whose turn, the jump itself) happens again
 * in the database functions (migration 042), so these actions cannot be used to cheat.
 */

const cleanCode = (code: string) => String(code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);

async function call(fn: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { status: "NOT_LOGGED_IN" };
  const { data, error } = await supabase.rpc(fn, args);
  if (error || !data) return { status: "ERROR" };
  return data as Record<string, unknown>;
}

export async function createJumpRoom(level: number, rounds: number): Promise<RoomResult> {
  if (![1, 2, 3].includes(level) || ![3, 6].includes(rounds)) return { status: "BAD_INPUT" };
  return (await call("longjump_room_create", { p_level: level, p_rounds: rounds })) as RoomResult;
}

export async function joinJumpRoom(code: string): Promise<RoomResult> {
  const c = cleanCode(code);
  if (c.length !== 4) return { status: "NO_ROOM" };
  return (await call("longjump_room_join", { p_code: c })) as RoomResult;
}

export async function leaveJumpRoom(code: string): Promise<RoomResult> {
  return (await call("longjump_room_leave", { p_code: cleanCode(code) })) as RoomResult;
}

export async function startJumpRoom(code: string): Promise<RoomResult> {
  return (await call("longjump_room_start", { p_code: cleanCode(code) })) as RoomResult;
}

export async function finishJumpRoom(code: string): Promise<RoomResult> {
  return (await call("longjump_room_finish", { p_code: cleanCode(code) })) as RoomResult;
}

export async function getJumpRoomState(code: string): Promise<RoomState> {
  const c = cleanCode(code);
  if (c.length !== 4) return { status: "NO_ROOM" };
  const s = (await call("longjump_room_state", { p_code: c })) as RoomState & { recent?: Record<string, unknown>[] };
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
  const raw = (s.recent ?? []) as Record<string, unknown>[];
  return {
    ...s,
    recent: raw.map((t) => ({
      nickname: String(t.nickname),
      is_me: Boolean(t.is_me),
      round: Number(t.round),
      mark: Number(t.mark),
      passed: Boolean(t.passed),
      power: null,
      angle: num(t.angle),
      run: null,
      release: null,
      wind: num(t.wind),
      takeoff: num(t.takeoff),
      thrown_at: String(t.jumped_at),
    })),
  };
}

export async function getJumpRoomTicket(code: string): Promise<RoomResult> {
  const r = (await call("longjump_room_ticket", { p_code: cleanCode(code) })) as RoomResult;
  return { ...r, wind: r.wind == null ? undefined : Number(r.wind) };
}

export async function submitRoomJump(ticket: string, takeoff: number, angle: number): Promise<RoomResult> {
  if (!ticket || !Number.isFinite(takeoff) || !Number.isFinite(angle)) return { status: "BAD_INPUT" };
  const r = (await call("longjump_room_jump", { p_ticket: ticket, p_takeoff: takeoff, p_angle: angle })) as RoomResult;
  return { ...r, distance: r.distance == null ? undefined : Number(r.distance) };
}
