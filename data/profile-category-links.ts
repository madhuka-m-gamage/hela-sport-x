import { seedProfiles } from "./seed-profiles";
import { categories } from "./taxonomy";
import type { CategoryId, ProfileCategoryLink } from "../types/taxonomy";

const sportsSubcategoryAliases: Record<string, string> = {
  "Canoeing and kayaking": "Rowing and canoeing",
  "Jeet Kune-Do": "Martial arts and combat sports",
  "Motor sports": "Motorsports",
  "Savate kickboxing": "Martial arts and combat sports",
  Boxing: "Martial arts and combat sports",
  Judo: "Martial arts and combat sports",
  Kudo: "Martial arts and combat sports",
};

// EDITORIAL MAPPING (approved 22 Nov 2026, database migration 004).
// Facility subcategories taken only from the type word in the facility's
// own name. This is our classification, not a fact proven by the source.
// Sports complexes and the race course stay without a subcategory.
const editorialFacilitySubcategories: Record<string, string> = {
  SH042: "Stadiums",
  SH043: "Stadiums",
  SH047: "Stadiums",
  SH048: "Stadiums",
  SH049: "Stadiums",
  SH044: "Indoor sports complexes",
  SH046: "Indoor sports complexes",
  SH045: "Swimming pools",
};

function findSubcategoryId(categoryId: CategoryId, name: string) {
  return categories
    .find((category) => category.id === categoryId)
    ?.subcategories.find((subcategory) => subcategory.name === name)?.id;
}

export const profileCategoryLinks: ProfileCategoryLink[] =
  seedProfiles.flatMap((profile) => {
    const links: ProfileCategoryLink[] = [];

    if (profile.record_type === "organization") {
      const federationSubcategoryId =
        profile.source_type === "DOSD_FEDERATION_DIRECTORY"
          ? findSubcategoryId(
              "organisations-academies",
              "National sports federations",
            )
          : undefined;

      links.push({
        profileId: profile.id,
        categoryId: "organisations-academies",
        relationship: "DIRECT_LISTING",
        ...(federationSubcategoryId && {
          subcategoryId: federationSubcategoryId,
        }),
      });

      if (profile.sport_or_service) {
        const sportsCategory = categories.find(
          (category) => category.id === "sports-activities",
        );
        const subcategoryName =
          sportsSubcategoryAliases[profile.sport_or_service] ??
          profile.sport_or_service;
        const subcategoryId = sportsCategory?.subcategories.find(
          (subcategory) => subcategory.name === subcategoryName,
        )?.id;

        links.push({
          profileId: profile.id,
          categoryId: "sports-activities",
          relationship: "RELATED_SPORT",
          ...(subcategoryId && { subcategoryId }),
        });
      }
    }

    if (profile.record_type === "facility") {
      links.push({
        profileId: profile.id,
        categoryId: "places-facilities",
        relationship: "DIRECT_LISTING",
      });

      const editorialName = editorialFacilitySubcategories[profile.id];
      const editorialSubcategoryId = editorialName
        ? findSubcategoryId("places-facilities", editorialName)
        : undefined;
      if (editorialName && !editorialSubcategoryId) {
        throw new Error(`Unknown facility subcategory: ${editorialName}`);
      }
      if (editorialSubcategoryId) {
        links.push({
          profileId: profile.id,
          categoryId: "places-facilities",
          relationship: "DIRECT_LISTING",
          subcategoryId: editorialSubcategoryId,
        });
      }
    }

    return links;
  });

export function getCategoryProfileIds(categoryId: CategoryId) {
  return new Set(
    profileCategoryLinks
      .filter((link) => link.categoryId === categoryId)
      .map((link) => link.profileId),
  );
}

export function getSubcategoryProfileIds(subcategoryId: string) {
  return new Set(
    profileCategoryLinks
      .filter((link) => link.subcategoryId === subcategoryId)
      .map((link) => link.profileId),
  );
}
