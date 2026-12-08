import { createAuthServerClient, getSignedInUser } from "./supabase/auth-server";

/*
 * Claiming an existing listing ("This is my business"), migration 008.
 * All changes go through database functions that check who is calling.
 */

export type ClaimStatus = "SUBMITTED" | "APPROVED" | "REJECTED" | "WITHDRAWN";

export type ListingClaim = {
  id: string;
  listing_id: string;
  status: ClaimStatus;
  claimant_name: string;
  claimant_role: string;
  proof_method: string;
  proof_details: string;
  message_to_claimant: string | null;
  reviewed_at: string | null;
  created_at: string;
  listing: { name: string; slug: string } | null;
};

const COLUMNS =
  "id, listing_id, status, claimant_name, claimant_role, proof_method, proof_details, message_to_claimant, reviewed_at, created_at, listing:directory_listings(name, slug)";

export const claimRoles = [
  { value: "OWNER", label: "Owner" },
  { value: "MANAGER", label: "Manager" },
  { value: "COMMITTEE_MEMBER", label: "Committee member or office bearer" },
  { value: "STAFF", label: "Staff member asked to manage the profile" },
] as const;

export const proofMethods = [
  {
    value: "EMAIL_FROM_OFFICIAL_ADDRESS",
    label: "I will email HELASPORTX from the official email address",
    help: "The email address shown on your own website, Facebook page or letterhead.",
  },
  {
    value: "MESSAGE_FROM_OFFICIAL_PAGE",
    label: "HELASPORTX can message our official Facebook or Instagram page",
    help: "We send a short message to the page, and someone who runs the page replies to confirm.",
  },
  {
    value: "OTHER",
    label: "Another way",
    help: "Explain below how we can check, for example a phone number printed on your official page.",
  },
] as const;

export function claimRoleLabel(value: string) {
  return claimRoles.find((r) => r.value === value)?.label ?? value;
}

export function proofMethodLabel(value: string) {
  return proofMethods.find((m) => m.value === value)?.label ?? value;
}

export const claimStatusLabels: Record<ClaimStatus, string> = {
  SUBMITTED: "Waiting for review",
  APPROVED: "Approved: you manage this listing",
  REJECTED: "Not approved",
  WITHDRAWN: "Withdrawn",
};

export const claimStatusColours: Record<ClaimStatus, string> = {
  SUBMITTED: "bg-amber-50 text-amber-800",
  APPROVED: "bg-emerald-50 text-emerald-800",
  REJECTED: "bg-red-50 text-red-800",
  WITHDRAWN: "bg-slate-100 text-slate-600",
};

function normalise(row: Record<string, unknown>): ListingClaim {
  const listing = row.listing as ListingClaim["listing"] | ListingClaim["listing"][] | null;
  return {
    ...(row as unknown as ListingClaim),
    listing: Array.isArray(listing) ? listing[0] ?? null : listing,
  };
}

export type ClaimableListing = {
  id: string;
  name: string;
  slug: string;
  ownership_status: "UNCLAIMED" | "CLAIMED";
};

/** A public listing by its web address, with its claim status. */
export async function getClaimableListing(slug: string) {
  const supabase = await createAuthServerClient();
  const { data } = await supabase
    .from("directory_listings")
    .select("id, name, slug, ownership_status")
    .eq("slug", slug)
    .eq("listing_status", "PUBLIC")
    .maybeSingle();
  return (data as ClaimableListing | null) ?? null;
}

/** Claims sent by the logged-in person. */
export async function getMyClaims(): Promise<ListingClaim[]> {
  const user = await getSignedInUser();
  if (!user) return [];
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase
    .from("listing_claims")
    .select(COLUMNS)
    .eq("claimant_user_id", user.id)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("Claims: could not read.", error.message);
    return [];
  }
  return (data ?? []).map((row) => normalise(row as Record<string, unknown>));
}

/** Administrator: all claims (Row Level Security limits this to admins). */
export async function getClaimsForAdmin(): Promise<ListingClaim[]> {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase
    .from("listing_claims")
    .select(COLUMNS)
    .order("created_at", { ascending: true })
    .limit(300);
  if (error) {
    console.error("Admin: could not read claims.", error.message);
    return [];
  }
  return (data ?? []).map((row) => normalise(row as Record<string, unknown>));
}

export async function getClaimForAdmin(id: string): Promise<ListingClaim | null> {
  const supabase = await createAuthServerClient();
  const { data } = await supabase
    .from("listing_claims")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  return data ? normalise(data as Record<string, unknown>) : null;
}

export async function getClaimantEmail(id: string) {
  const supabase = await createAuthServerClient();
  const { data } = await supabase.rpc("admin_claimant_email", { p_id: id });
  return typeof data === "string" ? data : null;
}

export type ListingSourceLink = { label: string | null; url: string };

/** Public source links of a listing, so the admin can contact the business. */
export async function getListingSourceLinks(listingId: string) {
  const supabase = await createAuthServerClient();
  const { data } = await supabase
    .from("evidence_records")
    .select("superseded_at, source:evidence_sources!evidence_records_source_id_fkey(label, url)")
    .eq("listing_id", listingId)
    .eq("claim_type", "SOURCE_LISTED_RECORD")
    .is("superseded_at", null);
  const links: ListingSourceLink[] = [];
  for (const row of (data ?? []) as { source: ListingSourceLink | ListingSourceLink[] | null }[]) {
    const source = Array.isArray(row.source) ? row.source[0] : row.source;
    if (source?.url) links.push(source);
  }
  return links;
}
