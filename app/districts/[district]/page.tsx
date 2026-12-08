import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ListingMap from "../../../components/listing-map";
import { Icon, ListingCard, SectionHeader, sortForDisplay } from "../../../components/premium-ui";
import { toMapPoints } from "../../../lib/map-points";
import { photoCredits } from "../../../data/photo-credits";
import { categories } from "../../../data/taxonomy";
import { getDirectoryDataset } from "../../../lib/directory-data";
import { allDistricts, findDistrict } from "../../../lib/districts";
import { featuredSports, findSiteImage, sportImage } from "../../../lib/site-images";
import { siteInfo } from "../../../lib/site-info";

/*
 * Update 36: premium district page.
 * All counts come from the live directory. The background photo is a
 * general sports photo for the look of the page only, never a photo of a
 * listed venue.
 */

type Props = { params: Promise<{ district: string }> };

const categoryIcons: Record<string, string> = {
  "people-professionals": "people",
  "sports-activities": "ball",
  "places-facilities": "field",
  "organisations-academies": "shield",
  "health-performance": "heart",
  "events-opportunities": "calendar",
  "business-commerce": "bag",
  "media-technology-community": "megaphone",
};

const typeTabs = [
  { label: "All", type: "" },
  { label: "Places", type: "facility" },
  { label: "Clubs", type: "club" },
  { label: "Coaches and professionals", type: "professional" },
  { label: "Health services", type: "service" },
  { label: "Organisations", type: "organization" },
];

