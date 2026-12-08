import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Suspense } from "react";
import ListingContactDetails from "../../../components/listing-contact-details";
import {
  evidenceStatusLabels,
  listingStatusLabels,
  ownershipStatusLabels,
  researchStatusLabels,
  sourceTypeLabels,
  verificationStatusLabels,
} from "../../../data/directory-options";
import { seedProfiles } from "../../../data/seed-profiles";
import { getDirectoryEntity } from "../../../data/directory-entities";
import { categories } from "../../../data/taxonomy";
import { getListingDetail } from "../../../lib/directory-data";
import ShareButtons from "../../../components/share-buttons";
import ListingGallery, { CoverPattern, ListingCover } from "../../../components/listing-gallery";
import OwnerBar from "../../../components/owner-bar";
import {
  AthleteSection,
  hasAthlete,
  ClubSection,
  CoachSection,
  OfferSection,
  OtherLanguages,
  PricesSection,
  ProgrammesSection,
  ServicesSection,
} from "../../../components/profile-sections";
import ProfileActions from "../../../components/profile-actions";
import ListingReviews from "../../../components/listing-reviews";
import ListingStatsTracker from "../../../components/listing-stats-tracker";
import ListingCoverButtons from "../../../components/listing-cover-buttons";
import ProfileTabs, { ProfileTabsFallback } from "../../../components/profile-tabs";
import PhoneBadge from "../../../components/phone-badge";
import AdSlot from "../../../components/ad-slot";
import ProfileJsonLd from "../../../components/profile-json-ld";
import ProfileEventsJobs from "../../../components/profile-events-jobs";
import ProfileSupport from "../../../components/profile-support";
import { FollowButton, HighlightsRow, LogoWithStories, ProfilePosts } from "../../../components/profile-social";
import { districtSlug } from "../../../lib/districts";
import {
  audienceOptions,
  labelsFor,
  languageOptions,
  levelOptions,
} from "../../../lib/profile-details";
import { LetterTile } from "../../../components/listing-logo";
import { mailtoLink, siteInfo } from "../../../lib/site-info";
import ListingMap from "../../../components/listing-map";
import { Icon, StatusBadge } from "../../../components/premium-ui";
import { generalPhotoFor } from "../../../lib/general-photos";
import { toMapPoints } from "../../../lib/map-points";

// Update 4: profile pages are read from the database (with the built-in
// data as a fallback). Pages for the original records are prepared in
// advance; pages for new listings added in Supabase are made on request.
/*
 * Old listing addresses that were renamed (for example to fix a typo).
 * If the old address no longer exists in the database, visitors and Google
 * are sent to the new one. While the old one still exists it is shown as
 * normal, so the database can be changed at any time.
 */
const renamedSlugs: Record<string, string> = {
  "mlaith-de-silva-1900db": "malith-de-silva-1900db",
};

export function generateStaticParams() {
  return seedProfiles
    .filter((profile) => profile.listing_status === "PUBLIC")
    .map((profile) => ({ slug: profile.slug }));
}

// Update 60c: each listing gets its own title and description (only from its real data).
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getListingDetail(slug);
  if (!detail) return { title: "Listing not found", robots: { index: false } };
  const p = detail.profile;
  const sport = (p.sport_or_service ?? "").replace(/[\s,;]+$/, "").trim();
  const place = p.city ?? p.district ?? "";
  const title = [p.name, sport && sport.toLowerCase() !== p.name.toLowerCase() ? sport : "", place].filter(Boolean).join(", ");
  const about = (p.description ?? "").replace(/\s+/g, " ").trim();
  const description = about
    ? about.length > 155 ? `${about.slice(0, 152).replace(/\s+\S*$/, "")}…` : about
    : `${p.name}${sport ? `: ${sport}` : ""}${place ? ` in ${place}` : ""}, Sri Lanka. Contact details, location and more on HELASPORTX.`;
  return {
    title,
    description,
    alternates: { canonical: `/directory/${p.slug}` },
    openGraph: { title: `${title} | HELASPORTX`, description, url: `/directory/${p.slug}` },
  };
}

