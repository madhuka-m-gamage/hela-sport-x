import { locationOptions } from "./directory-options";
import type { Location } from "../types/relationships";

const country: Location = {
  id: "country-sri-lanka",
  name: "Sri Lanka",
  level: "COUNTRY",
  parentId: null,
};

export const locations: Location[] = [
  country,
  ...locationOptions.flatMap((province) => {
    const provinceId = `province-${slugify(province.province)}`;

    return [
      {
        id: provinceId,
        name: province.province,
        level: "PROVINCE" as const,
        parentId: country.id,
      },
      ...province.districts.map((district) => ({
        id: `district-${slugify(district)}`,
        name: district,
        level: "DISTRICT" as const,
        parentId: provinceId,
      })),
    ];
  }),
];

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
