import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import HomeEvents from "../components/home-events";
import AdSlot from "../components/ad-slot";
import HomeStories from "../components/home-stories";
import HomeUpcoming from "../components/home-upcoming";
import SearchSuggest from "../components/search-suggest";
import { Icon, ListingCard, SectionHeader, sortForDisplay } from "../components/premium-ui";
import { categories } from "../data/taxonomy";
import { locationOptions } from "../data/directory-options";
import { homeEvents, homeSports, sriLankaToday, stillOn } from "../data/home-content";
import { getDirectoryDataset } from "../lib/directory-data";
import { allDistricts } from "../lib/districts";
import { getOpenJobs, getUpcomingEvents } from "../lib/events-jobs";
import { findSiteImage } from "../lib/site-images";
import { ARENA_GAMES } from "../lib/arena";
import { siteInfo } from "../lib/site-info";

// A descriptive title for Google and link previews (the brand name alone says little).
export const metadata: Metadata = {
  title: { absolute: "HELASPORTX: Find Sports Coaches, Gyms, Clubs and Events in Sri Lanka" },
  alternates: { canonical: "/" },
};

/** Tells Google the site's name and that it has a search box (sitelinks search). */
const websiteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${siteInfo.url}/#website`,
      name: siteInfo.name,
      url: siteInfo.url,
      inLanguage: "en-LK",
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${siteInfo.url}/search?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": `${siteInfo.url}/#organization`,
      name: siteInfo.name,
      url: siteInfo.url,
      logo: `${siteInfo.url}/apple-icon.png`,
      areaServed: { "@type": "Country", name: "Sri Lanka" },
    },
  ],
};

/*
 * Update 36: HELASPORTX premium home page.
 * Every number on this page is counted from the live directory. Nothing is
 * typed in by hand, so the numbers stay true when the data changes.
 * Update 46: mobile-first clean-up (smaller hero, short category tiles,
 * categories lower down on phones, near-empty categories hidden) and new
 * AI-generated illustrations (labelled as such).
 * Update 50: premium mobile home (one-line search, swipe slider, big photo
 * tiles, listings you can swipe sideways, floating bottom bar).
 * Update 66: cleaner order. Search first, then one "find" section (quick
 * finds + category chips, no second set of picture tiles), listings,
 * districts, what's on, games, trust, join. Rows swipe sideways on phones
 * so the page is shorter.
 */

/** Categories with fewer listings than this are not shown on the home page. */
const MIN_CATEGORY_COUNT = 5;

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

const quickFinds = [
  { photo: "tile-coaches", label: "Coaches", hint: "Personal and team", href: "/categories/people-professionals/people-professionals-sports-coaches", icon: "people" },
  { photo: "tile-gyms", label: "Gyms", hint: "Fitness centres", href: "/categories/places-facilities/places-facilities-gyms", icon: "dumbbell" },
  { photo: "tile-clubs", label: "Clubs", hint: "Join a team", href: "/categories/organisations-academies/organisations-academies-sports-clubs", icon: "shield" },
  { photo: "tile-pools", label: "Pools", hint: "Swim and lessons", href: "/categories/places-facilities/places-facilities-swimming-pools", icon: "wave" },
  { photo: "tile-courts", label: "Courts and grounds", hint: "Places to play", href: "/categories/places-facilities/places-facilities-sports-grounds", icon: "field" },
  { photo: "tile-academies", label: "Academies", hint: "Classes and camps", href: "/categories/organisations-academies/organisations-academies-sports-academies", icon: "cap" },
  { photo: "tile-physio", label: "Physio and health", hint: "Recovery and care", href: "/categories/health-performance/health-performance-physiotherapy", icon: "heart" },
  { photo: "tile-shops", label: "Sports shops", hint: "Kit and gear", href: "/categories/business-commerce/business-commerce-sports-equipment-shops", icon: "bag" },
];

const trustPoints = [
  { icon: "link", title: "Every source is shown", text: "Each listing links to where its information came from, such as an official page, a news report or map data." },
  { icon: "key", title: "Owners can claim", text: "Clubs, gyms and coaches can claim their free profile to add photos, opening hours and contact details." },
  { icon: "check", title: "Verified means checked", text: "The Verified badge appears only after evidence is reviewed. Being found online is not verification." },
];

