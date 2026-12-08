import type { EvidenceStatus, SourceType } from "./profile";
import type { EntityId } from "./directory-entity";

export type EvidenceSourceId = string;
export type EvidenceRecordId = string;

export type EvidenceSource = {
  id: EvidenceSourceId;
  url: string;
  sourceType: SourceType;
  label: string;
};

export type EvidenceRecord = {
  id: EvidenceRecordId;
  entityId: EntityId;
  sourceId: EvidenceSourceId;
  claimType: "SOURCE_LISTED_RECORD";
  evidenceStatus: EvidenceStatus;
  checkedAt: string | null;
};
