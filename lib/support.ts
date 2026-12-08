import { createAuthServerClient } from "./supabase/auth-server";
import { createPublicServerClient } from "./supabase/server";

/* Update 32: support for young athletes, asked by organisations only. */

export const ageGroupLabels: Record<string, string> = {
  UNDER_12: "Under 12",
  UNDER_14: "Under 14",
  UNDER_16: "Under 16",
  UNDER_18: "Under 18",
  MIXED_AGES: "Mixed ages",
  ADULT: "Adults (18+)",
};

export const athleteGroupLabels: Record<string, string> = {
  GIRLS: "Girls",
  BOYS: "Boys",
  MIXED: "Mixed",
  WOMEN: "Women",
  MEN: "Men",
};

export const needKindLabels: Record<string, string> = {
  EQUIPMENT: "Equipment",
  KIT: "Kit or uniforms",
  TRAVEL: "Travel to a competition",
  COMPETITION_FEES: "Competition or entry fees",
  COACHING: "Coaching or training camp",
  NUTRITION: "Food and nutrition",
  FACILITY: "Ground or facility time",
  OTHER: "Other",
};

type Organiser = { name: string; slug: string } | null;

export type SupportRequest = {
  id: string;
  slug: string;
  listing_id: string;
  title: string;
  sport: string;
  age_group: string;
  athlete_group: string;
  athletes_count: number;
  need_kind: string;
  need_details: string;
  achievements: string | null;
  amount_lkr: number | null;
  district: string;
  closes_on: string;
  status: string;
  completed_note: string | null;
  completed_at: string | null;
  review_message: string | null;
  created_at: string;
  organiser?: Organiser;
};

const COLUMNS =
  "id, slug, listing_id, title, sport, age_group, athlete_group, athletes_count, need_kind, need_details, achievements, amount_lkr, district, closes_on, status, completed_note, completed_at, review_message, created_at, organiser:directory_listings!support_requests_listing_id_fkey(name, slug)";

export function lkr(amount: number | null) {
  return amount == null ? null : `LKR ${amount.toLocaleString("en-US")}`;
}

/** Public: open and recently completed requests. */
export async function getSupportRequests(filters: { district?: string; need?: string; q?: string } = {}) {
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  let query = supabase.from("support_requests").select(COLUMNS).order("created_at", { ascending: false }).limit(200);
  if (filters.district) query = query.eq("district", filters.district);
  if (filters.need) query = query.eq("need_kind", filters.need);
  const { data } = await query;
  let rows = (data ?? []) as unknown as SupportRequest[];
  if (filters.q) {
    const q = filters.q.toLowerCase();
    rows = rows.filter((r) => [r.title, r.sport, r.need_details, r.organiser?.name].join(" ").toLowerCase().includes(q));
  }
  // open requests first, then completed ones
  return rows.sort((a, b) => Number(a.status === "COMPLETED") - Number(b.status === "COMPLETED"));
}

export async function getSupportRequestBySlug(slug: string) {
  const supabase = createPublicServerClient();
  if (!supabase) return null;
  const { data } = await supabase.from("support_requests").select(COLUMNS).eq("slug", slug).maybeSingle();
  return (data ?? null) as unknown as SupportRequest | null;
}

/** Public: requests of one profile. */
export async function getListingSupportRequests(listingId: string | null) {
  if (!listingId) return [];
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("support_requests")
    .select(COLUMNS)
    .eq("listing_id", listingId)
    .order("created_at", { ascending: false })
    .limit(6);
  return (data ?? []) as unknown as SupportRequest[];
}

/** Owner: all requests of a profile, any status, and whether it may ask. */
export async function getManagerSupportRequests(listingId: string) {
  const supabase = await createAuthServerClient();
  const [{ data }, { data: blocker }] = await Promise.all([
    supabase.from("support_requests").select(COLUMNS).eq("listing_id", listingId).order("created_at", { ascending: false }).limit(50),
    supabase.rpc("support_request_blocker", { p_listing_id: listingId }),
  ]);
  return { requests: (data ?? []) as unknown as SupportRequest[], blocker: (blocker as string | null) ?? null };
}

/** Administrator: requests waiting for review. */
export async function getPendingSupportRequests() {
  const supabase = await createAuthServerClient();
  const { data } = await supabase.from("support_requests").select(COLUMNS).eq("status", "PENDING").order("created_at");
  return (data ?? []) as unknown as SupportRequest[];
}
