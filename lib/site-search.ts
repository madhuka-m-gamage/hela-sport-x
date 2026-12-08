import { articles } from "../data/articles";
import { categories } from "../data/taxonomy";
import type { Profile } from "../types/profile";

/*
 * Update 25: one search across the whole site.
 * Every word typed must appear somewhere in the item (name, sport, town…).
 */

export type SearchHit = { title: string; detail: string; href: string };

export type SearchResults = {
  places: SearchHit[];
  placesTotal: number;
  categories: SearchHit[];
  guides: SearchHit[];
  pages: SearchHit[];
};

const sitePages: (SearchHit & { words: string })[] = [
  { title: "Directory", detail: "All places, clubs and organisations", href: "/directory", words: "directory list all places clubs search find" },
  { title: "Categories", detail: "Browse by type of service", href: "/categories", words: "categories browse types" },
  { title: "Guides", detail: "Heat safety, recovery, choosing a coach", href: "/articles", words: "guides articles tips advice heat recovery coach" },
  { title: "Get the app", detail: "Install HELASPORTX and turn on notifications", href: "/app", words: "app install phone home screen notifications download" },
  { title: "For providers", detail: "Add or claim your place for free", href: "/providers", words: "providers owners add list claim business free register" },
  { title: "My account", detail: "Your profiles, photos and settings", href: "/account", words: "account profile login my photos edit settings" },
  { title: "About us", detail: "Who we are, mission and how it works", href: "/about", words: "about us mission vision who how it works" },
  { title: "Contact us", detail: "Send us a message", href: "/contact", words: "contact message help email support" },
  { title: "Report a mistake", detail: "Correct or remove a listing", href: "/report", words: "report mistake wrong remove correct" },
  { title: "Privacy", detail: "How we handle your data", href: "/privacy", words: "privacy data cookies personal information" },
  { title: "Terms", detail: "Rules for using the site", href: "/terms", words: "terms rules conditions" },
];

export function normalise(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function matches(haystack: string, words: string[]) {
  const text = ` ${normalise(haystack)} `;
  return words.every((word) => text.includes(word));
}

export function searchSite(query: string, profiles: Profile[]): SearchResults {
  const words = normalise(query).split(" ").filter((word) => word.length > 0);
  const empty = { places: [], placesTotal: 0, categories: [], guides: [], pages: [] };
  if (words.length === 0) return empty;

  const placeHits = profiles.filter((profile) =>
    matches(
      [
        profile.name,
        profile.alternative_name,
        profile.name_si,
        profile.name_ta,
        profile.sport_or_service,
        profile.subcategory,
        profile.city,
        profile.district,
        profile.province,
      ]
        .filter(Boolean)
        .join(" "),
      words,
    ),
  );

  const categoryHits: SearchHit[] = [];
  for (const category of categories) {
    if (matches(`${category.name} ${category.shortDescription}`, words)) {
      categoryHits.push({
        title: category.name,
        detail: category.shortDescription,
        href: `/categories/${category.slug}`,
      });
    }
    for (const sub of category.subcategories) {
      if (matches(sub.name, words)) {
        categoryHits.push({
          title: sub.name,
          detail: `In ${category.name}`,
          href: `/categories/${category.slug}/${sub.slug}`,
        });
      }
    }
  }

  const guideHits = articles
    .filter((article) => matches(`${article.title} ${article.summary} ${article.topic}`, words))
    .map((article) => ({
      title: article.title,
      detail: article.summary,
      href: `/articles/${article.slug}`,
    }));

  const pageHits = sitePages
    .filter((page) => matches(`${page.title} ${page.detail} ${page.words}`, words))
    .map(({ title, detail, href }) => ({ title, detail, href }));

  return {
    places: placeHits.slice(0, 20).map((profile) => ({
      title: profile.name,
      detail: [profile.sport_or_service, profile.city || profile.district].filter(Boolean).join(" · "),
      href: `/directory/${profile.slug}`,
    })),
    placesTotal: placeHits.length,
    categories: categoryHits.slice(0, 12),
    guides: guideHits,
    pages: pageHits,
  };
}
