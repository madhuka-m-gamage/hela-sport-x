"use server";

import { redirect } from "next/navigation";
import { createAuthServerClient } from "../../lib/supabase/auth-server";

/*
 * Update 41: online javelin leaderboard. Update 42: daily challenge.
 * All checks (adult, nickname, level, distance, speed) are done again in
 * the database functions, so these actions cannot be used to cheat them.
 * Update 45: fair play. The game asks for a throw ticket (the server picks
 * the wind) and then sends HOW it threw. The database works out the distance.
 * The old submitJavelinThrow / submitJavelinDaily are no longer used.
 */

export type SubmitResult = {
  status: string;
  best?: number;
  improved?: boolean;
  rank?: number | null;
  total?: number;
  week_best?: number;
  throws_left?: number;
  distance?: number; // Update 45: the official distance worked out by the server
};

export type TicketResult = { status: string; ticket?: string; wind?: number; level?: number; kind?: "free" | "daily" };

/** Update 45: get (or keep) the ticket for the next ranked throw. */
export async function getJavelinTicket(kind: "free" | "daily", level: number): Promise<TicketResult> {
  if (kind !== "free" && kind !== "daily") return { status: "BAD_KIND" };
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { status: "NOT_LOGGED_IN" };
  const { data, error } = await supabase.rpc("javelin_ticket", { p_kind: kind, p_level: Math.round(level) });
  if (error || !data) return { status: "ERROR" };
  const t = data as TicketResult;
  return { ...t, wind: t.wind == null ? undefined : Number(t.wind) };
}

/** Update 45: send how the throw was made. The server works out the distance. */
export async function submitJavelinVerified(
  ticket: string,
  input: { power: number; angle: number; run: number; release: number },
): Promise<SubmitResult> {
  const nums = [input.power, input.angle, input.run, input.release];
  if (!ticket || nums.some((n) => !Number.isFinite(n))) return { status: "BAD_INPUT" };
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { status: "NOT_LOGGED_IN" };
  const { data, error } = await supabase.rpc("javelin_submit_throw", {
    p_ticket: ticket,
    p_power: input.power,
    p_angle: input.angle,
    p_run: input.run,
    p_release: input.release,
  });
  if (error || !data) return { status: "ERROR" };
  const r = data as SubmitResult;
  return { ...r, distance: r.distance == null ? undefined : Number(r.distance) };
}

export async function setJavelinPlayer(formData: FormData) {
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login?next=/play");
  const nickname = String(formData.get("nickname") ?? "").slice(0, 32);
  const district = String(formData.get("district") ?? "").slice(0, 40);
  const adult = formData.get("adult") === "yes";
  const { data, error } = await supabase.rpc("javelin_set_player", {
    p_nickname: nickname,
    p_district: district || null,
    p_adult: adult,
  });
  const status = error ? "ERROR" : String(data ?? "ERROR");
  redirect(`/play?player=${encodeURIComponent(status)}#ranking`);
}

export async function submitJavelinThrow(level: number, distance: number): Promise<SubmitResult> {
  if (!Number.isFinite(level) || !Number.isFinite(distance)) return { status: "BAD_DISTANCE" };
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { status: "NOT_LOGGED_IN" };
  const { data, error } = await supabase.rpc("javelin_submit", {
    p_level: Math.round(level),
    p_distance: Math.round(distance * 100) / 100,
  });
  if (error || !data) return { status: "ERROR" };
  return data as SubmitResult;
}

/** Update 42: daily challenge throw (5 a day, level and day set by the database). */
export async function submitJavelinDaily(distance: number): Promise<SubmitResult> {
  if (!Number.isFinite(distance)) return { status: "BAD_DISTANCE" };
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { status: "NOT_LOGGED_IN" };
  const { data, error } = await supabase.rpc("javelin_submit_daily", {
    p_distance: Math.round(distance * 100) / 100,
  });
  if (error || !data) return { status: "ERROR" };
  return data as SubmitResult;
}

export async function hideJavelinPlayer(formData: FormData) {
  const supabase = await createAuthServerClient();
  const nickname = String(formData.get("nickname") ?? "").slice(0, 32);
  const hidden = formData.get("hidden") !== "no";
  const { data } = await supabase.rpc("javelin_admin_hide", { p_nickname: nickname, p_hidden: hidden });
  redirect(`/admin?javelin=${encodeURIComponent(String(data ?? "ERROR"))}#javelin`);
}
