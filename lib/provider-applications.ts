import type { ProfileDetails } from "./profile-details";
import { categories } from "../data/taxonomy";
import { createAuthServerClient, getSignedInUser } from "./supabase/auth-server";

/*
 * Provider applications (database migration 005).
 * Reading uses the logged-in person's session, so Row Level Security
 * decides what they see: their own applications, or everything for the
 * administrator. All changes go through trusted database functions.
 */

export type ApplicationStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "NEEDS_INFORMATION"
  | "APPROVED"
  | "REJECTED"
  | "WITHDRAWN";

export type ProviderApplication = {
  id: string;
  /** NEW_LISTING = a new profile; LISTING_UPDATE = changes to a published one. */
  application_kind: "NEW_LISTING" | "LISTING_UPDATE";
  target_listing_id: string | null;
  applicant_user_id: string | null;
  status: ApplicationStatus;
  provider_type: "INDIVIDUAL" | "ORGANISATION" | null;
  profile_kind: string | null;
  name: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  sport_or_service: string | null;
  description: string | null;
  province: string | null;
  district: string | null;
  city: string | null;
  address: string | null;
  public_phone: string | null;
  public_email: string | null;
  website_url: string | null;
  whatsapp_number: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  opening_hours: string | null;
  details: ProfileDetails | null;
  source_url: string | null;
  confirms_adult: boolean;
  confirms_authorised: boolean;
  consents_public_display: boolean;
  accepts_terms: boolean;
  message_to_applicant: string | null;
  submitted_at: string | null;
  reviewed_at: string | null;
  created_listing_id: string | null;
  created_at: string;
  updated_at: string;
};

const COLUMNS =
  "id, application_kind, target_listing_id, applicant_user_id, status, provider_type, profile_kind, name, category_id, subcategory_id, sport_or_service, description, province, district, city, address, public_phone, public_email, website_url, source_url, whatsapp_number, facebook_url, instagram_url, opening_hours, details, confirms_adult, confirms_authorised, consents_public_display, accepts_terms, message_to_applicant, submitted_at, reviewed_at, created_listing_id, created_at, updated_at";

export const statusLabels: Record<ApplicationStatus, string> = {
  DRAFT: "Draft (not sent yet)",
  SUBMITTED: "Waiting for review",
  NEEDS_INFORMATION: "More information needed",
  APPROVED: "Approved and published",
  REJECTED: "Not approved",
  WITHDRAWN: "Withdrawn",
};

export const statusColours: Record<ApplicationStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  SUBMITTED: "bg-blue-50 text-blue-800",
  NEEDS_INFORMATION: "bg-amber-50 text-amber-800",
  APPROVED: "bg-emerald-50 text-emerald-800",
  REJECTED: "bg-red-50 text-red-800",
  WITHDRAWN: "bg-slate-100 text-slate-500",
};

export const profileKinds = [
  { value: "PROFESSIONAL", label: "Coach, trainer or other professional" },
  { value: "CLUB", label: "Sports club" },
  { value: "ACADEMY", label: "Academy or school" },
  { value: "FACILITY", label: "Facility or venue (gym, ground, pool, court)" },
  { value: "HEALTH_PERFORMANCE_SERVICE", label: "Health or performance service (physio, nutrition...)" },
  { value: "TRAINING_PROGRAMME", label: "Training programme or class" },
  { value: "ORGANIZATION", label: "Other sports organisation or business" },
] as const;

export function profileKindLabel(value: string | null) {
  return profileKinds.find((kind) => kind.value === value)?.label ?? "Not chosen";
}

export function categoryLabels(categoryId: string | null, subcategoryId: string | null) {
  const category = categories.find((candidate) => candidate.id === categoryId);
  const subcategory = category?.subcategories.find(
    (candidate) => candidate.id === subcategoryId,
  );
  return {
    category: category?.name ?? null,
    subcategory: subcategory?.name ?? null,
  };
}

/** Applications that belong to the logged-in person. */
export async function getMyApplications() {
  const user = await getSignedInUser();
  if (!user) return null;
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase
    .from("provider_applications")
    .select(COLUMNS)
    .eq("applicant_user_id", user.id)
    .order("updated_at", { ascending: false });
  if (error) {
    console.error("Applications: could not read.", error.message);
    return [];
  }
  return (data ?? []) as ProviderApplication[];
}

/** One application, only if it belongs to the logged-in person. */
export async function getMyApplication(id: string) {
  const user = await getSignedInUser();
  if (!user) return null;
  const supabase = await createAuthServerClient();
  const { data } = await supabase
    .from("provider_applications")
    .select(COLUMNS)
    .eq("id", id)
    .eq("applicant_user_id", user.id)
    .maybeSingle();
  return (data as ProviderApplication | null) ?? null;
}

export async function isAdmin() {
  const user = await getSignedInUser();
  if (!user) return false;
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("is_platform_admin");
  return !error && data === true;
}

