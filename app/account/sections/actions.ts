"use server";

import { redirect } from "next/navigation";
import { detailsFromForm } from "../../../lib/profile-details";
import { friendlyError } from "../../../lib/provider-applications";
import { createAuthServerClient } from "../../../lib/supabase/auth-server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/* Update 26b: quick edit. Profile sections go live at once. */
export async function saveListingSections(formData: FormData) {
  const listingId = String(formData.get("listing_id") ?? "");
  if (!UUID.test(listingId)) redirect("/account");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("save_listing_details", {
    p_listing_id: listingId,
    p_details: detailsFromForm(formData),
  });
  if (error) {
    redirect(`/account/sections/${listingId}?error=${encodeURIComponent(friendlyError(error.message))}`);
  }
  redirect(`/account/sections/${listingId}?saved=1`);
}
