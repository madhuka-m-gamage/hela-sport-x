import type { ProfileDetails } from "./profile-details";
import { cache } from "react";
import { createPublicServerClient } from "./supabase/server";
import { seedProfiles } from "../data/seed-profiles";
import { getEvidenceForEntity } from "../data/evidence-sources";
import { entityCategoryLinks } from "../data/entity-relationships";
import {
  builtInDirectoryLinks,
  type DirectoryLinks,
} from "../data/directory-discovery";
import type { EntityCategoryLink } from "../types/relationships";
import type { ResearchStatus } from "../types/directory-entity";
import type {
  DirectoryRecordType,
  EvidenceStatus,
  ListingStatus,
  OwnershipStatus,
  Profile,
  ProfileCategory,
  SourceType,
  VerificationStatus,
} from "../types/profile";

/*
 * Milestone 4: the directory reads its listings from Supabase.
 *
 * Safety rules:
 * - If Supabase cannot be reached, or returns nothing, the site falls back
 *   to the built-in TypeScript records, so the website keeps working.
 * - Listings keep their legacy SH### id as Profile.id. New listings added
 *   in Supabase (no SH### id) use their slug as Profile.id (update 4).
 * - Every public listing must have at least one source (no invented data):
 *   a listing without a SOURCE_LISTED_RECORD source is not shown.
 * - Internal review notes are never read here (the public key cannot
 *   read them anyway).
 */

export type DirectoryDataSource = "database" | "fallback";

type SourceRow = { url: string; source_type: string; label?: string } | null;

type ListingRow = {
  id?: string;
  rating?: { avg: number; count: number } | null;
  listing_contact_points?: { contact_type: string }[] | null;
  listing_photos?: { storage_path: string; purpose: string | null }[] | null;
  legacy_id: string | null;
  slug: string;
  name: string;
  alternative_name: string | null;
  name_si: string | null;
  name_ta: string | null;
  record_type: string;
  legacy_category_label: string | null;
  legacy_subcategory_label: string | null;
  sport_or_service: string | null;
  description: string | null;
  country: string | null;
  province: string | null;
  district: string | null;
  city: string | null;
  address: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  official_website: string | null;
  public_email: string | null;
  public_phone: string | null;
  source_checked_at: string | null;
  data_confidence: string | null;
  research_status: string;
  listing_status: string;
  ownership_status: string;
  verification_status: string;
  evidence_status: string;
  duplicate_review_status: string;
  created_at: string | null;
  updated_at: string | null;
  // superseded_at (migration 007): an older source replaced by a newer one.
  evidence_records: {
    claim_type: string;
    superseded_at?: string | null;
    evidence_sources: SourceRow;
  }[];
  listing_category_links: {
    category_id: string;
    subcategory_id: string | null;
    relationship: EntityCategoryLink["relationship"];
  }[];
};

// The "!constraint_name" hints tell Supabase exactly which link to follow,
// because evidence_records is connected to listings in more than one way.
const LISTING_COLUMNS = `
  id, legacy_id, slug, name, alternative_name, name_si, name_ta, record_type,
  legacy_category_label, legacy_subcategory_label, sport_or_service,
  description, country, province, district, city, address, latitude,
  longitude, official_website, public_email, public_phone, source_checked_at,
  data_confidence, research_status, listing_status, ownership_status, verification_status,
  evidence_status, duplicate_review_status, created_at, updated_at, details,
  evidence_records!evidence_records_listing_id_fkey ( claim_type, superseded_at, evidence_sources!evidence_records_source_id_fkey ( url, source_type ) ),
  listing_category_links!listing_category_links_listing_id_fkey ( category_id, subcategory_id, relationship )
`;