/** Administrator: applications waiting for review, then recent ones. */
export async function getApplicationsForAdmin() {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase
    .from("provider_applications")
    .select(COLUMNS)
    .neq("status", "DRAFT")
    .order("submitted_at", { ascending: true, nullsFirst: false })
    .limit(200);
  if (error) {
    console.error("Admin: could not read applications.", error.message);
    return [];
  }
  return (data ?? []) as ProviderApplication[];
}

/** Administrator: any application by id (Row Level Security allows it). */
export async function getApplicationForAdmin(id: string) {
  const supabase = await createAuthServerClient();
  const { data } = await supabase
    .from("provider_applications")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  return (data as ProviderApplication | null) ?? null;
}

export async function getApplicantEmail(id: string) {
  const supabase = await createAuthServerClient();
  const { data } = await supabase.rpc("admin_applicant_email", { p_id: id });
  return typeof data === "string" ? data : null;
}

export type SimilarListing = {
  name: string;
  slug: string;
  district: string | null;
  city: string | null;
};

/** Public listings with a similar name (duplicate check). */
export async function getSimilarListings(name: string | null) {
  if (!name || name.trim().length < 3) return [];
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("find_similar_listings", {
    p_name: name,
  });
  if (error) return [];
  return (data ?? []) as SimilarListing[];
}

/** Web address slug of a published listing. */
export async function getListingSlug(listingId: string | null) {
  if (!listingId) return null;
  const supabase = await createAuthServerClient();
  const { data } = await supabase
    .from("directory_listings")
    .select("slug")
    .eq("id", listingId)
    .maybeSingle();
  return (data as { slug: string } | null)?.slug ?? null;
}

export type MyListing = {
  listing_id: string;
  name: string;
  slug: string;
  listing_status: "PUBLIC" | "ARCHIVED" | "REMOVED";
  hidden_by_owner: boolean;
  open_update_id: string | null;
};

/** Published profiles the logged-in person manages (migration 007). */
export async function getMyListings() {
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("my_listings");
  if (error) return [];
  return (data ?? []) as MyListing[];
}

export type ListingSnapshot = {
  listing_id: string;
  slug: string;
  listing_status: string;
  name: string | null;
  profile_kind: string | null;
  sport_or_service: string | null;
  description: string | null;
  province: string | null;
  district: string | null;
  city: string | null;
  address: string | null;
  public_phone: string | null;
  public_email: string | null;
  website_url: string | null;
  whatsapp_number: string | null;
  facebook_url: string | null;
  instagram_url: string | null;
  opening_hours: string | null;
  category_id: string | null;
  subcategory_id: string | null;
  source_url: string | null;
};

/** Current public details of a listing (owner or administrator only). */
export async function getListingSnapshot(listingId: string | null) {
  if (!listingId) return null;
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("listing_snapshot", {
    p_listing_id: listingId,
  });
  if (error || !data) return null;
  return data as ListingSnapshot;
}

/** Turn a database error into a message a person can act on. */
export function friendlyError(message: string) {
  const known: [string, string][] = [
    ["provider_applications_check", "Please fill in every required field (marked *) and tick all four boxes before sending."],
    ["website_url_check", "The website must be a full address starting with https://"],
    ["source_url_check", "The website or social page link must be a full address starting with https://"],
    ["public_email_check", "Please check the email address."],
    ["public_phone_check", "Please check the phone number (digits, spaces, + and - only)."],
    ["provider_applications_whatsapp_check", "Please check the WhatsApp number (digits, spaces, + and - only), for example +94 77 123 4567."],
    ["provider_applications_facebook_check", "The Facebook link must start with https://www.facebook.com/ (copy it from your page)."],
    ["provider_applications_instagram_check", "The Instagram link must start with https://www.instagram.com/ (copy it from your profile)."],
    ["provider_applications_hours_check", "Opening hours must be 3 to 200 characters."],
    ["name_check", "The name must be between 2 and 120 characters."],
    ["description_check", "The description is too long (1,500 characters at most)."],
    ["subcategory_id_category_id_fkey", "Please choose the category again."],
    ["provider_applications_one_open_update", "You already have an open edit request for this profile."],
    ["listing_claims_one_open_per_user", "You already sent a claim for this listing. Please wait for our review."],
    ["claimant_name_check", "Please give your full name (2 to 120 characters)."],
    ["proof_details_check", "Please add the details for checking (5 to 1,000 characters)."],
  ];
  for (const [key, text] of known) {
    if (message.includes(key)) return text;
  }
  if (message.includes("_check")) return "Some details are too long or not in the right format.";
  return message.length < 200 ? message : "Something went wrong. Please try again.";
}

/** Update 26: current profile sections of a listing (owner or administrator only). */
export async function getListingDetailsSnapshot(listingId: string | null) {
  if (!listingId) return null;
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("listing_details_snapshot", {
    p_listing_id: listingId,
  });
  if (error || !data) return null;
  return data as ProfileDetails;
}
