import { createAuthServerClient, getSignedInUser } from "./supabase/auth-server";

/* Update 60: reviews, ratings and owner statistics (database functions in migration 043). */

export type PublicReview = {
  id: string;
  rating: number;
  body: string | null;
  shown_name: string;
  created_at: string;
  updated_at: string;
  owner_reply: string | null;
  owner_reply_at: string | null;
  mine: boolean;
};

export type MyReview = { id: string; rating: number; body: string | null; shown_name: string; status: "PUBLIC" | "HIDDEN" };

export const REPORT_REASONS: Record<string, string> = {
  FAKE: "Looks fake or paid",
  ABUSIVE: "Rude or abusive",
  PERSONAL_DETAILS: "Shows personal details",
  NOT_RELEVANT: "Not about this place or service",
  OTHER: "Something else",
};

export async function getListingReviews(listingId: string) {
  const supabase = await createAuthServerClient();
  const user = await getSignedInUser();
  const [list, mine, manage] = await Promise.all([
    supabase.rpc("listing_reviews_public", { p_listing_id: listingId, p_limit: 50 }),
    user ? supabase.rpc("review_mine", { p_listing_id: listingId }) : Promise.resolve({ data: [], error: null }),
    user ? supabase.rpc("can_manage_listing", { p_listing_id: listingId }) : Promise.resolve({ data: false, error: null }),
  ]);
  const reviews = (list.error ? [] : (list.data ?? [])) as PublicReview[];
  const myRows = (mine.error ? [] : (mine.data ?? [])) as MyReview[];
  return {
    available: !list.error,
    reviews,
    mine: myRows[0] ?? null,
    loggedIn: Boolean(user),
    canManage: manage.data === true,
  };
}

export function summarise(reviews: { rating: number }[]) {
  if (reviews.length === 0) return null;
  const sum = reviews.reduce((total, r) => total + r.rating, 0);
  return { avg: Math.round((sum / reviews.length) * 10) / 10, count: reviews.length };
}

export const STAT_KINDS = ["VIEW", "WHATSAPP", "CALL", "DIRECTIONS", "WEBSITE", "SHARE"] as const;
export type StatKind = (typeof STAT_KINDS)[number];
export const STAT_LABELS: Record<StatKind, string> = {
  VIEW: "Profile views",
  WHATSAPP: "WhatsApp taps",
  CALL: "Call taps",
  DIRECTIONS: "Directions taps",
  WEBSITE: "Website and social taps",
  SHARE: "Share taps",
};

export type WeekRow = { week_start: string; kind: StatKind; hits: number };

export async function getWeeklyStats(listingId: string, weeks = 8) {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("listing_stats_weekly", { p_listing_id: listingId, p_weeks: weeks });
  return { rows: (error ? [] : (data ?? [])) as WeekRow[], error: error?.message ?? null };
}

export async function getFollowerCount(listingId: string) {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("listing_follower_count", { p_listing_id: listingId });
  return error ? null : (data as number);
}

export type AdminReview = {
  id: string;
  listing_id: string;
  listing_name: string;
  listing_slug: string;
  rating: number;
  body: string | null;
  shown_name: string;
  status: "PUBLIC" | "HIDDEN";
  owner_reply: string | null;
  created_at: string;
  open_reports: number;
  report_reasons: string | null;
};

export async function getAdminReviews() {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("admin_reviews", { p_limit: 200 });
  return { reviews: (error ? [] : (data ?? [])) as AdminReview[], error: error?.message ?? null };
}
