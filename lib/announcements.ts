import { createAuthServerClient } from "./supabase/auth-server";

/* Update 24: notifications sent by the administrator. */

export type Announcement = {
  id: string;
  title: string;
  body: string;
  url: string;
  created_at: string;
  sent_to: number;
  delivered: number;
  finished_at: string | null;
};

/** Last 10 announcements and the number of devices signed up (admin only). */
export async function getAnnouncementsForAdmin() {
  const supabase = await createAuthServerClient();
  const [list, count] = await Promise.all([
    supabase
      .from("announcements")
      .select("id, title, body, url, created_at, sent_to, delivered, finished_at")
      .order("created_at", { ascending: false })
      .limit(10),
    supabase.rpc("count_push_subscriptions"),
  ]);
  return {
    announcements: (list.data ?? []) as Announcement[],
    devices: typeof count.data === "number" ? count.data : 0,
    ready: Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY),
  };
}
