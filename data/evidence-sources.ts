import { seedProfiles } from "./seed-profiles";
import { sourceTypeLabels } from "./directory-options";
import type { EvidenceRecord, EvidenceSource } from "../types/evidence";

export const evidenceSources: EvidenceSource[] = Array.from(
  new Map(
    seedProfiles.flatMap((profile) =>
      profile.source_urls.map((url) => {
        const source = {
          id: `${profile.source_type}:${url}`,
          url,
          sourceType: profile.source_type,
          label: sourceTypeLabels[profile.source_type],
        };

        return [source.id, source] as const;
      }),
    ),
  ).values(),
);

export const evidenceRecords: EvidenceRecord[] = seedProfiles.flatMap(
  (profile) =>
    profile.source_urls.map((url) => {
      const source = evidenceSources.find(
        (candidate) =>
          candidate.url === url &&
          candidate.sourceType === profile.source_type,
      );

      if (!source) {
        throw new Error(
          `No evidence source registered for directory record ${profile.id}.`,
        );
      }

      return {
        id: `${profile.id}:${source.id}`,
        entityId: profile.id,
        sourceId: source.id,
        claimType: "SOURCE_LISTED_RECORD",
        evidenceStatus: profile.evidence_status,
        checkedAt: profile.source_checked_at,
      };
    }),
);

export function getEvidenceForEntity(entityId: string) {
  return evidenceRecords.flatMap((record) => {
    if (record.entityId !== entityId) {
      return [];
    }

    const source = evidenceSources.find(
      (candidate) => candidate.id === record.sourceId,
    );

    if (!source) {
      throw new Error(`No evidence source found for evidence record ${record.id}.`);
    }

    return [{ record, source }];
  });
}
