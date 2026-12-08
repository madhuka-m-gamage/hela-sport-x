import type {
  DirectoryRecordType,
  EvidenceStatus,
  ListingStatus,
  OwnershipStatus,
  SourceType,
  VerificationStatus,
} from "../types/profile";
import type { ResearchStatus } from "../types/directory-entity";

export const directoryRecordTypes: {
  value: DirectoryRecordType;
  label: string;
}[] = [
  { value: "organization", label: "Organization" },
  { value: "club", label: "Club" },
  { value: "facility", label: "Facility" },
  { value: "professional", label: "Professional" },
  { value: "service", label: "Service" },
];

export const listingStatusLabels: Record<ListingStatus, string> = {
  PUBLIC: "Visible in directory",
  ARCHIVED: "Archived",
  REMOVED: "Removed",
};

export const researchStatusLabels: Record<ResearchStatus, string> = {
  RESEARCH_CANDIDATE: "Research candidate",
  RESEARCHED: "Research reviewed",
};

export const ownershipStatusLabels: Record<OwnershipStatus, string> = {
  UNCLAIMED: "Unclaimed",
  CLAIMED: "Claimed",
};

export const verificationStatusLabels: Record<VerificationStatus, string> = {
  NOT_CHECKED: "Not checked",
  PENDING: "Pending review",
  VERIFIED: "Verified",
  REJECTED: "Rejected",
};

export const evidenceStatusLabels: Record<EvidenceStatus, string> = {
  INSTITUTIONAL_SOURCE: "Institutional source",
  SELF_REPORTED: "Self-reported",
  INDEPENDENTLY_CORROBORATED: "Independently corroborated",
  UNVERIFIED: "Unverified",
};

export const sourceTypeLabels: Record<SourceType, string> = {
  DOSD_FEDERATION_DIRECTORY: "Listed by DSD · federation directory",
  DOSD_SPORTS_COMPLEX_LIST: "Listed by DSD · sports-complex list",
  SNSCA_VENUES_PAGE: "Institutional source · SNSCA venues",
  MINISTRY_SPORT_PAGE: "Institutional source · Ministry sport page",
  INTERNATIONAL_FEDERATION_DIRECTORY: "International federation directory",
  ORGANISATION_OWN_DOCUMENT: "Organisation's own document",
  GOVERNMENT_GAZETTE: "Government Gazette",
  NEWS_REPORT: "News report",
  PROVIDER_OWN_PAGE: "Self-reported by the provider",
  OPEN_MAP_DATA: "Map data © OpenStreetMap contributors (ODbL)",
};

export const locationOptions = [
  {
    province: "Western",
    districts: ["Colombo", "Gampaha", "Kalutara"],
  },
  {
    province: "Central",
    districts: ["Kandy", "Matale", "Nuwara Eliya"],
  },
  {
    province: "Southern",
    districts: ["Galle", "Matara", "Hambantota"],
  },
  {
    province: "Northern",
    districts: ["Jaffna", "Kilinochchi", "Mannar", "Mullaitivu", "Vavuniya"],
  },
  {
    province: "Eastern",
    districts: ["Trincomalee", "Batticaloa", "Ampara"],
  },
  {
    province: "North Western",
    districts: ["Kurunegala", "Puttalam"],
  },
  {
    province: "North Central",
    districts: ["Anuradhapura", "Polonnaruwa"],
  },
  {
    province: "Uva",
    districts: ["Badulla", "Monaragala"],
  },
  {
    province: "Sabaragamuwa",
    districts: ["Ratnapura", "Kegalle"],
  },
] as const;
