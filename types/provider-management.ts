import type {
  Provider,
  ProviderAccessStatus,
  ProviderKind,
  ProviderRole,
} from "./marketplace";
import type { Profile } from "./profile";

export type ProviderAccountStatus =
  | "PENDING_EMAIL_VERIFICATION"
  | "ACTIVE"
  | "SUSPENDED"
  | "CLOSED";

export type ProviderAccount = {
  id: string;
  status: ProviderAccountStatus;
  created_at: string | null;
};

export type ProviderMembership = {
  id: string;
  account_id: ProviderAccount["id"];
  provider_id: Provider["id"];
  role: ProviderRole;
  access_status: ProviderAccessStatus;
};

export type ClaimRequestStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "NEEDS_INFORMATION"
  | "APPROVED"
  | "REJECTED"
  | "WITHDRAWN";

export type ClaimRequest = {
  id: string;
  listing_id: Profile["id"];
  provider_id: Provider["id"] | null;
  requester_account_id: ProviderAccount["id"];
  status: ClaimRequestStatus;
  private_evidence_reference_ids: string[];
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewer_account_id: ProviderAccount["id"] | null;
};

export type ProviderApplicationStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "NEEDS_INFORMATION"
  | "APPROVED"
  | "REJECTED"
  | "WITHDRAWN";

export type ProviderApplication = {
  id: string;
  account_id: ProviderAccount["id"];
  provider_kind: ProviderKind;
  proposed_public_name: string;
  status: ProviderApplicationStatus;
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewer_account_id: ProviderAccount["id"] | null;
};

export type ProviderVerificationStatus =
  | "NOT_STARTED"
  | "PENDING"
  | "NEEDS_INFORMATION"
  | "VERIFIED"
  | "REJECTED";

export type ProviderVerificationReview = {
  id: string;
  provider_id: Provider["id"];
  listing_id: Profile["id"] | null;
  status: ProviderVerificationStatus;
  private_evidence_reference_ids: string[];
  reviewed_at: string | null;
  reviewer_account_id: ProviderAccount["id"] | null;
};

export type ProviderPublicationStatus =
  | "DRAFT"
  | "PENDING_REVIEW"
  | "PUBLISHED"
  | "HIDDEN";

export type ProviderPublication = {
  provider_id: Provider["id"];
  listing_id: Profile["id"] | null;
  status: ProviderPublicationStatus;
};

export type ProviderSubscriptionStatus =
  | "NOT_STARTED"
  | "ACTIVE"
  | "PAST_DUE"
  | "CANCELLED"
  | "EXPIRED";
