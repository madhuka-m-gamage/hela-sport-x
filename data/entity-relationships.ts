import { profileCategoryLinks } from "./profile-category-links";
import { evidenceRecords } from "./evidence-sources";
import type {
  EntityCategoryLink,
  EntityLocationLink,
  EntityRelationship,
  EntitySportLink,
} from "../types/relationships";

export const entityCategoryLinks: EntityCategoryLink[] =
  profileCategoryLinks.map((link) => ({
    entityId: link.profileId,
    categoryId: link.categoryId,
    relationship: link.relationship,
    ...(link.subcategoryId && { subcategoryId: link.subcategoryId }),
  }));

export const entitySportLinks: EntitySportLink[] = profileCategoryLinks.flatMap(
  (link) => {
    if (link.categoryId !== "sports-activities" || !link.subcategoryId) {
      return [];
    }

    const evidence = evidenceRecords.find(
      (record) =>
        record.entityId === link.profileId &&
        record.claimType === "SOURCE_LISTED_RECORD",
    );

    if (!evidence) {
      throw new Error(
        `No source evidence found for sport link on ${link.profileId}.`,
      );
    }

    return [
      {
        entityId: link.profileId,
        sportSubcategoryId: link.subcategoryId,
        evidenceRecordId: evidence.id,
      },
    ];
  },
);

export const entityRelationships: EntityRelationship[] = [];

export const entityLocationLinks: EntityLocationLink[] = [];
