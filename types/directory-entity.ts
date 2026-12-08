import type { Profile } from "./profile";

export type EntityId = string;

export type EntityKind =
  | "ORGANIZATION"
  | "CLUB"
  | "FACILITY"
  | "PROFESSIONAL"
  | "EVENT"
  | "ACADEMY"
  | "TRAINING_PROGRAMME"
  | "HEALTH_PERFORMANCE_SERVICE";

export type ResearchStatus = "RESEARCH_CANDIDATE" | "RESEARCHED";

export type PublicationStatus = "PUBLIC" | "ARCHIVED" | "REMOVED";

type DirectoryEntityBase = {
  id: EntityId;
  kind: EntityKind;
  researchStatus: ResearchStatus;
  publicationStatus: PublicationStatus;
};

export type DirectoryEntity =
  | (DirectoryEntityBase & {
      profileId: Profile["id"];
      name?: never;
      slug?: never;
    })
  | (DirectoryEntityBase & {
      profileId?: never;
      name: string;
      slug: string;
    });

export type OrganizationDetails = {
  organizationType: string | null;
};

export type FacilityDetails = {
  facilityType: string | null;
  publicAccessStatus: "UNKNOWN" | "CONFIRMED" | "RESTRICTED";
};

export type ProfessionalDetails = {
  roleSubcategoryId: string;
  qualificationEvidenceIds: string[];
  registrationEvidenceIds: string[];
};

export type EventDetails = {
  eventTypeSubcategoryId: string;
  startsAt: string | null;
  endsAt: string | null;
  resultStatus: "SCHEDULED" | "COMPLETED" | "CANCELLED" | "UNKNOWN";
};

export type AcademyDetails = {
  programmeEntityIds: EntityId[];
};

export type TrainingProgrammeDetails = {
  sportSubcategoryIds: string[];
  ageGroup: string | null;
  scheduleDescription: string | null;
  capacity: number | null;
};

export type HealthPerformanceServiceDetails = {
  serviceSubcategoryId: string;
  professionalEntityIds: EntityId[];
};

export type EntityDetails =
  | { kind: "ORGANIZATION"; value: OrganizationDetails }
  | { kind: "CLUB"; value: OrganizationDetails }
  | { kind: "FACILITY"; value: FacilityDetails }
  | { kind: "PROFESSIONAL"; value: ProfessionalDetails }
  | { kind: "EVENT"; value: EventDetails }
  | { kind: "ACADEMY"; value: AcademyDetails }
  | { kind: "TRAINING_PROGRAMME"; value: TrainingProgrammeDetails }
  | {
      kind: "HEALTH_PERFORMANCE_SERVICE";
      value: HealthPerformanceServiceDetails;
    };
