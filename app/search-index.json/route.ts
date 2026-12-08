import { cacheLife } from "next/cache";
import { getDirectoryDataset } from "../../lib/directory-data";

/*
 * A small list of every public listing (name, address, type) that the
 * search box uses to suggest results while someone types. It is made once
 * and kept for an hour, so typing never waits for the database.
 */
export type SearchIndexEntry = {
  /** Listing address under /directory/ */
  s: string;
  /** Name */
  n: string;
  /** Sport or service */
  k?: string;
  /** Town and district */
  p?: string;
  /** Other names (alternative, Sinhala, Tamil) used only for matching */
  a?: string;
};

async function buildIndex(): Promise<SearchIndexEntry[]> {
  "use cache";
  cacheLife("hours");
  const { profiles } = await getDirectoryDataset();
  return profiles.map((p) => {
    const place = [p.city, p.district].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
    const other = [p.alternative_name, p.name_si, p.name_ta].filter(Boolean).join(" ");
    const entry: SearchIndexEntry = { s: p.slug, n: p.name };
    const sport = (p.sport_or_service ?? "").replace(/[\s,;]+$/, "").trim();
    if (sport) entry.k = sport;
    if (place) entry.p = place;
    if (other) entry.a = other;
    return entry;
  });
}

export async function GET() {
  return Response.json(await buildIndex(), {
    headers: { "Cache-Control": "public, max-age=600, stale-while-revalidate=3600" },
  });
}