export default function DirectoryProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="flex-1 bg-[#F5F7FA] px-4 pb-28 pt-5 text-slate-900 sm:px-5 sm:py-8">
      <article className="mx-auto max-w-6xl">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
          <Link href="/" className="hover:text-[#101B2D]">Home</Link>
          <span aria-hidden="true">›</span>
          <Link href="/directory" className="font-semibold text-[#101B2D] hover:text-emerald-700">Directory</Link>
        </nav>

        <Suspense
          fallback={
            <p className="mt-8 rounded-3xl border border-slate-200 bg-white p-10 text-sm text-slate-500 shadow-sm">
              Loading profile…
            </p>
          }
        >
          <ProfileBody params={params} />
        </Suspense>
      </article>
    </main>
  );
}

async function ProfileBody({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = await getListingDetail(slug);

  if (!detail) {
    if (renamedSlugs[slug]) permanentRedirect(`/directory/${renamedSlugs[slug]}`);
    notFound();
  }

  const { profile } = detail;
  const researchStatus =
    profile.research_status ??
    getDirectoryEntity(profile.id)?.researchStatus ??
    "RESEARCH_CANDIDATE";

  // Links to categories the website does not know are skipped.
  const taxonomyLinks = detail.categoryLinks.flatMap((link) => {
    const category = categories.find(
      (candidate) => candidate.id === link.categoryId,
    );
    if (!category) return [];
    const subcategory = category.subcategories.find(
      (candidate) => candidate.id === link.subcategoryId,
    );

    return [
      {
        category,
        label: subcategory?.name ?? category.name,
        href: subcategory
          ? `/categories/${category.slug}/${subcategory.slug}`
          : `/categories/${category.slug}`,
        relationship: link.relationship,
      },
    ];
  });

  const place = [profile.city, profile.district, profile.province]
    .filter(Boolean)
    .join(", ");

  const details = profile.details ?? {};
  const mapQuery = [profile.name, profile.address, profile.city, profile.district, "Sri Lanka"]
    .filter(Boolean)
    .join(", ");
  // Update 38b: tidy owner-typed text (no trailing commas or spaces).
  const tidy = (text: string | null | undefined) => (text ?? "").replace(/[\s,;]+$/, "").trim();
  const shortLine = [tidy(profile.sport_or_service), profile.city ?? profile.district].filter(Boolean).join(" · ");
  const quickFacts = [
    details.prices && ["Prices", details.prices],
    details.audience?.length && ["Good for", labelsFor(audienceOptions, details.audience).slice(0, 3).join(" · ")],
    details.languages?.length && ["Languages", labelsFor(languageOptions, details.languages).join(" · ")],
    details.levels?.length && ["Levels", labelsFor(levelOptions, details.levels).slice(0, 3).join(" · ")],
    details.trial_available && ["Trial", "Trial session available"],
    details.open_to_members && ["Membership", "Welcomes new members"],
    details.service_kind && ["Service", details.service_kind === "CLINICAL" ? "Clinical" : "Wellness"],
  ].filter(Boolean).slice(0, 4) as [string, string][];

  // Update 38: sport chips under the name (from "Sports and Activities" links).
  const sportChips = taxonomyLinks.filter((link) => link.category.id === "sports-activities");
  // Update 38: map pin only for places with real coordinates; never for individuals.
  const mapPoints = toMapPoints([profile]);
  const directionsUrl = mapPoints.length
    ? `https://www.google.com/maps/dir/?api=1&destination=${mapPoints[0].lat},${mapPoints[0].lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;

  return (
    <>
    <OwnerBar listingId={detail.listingId} />
    <ListingStatsTracker listingId={detail.listingId} />
    <Suspense fallback={null}>
      <ProfileJsonLd profile={profile} listingId={detail.listingId} />
    </Suspense>

    {/* Top part: cover, logo, name, badges, quick facts and buttons */}
    <section className="relative mt-4 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg shadow-slate-900/5">
      {/* Update 49: Back, Share and Save on the cover */}
      <ListingCoverButtons slug={profile.slug} name={profile.name} url={`${siteInfo.url}/directory/${profile.slug}`} />
      <Suspense fallback={<CoverPattern />}>
        <ListingCover listingId={detail.listingId} fallback={generalPhotoFor(profile)} />
      </Suspense>

      <div className="px-5 pb-6 sm:px-8">
        <div className="relative z-10 -mt-12 flex flex-wrap items-start gap-x-4 gap-y-2 sm:-mt-16 sm:gap-x-6">
          <Suspense fallback={<LetterTile name={profile.name} />}>
            <LogoWithStories listingId={detail.listingId} name={profile.name} />
          </Suspense>
          <div className="min-w-[14rem] flex-1 pb-1 pt-1 sm:pt-[4.5rem]">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-bold uppercase tracking-widest text-[#FF8A36]">{profile.category}</p>
              <StatusBadge profile={profile} />
            </div>
            <h1 translate="no" className="notranslate mt-1.5 font-display text-3xl font-extrabold leading-tight tracking-tight text-[#0B1422] sm:text-4xl">{profile.name}</h1>
            {(details.name_si || details.name_ta) && (
              <p className="mt-1 text-base font-semibold text-slate-600">
                {details.name_si && <span lang="si">{details.name_si}</span>}
                {details.name_si && details.name_ta && " · "}
                {details.name_ta && <span lang="ta">{details.name_ta}</span>}
              </p>
            )}
            {shortLine && <p className="mt-1 text-slate-600">{shortLine}</p>}
          </div>
        </div>

        <p className="mt-4 flex items-start gap-2 text-slate-700">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mt-0.5 shrink-0 text-[#FF8A36]" aria-hidden="true">
            <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
            <circle cx="12" cy="10" r="2.5" />
          </svg>
          <span>
            {profile.address ? <span translate="no" className="notranslate">{`${profile.address}${place ? ", " : ""}`}</span> : ""}
            {place || "Location not added yet"}
            {profile.district && (
              <>
                {" · "}
                <Link href={`/districts/${districtSlug(profile.district)}`} className="font-semibold text-emerald-700 underline">
                  More in {profile.district}
                </Link>
              </>
            )}
          </span>
        </p>

        {sportChips.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-2" aria-label="Sports and services">
            {sportChips.slice(0, 4).map((chip) => (
              <li key={chip.href}>
                <Link href={chip.href} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3.5 py-1.5 text-sm font-semibold text-[#101B2D] transition hover:bg-emerald-50 hover:text-emerald-800">
                  <Icon name="ball" className="h-4 w-4 text-[#FF8A36]" />
                  {chip.label}
                </Link>
              </li>
            ))}
            {sportChips.length > 4 && (
              <li><a href="#overview" className="inline-flex rounded-full bg-slate-100 px-3.5 py-1.5 text-sm font-semibold text-slate-600 hover:bg-slate-200">+{sportChips.length - 4} more</a></li>
            )}
          </ul>
        )}

        <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
          {profile.ownership_status === "CLAIMED" ? (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-800">Managed by the owner</span>
          ) : (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">Not yet confirmed by the owner</span>
          )}
          {profile.verification_status === "VERIFIED" && (
            <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-800">{verificationStatusLabels.VERIFIED}</span>
          )}
          <Suspense fallback={null}>
            <PhoneBadge listingId={detail.listingId} />
          </Suspense>
          {details.works_with_children && (
            <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-900">Works with children</span>
          )}
        </div>

        {quickFacts.length > 0 && (
          <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {quickFacts.map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-slate-200 bg-[#F5F7FA] px-4 py-3">
                <dt className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</dt>
                <dd className="mt-1 text-sm font-bold text-slate-900">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        <Suspense fallback={null}>
          <HighlightsRow listingId={detail.listingId} name={profile.name} />
        </Suspense>

        <div className="mt-4">
          <Suspense fallback={null}>
            <FollowButton listingId={detail.listingId} slug={profile.slug} />
          </Suspense>
        </div>

        <Suspense fallback={null}>
          <ProfileActions
            listingId={detail.listingId}
            legacyId={detail.listingId ? null : profile.id}
            mapQuery={mapQuery}
            directionsUrl={directionsUrl}
            details={details}
          />
        </Suspense>
      </div>

      <Suspense fallback={<ProfileTabsFallback />}>
        <ProfileTabs listingId={detail.listingId} details={details} />
      </Suspense>
    </section>

    {/* The parts, each under its tab */}
    <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-5">
        <section id="overview" className="scroll-mt-28 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6" aria-labelledby="about-heading">
          <h2 id="about-heading" className="font-display text-xl font-bold text-[#101B2D]">About</h2>
          {profile.description ? (
            <>
              <p className="mt-3 max-w-3xl whitespace-pre-line text-base leading-7 text-slate-700">{profile.description}</p>
              {profile.evidence_status === "SELF_REPORTED" && (
                <p className="mt-2 text-xs text-slate-500">Written by the profile owner. Not checked by HELASPORTX.</p>
              )}
            </>
          ) : (
            <p className="mt-3 text-sm text-slate-500">No description added yet.</p>
          )}
          <OtherLanguages details={details} />

          {taxonomyLinks.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <h3 className="text-sm font-bold text-slate-800">Listed under</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {taxonomyLinks.map((link) => (
                  <li key={`${link.category.id}:${link.label}`}>
                    <Link
                      href={link.href}
                      className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <Suspense fallback={null}>
          <ProfilePosts listingId={detail.listingId} slug={profile.slug} />
        </Suspense>

        <Suspense fallback={null}>
          <ProfileEventsJobs listingId={detail.listingId} />
        </Suspense>

        <Suspense fallback={null}>
          <ProfileSupport listingId={detail.listingId} />
        </Suspense>

        <OfferSection details={details} />
        <ProgrammesSection details={details} />
        <ClubSection details={details} />
        <ServicesSection details={details} />
        <AthleteSection details={details} />

        <Suspense fallback={null}>
          <ListingGallery listingId={detail.listingId} name={profile.name} />
        </Suspense>

        <CoachSection details={details} />

        {/* Update 60: reviews (not on personal athlete profiles, unless they also coach) */}
        {(!hasAthlete(details) || details.open_to_coaching) && (
          <Suspense fallback={null}>
            <ListingReviews listingId={detail.listingId} slug={profile.slug} name={profile.name} />
          </Suspense>
        )}

        <section id="contact" className="scroll-mt-28 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
          <Suspense fallback={<p className="text-sm text-slate-500">Loading contact details…</p>}>
            <ListingContactDetails
              listingId={detail.listingId}
              legacyId={detail.listingId ? null : profile.id}
            />
          </Suspense>
        </section>
      </div>

      <aside className="min-w-0 space-y-5">
        {/* Update 49: why you can trust this listing, in one look */}
        <section className="rounded-3xl bg-[#101B2D] p-5 text-white" aria-labelledby="trust-heading">
          <p id="trust-heading" className="text-xs font-bold uppercase tracking-[0.16em] text-[#4ade80]">Why you can trust this</p>
          <p className="mt-2 text-sm leading-6 text-slate-200">
            {profile.verification_status === "VERIFIED"
              ? "Verified: the owner's evidence was checked by HELASPORTX."
              : profile.ownership_status === "CLAIMED"
                ? "Managed by the owner. Not verified yet."
                : "Made from public information. Not yet confirmed by the owner."}
          </p>
          <p className="mt-2 text-sm text-slate-300">
            {detail.evidence.length > 0 ? (
              <a href="#sources" className="font-bold text-white underline decoration-white/30 underline-offset-4 hover:text-[#4ade80]">
                {detail.evidence.length} {detail.evidence.length === 1 ? "source" : "sources"} shown below ↓
              </a>
            ) : (
              "Details added by the owner."
            )}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Checked: {profile.source_checked_at ?? "date not recorded"} ·{" "}
            <Link href={`/report/listing/${profile.slug}`} className="underline hover:text-white">Report a problem</Link>
          </p>
        </section>

        {profile.record_type !== "professional" && (
          <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white" aria-labelledby="location-heading">
            <div className="p-5 pb-3">
              <h2 id="location-heading" className="flex items-center gap-2 font-display text-lg font-bold text-[#101B2D]">
                <Icon name="pin" className="h-5 w-5 text-[#FF8A36]" /> Location
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                {[profile.address, place].filter(Boolean).join(", ") || "Location not added yet"}
              </p>
            </div>
            {mapPoints.length > 0 ? (
              <div className="px-3">
                <ListingMap points={mapPoints} height={220} />
              </div>
            ) : (
              <p className="mx-5 rounded-2xl bg-[#F5F7FA] px-4 py-3 text-xs text-slate-500">
                No exact map location yet. The owner can add it after claiming.
              </p>
            )}
            <div className="p-5 pt-4">
              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#101B2D] px-4 py-3 text-sm font-bold text-white hover:bg-[#1A2840]"
              >
                <Icon name="arrow" className="h-4 w-4" />
                {mapPoints.length > 0 ? "Get directions" : "Search on Google Maps"}
              </a>
            </div>
          </section>
        )}

        <PricesSection details={details} />

        <section className="rounded-3xl border border-orange-200 bg-orange-50 p-5" aria-labelledby="safety-heading">
          <h2 id="safety-heading" className="font-extrabold text-orange-950">
            {details.works_with_children ? "For parents" : "Stay safe"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-orange-900">
            {details.works_with_children
              ? "Meet in public places, stay during your child's sessions and ask for references."
              : "Meet in public places and check details before you pay."}
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-bold">
            <Link href={`/report/listing/${profile.slug}`} className="text-orange-900 underline">
              Report this listing
            </Link>
            <Link href="/safety" className="text-orange-900 underline">
              Safety and helplines
            </Link>
          </div>
        </section>

        {profile.ownership_status === "UNCLAIMED" && (
          <section className="relative overflow-hidden rounded-3xl bg-[#101B2D] p-6 text-white">
            <div aria-hidden="true" className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-[#FF8A36]/20 blur-2xl" />
            <p className="relative text-xs font-bold uppercase tracking-[0.16em] text-[#FF8A36]">For the owner</p>
            <p className="relative mt-2 font-display text-xl font-bold">Is this your organisation or business?</p>
            <p className="relative mt-2 text-sm leading-6 text-slate-300">
              This listing was made from public information. Claim it free to
              add your phone number, description, website and photos.
            </p>
            <div className="relative mt-5 flex flex-wrap items-center gap-4">
              <Link
                href={`/claim/${profile.slug}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF8A36] px-4 py-2.5 text-sm font-bold text-[#101B2D] hover:bg-[#ff9d57]"
              >
                Claim this listing <span aria-hidden="true">→</span>
              </Link>
              <a
                className="text-sm font-semibold text-slate-300 underline decoration-slate-500 underline-offset-4 hover:text-white"
                href={mailtoLink(
                  `Removal request: ${profile.name}`,
                  `Listing: ${profile.name} (/directory/${profile.slug})\n\nPlease remove this listing. My connection to it:\n`,
                )}
              >
                Ask us to remove it
              </a>
            </div>
          </section>
        )}

        <div id="share" className="scroll-mt-28 rounded-3xl border border-slate-200 bg-white p-5">
          <ShareButtons
            url={`${siteInfo.url}/directory/${profile.slug}`}
            text={`${profile.name} on HELASPORTX:`}
            label="Share this profile"
          />
        </div>

        <Suspense fallback={null}>
          <AdSlot placement="PROFILE" />
        </Suspense>
      </aside>
    </div>

    {profile.duplicate_review_status === "POSSIBLE_DUPLICATE" && (
      <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
        This listing may be a duplicate of another one. We are checking it.
      </p>
    )}

    <details id="sources" className="mt-5 scroll-mt-28 rounded-3xl border border-slate-200 bg-white p-5" open={detail.evidence.length > 0 && profile.ownership_status !== "CLAIMED"}>
      <summary className="cursor-pointer font-display text-lg font-bold text-[#101B2D]">
        Sources: where this information comes from
      </summary>
      <div className="mt-3 space-y-3 text-sm leading-6 text-slate-600">
        <p>
          {researchStatusLabels[researchStatus]} ·{" "}
          {listingStatusLabels[profile.listing_status]} ·{" "}
          {ownershipStatusLabels[profile.ownership_status]} ·{" "}
          {verificationStatusLabels[profile.verification_status]}
        </p>
        <p>
          Evidence: {evidenceStatusLabels[profile.evidence_status]} · Source type:{" "}
          {sourceTypeLabels[profile.source_type] ?? "Source-listed record"} · Checked:{" "}
          {profile.source_checked_at ?? "date not recorded"}
        </p>
        <ul className="space-y-2">
          {detail.evidence.map((record) => (
            <li key={record.id}>
              <a
                className="break-all font-semibold text-emerald-700 underline decoration-emerald-200 underline-offset-4 hover:text-emerald-800"
                href={record.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {record.label} ↗
              </a>
              <span className="block text-xs text-slate-500">
                {evidenceStatusLabels[record.evidenceStatus]} · Checked:{" "}
                {record.checkedAt ?? "date not recorded"}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs">
          A source shows that the record appears there. It does not prove
          current services, prices, opening times or a partnership with
          HELASPORTX.
        </p>
      </div>
    </details>

    <p className="mt-5 text-sm text-slate-600">
      Something wrong or out of date?{" "}
      <a
        className="font-semibold text-emerald-700 underline decoration-emerald-200 underline-offset-4 hover:text-emerald-800"
        href={mailtoLink(
          `Report a mistake: ${profile.name}`,
          `Listing: ${profile.name} (/directory/${profile.slug})\n\nWhat is wrong or what should change:\n\nSource link that shows the correct information (if you have one):\n`,
        )}
      >
        Report a mistake
      </a>
      .
    </p>
    </>
  );
}
