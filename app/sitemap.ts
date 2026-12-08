import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { articles } from "../data/articles";
import { availableLanguages } from "../data/article-translations";
import { categories } from "../data/taxonomy";
import { getDirectoryDataset } from "../lib/directory-data";
import { allDistricts } from "../lib/districts";
import { getOpenJobs, getUpcomingEvents } from "../lib/events-jobs";
import { getSupportRequests } from "../lib/support";
import { tools } from "../lib/tools";
import { siteInfo } from "../lib/site-info";

// The list of public pages that Google should know about.
// Private pages (account, admin, login) are never listed.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection(); // build the list when Google asks, so new profiles appear
  const base = siteInfo.url;
  const page = (
    path: string,
    priority: number,
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] = "weekly",
  ) => ({ url: `${base}${path}`, priority, changeFrequency });

  const mainPages = [
    page("/", 1, "daily"),
    page("/directory", 0.9, "daily"),
    page("/categories", 0.8),
    page("/districts", 0.8),
    page("/events", 0.8, "daily"),
    page("/jobs", 0.7, "daily"),
    page("/support", 0.6, "daily"),
    page("/tools", 0.8, "monthly"),
    ...tools.map((tool) => page(`/tools/${tool.slug}`, 0.7, "monthly")),
    page("/articles", 0.8),
    page("/providers", 0.5, "monthly"),
    page("/about", 0.6, "monthly"),
    page("/contact", 0.4, "yearly"),
    page("/app", 0.5, "monthly"),
    page("/about-listings", 0.3, "monthly"),
    page("/privacy", 0.2, "yearly"),
    page("/faq", 0.5, "monthly"),
    page("/safety", 0.4, "yearly"),
    page("/terms", 0.2, "yearly"),
    page("/report", 0.2, "yearly"),
    page("/games", 0.7, "weekly"),
    page("/play", 0.6, "daily"),
    page("/play/career", 0.6, "monthly"),
    page("/play/rooms", 0.6, "monthly"),
    page("/play/athlete", 0.5, "monthly"),
    page("/play/career/stage", 0.5, "monthly"),
    page("/play/career/standing", 0.5, "monthly"),
    page("/play/sprint", 0.5, "monthly"),
    page("/play/hurdles", 0.5, "monthly"),
    page("/play/longjump", 0.5, "monthly"),
    page("/play/longjump/rooms", 0.4, "monthly"),
    page("/play/agility", 0.5, "monthly"),
    page("/play/pitch", 0.5, "monthly"),
    page("/play/cricket", 0.5, "monthly"),
    page("/play/football", 0.5, "monthly"),
    page("/play/basketball", 0.5, "monthly"),
    page("/play/rugby", 0.5, "monthly"),
    page("/play/darts", 0.5, "monthly"),
    page("/play/reaction", 0.5, "monthly"),
    page("/play/daam", 0.5, "monthly"),
    page("/play/memory", 0.5, "monthly"),
  ];

  const categoryPages = categories.flatMap((category) => [
    page(`/categories/${category.slug}`, 0.7),
    ...category.subcategories.map((subcategory) =>
      page(`/categories/${category.slug}/${subcategory.slug}`, 0.6),
    ),
  ]);

  const guidePages = articles.flatMap((article) => {
    const translations = availableLanguages(article.slug);
    const languages = Object.fromEntries([
      ["en", `${base}/articles/${article.slug}`],
      ...translations.map((language) => [language, `${base}/articles/${article.slug}/${language}`]),
    ]);
    return [
      { ...page(`/articles/${article.slug}`, 0.7, "monthly"), alternates: { languages } },
      ...translations.map((language) => ({
        ...page(`/articles/${article.slug}/${language}`, 0.6, "monthly"),
        alternates: { languages },
      })),
    ];
  });

  let eventAndJobPages: MetadataRoute.Sitemap = [];
  try {
    const [events, jobs, requests] = await Promise.all([getUpcomingEvents({ limit: 500 }), getOpenJobs(), getSupportRequests()]);
    eventAndJobPages = [
      ...events.filter((e) => e.status === "APPROVED").map((e) => page(`/events/${e.slug}`, 0.6, "weekly")),
      ...jobs.map((j) => page(`/jobs/${j.slug}`, 0.5, "weekly")),
      ...requests.map((r) => page(`/support/${r.slug}`, 0.4, "weekly")),
    ];
  } catch {
    // listed next time
  }

  let profilePages: MetadataRoute.Sitemap = [];
  try {
    const { profiles } = await getDirectoryDataset();
    profilePages = profiles.map((profile) => page(`/directory/${profile.slug}`, 0.6));
  } catch {
    // If the database is unreachable, the other pages are still listed.
  }

  const districtPages = allDistricts.map((district) => page(`/districts/${district.slug}`, 0.7));

  return [...mainPages, ...categoryPages, ...districtPages, ...eventAndJobPages, ...guidePages, ...profilePages];
}
