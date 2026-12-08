import { categories } from "./taxonomy";
import { directoryEntities } from "./directory-entities";
import {
  entityCategoryLinks,
  entityLocationLinks,
  entitySportLinks,
} from "./entity-relationships";
import { evidenceRecords } from "./evidence-sources";
import { locations } from "./locations";
import { sourceTypeLabels } from "./directory-options";
import type { CategoryId } from "../types/taxonomy";
import type { EntityKind } from "../types/directory-entity";
import type { DirectoryRecordType, Profile } from "../types/profile";
import type { EntityCategoryLink } from "../types/relationships";

/**
 * Category and sport links used by search. Pages load them from the
 * Supabase database (lib/directory-data.ts) and pass them in. When nothing
 * is passed, the built-in TypeScript links are used, as before.
 */
export type DirectoryLinks = {
  categoryLinks: EntityCategoryLink[];
  sportLinks: { entityId: string; sportSubcategoryId: string }[];
};

export const builtInDirectoryLinks: DirectoryLinks = {
  categoryLinks: entityCategoryLinks,
  sportLinks: entitySportLinks.map((link) => ({
    entityId: link.entityId,
    sportSubcategoryId: link.sportSubcategoryId,
  })),
};

const kindByRecordType: Record<DirectoryRecordType, EntityKind> = {
  organization: "ORGANIZATION",
  club: "CLUB",
  facility: "FACILITY",
  professional: "PROFESSIONAL",
  service: "HEALTH_PERFORMANCE_SERVICE",
};

export const directoryEntityKinds = [
  { value: "ORGANIZATION", label: "Organization" },
  { value: "CLUB", label: "Club" },
  { value: "FACILITY", label: "Facility" },
  { value: "PROFESSIONAL", label: "Professional" },
  { value: "EVENT", label: "Event" },
  { value: "ACADEMY", label: "Academy" },
  { value: "TRAINING_PROGRAMME", label: "Training programme" },
  {
    value: "HEALTH_PERFORMANCE_SERVICE",
    label: "Health and performance service",
  },
] as const satisfies readonly { value: EntityKind; label: string }[];

export type DirectoryDiscoveryFilters = {
  query?: string;
  sportSubcategoryId?: string;
  categoryId?: CategoryId | "";
  subcategoryId?: string;
  entityKind?: EntityKind | "";
  province?: string;
  district?: string;
};

function normalize(value: string) {
  return value.trim().toLocaleLowerCase();
}

function getEntityKind(profile: Profile): EntityKind {
  return (
    directoryEntities.find((candidate) => candidate.id === profile.id)?.kind ??
    kindByRecordType[profile.record_type]
  );
}

function getTaxonomyLabels(entityId: string, links: DirectoryLinks) {
  const labels = links.categoryLinks.flatMap((link) => {
    if (link.entityId !== entityId) {
      return [];
    }

    const category = categories.find(
      (candidate) => candidate.id === link.categoryId,
    );
    // A link to a category the website does not know yet (for example one
    // added only in the database) is skipped, so the page still works.
    if (!category) {
      return [];
    }

    const subcategory = link.subcategoryId
      ? category.subcategories.find(
          (candidate) => candidate.id === link.subcategoryId,
        )
      : undefined;

    return [category.name, ...(subcategory ? [subcategory.name] : [])];
  });

  const sportLabels = links.sportLinks.flatMap((link) => {
    if (link.entityId !== entityId) {
      return [];
    }

    const sport = categories
      .find((category) => category.id === "sports-activities")
      ?.subcategories.find(
        (subcategory) => subcategory.id === link.sportSubcategoryId,
      );
    return sport ? [sport.name] : [];
  });

  return Array.from(new Set([...labels, ...sportLabels]));
}

function getEntityLocationNames(entityId: string) {
  const provinceNames: string[] = [];
  const districtNames: string[] = [];
  const evidenceIds = new Set(
    evidenceRecords
      .filter((record) => record.entityId === entityId)
      .map((record) => record.id),
  );

  for (const link of entityLocationLinks) {
    if (
      link.entityId !== entityId ||
      link.evidenceRecordIds.length === 0 ||
      !link.evidenceRecordIds.every((id) => evidenceIds.has(id))
    ) {
      continue;
    }

    const location = locations.find(
      (candidate) => candidate.id === link.locationId,
    );
    if (!location) {
      throw new Error(
        `No location found for directory relationship ${link.locationId}.`,
      );
    }

    if (location.level === "PROVINCE") {
      provinceNames.push(location.name);
    } else if (location.level === "DISTRICT") {
      districtNames.push(location.name);
      const province = locations.find(
        (candidate) => candidate.id === location.parentId,
      );
      if (province?.level === "PROVINCE") {
        provinceNames.push(province.name);
      }
    }
  }

  return { provinceNames, districtNames };
}

