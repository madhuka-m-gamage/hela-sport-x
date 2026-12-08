"use server";

import { createAuthServerClient } from "../../lib/supabase/auth-server";

/*
 * Update 57: online rankings for the Arena mini games and coins saved to the account.
 * Every check (logged in, nickname, game, level, possible score, speed, coin limits)
 * is done again inside the database functions, so these actions cannot be used to cheat.
 * If the Update 57 database step has not been run yet, everything returns "ERROR"
 * and the games keep working on the phone only.
 */

export type ArenaRow = { rank: number; nickname: string; district: string | null; best: number; is_me: boolean; total: number };
export type ArenaMe = { status: "OK" | "NOT_LOGGED_IN" | "NO_PLAYER" | "ERROR"; nickname?: string; ranks: { level: number; best: number; rank: number; total: number }[] };

const GAME_RE = /^[a-z0-9-]{2,20}$/;

export async function submitArenaScore(game: string, level: number, score: number): Promise<string> {
  if (!GAME_RE.test(game) || !Number.isFinite(level) || !Number.isFinite(score)) return "BAD_INPUT";
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return "NOT_LOGGED_IN";
  const { data, error } = await supabase.rpc("arena_submit", { p_game: game, p_level: Math.round(level), p_score: Math.round(score * 1000) / 1000 });
  if (error) return "ERROR";
  return String(data ?? "ERROR");
}

export async function getArenaRanking(game: string, level: number, limit = 10): Promise<{ status: string; rows: ArenaRow[] }> {
  if (!GAME_RE.test(game) || !Number.isFinite(level)) return { status: "BAD_INPUT", rows: [] };
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("arena_ranking", { p_game: game, p_level: Math.round(level), p_limit: Math.min(50, Math.max(1, limit)), p_offset: 0, p_search: null });
  if (error || !Array.isArray(data)) return { status: "ERROR", rows: [] };
  return {
    status: "OK",
    rows: (data as ArenaRow[]).map((r) => ({ ...r, rank: Number(r.rank), best: Number(r.best), total: Number(r.total) })),
  };
}

export async function getArenaMe(game: string): Promise<ArenaMe> {
  if (!GAME_RE.test(game)) return { status: "ERROR", ranks: [] };
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { status: "NOT_LOGGED_IN", ranks: [] };
  const { data: st, error: e1 } = await supabase.rpc("javelin_my_status");
  if (e1) return { status: "ERROR", ranks: [] };
  const nickname = Array.isArray(st) && st[0]?.nickname ? String(st[0].nickname) : undefined;
  if (!nickname) return { status: "NO_PLAYER", ranks: [] };
  const { data, error } = await supabase.rpc("arena_my_ranks", { p_game: game });
  if (error || !Array.isArray(data)) return { status: "ERROR", nickname, ranks: [] };
  return {
    status: "OK",
    nickname,
    ranks: (data as { level: number; best: number; rank: number; total: number }[]).map((r) => ({ level: Number(r.level), best: Number(r.best), rank: Number(r.rank), total: Number(r.total) })),
  };
}

export type WalletState = { status: string; coins?: number; data?: Record<string, unknown> | null; userId?: string };

export async function getArenaWallet(): Promise<WalletState> {
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { status: "NOT_LOGGED_IN" };
  const { data, error } = await supabase.rpc("arena_wallet_get");
  if (error) return { status: "ERROR" };
  const row = Array.isArray(data) ? data[0] : null;
  if (!row) return { status: "EMPTY", userId: auth.user.id };
  return { status: "OK", coins: Number(row.coins), data: (row.data as Record<string, unknown>) ?? null, userId: auth.user.id };
}

export async function saveArenaWallet(coins: number, data: Record<string, unknown>): Promise<WalletState> {
  if (!Number.isFinite(coins)) return { status: "BAD_INPUT" };
  const json = JSON.stringify(data ?? {});
  if (json.length > 20000) return { status: "BAD_DATA" };
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { status: "NOT_LOGGED_IN" };
  const { data: res, error } = await supabase.rpc("arena_wallet_save", { p_coins: Math.max(0, Math.round(coins)), p_data: JSON.parse(json) });
  if (error) return { status: "ERROR" };
  const row = Array.isArray(res) ? res[0] : null;
  return { status: String(row?.status ?? "ERROR"), coins: row ? Number(row.coins) : undefined, userId: auth.user.id };
}
