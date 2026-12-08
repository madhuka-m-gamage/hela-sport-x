"use server";

import { redirect } from "next/navigation";
import { friendlyError } from "../../lib/provider-applications";
import { createAuthServerClient } from "../../lib/supabase/auth-server";

const SLUG = /^[a-z0-9-]{1,120}$/;
const UUID = /^[0-9a-f-]{36}$/i;

/*
 * Send a claim. The database function checks that the person is logged in,
 * that nobody manages the listing yet and that every field is filled in.
 */
export async function submitClaim(formData: FormData) {
  const slug = String(formData.get("slug") ?? "");
  const listingId = String(formData.get("listing_id") ?? "");
  if (!SLUG.test(slug) || !UUID.test(listingId)) redirect("/directory");

  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("submit_listing_claim", {
    p_listing_id: listingId,
    p_data: {
      claimant_name: String(formData.get("claimant_name") ?? ""),
      claimant_role: String(formData.get("claimant_role") ?? ""),
      proof_method: String(formData.get("proof_method") ?? ""),
      proof_details: String(formData.get("proof_details") ?? ""),
      confirms_authorised: formData.get("confirms_authorised") === "on",
    },
  });

  if (error) {
    redirect(`/claim/${slug}?error=${encodeURIComponent(friendlyError(error.message))}`);
  }
  redirect("/account?claimed=1");
}

export async function withdrawClaim(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) redirect("/account");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("withdraw_listing_claim", { p_id: id });
  if (error) {
    redirect(`/account?error=${encodeURIComponent(friendlyError(error.message))}`);
  }
  redirect("/account");
}