function toNumber(value: number | string | null) {
  if (value === null) return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

// Older records carry a category label from the TypeScript data. New
// records get one from their record type.
function categoryLabel(row: ListingRow): ProfileCategory {
  if (
    row.legacy_category_label === "Sports organization" ||
    row.legacy_category_label === "Sports facility"
  ) {
    return row.legacy_category_label;
  }
  switch (row.record_type) {
    case "facility":
      return "Sports facility";
    case "club":
      return "Sports club";
    case "professional":
      return "Coach or professional";
    case "service":
      return "Sports service";
    default:
      return "Sports organization";
  }
}

/*
 * Update 26c: which public contacts and which logo each listing has.
 * Read separately, so a problem here never breaks the directory.
 */
async function addContactsAndLogos(
  supabase: NonNullable<ReturnType<typeof createPublicServerClient>>,
  rows: ListingRow[],
) {
  const byId = new Map(rows.filter((row) => row.id).map((row) => [row.id!, row]));
  if (byId.size === 0) return;
  try {
    for (let page = 0; page < 10; page += 1) {
      const { data, error } = await supabase
        .from("listing_contact_points")
        .select("listing_id, contact_type")
        .eq("display_status", "PUBLIC")
        .range(page * 1000, page * 1000 + 999);
      if (error || !data) break;
      for (const c of data as { listing_id: string; contact_type: string }[]) {
        const row = byId.get(c.listing_id);
        if (row) (row.listing_contact_points ??= []).push({ contact_type: c.contact_type });
      }
      if (data.length < 1000) break;
    }
    const { data: logos } = await supabase
      .from("listing_photos")
      .select("listing_id, storage_path, purpose")
      .eq("purpose", "LOGO")
      .limit(5000);
    for (const p of (logos ?? []) as { listing_id: string; storage_path: string; purpose: string }[]) {
      const row = byId.get(p.listing_id);
      if (row) row.listing_photos = [{ storage_path: p.storage_path, purpose: p.purpose }];
    }
    // Update 36/37: the owner's first approved gallery photo becomes the
    // card photo. Until then cards show a general photo with a label.
    const { data: covers } = await supabase
      .from("listing_photos")
      .select("listing_id, storage_path, purpose")
      .eq("purpose", "GALLERY")
      .eq("status", "APPROVED")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true })
      .limit(5000);
    for (const p of (covers ?? []) as { listing_id: string; storage_path: string; purpose: string }[]) {
      const row = byId.get(p.listing_id);
      if (!row) continue;
      const list = (row.listing_photos ??= []);
      if (!list.some((photo) => photo.purpose === "GALLERY")) {
        list.push({ storage_path: p.storage_path, purpose: p.purpose });
      }
    }
    // Update 60: review stars on cards
    const { data: ratings, error: ratingError } = await supabase.rpc("listing_rating_summary");
    if (!ratingError) {
      for (const r of (ratings ?? []) as { listing_id: string; avg_rating: number | string; review_count: number }[]) {
        const row = byId.get(r.listing_id);
        if (row) row.rating = { avg: Number(r.avg_rating), count: r.review_count };
      }
    }
  } catch {
    // Cards then simply show no contact line and the letter tile.
  }
}

/* Update 26c: which kinds of public contact a listing has. */
function contactFlags(row: ListingRow): NonNullable<Profile["contact_flags"]> {
  const types = new Set((row.listing_contact_points ?? []).map((c) => c.contact_type));
  return {
    phone: types.has("PHONE") || Boolean(row.public_phone),
    whatsapp: types.has("WHATSAPP"),
    website: types.has("WEBSITE") || Boolean(row.official_website),
    email: types.has("EMAIL") || Boolean(row.public_email),
    social: types.has("FACEBOOK") || types.has("INSTAGRAM"),
  };
}

