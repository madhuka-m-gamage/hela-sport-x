"use server";

import { redirect } from "next/navigation";
import { friendlyError } from "../../../../lib/provider-applications";
import { createAuthServerClient } from "../../../../lib/supabase/auth-server";

/* Update 62: the profile owner adds or removes helpers; a helper can leave. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function addProfileHelper(formData: FormData) {
  const listingId = String(formData.get("listing_id") ?? "");
  if (!UUID.test(listingId)) redirect("/account");
  const back = `/account/team/${listingId}`;
  const email = String(formData.get("email") ?? "").trim().slice(0, 200);
  const role = String(formData.get("role") ?? "");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("listing_team_add", { p_listing_id: listingId, p_email: email, p_role: role });
  redirect(error ? `${back}?error=${encodeURIComponent(friendlyError(error.message))}` : `${back}?done=added`);
}

export async function removeProfileHelper(formData: FormData) {
  const listingId = String(formData.get("listing_id") ?? "");
  const membershipId = String(formData.get("membership_id") ?? "");
  const leaving = formData.get("leaving") === "yes";
  if (!UUID.test(listingId) || !UUID.test(membershipId)) redirect("/account");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("listing_team_remove", { p_listing_id: listingId, p_membership_id: membershipId });
  if (error) redirect(`/account/team/${listingId}?error=${encodeURIComponent(friendlyError(error.message))}`);
  redirect(leaving ? "/account?left=1" : `/account/team/${listingId}?done=removed`);
}
