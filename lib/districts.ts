import { locationOptions } from "../data/directory-options";

/* Update 26c: one page per district (25 pages). */

export function districtSlug(name: string) {
  return name.toLowerCase().replace(/\s+/g, "-");
}

export const allDistricts = locationOptions.flatMap((location) =>
  location.districts.map((name) => ({ name, province: location.province, slug: districtSlug(name) })),
);

export function findDistrict(slug: string) {
  return allDistricts.find((district) => district.slug === slug) ?? null;
}