function logoUrl(row: ListingRow, purpose: "LOGO" | "GALLERY" = "LOGO") {
  const logo = (row.listing_photos ?? []).find((p) => p.purpose === purpose);
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!logo || !base) return null;
  const safePath = logo.storage_path.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/listing-photos/${safePath}`;
}

function toProfile(row: ListingRow): Profile | null {
  const sourceListed = row.evidence_records.filter(
    (record) =>
      record.claim_type === "SOURCE_LISTED_RECORD" &&
            !record.superseded_at &&
            record.evidence_sources,
  );
  const firstSource = sourceListed[0]?.evidence_sources;

  if (!firstSource) {
    return null;
  }

  return {
    id: row.legacy_id ?? row.slug,
    slug: row.slug,
    name: row.name,
    alternative_name: row.alternative_name,
    name_si: row.name_si,
    name_ta: row.name_ta,
    category: categoryLabel(row),
    record_type: row.record_type as DirectoryRecordType,
    subcategory: row.legacy_subcategory_label,
    sport_or_service: row.sport_or_service,
    description: row.description,
    country: row.country,
    province: row.province,
    district: row.district,
    city: row.city,
    address: row.address,
    latitude: toNumber(row.latitude),
    longitude: toNumber(row.longitude),
    official_website: row.official_website,
    public_email: row.public_email,
    public_phone: row.public_phone,
    source_urls: sourceListed.map((record) => record.evidence_sources!.url),
    source_type: firstSource.source_type as SourceType,
    source_checked_at: row.source_checked_at,
    evidence_status: row.evidence_status as EvidenceStatus,
    data_confidence: row.data_confidence,
    research_status: row.research_status as ResearchStatus,
    listing_status: row.listing_status as ListingStatus,
    ownership_status: row.ownership_status as OwnershipStatus,
    verification_status: row.verification_status as VerificationStatus,
    duplicate_review_status:
      row.duplicate_review_status as Profile["duplicate_review_status"],
    created_at: row.created_at,
    updated_at: row.updated_at,
    // Update 26: profile sections (empty object when none)
    details: (row as { details?: ProfileDetails | null }).details ?? {},
    contact_flags: contactFlags(row),
    logo_url: logoUrl(row),
    cover_url: logoUrl(row, "GALLERY"),
    rating: row.rating ?? null,
    review_notes: null,
  };
}

function fallbackProfiles() {
  return seedProfiles.filter((profile) => profile.listing_status === "PUBLIC");
}

export type DirectoryDataset = {
  profiles: Profile[];
  links: DirectoryLinks;
  source: DirectoryDataSource;
};

function fallbackDataset(): DirectoryDataset {
  return {
    profiles: fallbackProfiles(),
    links: builtInDirectoryLinks,
    source: "fallback",
  };
}

/**
 * Listings plus their category and sport links, all from the database.
 * Sport links are the category links in "Sports and Activities" that have
 * a sport subcategory: every row in listing_sport_links points at exactly
 * such a category link (database migration 001), so the two always match.
 */
export const getDirectoryDataset = cache(loadDirectoryDataset);

async function loadDirectoryDataset(): Promise<DirectoryDataset> {
  const supabase = createPublicServerClient();
  if (!supabase) {
    return fallbackDataset();
  }

  // Update 37c: Supabase sends at most 1,000 rows per request, so the
  // listings are read in pages of 1,000 until all of them are loaded.
  const PAGE = 1000;
  let data: unknown[] = [];
  let error: { message: string } | null = null;
  for (let page = 0; page < 20; page += 1) {
    const result = await supabase
      .from("directory_listings")
      .select(LISTING_COLUMNS)
      .eq("listing_status", "PUBLIC")
      .order("legacy_id", { ascending: true, nullsFirst: false })
      .order("name", { ascending: true })
      .order("id", { ascending: true })
      .range(page * PAGE, page * PAGE + PAGE - 1);
    if (result.error) {
      error = result.error;
      break;
    }
    const rowsOnPage = (result.data ?? []) as unknown[];
    data = data.concat(rowsOnPage);
    if (rowsOnPage.length < PAGE) break;
  }

  if (error || data.length === 0) {
    if (error) {
      console.error("Directory: Supabase read failed, using built-in data.", error.message);
    }
    return fallbackDataset();
  }

  const rows = data as unknown as ListingRow[];
  await addContactsAndLogos(supabase, rows);
  const profiles: Profile[] = [];
  const categoryLinks: EntityCategoryLink[] = [];
  const sportLinks: DirectoryLinks["sportLinks"] = [];

  for (const row of rows) {
    const profile = toProfile(row);
    if (!profile) continue;
    profiles.push(profile);

    for (const link of row.listing_category_links ?? []) {
      categoryLinks.push({
        entityId: profile.id,
        categoryId: link.category_id as EntityCategoryLink["categoryId"],
        relationship: link.relationship,
        ...(link.subcategory_id && { subcategoryId: link.subcategory_id }),
      });
      if (
        link.category_id === "sports-activities" &&
        link.relationship === "RELATED_SPORT" &&
        link.subcategory_id
      ) {
        sportLinks.push({
          entityId: profile.id,
          sportSubcategoryId: link.subcategory_id,
        });
      }
    }
  }

  if (profiles.length === 0) {
    return fallbackDataset();
  }

  return { profiles, links: { categoryLinks, sportLinks }, source: "database" };
}

/** Listings linked to a category (and optionally one subcategory). */
export function filterByCategory(
  dataset: DirectoryDataset,
  categoryId: string,
  subcategoryId?: string,
) {
  const ids = new Set(
    dataset.links.categoryLinks
      .filter(
        (link) =>
          link.categoryId === categoryId &&
          (!subcategoryId || link.subcategoryId === subcategoryId),
      )
      .map((link) => link.entityId),
  );
  return dataset.profiles.filter((profile) => ids.has(profile.id));
}

/** Subcategory ids that have at least one linked listing. */
export function linkedSubcategoryIds(dataset: DirectoryDataset) {
  return new Set(
    dataset.links.categoryLinks.flatMap((link) =>
      link.subcategoryId ? [link.subcategoryId] : [],
    ),
  );
}

export async function getDirectoryProfiles(): Promise<{
  profiles: Profile[];
  source: DirectoryDataSource;
}> {
  const { profiles, source } = await getDirectoryDataset();
  return { profiles, source };
}

/* ---------- One listing for its profile page (update 4) ---------- */

export type ListingEvidence = {
  id: string;
  url: string;
  label: string;
  evidenceStatus: EvidenceStatus;
  checkedAt: string | null;
};

export type ListingDetail = {
  profile: Profile;
  /** Database id, used to load contact details. Null for built-in data. */
  listingId: string | null;
  evidence: ListingEvidence[];
  categoryLinks: EntityCategoryLink[];
  source: DirectoryDataSource;
};

type DetailRow = Omit<ListingRow, "evidence_records"> & {
  id: string;
  evidence_records: {
    id: string;
    claim_type: string;
    evidence_status: string;
    checked_at: string | null;
    superseded_at?: string | null;
    evidence_sources: { url: string; source_type: string; label: string } | null;
  }[];
};

const DETAIL_COLUMNS = `
  id, legacy_id, slug, name, alternative_name, name_si, name_ta, record_type,
  legacy_category_label, legacy_subcategory_label, sport_or_service,
  description, country, province, district, city, address, latitude,
  longitude, official_website, public_email, public_phone, source_checked_at,
  data_confidence, research_status, listing_status, ownership_status,
  verification_status, evidence_status, duplicate_review_status, created_at,
  updated_at, details,
  evidence_records!evidence_records_listing_id_fkey ( id, claim_type, evidence_status, checked_at, superseded_at, evidence_sources!evidence_records_source_id_fkey ( url, source_type, label ) ),
  listing_category_links!listing_category_links_listing_id_fkey ( category_id, subcategory_id, relationship )
