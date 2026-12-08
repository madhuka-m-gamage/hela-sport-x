import { createAuthServerClient, getSignedInUser } from "./supabase/auth-server";

/*
 * Update 61: site team roles.
 *  ADMIN        everything (you)
 *  MODERATOR    reviews, reports, photos, posts, events and jobs, support requests, blocked words, game nicknames
 *  DATA_EDITOR  reports about listings, owners' quick edits (undo)
 * Team roles work only with 2-step login. The database checks every action again.
 */

export type TeamRole = "ADMIN" | "MODERATOR" | "DATA_EDITOR";

export const ROLE_LABELS: Record<TeamRole, string> = {
  ADMIN: "Admin",
  MODERATOR: "Moderator",
  DATA_EDITOR: "Data editor",
};

export type MyTeam = {
  admin: boolean;
  moderator: boolean;
  editor: boolean;
  any: boolean;
  /** has a team role, but it is not active (2-step login missing or not used) */
  waitingForTwoStep: boolean;
  roles: TeamRole[];
};

const NONE: MyTeam = { admin: false, moderator: false, editor: false, any: false, waitingForTwoStep: false, roles: [] };

export async function getMyTeam(): Promise<MyTeam> {
  const user = await getSignedInUser();
  if (!user) return NONE;
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("my_team_roles");
  if (error || !data) return NONE;
  const rows = data as { role: TeamRole; active: boolean; two_step_on: boolean }[];
  const active = (role: TeamRole) => rows.some((r) => r.role === role && r.active);
  const admin = active("ADMIN");
  const moderator = admin || active("MODERATOR");
  const editor = admin || active("DATA_EDITOR");
  return {
    admin,
    moderator,
    editor,
    any: admin || moderator || editor,
    waitingForTwoStep: rows.length > 0 && !rows.some((r) => r.active),
    roles: rows.map((r) => r.role),
  };
}

export type TeamMember = {
  user_id: string;
  email: string;
  role: TeamRole;
  granted_at: string;
  two_step_on: boolean;
  last_sign_in_at: string | null;
};

export async function getTeamForAdmin() {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("admin_team_list");
  return { team: (error ? [] : (data ?? [])) as TeamMember[], error: error?.message ?? null };
}

export type ActivityRow = { created_at: string; actor_email: string; action: string; target_table: string; target_id: string | null };

export async function getActivityForAdmin() {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("admin_activity", { p_limit: 100 });
  return (error ? [] : (data ?? [])) as ActivityRow[];
}

export async function getCleanupPreview() {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("admin_cleanup_preview");
  return (error ? [] : (data ?? [])) as { item: string; records: number }[];
}

/* Short, readable names for the activity log. */
export function actionLabel(action: string) {
  return action
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/^./, (c) => c.toUpperCase());
}
