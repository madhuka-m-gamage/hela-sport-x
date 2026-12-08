import { getPublicContactsAndNotices } from "../lib/directory-data";
import { getPublicLogo } from "../lib/listing-photos";
import { siteInfo } from "../lib/site-info";
import type { Profile } from "../types/profile";

/*
 * Update 26c: structured data that helps Google understand a profile
 * (name, place, phone, website). Only PUBLIC information is used, and
 * nothing is added that the profile does not already show.
 * Individual coaches get no structured data, to protect their privacy.
 */
const typeByRecord: Partial<Record<Profile["record_type"], string>> = {
  facility: "SportsActivityLocation",
  club: "SportsOrganization",
  organization: "SportsOrganization",
  service: "LocalBusiness",
};

export default async function ProfileJsonLd({
  profile,
  listingId,
}: {
  profile: Profile;
  listingId: string | null;
}) {
  const type = typeByRecord[profile.record_type];
  if (!type) return null;

  const [result, logo] = await Promise.all([
    getPublicContactsAndNotices({ listingId, legacyId: listingId ? null : profile.id }),
    getPublicLogo(listingId),
  ]);
  const contacts = result?.contacts ?? [];
  const first = (kind: string) => contacts.find((c) => c.contactType === kind)?.value;
  const https = (value?: string | null) =>
    value && /^https:\/\//.test(value) ? value : value && /^[\w.-]+\.[a-z]{2,}/i.test(value) ? `https://${value}` : null;

  const sameAs = [
    https(first("WEBSITE")),
    https(first("FACEBOOK")),
    https(first("INSTAGRAM")),
    profile.details?.tiktok_url,
    profile.details?.youtube_url,
  ].filter((value): value is string => Boolean(value));

  const data: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": type,
    name: profile.name,
    url: `${siteInfo.url}/directory/${profile.slug}`,
  };
  if (profile.name_si || profile.name_ta) {
    data.alternateName = [profile.name_si, profile.name_ta].filter(Boolean);
  }
  if (profile.description) data.description = profile.description.slice(0, 300);
  if (profile.city || profile.district || profile.address) {
    data.address = {
      "@type": "PostalAddress",
      ...(profile.address && { streetAddress: profile.address }),
      ...(profile.city && { addressLocality: profile.city }),
      ...(profile.district && { addressRegion: profile.district }),
      addressCountry: "LK",
    };
  }
  if (profile.latitude != null && profile.longitude != null) {
    data.geo = { "@type": "GeoCoordinates", latitude: profile.latitude, longitude: profile.longitude };
  }
  const phone = first("PHONE");
  if (phone) data.telephone = phone;
  if (sameAs.length) data.sameAs = sameAs;
  if (logo) data.logo = logo;
  if (profile.details?.prices && type !== "SportsOrganization") data.priceRange = profile.details.prices.slice(0, 100);

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