function matchesLocation(
  profile: Profile,
  entityId: string,
  province: string | undefined,
  district: string | undefined,
) {
  const linkedLocations = getEntityLocationNames(entityId);
  const provinces = [
    ...linkedLocations.provinceNames,
    ...(profile.province ? [profile.province] : []),
  ].map(normalize);
  const districts = [
    ...linkedLocations.districtNames,
    ...(profile.district ? [profile.district] : []),
  ].map(normalize);

  return (
    (!province || provinces.includes(normalize(province))) &&
    (!district || districts.includes(normalize(district)))
  );
}

function getSearchableText(profile: Profile, links: DirectoryLinks) {
  const kind = getEntityKind(profile);
  const taxonomyLabels = getTaxonomyLabels(profile.id, links);

  return [
    profile.id,
    profile.name,
    profile.alternative_name,
    profile.name_si,
    profile.name_ta,
    profile.category,
    profile.subcategory,
    profile.sport_or_service,
    profile.description,
    profile.country,
    profile.province,
    profile.district,
    profile.city,
    profile.address,
    sourceTypeLabels[profile.source_type] ?? null,
    directoryEntityKinds.find((option) => option.value === kind)?.label,
    ...taxonomyLabels,
  ]
    .filter((value): value is string => Boolean(value))
    .join(" ")
    .toLocaleLowerCase();
}

export function getDirectoryTaxonomyLabels(
  entityId: string,
  links: DirectoryLinks = builtInDirectoryLinks,
) {
  return getTaxonomyLabels(entityId, links);
}

/*
 * Update 26c: words that mean the same thing. Searching one word also
 * finds the others, for example "physio" finds "physiotherapist".
 */
const synonymGroups: string[][] = [
  ["physio", "physiotherapy", "physiotherapist", "rehab", "rehabilitation", "sports injury"],
  ["gym", "fitness", "workout", "weights", "strength"],
  ["coach", "coaching", "trainer", "training", "instructor"],
  ["swim", "swimming", "pool", "aquatic"],
  ["football", "soccer", "futsal"],
  ["run", "running", "runner", "jogging", "marathon", "athletics"],
  ["martial", "karate", "taekwondo", "judo", "boxing", "kickboxing", "mma"],
  ["nutrition", "nutritionist", "dietitian", "diet"],
  ["doctor", "sports medicine", "medical", "clinic"],
  ["massage", "sports massage", "therapy"],
  ["yoga", "pilates", "meditation"],
  ["cycling", "cycle", "bicycle", "bike"],
  ["shop", "store", "equipment", "gear"],
  ["school", "academy", "academies"],
  ["court", "courts", "ground", "grounds", "venue", "stadium"],
];

function termAlternatives(term: string) {
  const group = synonymGroups.find((words) => words.some((word) => word === term));
  return group ?? [term];
}

export function discoverDirectoryProfiles(
  profiles: Profile[],
  filters: DirectoryDiscoveryFilters,
  links: DirectoryLinks = builtInDirectoryLinks,
) {
  const queryTerms = (filters.query ?? "")
    .trim()
    .toLocaleLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  return profiles.filter((profile) => {
    const kind = getEntityKind(profile);
    const categoryLinks = links.categoryLinks.filter(
      (link) => link.entityId === profile.id,
    );
    const sportLinks = links.sportLinks.filter(
      (link) => link.entityId === profile.id,
    );
    const searchableText = getSearchableText(profile, links);
    const categoryMatches = filters.subcategoryId
      ? categoryLinks.some(
          (link) =>
            link.subcategoryId === filters.subcategoryId &&
            (!filters.categoryId ||
              link.categoryId === filters.categoryId),
        )
      : !filters.categoryId ||
        categoryLinks.some((link) => link.categoryId === filters.categoryId);

    return (
      queryTerms.every((term) =>
        termAlternatives(term).some((alternative) => searchableText.includes(alternative)),
      ) &&
      (!filters.sportSubcategoryId ||
        sportLinks.some(
          (link) =>
            link.sportSubcategoryId === filters.sportSubcategoryId,
        )) &&
      categoryMatches &&
      (!filters.entityKind || kind === filters.entityKind) &&
      matchesLocation(
        profile,
        profile.id,
        filters.province,
        filters.district,
      )
    );
  });
}
