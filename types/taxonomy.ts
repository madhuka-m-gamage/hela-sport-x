export const categoryIds = [
  "people-professionals",
  "sports-activities",
  "places-facilities",
  "organisations-academies",
  "health-performance",
  "events-opportunities",
  "business-commerce",
  "media-technology-community",
] as const;

export type CategoryId = (typeof categoryIds)[number];

export type CategorySubcategory = {
  id: string;
  slug: string;
  parentCategoryId: CategoryId;
  name: string;
  description?: string;
};

export type CategoryListingMode =
  | "DIRECT_ORGANISATIONS"
  | "DIRECT_FACILITIES"
  | "RELATED_SPORT_ORGANISATIONS"
  | "NO_SUPPORTED_LISTINGS";

export type CategoryDefinition = {
  id: CategoryId;
  slug: CategoryId;
  name: string;
  shortDescription: string;
  description: string;
  icon: string;
  listingMode: CategoryListingMode;
  subcategories: readonly CategorySubcategory[];
};

export type ProfileCategoryLink = {
  profileId: string;
  categoryId: CategoryId;
  relationship: "DIRECT_LISTING" | "RELATED_SPORT";
  subcategoryId?: CategorySubcategory["id"];
};