`;

function fallbackDetail(slug: string): ListingDetail | null {
  const profile = fallbackProfiles().find((entry) => entry.slug === slug);
  if (!profile) return null;
  return {
    profile,
    listingId: null,
    evidence: getEvidenceForEntity(profile.id).map(({ record, source }) => ({
      id: record.id,
      url: source.url,
      label: source.label,
      evidenceStatus: record.evidenceStatus,
      checkedAt: record.checkedAt,
    })),
    categoryLinks: entityCategoryLinks.filter(
      (link) => link.entityId === profile.id,
    ),
    source: "fallback",
  };
}

/** A single public listing by its web address (slug). */
export const getListingDetail = cache(
  async (slug: string): Promise<ListingDetail | null> => {
    const supabase = createPublicServerClient();
    if (!supabase) return fallbackDetail(slug);

    const { data, error } = await supabase
      .from("directory_listings")
      .select(DETAIL_COLUMNS)
      .eq("slug", slug)
      .eq("listing_status", "PUBLIC")
      .maybeSingle();

    if (error) {
      console.error("Directory: could not read listing, using built-in data.", error.message);
      return fallbackDetail(slug);
    }
    if (!data) return null;

    const row = data as unknown as DetailRow;
    const profile = toProfile(row);
    if (!profile) return null;

    return {
      profile,
      listingId: row.id,
      evidence: row.evidence_records
        .filter(
          (record) =>
            record.claim_type === "SOURCE_LISTED_RECORD" &&
            !record.superseded_at &&
            record.evidence_sources,
        )
        .map((record) => ({
          id: record.id,
          url: record.evidence_sources!.url,
          label: record.evidence_sources!.label,
          evidenceStatus: record.evidence_status as EvidenceStatus,
          checkedAt: record.checked_at,
        })),
      categoryLinks: (row.listing_category_links ?? []).map((link) => ({
        entityId: profile.id,
        categoryId: link.category_id as EntityCategoryLink["categoryId"],
        relationship: link.relationship,
        ...(link.subcategory_id && { subcategoryId: link.subcategory_id }),
      })),
      source: "database",
    };
  },
);

/* ---------- Home page numbers (update 4) ---------- */

export type HomeStats = {
  organizationCount: number;
  facilityCount: number;
  sourceLinkedCount: number;
  sports: string[];
};

export async function getHomeStats(): Promise<HomeStats> {
  const { profiles } = await getDirectoryDataset();
  return {
    organizationCount: profiles.filter(
      (profile) => profile.record_type !== "facility",
    ).length,
    facilityCount: profiles.filter(
      (profile) => profile.record_type === "facility",
    ).length,
    sourceLinkedCount: profiles.filter(
      (profile) => profile.source_urls.length > 0,
    ).length,
    sports: Array.from(
      new Set(
        profiles.flatMap((profile) =>
          profile.record_type !== "facility" && profile.sport_or_service
            ? [profile.sport_or_service]
            : [],
        ),
      ),
    ).sort((first, second) => first.localeCompare(second)),
  };
}

/* ---------- Contact details and governance notices (migration 003) ---------- */

export type PublicContact = {
  contactType:
    | "WEBSITE" | "PHONE" | "EMAIL" | "ADDRESS"
    | "WHATSAPP" | "FACEBOOK" | "INSTAGRAM" | "OPENING_HOURS";
  value: string;
  caveat: string | null;
  sourceUrl: string | null;
  sourceLabel: string | null;
  checkedAt: string | null;
};

export type PublicNotice = {
  noticeType: string;
  summary: string;
  reportedPeriod: string;
  sourceUrl: string | null;
  sourceLabel: string | null;
};

type EvidenceEmbed = {
  checked_at: string | null;
  evidence_sources: SourceRow;
} | null;

type ContactRow = {
  contact_type: PublicContact["contactType"];
  value: string;
  caveat: string | null;
  evidence_records: EvidenceEmbed;
};

type NoticeRow = {
  notice_type: string;
  summary: string;
  reported_period: string;
  evidence_records: EvidenceEmbed;
};

const CONTACT_ORDER: PublicContact["contactType"][] = [
  "WHATSAPP",
  "PHONE",
  "OPENING_HOURS",
  "ADDRESS",
  "EMAIL",
  "WEBSITE",
  "FACEBOOK",
  "INSTAGRAM",
];

export async function getPublicContactsAndNotices(ref: {
  listingId?: string | null;
  legacyId?: string | null;
}): Promise<{
  contacts: PublicContact[];
  notices: PublicNotice[];
} | null> {
  const supabase = createPublicServerClient();
  if (!supabase) return null;

  let listingId = ref.listingId ?? null;
  if (!listingId && ref.legacyId) {
    const { data: listing, error: listingError } = await supabase
      .from("directory_listings")
      .select("id")
      .eq("legacy_id", ref.legacyId)
      .maybeSingle();

    if (listingError) {
      console.error("Directory: could not find listing in Supabase.", listingError.message);
    }
    listingId = (listing as { id: string } | null)?.id ?? null;
  }
  if (!listingId) return null;

  const [contactsResult, noticesResult] = await Promise.all([
    supabase
      .from("listing_contact_points")
      .select(
        "contact_type, value, caveat, evidence_records!listing_contact_points_listing_id_evidence_record_id_claim_fkey ( checked_at, evidence_sources!evidence_records_source_id_fkey ( url, source_type, label ) )",
      )
      .eq("listing_id", listingId)
      .eq("display_status", "PUBLIC"),
    supabase
      .from("listing_governance_notices")
      .select(
        "notice_type, summary, reported_period, evidence_records!listing_governance_notices_listing_id_evidence_record_id_c_fkey ( checked_at, evidence_sources!evidence_records_source_id_fkey ( url, source_type, label ) )",
      )
      .eq("listing_id", listingId)
      .eq("display_status", "PUBLIC")
      .order("reported_period", { ascending: false }),
  ]);

  if (contactsResult.error || noticesResult.error) {
    console.error(
      "Directory: could not read contacts or notices.",
      contactsResult.error?.message ?? noticesResult.error?.message,
    );
    return null;
  }

  const contacts = ((contactsResult.data ?? []) as unknown as ContactRow[])
    .map((row) => ({
      contactType: row.contact_type,
      value: row.value,
      caveat: row.caveat,
      sourceUrl: row.evidence_records?.evidence_sources?.url ?? null,
      sourceLabel: row.evidence_records?.evidence_sources?.label ?? null,
      checkedAt: row.evidence_records?.checked_at ?? null,
    }))
    .sort(
      (a, b) =>
        CONTACT_ORDER.indexOf(a.contactType) - CONTACT_ORDER.indexOf(b.contactType),
    );

  const notices = ((noticesResult.data ?? []) as unknown as NoticeRow[]).map(
    (row) => ({
      noticeType: row.notice_type,
      summary: row.summary,
      reportedPeriod: row.reported_period,
      sourceUrl: row.evidence_records?.evidence_sources?.url ?? null,
      sourceLabel: row.evidence_records?.evidence_sources?.label ?? null,
    }),
  );

  return { contacts, notices };
}
