import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import DirectoryBrowser from "../../components/directory-browser";
import AdSlot from "../../components/ad-slot";
import { getDirectoryDataset } from "../../lib/directory-data";
import type { Profile } from "../../types/profile";

/*
 * The directory sends every listing to the browser so search and filters
 * work instantly. Only the fields the cards, filters, search and map use are
 * sent: the full details stay on each listing's own page. This keeps the
 * page much smaller, so it opens faster on mobile data.
 */
const browserFields = [
  "id", "slug", "name", "alternative_name", "name_si", "name_ta", "category", "record_type",
  "subcategory", "sport_or_service", "description", "country", "province", "district", "city",
  "address", "latitude", "longitude", "source_type", "research_status", "listing_status",
  "ownership_status", "verification_status", "contact_flags", "logo_url", "rating", "cover_url",
  "updated_at",
] as const satisfies readonly (keyof Profile)[];

function forBrowser(profile: Profile): Profile {
  const slim: Record<string, unknown> = {};
  for (const field of browserFields) {
    const value = profile[field];
    // Empty fields are left out entirely: the browser treats them the same.
    if (value !== null && value !== undefined && value !== "") slim[field] = value;
  }
  if (typeof slim.description === "string") slim.description = slim.description.slice(0, 240);
  const audience = profile.details?.audience;
  if (audience?.length) slim.details = { audience };
  return slim as Profile;
}

// Update 60c: own title and description for search engines and shared links.
export const metadata: Metadata = {
  title: "Sports directory: clubs, grounds, gyms and coaches in Sri Lanka",
  description:
    "Search sports clubs, grounds, pools, gyms, academies and coaches across all 25 districts of Sri Lanka. Each listing shows its source and status.",
  alternates: { canonical: "/directory" },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const tabClass =
  "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-bold transition";
const activeTab = "border-emerald-700 bg-emerald-700 text-white";
const idleTab =
  "border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:text-emerald-800";

// Reads the listings from Supabase (falls back to the built-in records if
// the database cannot be reached), then shows the same browser as before,
// with tabs that separate federations from facilities.
async function DirectoryResults({ searchParams }: { searchParams: SearchParams }) {
  const [{ profiles, links, source }, params] = await Promise.all([
    getDirectoryDataset(),
    searchParams,
  ]);
  const kind = typeof params.kind === "string" ? params.kind : "";

  const tabs = [
    { label: "All", value: "" },
    { label: "Places", value: "FACILITY" },
    { label: "Clubs", value: "CLUB" },
    { label: "Organisations", value: "ORGANIZATION" },
    { label: "Health", value: "HEALTH_PERFORMANCE_SERVICE" },
  ];

  return (
    <>
      <nav aria-label="Listing type" className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
        {tabs.map((tab) => (
          <Link
            key={tab.value || "all"}
            href={tab.value ? `/directory?kind=${tab.value}` : "/directory"}
            className={`${tabClass} shrink-0 ${kind === tab.value ? activeTab : idleTab}`}
            aria-current={kind === tab.value ? "page" : undefined}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      {source !== "database" && (
        <p className="mb-4 text-sm text-amber-800">
          Showing a saved copy of the listings (the database could not be reached).
        </p>
      )}
      {/* key: start the filters fresh when the tab changes */}
      <DirectoryBrowser key={kind || "all"} profiles={profiles.map(forBrowser)} links={links} />
      <Suspense fallback={null}>
        <AdSlot placement="DIRECTORY" className="mt-8 sm:grid-cols-2" />
      </Suspense>
    </>
  );
}

export default function DirectoryPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="flex-1 bg-[#F5F7FA] text-slate-950">
      <section className="relative overflow-hidden bg-[#101B2D] text-white"><div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_18%,rgba(52,211,153,0.24),transparent_32%),radial-gradient(circle_at_12%_100%,rgba(74,222,128,0.2),transparent_36%)]"/><div className="relative mx-auto max-w-7xl px-5 py-5 sm:px-8 sm:py-16"><p className="hidden text-xs font-extrabold uppercase tracking-[0.18em] text-[#4ade80] sm:block">Sri Lanka sports directory</p><h1 className="max-w-3xl font-display text-2xl font-black tracking-tight sm:mt-3 sm:text-5xl">Discover the people and places <span className="text-[#4ade80]">behind sport.</span></h1><p className="mt-4 hidden max-w-2xl text-base leading-7 text-slate-300 sm:block">Explore sports facilities, clubs, organisations and services across the island. Check each listing&apos;s source and status before making contact.</p><div className="mt-7 hidden flex-wrap gap-3 sm:flex"><Link href="/categories" className="rounded-xl bg-emerald-300 px-5 py-3 text-sm font-extrabold text-emerald-950 transition hover:bg-emerald-200">Explore categories →</Link><Link href="/about-listings" className="rounded-xl border border-white/20 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10">How listings work</Link></div></div></section>
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-8 sm:py-10">
        {/* Update 67: results first (the second "Browse the directory" title is gone) */}

        <Suspense
          fallback={
            <div aria-busy="true" aria-label="Loading the directory">
              <div className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white" />
              <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }, (_, i) => (
                  <li key={i} className="flex h-36 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <span className="w-20 animate-pulse bg-slate-100" />
                    <span className="flex flex-1 flex-col gap-2 p-4">
                      <span className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                      <span className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                      <span className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          }
        >
          <DirectoryResults searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
