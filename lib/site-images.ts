import fs from "node:fs";
import path from "node:path";

/*
 * Photos live in the folder  public/images  (see PHOTO-LIST.txt there).
 * A page only shows a photo if the file is really there. If it is missing,
 * the page keeps its normal design, so nothing breaks.
 *
 * Rule: these are general photos for the look of the site. They are never
 * presented as a photo of a specific listed organisation or venue.
 */

const EXTENSIONS = ["jpg", "jpeg", "png", "webp"];

/** The web address of a photo in public/images, or null if it is missing. */
export function findSiteImage(name: string): string | null {
  for (const extension of EXTENSIONS) {
    const file = path.join(
      process.cwd(),
      "public",
      "images",
      `${name}.${extension}`,
    );
    if (fs.existsSync(file)) {
      return `/images/${name}.${extension}`;
    }
  }
  return null;
}

/** "Lawn bowls" -> "lawn-bowls" (used for sport photo file names). */
export function imageSlug(text: string) {
  return text
    .toLocaleLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function categoryImage(categorySlug: string) {
  return findSiteImage(`category-${categorySlug}`);
}

export function sportImage(sport: string) {
  return findSiteImage(`sport-${imageSlug(sport)}`);
}

/** Sports to feature first on the home page, when they are in the directory. */
export const featuredSports = [
  "Cricket",
  "Athletics",
  "Badminton",
  "Hockey",
  "Boxing",
  "Cycling",
  "Gymnastics",
  "Basketball",
];