function formatCount(value: number) {
  return value.toLocaleString("en-US");
}

/* ---------- Live numbers ---------- */

async function HeroStats() {
  await connection(); // events and opportunities depend on today's date
  const [{ profiles, links }, events, jobs] = await Promise.all([
    getDirectoryDataset(),
    getUpcomingEvents({ limit: 200 }),
    getOpenJobs(),
  ]);
  const districts = new Set(profiles.map((profile) => profile.district).filter(Boolean));
  const sports = new Set(links.sportLinks.map((link) => link.sportSubcategoryId));
  // Only opportunities that have not closed yet (closes_on is YYYY-MM-DD).
  const today = new Date().toISOString().slice(0, 10);
  const openJobs = jobs.filter((job) => !job.closes_on || job.closes_on >= today);
  // Real events from our checked list (data/home-content.ts) count too.
  const listedEvents = homeEvents.filter((event) => stillOn(event.until, sriLankaToday())).length;
  const upcoming = events.length + openJobs.length + listedEvents;
  const stats = [
    { icon: "people", value: formatCount(profiles.length), label: "Places, clubs and providers listed" },
    { icon: "pin", value: `${districts.size}`, label: "Districts with listings" },
    { icon: "grid", value: `${sports.size}`, label: "Sports and activities listed" },
    upcoming > 0
      ? { icon: "calendar", value: `${upcoming}`, label: "Upcoming events and open opportunities" }
      : { icon: "key", value: "Free", label: "For owners to list and update" },
  ];
  // Never show a 0: a number that is 0 is swapped for something useful.
  return <StatStrip stats={stats.filter((stat) => stat.value !== "0")} />;
}

