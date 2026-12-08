import { createPublicServerClient } from "./supabase/server";

/* Update 26b: small public facts about a listing. */

/** True when a manager of this listing confirmed their phone number. */
export async function getPhoneConfirmed(listingId: string | null) {
  if (!listingId) return false;
  const supabase = createPublicServerClient();
  if (!supabase) return false;
  const { data, error } = await supabase.rpc("listing_phone_confirmed", { p_listing_id: listingId });
  return !error && data === true;
}

export type LiveAd = {
  id: string;
  advertiser_name: string;
  title: string;
  body: string | null;
  link_url: string | null;
};

/** Ads that are approved, in date and switched on. Empty while ads are OFF. */
export async function getLiveAds(placement: "HOME" | "DIRECTORY" | "PROFILE") {
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("ads")
    .select("id, advertiser_name, title, body, link_url")
    .eq("placement", placement)
    .limit(2);
  if (error || !data) return [];
  return data as LiveAd[];
}