export function generateStaticParams() {
  return allDistricts.map((district) => ({ district: district.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { district: slug } = await params;
  const district = findDistrict(slug);
  if (!district) return {};
  return {
    title: `Sports, fitness and coaches in ${district.name}`,
    description: `Find sports clubs, gyms, coaches, pools, courts and health services in ${district.name} District, ${district.province} Province, Sri Lanka.`,
    alternates: { canonical: `/districts/${district.slug}` },
  };
}

function formatCount(value: number) {
  return value.toLocaleString("en-US");
}

async function DistrictStats({ name }: { name: string }) {
  const { profiles, links } = await getDirectoryDataset();
  const here = profiles.filter((profile) => profile.district === name);
  const ids = new Set(here.map((profile) => profile.id));
  const sports = new Set(links.sportLinks.filter((link) => ids.has(link.entityId)).map((link) => link.sportSubcategoryId));
  const stats = [
    { icon: "pin", value: formatCount(here.length), label: "Places and providers" },
    { icon: "field", value: formatCount(here.filter((p) => p.record_type === "facility").length), label: "Places and facilities" },
    { icon: "shield", value: formatCount(here.filter((p) => p.record_type === "club").length), label: "Clubs" },
    { icon: "ball", value: formatCount(sports.size), label: "Sports listed" },
    { icon: "key", value: formatCount(here.filter((p) => p.ownership_status === "CLAIMED").length), label: "Claimed by owners" },
  ];
  return <StatRow stats={stats} />;
}

function StatRow({ stats }: { stats: { icon: string; value: string; label: string }[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {stats.map((stat) => (
        <li key={stat.label} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#15243A]/80 px-4 py-4 backdrop-blur">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF8A36]/10 text-[#FF8A36]">
            <Icon name={stat.icon} className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            {stat.value ? (
              <span className="block font-display text-2xl font-bold text-white">{stat.value}</span>
            ) : (
              <span className="block h-7 w-12 animate-pulse rounded bg-white/10" aria-label="Loading" />
            )}
            <span className="block text-xs leading-4 text-slate-400">{stat.label}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

async function DistrictBody({ name, province }: { name: string; province: string }) {
  const { profiles, links } = await getDirectoryDataset();
  const here = profiles.filter((profile) => profile.district === name);
  const ids = new Set(here.map((profile) => profile.id));
  const directoryLink = `/directory?district=${encodeURIComponent(name)}`;

  const categoryCounts = categories
    .map((category) => ({
      category,
      count: new Set(
        links.categoryLinks.filter((link) => ids.has(link.entityId) && link.categoryId === category.id).map((link) => link.entityId),
      ).size,
    }))
    .filter((row) => row.count > 0);

  const sportsCategory = categories.find((category) => category.id === "sports-activities");
  const sportCounts = (sportsCategory?.subcategories ?? [])
    .map((sport) => ({
      sport,
      count: links.sportLinks.filter((link) => ids.has(link.entityId) && link.sportSubcategoryId === sport.id).length,
    }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count);

  const featured = sortForDisplay(here).slice(0, 12);
  const neighbours = allDistricts.filter((d) => d.province === province && d.name !== name);
  const unclaimed = here.filter((p) => p.ownership_status !== "CLAIMED").length;
  const points = toMapPoints(here);

  return (
    <>
      {/* ---------- Categories ---------- */}
      {/* Update 67: categories as one row of small buttons, the listings straight after */}
      <section className="mx-auto max-w-7xl px-5 pt-5 sm:px-8 sm:pt-12" aria-label={`What you can find in ${name}`}>
        <SectionHeader eyebrow="Browse" title="Explore sport in" accent={name} link={{ href: "/categories", label: "All categories" }} />
        {categoryCounts.length === 0 ? (
          <p className="mt-6 text-slate-600">No listings have been added in {name} yet.</p>
        ) : (
          <ul className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:mt-5 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
            <li className="shrink-0">
              <Link href={directoryLink} className="inline-flex items-center gap-1.5 rounded-full bg-[#101B2D] px-3.5 py-2 text-sm font-bold text-white">
                All <span className="rounded-full bg-[#4ade80] px-2 py-0.5 text-[11px] text-[#101B2D]">{formatCount(here.length)}</span>
              </Link>
            </li>
            {categoryCounts.map(({ category, count }) => (
              <li key={category.id} className="shrink-0">
                <Link
                  href={`${directoryLink}&category=${category.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#101B2D] transition hover:border-[#FF8A36]"
                >
                  <Icon name={categoryIcons[category.slug] ?? "grid"} className="h-4 w-4 text-[#FF8A36]" />
                  {category.name}
                  <span className="rounded-full bg-[#F5F7FA] px-2 py-0.5 text-[11px] font-bold text-slate-500">{formatCount(count)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ---------- Listings ---------- */}
      <section className="mx-auto max-w-7xl px-5 pt-8 sm:px-8 sm:pt-16" aria-label={`Listings in ${name}`}>
        <SectionHeader eyebrow="Directory" title="Featured in" accent={name} />
        <nav aria-label="Listing types" className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:mt-6 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
          {typeTabs.map((tab) => (
            <Link
              key={tab.label}
              href={tab.type ? `${directoryLink}&type=${tab.type}` : directoryLink}
              className={
                tab.type
                  ? "shrink-0 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-[#101B2D] hover:text-[#101B2D]"
                  : "shrink-0 rounded-full bg-[#4ade80] px-4 py-2 text-sm font-bold text-[#101B2D]"
              }
            >
              {tab.label}
            </Link>
          ))}
        </nav>

        {featured.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-slate-600">
            <p className="font-display text-lg font-bold text-[#101B2D]">No listings yet in {name}.</p>
            <p className="mt-2">
              Do you run a club, gym or coaching service here?{" "}
              <Link href="/login?next=/account/profile/new" className="font-bold text-emerald-700 underline">
                Add it for free
              </Link>
              .
            </p>
          </div>
        ) : (
          <>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
              {featured.map((profile) => (
                <li key={profile.id}>
                  <ListingCard profile={profile} />
                </li>
              ))}
            </ul>
            <div className="mt-8 flex justify-center">
              <Link
                href={directoryLink}
                className="inline-flex items-center gap-2 rounded-full border-2 border-[#FF8A36] px-7 py-3 font-bold text-[#101B2D] transition hover:bg-[#FF8A36]"
              >
                Search and filter all {formatCount(here.length)} in {name}
                <Icon name="arrow" className="h-4 w-4" />
              </Link>
            </div>
          </>
        )}
      </section>

      {/* ---------- Map ---------- */}
      {points.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pt-16 sm:px-8" aria-label={`Map of ${name}`}>
          <SectionHeader eyebrow="Map" title="On the map in" accent={name} link={{ href: `${directoryLink}&view=map`, label: "Open the full map" }} />
          <p className="mt-3 text-sm text-slate-600">
            {formatCount(points.length)} of {formatCount(here.length)} listings in {name} have a map location. Tap a pin for details.
          </p>
          <div className="mt-6">
            <ListingMap points={points} height={460} />
          </div>
        </section>
      )}

      {/* ---------- Sports ---------- */}
      {sportCounts.length > 0 && (
        <section className="mx-auto max-w-7xl px-5 pt-16 sm:px-8" aria-label={`Sports in ${name}`}>
          <SectionHeader eyebrow="Sports" title="Sports played in" accent={name} />
          <ul className="mt-6 flex flex-wrap gap-2">
            {sportCounts.map(({ sport, count }) => (
              <li key={sport.id}>
                <Link
                  href={`${directoryLink}&sport=${sport.id}`}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#101B2D] transition hover:border-[#4ade80] hover:bg-emerald-50"
                >
                  {sport.name}
                  <span className="rounded-full bg-[#101B2D] px-2 py-0.5 text-[11px] font-bold text-white">{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---------- Owners and neighbours ---------- */}
      <section className="mx-auto mt-16 grid max-w-7xl gap-5 px-5 pb-20 sm:px-8 lg:grid-cols-5">
        <div className="relative overflow-hidden rounded-3xl bg-[#101B2D] p-8 lg:col-span-3">
          <div aria-hidden="true" className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#FF8A36]/20 blur-3xl" />
          <p className="relative text-xs font-bold uppercase tracking-[0.18em] text-[#FF8A36]">For owners in {name}</p>
          <h2 className="relative mt-3 font-display text-2xl font-bold text-white sm:text-3xl">Is your club, gym or service listed here?</h2>
          <p className="relative mt-2 max-w-lg leading-7 text-slate-300">
            {unclaimed > 0
              ? `${formatCount(unclaimed)} listings in ${name} are not claimed yet. Claim yours for free to add photos, opening hours and contact details.`
              : `Add your club, gym or coaching service in ${name} for free.`}
          </p>
          <div className="relative mt-6 flex flex-wrap gap-3">
            <Link href={directoryLink} className="rounded-xl bg-[#FF8A36] px-5 py-3 font-bold text-[#101B2D] hover:bg-[#ff9d57]">
              Find and claim your listing
            </Link>
            <Link href="/login?next=/account/profile/new" className="rounded-xl border border-white/20 px-5 py-3 font-bold text-white hover:border-[#4ade80] hover:text-[#4ade80]">
              Add a new profile
            </Link>
          </div>
        </div>
        {neighbours.length > 0 && (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 lg:col-span-2">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">Nearby</p>
            <h2 className="mt-2 font-display text-xl font-bold text-[#101B2D]">Other districts in {province} Province</h2>
            <ul className="mt-5 flex flex-wrap gap-2">
              {neighbours.map((d) => (
                <li key={d.slug}>
                  <Link
                    href={`/districts/${d.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-[#101B2D] hover:text-[#101B2D]"
                  >
                    <Icon name="pin" className="h-3.5 w-3.5 text-[#FF8A36]" />
                    {d.name}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/districts" className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#FF8A36] hover:text-[#ff9d57]">
              All 25 districts <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
        )}
      </section>
    </>
  );
}

export default async function DistrictPage({ params }: Props) {
  const { district: slug } = await params;
  const district = findDistrict(slug);
  if (!district) notFound();

  // A general sports photo for the background (changes from district to district).
  const index = allDistricts.findIndex((d) => d.slug === district.slug);
  // Update 37: a real photo of the district (public/images/district-<name>.jpg) when added.
  const districtPhoto = findSiteImage(`district-${district.slug}`);
  const credit = photoCredits[`district-${district.slug}`];
  const backdrop =
    districtPhoto ?? sportImage(featuredSports[Math.max(index, 0) % featuredSports.length]) ?? findSiteImage("home-hero");

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteInfo.url },
      { "@type": "ListItem", position: 2, name: "Districts", item: `${siteInfo.url}/districts` },
      { "@type": "ListItem", position: 3, name: district.name, item: `${siteInfo.url}/districts/${district.slug}` },
    ],
  };

  return (
    <main className="flex-1 bg-[#F5F7FA] text-slate-900">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />

      {/* ---------- Hero ---------- */}
      <section className="relative isolate overflow-hidden bg-[#101B2D] text-white">
        {backdrop && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={backdrop} alt="" className={`absolute inset-y-0 right-0 -z-20 h-full w-full object-cover lg:w-[62%] ${districtPhoto ? "opacity-90" : "opacity-60"}`} fetchPriority="high" />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[#101B2D] via-[#101B2D]/90 to-[#101B2D]/30" />
          </>
        )}
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-[#101B2D] to-transparent" />
        <div aria-hidden="true" className="absolute -left-32 -top-20 -z-10 h-80 w-80 rounded-full bg-[#4ade80]/10 blur-3xl" />

        {districtPhoto && credit && (
          <p className="absolute bottom-2 right-3 z-10 text-[10px] text-white/60">{credit}</p>
        )}
        <div className="mx-auto max-w-7xl px-5 pb-5 pt-4 sm:px-8 sm:pb-12 sm:pt-10">
          <nav aria-label="Breadcrumb" className="hidden items-center gap-2 text-sm text-slate-400 sm:flex">
            <Link href="/" className="hover:text-white">Home</Link>
            <span aria-hidden="true">›</span>
            <Link href="/districts" className="hover:text-white">Districts</Link>
            <span aria-hidden="true">›</span>
            <span className="text-white">{district.name}</span>
          </nav>

          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:mt-6 sm:text-6xl">
            {district.name} <span className="italic text-[#4ade80]">District</span>
          </h1>
          <p className="mt-1 text-sm font-semibold text-slate-200 sm:mt-3 sm:text-lg">{district.province} Province, Sri Lanka</p>
          <p className="mt-2 hidden max-w-2xl leading-7 text-slate-300 sm:block">
            Discover coaches, gyms, clubs, academies, sports facilities, health and
            performance services and events across {district.name}.
          </p>

          <form
            action="/directory"
            method="get"
            role="search"
            className="mt-4 flex max-w-3xl flex-row items-center gap-1 rounded-2xl bg-white p-1.5 shadow-2xl shadow-black/30 sm:mt-7 sm:gap-2 sm:rounded-full sm:p-2"
          >
            <input type="hidden" name="district" value={district.name} />
            <label className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5">
              <Icon name="search" className="h-5 w-5 shrink-0 text-[#FF8A36]" />
              <span className="sr-only">Search in {district.name}</span>
              <input
                name="q"
                placeholder={`Search in ${district.name}`}
                className="w-full border-0 bg-transparent text-base text-[#101B2D] outline-none placeholder:text-slate-400"
              />
            </label>
            <button
              type="submit"
              aria-label="Search"
              className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FF8A36] px-4 py-3 font-bold text-[#101B2D] transition hover:bg-[#ff9d57] sm:rounded-full sm:px-8 sm:py-3.5"
            >
              <span className="hidden sm:inline">Search</span> <Icon name="arrow" className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-8 hidden sm:block">
            <Suspense
              fallback={
                <StatRow
                  stats={[
                    { icon: "pin", value: "", label: "Places and providers" },
                    { icon: "field", value: "", label: "Places and facilities" },
                    { icon: "shield", value: "", label: "Clubs" },
                    { icon: "ball", value: "", label: "Sports listed" },
                    { icon: "key", value: "", label: "Claimed by owners" },
                  ]}
                />
              }
            >
              <DistrictStats name={district.name} />
            </Suspense>
          </div>
        </div>
      </section>

      <Suspense fallback={<div className="mx-auto mt-12 h-64 max-w-7xl animate-pulse rounded-3xl bg-slate-200/60" aria-label="Loading" />}>
        <DistrictBody name={district.name} province={district.province} />
      </Suspense>
    </main>
  );
}