function StatStrip({ stats }: { stats: { icon: string; value: string; label: string }[] }) {
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-3xl border border-white/10 bg-[#15243A]/80 shadow-2xl shadow-black/30 backdrop-blur-xl lg:grid-cols-4">
      {stats.map((stat, index) => (
        <div
          key={stat.label}
          className={`flex items-center gap-4 px-4 py-3 sm:px-7 sm:py-6 ${index % 2 === 1 ? "border-l border-white/10" : ""} ${index >= 2 ? "border-t border-white/10 lg:border-t-0" : ""} ${index === 2 ? "lg:border-l" : ""}`}
        >
          <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FF8A36]/10 text-[#FF8A36] sm:flex">
            <Icon name={stat.icon} className="h-6 w-6" />
          </span>
          <span className="min-w-0">
            {stat.value ? (
              <span className="block font-display text-xl font-bold text-white sm:text-3xl">{stat.value}</span>
            ) : (
              <span className="block h-8 w-16 animate-pulse rounded-lg bg-white/10" aria-label="Loading" />
            )}
            <span className="mt-0.5 block text-[11px] leading-4 text-slate-400 sm:text-sm sm:leading-5">{stat.label}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

async function CategoryChipsLive() {
  const { links } = await getDirectoryDataset();
  const counts = new Map<string, Set<string>>();
  for (const link of links.categoryLinks) {
    if (!counts.has(link.categoryId)) counts.set(link.categoryId, new Set());
    counts.get(link.categoryId)?.add(link.entityId);
  }
  return <CategoryChips counts={Object.fromEntries([...counts].map(([id, ids]) => [id, ids.size]))} />;
}

/* Update 66: categories as one slim row of chips under the quick finds
   (before, a second set of big picture tiles). */
function CategoryChips({ counts }: { counts: Record<string, number> }) {
  const known = Object.keys(counts).length > 0;
  // Update 46: hide almost-empty categories so the site does not look empty.
  const shown = known ? categories.filter((c) => (counts[c.id] ?? 0) >= MIN_CATEGORY_COUNT) : categories;
  return (
    <nav aria-label="Browse by category" className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:mt-5 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
      {shown.map((category) => {
        const count = counts[category.id];
        return (
          <Link
            key={category.id}
            href={`/categories/${category.slug}`}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-[#101B2D] transition hover:border-[#FF8A36]"
          >
            <Icon name={categoryIcons[category.slug] ?? "grid"} className="h-4 w-4 text-[#FF8A36]" />
            {category.name}
            {count ? <span className="rounded-full bg-[#F5F7FA] px-2 py-0.5 text-[11px] font-bold text-slate-500">{formatCount(count)}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}

async function FeaturedListings() {
  const { profiles } = await getDirectoryDataset();
  const featured = sortForDisplay(profiles.filter((profile) => profile.district)).slice(0, 8);
  if (featured.length === 0) return null;
  return (
    <ul className="-mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:mt-8 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
      {featured.map((profile) => (
        <li key={profile.id} className="w-[80%] shrink-0 snap-start sm:w-auto">
          <ListingCard profile={profile} />
        </li>
      ))}
    </ul>
  );
}

async function DistrictGrid() {
  const { profiles } = await getDirectoryDataset();
  const counts = new Map<string, number>();
  for (const profile of profiles) {
    if (profile.district) counts.set(profile.district, (counts.get(profile.district) ?? 0) + 1);
  }
  const ranked = [...allDistricts].sort((a, b) => (counts.get(b.name) ?? 0) - (counts.get(a.name) ?? 0)).slice(0, 8);
  return (
    <ul className="-mx-5 mt-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:mt-8 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
      {ranked.map((district, index) => (
        <li key={district.slug} className="w-[44%] shrink-0 snap-start sm:w-auto">
          <Link
            href={`/districts/${district.slug}`}
            className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#1A2840] to-[#101B2D] p-5 transition hover:-translate-y-0.5 hover:border-[#4ade80]/50"
          >
            {findSiteImage(`district-${district.slug}`) && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={findSiteImage(`district-${district.slug}`) ?? ""} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-40 transition duration-500 group-hover:scale-105 group-hover:opacity-50" />
                <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0B1422] via-[#0B1422]/60 to-transparent" />
              </>
            )}
            <span aria-hidden="true" className="absolute -right-6 -top-6 font-display text-7xl font-extrabold text-white/[0.04]">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className="relative flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Icon name="pin" className="h-4 w-4 text-[#FF8A36]" />
              {district.province}
            </span>
            <span className="relative mt-2 font-display text-xl font-bold text-white group-hover:text-[#4ade80]">{district.name}</span>
            <span className="relative mt-1 text-sm text-slate-300">{formatCount(counts.get(district.name) ?? 0)} listed</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/* Update 37: photo collage on the right of the hero (general photos only). */
const collage = [
  { name: "sport-cricket", label: "Cricket" },
  { name: "sport-football", label: "Football" },
  { name: "sport-basketball", label: "Basketball" },
  { name: "sport-swimming", label: "Swimming" },
  { name: "sport-volleyball", label: "Volleyball" },
];

function HeroCollage() {
  const photos = collage
    .map((item) => ({ ...item, src: findSiteImage(item.name) }))
    .filter((item): item is typeof item & { src: string } => Boolean(item.src));
  if (photos.length < 3) return null;
  return (
    <div aria-hidden="true" className="relative hidden h-[430px] lg:block">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-[#FF8A36]/10 blur-2xl" />
      <div className="relative grid h-full grid-cols-2 grid-rows-3 gap-3">
        {photos.slice(0, 5).map((photo, index) => (
          <div
            key={photo.name}
            className={`group relative overflow-hidden rounded-3xl border border-white/10 shadow-2xl shadow-black/40 ${index === 0 ? "row-span-2" : ""}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} alt="" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1422]/70 via-transparent to-transparent" />
            <span className="absolute bottom-3 left-3 rounded-full bg-[#0B1422]/60 px-3 py-1 text-xs font-bold text-white backdrop-blur">
              {photo.label}
            </span>
          </div>
        ))}
      </div>
      <span className="absolute -bottom-6 right-1 text-[10px] text-slate-500">AI-generated illustrations, not photographs</span>
    </div>
  );
}

/* Update 40: javelin game banner. Update 46: moved up, shows all games. */
function GameBanner() {
  return (
    <Link href="/games" className="group mt-12 flex flex-col gap-3 overflow-hidden rounded-3xl bg-gradient-to-r from-[#FF8A36] to-[#ffb27a] p-5 text-[#101B2D] shadow-lg shadow-orange-500/20 sm:mt-14 sm:flex-row sm:items-center sm:justify-between sm:p-8">
      <span>
        <span className="text-xs font-bold uppercase tracking-[0.18em]">Play · {ARENA_GAMES.filter((g) => g.href && !g.hidden).length} free games</span>
        <span className="mt-1 block font-display text-xl font-extrabold sm:text-3xl">Can you beat the javelin world record?</span>
        <span className="mt-1 block text-sm font-semibold opacity-80">98.48 m by Jan Železný. Javelin career with stars and coins, long jump, sprint, hurdles, basketball, rugby, cricket, football, darts, Daam and more.</span>
      </span>
      <span className="inline-flex w-fit items-center gap-2 rounded-xl bg-[#101B2D] px-5 py-3 text-sm font-bold text-white group-hover:bg-[#1A2840]">Play now <span aria-hidden="true">→</span></span>
    </Link>
  );
}

export default function Home() {
  const heroPhoto = findSiteImage("home-hero");
  const districts = locationOptions.flatMap((location) => location.districts).sort((a, b) => a.localeCompare(b));

  return (
    <main className="flex-1 bg-[#F5F7FA] text-slate-900">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }} />
      {/* ---------- Hero: headline, search, popular searches, live numbers ---------- */}
      {/* overflow-x-clip (not hidden) so the search suggestions can open below the banner */}
      <section className="relative isolate overflow-x-clip bg-[#101B2D] text-white">
        {heroPhoto && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={heroPhoto} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-35" fetchPriority="high" />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[#101B2D] via-[#101B2D]/85 to-[#101B2D]/40" />
          </>
        )}
        <div aria-hidden="true" className="absolute -left-40 top-20 -z-10 h-96 w-96 rounded-full bg-[#FF8A36]/10 blur-3xl" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-56 bg-gradient-to-t from-[#101B2D] to-transparent" />

        <div className="mx-auto max-w-7xl px-5 pb-6 pt-6 sm:px-8 sm:pb-10 sm:pt-16 lg:pb-14">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div className="min-w-0">
          <p className="hidden items-center gap-3 text-sm font-bold uppercase tracking-[0.2em] text-slate-300 sm:flex">
            <span className="h-px w-10 shrink-0 bg-[#FF8A36]" aria-hidden="true" />
            Sri Lanka&apos;s all-in-one sports discovery platform
          </p>
          <h1 className="max-w-3xl font-display text-[2rem] font-extrabold leading-[1.05] tracking-tight sm:mt-5 sm:text-7xl">
            Need It in Sport?
            <span className="block text-[#FF8A36]">Find It Here.</span>
          </h1>
          <p className="mt-3 hidden max-w-xl text-base leading-7 text-slate-300 sm:mt-6 sm:block sm:text-lg sm:leading-8">
            Discover coaches, facilities, clubs, professionals, events, courses
            and opportunities across Sri Lanka, with the source of every listing shown.
          </p>

          <form
            action="/directory"
            method="get"
            role="search"
            className="relative z-30 mt-4 flex max-w-3xl flex-row items-center gap-1 rounded-2xl bg-white p-1.5 shadow-2xl shadow-black/30 sm:mt-9 sm:gap-2 sm:rounded-full sm:p-2"
          >
            <label className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 sm:flex-[2] sm:gap-3 sm:px-4">
              <Icon name="search" className="h-5 w-5 shrink-0 text-[#FF8A36]" />
              <span className="sr-only">What are you looking for?</span>
              <SearchSuggest
                placeholder="Coach, gym, pool, club..."
                className="w-full min-w-0 border-0 bg-transparent text-base text-[#101B2D] outline-none placeholder:text-slate-400"
              />
            </label>
            <label className="hidden flex-1 items-center gap-2 border-slate-200 px-4 py-2 sm:flex sm:border-l">
              <Icon name="pin" className="h-5 w-5 shrink-0 text-[#FF8A36]" />
              <span className="sr-only">District</span>
              <select name="district" defaultValue="" className="w-full border-0 bg-transparent text-sm font-semibold text-[#101B2D] outline-none">
                <option value="">All districts</option>
                {districts.map((district) => (
                  <option key={district} value={district}>
                    {district}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              aria-label="Search"
              className="flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FF8A36] px-4 py-2.5 text-base font-bold text-[#101B2D] shadow-lg shadow-orange-500/30 transition hover:bg-[#ff9d57] sm:min-h-12 sm:rounded-full sm:px-8 sm:py-3"
            >
              <Icon name="search" className="h-5 w-5" />
              <span className="hidden sm:inline">Search</span>
            </button>
          </form>

          <nav aria-label="Popular searches" className="-mx-5 mt-3 flex items-center gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:mt-5 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
            <Link
              href="/directory?view=map"
              className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#4ade80] px-3.5 py-1.5 text-sm font-bold text-[#101B2D] transition hover:bg-[#6ee79a]"
            >
              <Icon name="pin" className="h-4 w-4" />
              Map
            </Link>
            <span className="mr-1 hidden shrink-0 text-sm font-semibold text-slate-400 sm:inline">Popular:</span>
            {homeSports.map((sport) => (
              <Link
                key={sport.label}
                href={sport.href}
                className="shrink-0 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-sm font-semibold text-slate-200 backdrop-blur transition hover:border-[#4ade80] hover:text-white"
              >
                {sport.label}
              </Link>
            ))}
          </nav>
          </div>
          <HeroCollage />
          </div>

          <div className="mt-5 sm:mt-12">
            <Suspense
              fallback={
                <StatStrip
                  stats={[
                    { icon: "people", value: "", label: "Places, clubs and providers listed" },
                    { icon: "pin", value: "", label: "Districts with listings" },
                    { icon: "grid", value: "", label: "Sports and activities listed" },
                    { icon: "calendar", value: "", label: "Upcoming events and open opportunities" },
                  ]}
                />
              }
            >
              <HeroStats />
            </Suspense>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        {/* ---------- Update 66: one "find" section (quick finds + categories together) ---------- */}
        <section className="mt-6 sm:mt-14" aria-label="What are you looking for?">
          <SectionHeader eyebrow="Find" title="What are you" accent="looking for?" link={{ href: "/categories", label: "All categories" }} />
          <ul className="-mx-5 mt-4 flex snap-x gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:mt-8 sm:grid sm:grid-cols-4 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
            {quickFinds.map((tile) => {
              const photo = findSiteImage(tile.photo);
              return (
                <li key={tile.label} className="w-[40%] shrink-0 snap-start sm:w-auto">
                  <Link
                    href={tile.href}
                    className="group relative flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-2xl bg-[#101B2D] p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-slate-900/10 sm:rounded-3xl sm:p-4"
                  >
                    {photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photo} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    ) : (
                      <span aria-hidden="true" className="absolute right-3 top-3 text-[#4ade80]">
                        <Icon name={tile.icon} className="h-8 w-8" />
                      </span>
                    )}
                    <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0B1422] via-[#0B1422]/45 to-transparent" />
                    <span className="relative min-w-0">
                      <span className="block font-display text-sm font-bold leading-tight text-white drop-shadow sm:text-lg">{tile.label}</span>
                      <span className="mt-0.5 hidden truncate text-xs text-slate-200 sm:block sm:text-sm">{tile.hint}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Suspense fallback={<CategoryChips counts={{}} />}>
            <CategoryChipsLive />
          </Suspense>
          <p className="mt-2 text-[11px] text-slate-400">Pictures are AI-generated illustrations, not photographs.</p>
        </section>

        <section className="mt-10 sm:mt-16" aria-label="Listings to explore">
          <SectionHeader eyebrow="Directory" title="Listings to" accent="explore" link={{ href: "/directory", label: "See all" }} />
          <p className="mt-2 hidden max-w-2xl text-sm leading-6 text-slate-600 sm:block">
            Claimed and verified profiles come first. Every card shows its real
            status: Unclaimed, Claimed or Verified.
          </p>
          <Suspense fallback={<div className="mt-8 h-72 animate-pulse rounded-3xl bg-slate-200/60" aria-label="Loading" />}>
            <FeaturedListings />
          </Suspense>
        </section>

        <Suspense fallback={null}>
          <HomeStories />
        </Suspense>
      </div>

      {/* ---------- Districts band ---------- */}
      <section className="relative mt-12 overflow-hidden bg-[#101B2D] py-10 text-white sm:mt-20 sm:py-16">
        <div aria-hidden="true" className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#4ade80]/10 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
          <SectionHeader dark eyebrow="All 25 districts" title="Explore by" accent="District" link={{ href: "/districts", label: "All 25 districts" }} />
          <Suspense fallback={<div className="mt-8 h-40 animate-pulse rounded-2xl bg-white/5" aria-label="Loading" />}>
            <DistrictGrid />
          </Suspense>
          <p className="mt-4 text-[11px] text-slate-500">District pictures are AI-generated illustrations, not photographs.</p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-5 pb-20 sm:px-8">
        {/* ---------- What's on: events and opportunities together ---------- */}
        <Suspense fallback={null}>
          <HomeUpcoming />
        </Suspense>
        <HomeEvents events={homeEvents} light />

        {/* ---------- Games ---------- */}
        <GameBanner />

        {/* ---------- Trust ---------- */}
        <section className="mt-12 sm:mt-16" aria-label="How listings work">
          <SectionHeader eyebrow="Trust" title="Information you can" accent="check" link={{ href: "/about-listings", label: "How listings work" }} />
          <ul className="mt-5 grid gap-3 sm:mt-8 sm:gap-4 md:grid-cols-3">
            {trustPoints.map((point) => (
              <li key={point.title} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:block sm:rounded-3xl sm:p-7">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#101B2D] text-[#4ade80] sm:h-12 sm:w-12 sm:rounded-2xl">
                  <Icon name={point.icon} className="h-5 w-5 sm:h-6 sm:w-6" />
                </span>
                <span className="min-w-0">
                  <h3 className="font-display text-base font-bold text-[#101B2D] sm:mt-5 sm:text-lg">{point.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-slate-600 sm:mt-2 sm:text-base sm:leading-7">{point.text}</p>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <Suspense fallback={null}>
          <AdSlot placement="HOME" className="mt-14 sm:grid-cols-2" />
        </Suspense>

        {/* ---------- Calls to action ---------- */}
        <section className="mt-12 grid gap-5 sm:mt-16 md:grid-cols-5">
          <div className="relative overflow-hidden rounded-3xl bg-[#101B2D] p-6 md:col-span-3 sm:p-10">
            <div aria-hidden="true" className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#FF8A36]/20 blur-3xl" />
            <p className="relative text-xs font-bold uppercase tracking-[0.18em] text-[#FF8A36]">For clubs, gyms and coaches</p>
            <h2 className="relative mt-3 max-w-md font-display text-2xl font-bold text-white sm:text-4xl">
              Help people find what you offer.
            </h2>
            <p className="relative mt-3 max-w-lg leading-7 text-slate-300">
              Add or claim your free profile, with photos, opening hours,
              WhatsApp and social links.
            </p>
            <div className="relative mt-6 flex flex-wrap gap-3">
              <Link href="/login?next=/account/profile/new" className="rounded-xl bg-[#FF8A36] px-6 py-3 font-bold text-[#101B2D] transition hover:bg-[#ff9d57]">
                List your service free
              </Link>
              <Link href="/providers" className="rounded-xl border border-white/20 px-6 py-3 font-bold text-white transition hover:border-[#4ade80] hover:text-[#4ade80]">
                How it works
              </Link>
            </div>
          </div>
          <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 md:col-span-2 sm:p-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">On your phone</p>
              <h2 className="mt-3 font-display text-2xl font-bold text-[#101B2D]">Get HELASPORTX as an app</h2>
              <p className="mt-2 leading-7 text-slate-600">
                Install it like an app and turn on notifications for new events
                and news. Free, no app store needed.
              </p>
            </div>
            <Link href="/app" className="mt-6 inline-flex w-fit rounded-xl bg-[#101B2D] px-6 py-3 font-bold text-white transition hover:bg-[#1A2840]">
              Get the app
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
