import { createAuthServerClient } from "./supabase/auth-server";

/* Update 26b: lists for the administrator (the database checks the role). */

export type AdminReport = {
  id: string;
  post: { id: string; body: string; status: string } | null;
  support_request: { id: string; title: string; slug: string; status: string } | null;
  reason: string;
  message: string | null;
  status: string;
  created_at: string;
  listing: { name: string; slug: string } | null;
};

export const reportReasonLabels: Record<string, string> = {
  SAFETY_CONCERN: "Safety concern",
  WRONG_INFORMATION: "Wrong information",
  CLOSED: "Closed",
  DUPLICATE: "Duplicate",
  INAPPROPRIATE: "Bad words, pictures or spam",
  OTHER: "Something else",
};

export async function getOpenReports() {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase
    .from("listing_reports")
    .select("id, reason, message, status, created_at, listing:directory_listings(name, slug), post:listing_posts(id, body, status), support_request:support_requests!listing_reports_support_request_id_fkey(id, title, slug, status)")
    .eq("status", "OPEN")
    .order("created_at", { ascending: true });
  if (error || !data) return [];
  const rows = data as unknown as AdminReport[];
  // Safety concerns first
  return rows.sort((a, b) => Number(b.reason === "SAFETY_CONCERN") - Number(a.reason === "SAFETY_CONCERN"));
}

export type PhoneRequest = { user_id: string; email: string; phone: string; code: string; status: string; created_at: string };

export async function getPhoneRequests() {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("admin_phone_requests");
  if (error || !data) return [];
  return data as PhoneRequest[];
}

export type LiveChange = {
  id: string;
  created_at: string;
  undone_at: string | null;
  old_details: Record<string, unknown>;
  new_details: Record<string, unknown>;
  listing: { name: string; slug: string } | null;
};

export async function getRecentLiveChanges() {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase
    .from("listing_live_changes")
    .select("id, created_at, undone_at, old_details, new_details, listing:directory_listings(name, slug)")
    .order("created_at", { ascending: false })
    .limit(30);
  if (error || !data) return [];
  return data as unknown as LiveChange[];
}

export async function getBlockedWords() {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.from("blocked_words").select("word").order("word");
  if (error || !data) return [];
  return (data as { word: string }[]).map((row) => row.word);
}

export type AdminAd = {
  id: string;
  advertiser_name: string;
  title: string;
  body: string | null;
  link_url: string | null;
  placement: string;
  starts_on: string | null;
  ends_on: string | null;
  status: string;
};

export async function getAdsForAdmin() {
  const supabase = await createAuthServerClient();
  const [{ data: ads }, { data: setting }] = await Promise.all([
    supabase.from("ads").select("id, advertiser_name, title, body, link_url, placement, starts_on, ends_on, status").order("created_at", { ascending: false }),
    supabase.from("site_settings").select("enabled").eq("key", "ADS").maybeSingle(),
  ]);
  return {
    ads: (ads ?? []) as AdminAd[],
    enabled: Boolean((setting as { enabled?: boolean } | null)?.enabled),
  };
}
