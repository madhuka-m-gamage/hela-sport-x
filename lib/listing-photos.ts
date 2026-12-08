import { createAuthServerClient } from "./supabase/auth-server";
import { createPublicServerClient } from "./supabase/server";

/*
 * Photos on listings (migration 022).
 * Owners add photos; an administrator approves them before the public
 * sees them. Files live in the Supabase storage folder "listing-photos".
 */

export const PHOTO_BUCKET = "listing-photos";
export const MAX_PHOTOS_PER_LISTING = 10;

export type PhotoStatus = "PENDING" | "APPROVED" | "REJECTED" | "REMOVED";

export type ListingPhoto = {
  id: string;
  listing_id: string;
  storage_path: string;
  caption: string | null;
  width: number | null;
  height: number | null;
  status: PhotoStatus;
  /** Update 26: "LOGO" = the profile picture / logo. */
  purpose: "GALLERY" | "LOGO";
  review_message: string | null;
  created_at: string;
  listing: { name: string; slug: string } | null;
};

const COLUMNS =
  "id, listing_id, storage_path, caption, width, height, status, purpose, review_message, created_at, listing:directory_listings(name, slug)";

export const photoStatusLabels: Record<PhotoStatus, string> = {
  PENDING: "Waiting for review",
  APPROVED: "Shown on your profile",
  REJECTED: "Not approved",
  REMOVED: "Removed",
};

export const photoStatusColours: Record<PhotoStatus, string> = {
  PENDING: "bg-amber-50 text-amber-800",
  APPROVED: "bg-emerald-50 text-emerald-800",
  REJECTED: "bg-red-50 text-red-800",
  REMOVED: "bg-slate-100 text-slate-600",
};

/** Public web address of a photo file. */
export function photoUrl(path: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const safePath = path.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/${PHOTO_BUCKET}/${safePath}`;
}

function normalise(row: Record<string, unknown>): ListingPhoto {
  const listing = row.listing as ListingPhoto["listing"] | ListingPhoto["listing"][] | null;
  return {
    ...(row as unknown as ListingPhoto),
    listing: Array.isArray(listing) ? listing[0] ?? null : listing,
  };
}

/** Approved photos of a public listing. Never throws: no photos on error. */
export async function getPublicPhotos(listingId: string | null): Promise<ListingPhoto[]> {
  if (!listingId) return [];
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  try {
    const { data, error } = await supabase
      .from("listing_photos")
      .select(COLUMNS)
      .eq("listing_id", listingId)
      .eq("status", "APPROVED")
      .eq("purpose", "GALLERY")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) return [];
    return (data ?? []).map((row) => normalise(row as Record<string, unknown>));
  } catch {
    return [];
  }
}

/** Photos of a listing the signed-in person manages (all statuses but removed). */
export async function getMyListingPhotos(listingId: string): Promise<ListingPhoto[]> {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase
    .from("listing_photos")
    .select(COLUMNS)
    .eq("listing_id", listingId)
    .neq("status", "REMOVED")
    .order("created_at", { ascending: false });
  if (error) return [];
  return (data ?? []).map((row) => normalise(row as Record<string, unknown>));
}

/** Photos waiting for an administrator. Empty for everyone else. */
export async function getPendingPhotosForAdmin(): Promise<ListingPhoto[]> {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase
    .from("listing_photos")
    .select(COLUMNS)
    .eq("status", "PENDING")
    .order("created_at", { ascending: true })
    .limit(60);
  if (error) return [];
  return (data ?? []).map((row) => normalise(row as Record<string, unknown>));
}

/** Update 26: web address of the approved logo of a listing, or null. */
export async function getPublicLogo(listingId: string | null): Promise<string | null> {
  if (!listingId) return null;
  const supabase = createPublicServerClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from("listing_photos")
      .select("storage_path")
      .eq("listing_id", listingId)
      .eq("status", "APPROVED")
      .eq("purpose", "LOGO")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) return null;
    return photoUrl((data as { storage_path: string }).storage_path);
  } catch {
    return null;
  }
}
