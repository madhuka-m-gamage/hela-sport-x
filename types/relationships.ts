import type { CategoryId, CategorySubcategory } from "./taxonomy";
import type { EntityId } from "./directory-entity";
import type { EvidenceRecordId } from "./evidence";

export type EntityCategoryLink = {
  entityId: EntityId;
  categoryId: CategoryId;
  relationship: "DIRECT_LISTING" | "RELATED_SPORT";
  subcategoryId?: CategorySubcategory["id"];
};

export type EntitySportLink = {
  entityId: EntityId;
  sportSubcategoryId: CategorySubcategory["id"];
  evidenceRecordId: EvidenceRecordId;
};

export type EntityRelationshipType =
  | "ORGANIZED_BY"
  | "HELD_AT"
  | "OPERATED_BY"
  | "AFFILIATED_WITH"
  | "OFFERS_PROGRAMME"
  | "PROVIDED_BY";

export type EntityRelationship = {
  fromEntityId: EntityId;
  toEntityId: EntityId;
  type: EntityRelationshipType;
  evidenceRecordIds: EvidenceRecordId[];
};

export type LocationId = string;

export type Location = {
  id: LocationId;
  name: string;
  level: "COUNTRY" | "PROVINCE" | "DISTRICT" | "LOCALITY";
  parentId: LocationId | null;
};

export type EntityLocationLink = {
  entityId: EntityId;
  locationId: LocationId;
  relationship: "LOCATED_IN" | "SERVES";
  evidenceRecordIds: EvidenceRecordId[];
};
