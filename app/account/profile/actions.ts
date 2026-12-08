"use server";

import { redirect } from "next/navigation";
import { detailsFromForm } from "../../../lib/profile-details";
import { friendlyError } from "../../../lib/provider-applications";
import { createAuthServerClient } from "../../../lib/supabase/auth-server";

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function ticked(formData: FormData, key: string) {
  return formData.get(key) === "true";
}

function validId(value: string) {
  return /^[0-9a-f-]{36}$/i.test(value) ? value : null;
}

/** Save a new or existing draft, then show the preview. */
export async function saveApplication(formData: FormData) {
  const id = validId(text(formData, "id"));
  const [categoryId = "", subcategoryId = ""] = text(formData, "category").split("|");
  const [province = "", district = ""] = text(formData, "location").split("|");

  const data = {
    provider_type: text(formData, "provider_type"),
    profile_kind: text(formData, "profile_kind"),
    name: text(formData, "name"),
    category_id: categoryId,
    subcategory_id: subcategoryId,
    sport_or_service: text(formData, "sport_or_service"),
    description: text(formData, "description"),
    province,
    district,
    city: text(formData, "city"),
    address: text(formData, "address"),
    public_phone: text(formData, "public_phone"),
    public_email: text(formData, "public_email"),
    website_url: text(formData, "website_url"),
    source_url: text(formData, "source_url"),
    whatsapp_number: text(formData, "whatsapp_number"),
    facebook_url: text(formData, "facebook_url"),
    instagram_url: text(formData, "instagram_url"),
    opening_hours: text(formData, "opening_hours"),
    confirms_adult: ticked(formData, "confirms_adult"),
    confirms_authorised: ticked(formData, "confirms_authorised"),
    consents_public_display: ticked(formData, "consents_public_display"),
    accepts_terms: ticked(formData, "accepts_terms"),
  };

  const supabase = await createAuthServerClient();
  const { data: savedId, error } = await supabase.rpc("save_provider_application", {
    p_id: id,
    p_data: data,
  });

  if (error || typeof savedId !== "string") {
    const message = encodeURIComponent(friendlyError(error?.message ?? ""));
    redirect(id ? `/account/profile/${id}/edit?error=${message}` : `/account/profile/new?error=${message}`);
  }

  // Update 26: profile sections are saved right after the main details.
  const { error: detailsError } = await supabase.rpc("save_application_details", {
    p_id: savedId,
    p_details: detailsFromForm(formData),
  });
  if (detailsError) {
    const message = encodeURIComponent(friendlyError(detailsError.message));
    redirect(`/account/profile/${savedId}/edit?error=${message}`);
  }

  redirect(`/account/profile/${savedId}?saved=1`);
}

export async function submitApplication(formData: FormData) {
  const id = validId(text(formData, "id"));
  if (!id) redirect("/account");

  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("submit_provider_application", { p_id: id });
  if (error) {
    redirect(`/account/profile/${id}?error=${encodeURIComponent(friendlyError(error.message))}`);
  }
  redirect(`/account/profile/${id}?sent=1`);
}

export async function withdrawApplication(formData: FormData) {
  const id = validId(text(formData, "id"));
  if (!id) redirect("/account");

  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("withdraw_provider_application", { p_id: id });
  if (error) {
    redirect(`/account/profile/${id}?error=${encodeURIComponent(friendlyError(error.message))}`);
  }
  redirect("/account");
}

function validListingId(formData: FormData) {
  return validId(text(formData, "listing_id"));
}

/** Start (or continue) an edit request for a published profile. */
export async function startListingUpdate(formData: FormData) {
  const listingId = validListingId(formData);
  if (!listingId) redirect("/account");

  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("start_listing_update", {
    p_listing_id: listingId,
  });
  if (error || typeof data !== "string") {
    redirect(`/account?error=${encodeURIComponent(friendlyError(error?.message ?? ""))}`);
  }
  redirect(`/account/profile/${data}/edit`);
}

/** Take my profile offline at once (it is hidden, not deleted). */
export async function hideListing(formData: FormData) {
  const listingId = validListingId(formData);
  if (!listingId) redirect("/account");

  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("hide_my_listing", { p_listing_id: listingId });
  if (error) {
    redirect(`/account?error=${encodeURIComponent(friendlyError(error.message))}`);
  }
  redirect("/account?hidden=1");
}

/** Put my hidden profile back online. */
export async function showListing(formData: FormData) {
  const listingId = validListingId(formData);
  if (!listingId) redirect("/account");

  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("show_my_listing", { p_listing_id: listingId });
  if (error) {
    redirect(`/account?error=${encodeURIComponent(friendlyError(error.message))}`);
  }
  redirect("/account?shown=1");
}
