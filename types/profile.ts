export type ProfileCategory =
  | "Sports organization"
  | "Sports facility"
  // Labels for profiles created by providers (migration 005):
  | "Sports club"
  | "Coach or professional"
  | "Sports service";

export type DirectoryRecordType =
  | "organization"
  | "club"
  | "facility"
  | "professional"
  | "service";

export type ListingStatus = "PUBLIC" | "ARCHIVED" | "REMOVED";
export type OwnershipStatus = "UNCLAIMED" | "CLAIMED";
export type VerificationStatus = "NOT_CHECKED" | "PENDING" | "VERIFIED" | "REJECTED";
export type EvidenceStatus =
  | "INSTITUTIONAL_SOURCE"
  | "SELF_REPORTED"
  | "INDEPENDENTLY_CORROBORATED"
  | "UNVERIFIED";

export type SourceType =
  | "DOSD_FEDERATION_DIRECTORY"
  | "DOSD_SPORTS_COMPLEX_LIST"
  | "SNSCA_VENUES_PAGE"
  // Added in database migration 003:
  | "MINISTRY_SPORT_PAGE"
  | "INTERNATIONAL_FEDERATION_DIRECTORY"
  | "ORGANISATION_OWN_DOCUMENT"
  | "GOVERNMENT_GAZETTE"
  | "NEWS_REPORT"
  // Added in database migration 005 (profiles made by providers):
  | "PROVIDER_OWN_PAGE"
  // Added in database migration 035 (OpenStreetMap map data):
  | "OPEN_MAP_DATA";

export type Profile = {
  id: string;
  slug: string;
  name: string;
  alternative_name: string | null;
  name_si: string | null;
  name_ta: string | null;
  category: ProfileCategory;
  record_type: DirectoryRecordType;
  subcategory: string | null;
  sport_or_service: string | null;
  description: string | null;
  country: string | null;
  province: string | null;
  district: string | null;
  city: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  official_website: string | null;
  public_email: string | null;
  public_phone: string | null;
  source_urls: string[];
  source_type: SourceType;
  source_checked_at: string | null;
  evidence_status: EvidenceStatus;
  data_confidence: string | null;
  /** From the database. Built-in records leave this empty. */
  research_status?: "RESEARCH_CANDIDATE" | "RESEARCHED";
  listing_status: ListingStatus;
  ownership_status: OwnershipStatus;
  verification_status: VerificationStatus;
  duplicate_review_status: "NOT_REVIEWED" | "POSSIBLE_DUPLICATE";
  /** Update 26: profile sections (who it is for, facilities, qualifications...). */
  details?: import("../lib/profile-details").ProfileDetails;
  /** Update 26c: which public contacts exist (for the directory cards). */
  contact_flags?: { phone: boolean; whatsapp: boolean; website: boolean; email: boolean; social: boolean };
  /** Update 26c: approved logo or profile picture, if any. */
  logo_url?: string | null;
  // Update 60: public review average and count (only when the listing has reviews)
  rating?: { avg: number; count: number } | null;
  /** Update 37: the owner's first approved gallery photo, if any. */
  cover_url?: string | null;
  created_at: string | null;
  updated_at: string | null;
  review_notes: string | null;
};
