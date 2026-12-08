/*
 * Update 37: map points for the listing map (components/listing-map.tsx).
 * Kept in a normal file (not "use client") so server pages can use it.
 *
 * Privacy: individual professionals (coaches etc.) never get a pin, and
 * only listings with real coordinates inside Sri Lanka are shown.
 */

export type MapPoint = {
  id: string;
  name: string;
  slug: string;
  lat: number;
  lng: number;
  kind: string;
  place: string;
  status: "VERIFIED" | "CLAIMED" | "UNCLAIMED";
};

/** Turns directory profiles into map points (used by pages and the directory). */
export function toMapPoints(
  profiles: {
    id: string;
    slug: string;
    name: string;
    latitude: number | null;
    longitude: number | null;
    record_type: string;
    city: string | null;
    district: string | null;
    ownership_status: string;
    verification_status: string;
  }[],
): MapPoint[] {
  const kinds: Record<string, string> = {
    facility: "Place / facility",
    club: "Club",
    organization: "Organisation",
    service: "Service",
  };
  return profiles
    .filter(
      (p) =>
        p.record_type !== "professional" &&
        typeof p.latitude === "number" &&
        typeof p.longitude === "number" &&
        p.latitude > 5.5 && p.latitude < 10.2 &&
        p.longitude > 79.3 && p.longitude < 82.2,
    )
    .map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      lat: p.latitude as number,
      lng: p.longitude as number,
      kind: kinds[p.record_type] ?? "Listing",
      place: [p.city, p.district].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", "),
      status: p.verification_status === "VERIFIED" ? "VERIFIED" : p.ownership_status === "CLAIMED" ? "CLAIMED" : "UNCLAIMED",
    }));
}
