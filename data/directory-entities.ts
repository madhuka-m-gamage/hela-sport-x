import { seedProfiles } from "./seed-profiles";
import type { DirectoryEntity, EntityKind } from "../types/directory-entity";

function getEntityKind(recordType: string): EntityKind {
  switch (recordType) {
    case "organization":
      return "ORGANIZATION";
    case "club":
      return "CLUB";
    case "facility":
      return "FACILITY";
    case "professional":
      return "PROFESSIONAL";
    case "service":
      return "HEALTH_PERFORMANCE_SERVICE";
    default:
      throw new Error(`Unsupported directory record type: ${recordType}`);
  }
}

export const directoryEntities: DirectoryEntity[] = seedProfiles.map(
  (profile) => ({
    id: profile.id,
    profileId: profile.id,
    kind: getEntityKind(profile.record_type),
    researchStatus: "RESEARCH_CANDIDATE",
    publicationStatus: profile.listing_status,
  }),
);

export function getDirectoryEntity(entityId: string) {
  return directoryEntities.find((entity) => entity.id === entityId);
}
