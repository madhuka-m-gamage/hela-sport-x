import { notFound, redirect } from "next/navigation";
import { getMyListings } from "../lib/provider-applications";
import { getMyStaffListings } from "../lib/profile-team";
import { getSignedInUser, needsSecondStep } from "../lib/supabase/auth-server";

/* Update 28: the listing must be one the logged-in person manages. */
export async function requireMyListing(listingId: string) {
  const user = await getSignedInUser();
  if (!user) redirect("/login");
  if (await needsSecondStep()) redirect("/login/verify?next=/account");
  const listing = (await getMyListings()).find((l) => l.listing_id === listingId);
  if (!listing) notFound();
  return listing;
}

/* Update 62: posts, stories and events pages also open for the profile's STAFF. */
export async function requirePostingListing(listingId: string) {
  const user = await getSignedInUser();
  if (!user) redirect("/login");
  if (await needsSecondStep()) redirect("/login/verify?next=/account");
  const [managed, staff] = await Promise.all([getMyListings(), getMyStaffListings()]);
  const listing = managed.find((l) => l.listing_id === listingId) ?? staff.find((l) => l.listing_id === listingId);
  if (!listing) notFound();
  return { listing_id: listing.listing_id, name: listing.name, slug: listing.slug };
}
