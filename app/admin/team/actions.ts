"use server";

import { redirect } from "next/navigation";
import { friendlyError } from "../../../lib/provider-applications";
import { createAuthServerClient } from "../../../lib/supabase/auth-server";

/* Update 61: add or remove team members, and delete old records. The database checks the admin role. */

function back(kind: "done" | "error", message: string) {
  return `/admin/team?${kind}=${encodeURIComponent(message)}`;
}

export async function addTeamMember(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().slice(0, 200);
  const role = String(formData.get("role") ?? "");
  if (!email.includes("@") || !["MODERATOR", "DATA_EDITOR"].includes(role)) redirect(back("error", "Please write an email and choose a role."));
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("admin_team_add", { p_email: email, p_role: role });
  redirect(error ? back("error", friendlyError(error.message)) : back("done", `Added. Ask them to turn on 2-step login (My account > Security), then log out and in again.`));
}

export async function removeTeamMember(formData: FormData) {
  const userId = String(formData.get("user_id") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(userId)) redirect("/admin/team");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("admin_team_remove", { p_user_id: userId, p_role: role });
  redirect(error ? back("error", friendlyError(error.message)) : back("done", "Removed. Their access stopped now."));
}

export async function runCleanup(formData: FormData) {
  if (formData.get("confirm") !== "yes") redirect(back("error", "Please tick the box to confirm."));
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("admin_cleanup_run");
  redirect(error ? back("error", friendlyError(error.message)) : back("done", `Deleted ${Number(data ?? 0)} old records.`));
}
