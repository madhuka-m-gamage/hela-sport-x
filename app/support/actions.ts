"use server";

import { redirect } from "next/navigation";
import { friendlyError } from "../../lib/provider-applications";
import { createAuthServerClient } from "../../lib/supabase/auth-server";

/* Update 32: organisations ask for support; the administrator reviews. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SLUG = /^[a-z0-9-]{1,200}$/;
const REASONS = ["SAFETY_CONCERN", "WRONG_INFORMATION", "INAPPROPRIATE", "OTHER"];
const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();
const ticked = (formData: FormData, key: string) => (formData.get(key) === "true" ? "true" : "false");

export async function saveSupportRequest(formData: FormData) {
  const listingId = text(formData, "listing_id");
  const id = text(formData, "id");
  if (!UUID.test(listingId) || (id && !UUID.test(id))) redirect("/account");
  const back = `/account/support/${listingId}`;
  const data = {
    title: text(formData, "title"),
    sport: text(formData, "sport"),
    age_group: text(formData, "age_group"),
    athlete_group: text(formData, "athlete_group"),
    athletes_count: text(formData, "athletes_count"),
    need_kind: text(formData, "need_kind"),
    need_details: text(formData, "need_details"),
    achievements: text(formData, "achievements"),
    amount_lkr: text(formData, "amount_lkr"),
    district: text(formData, "district"),
    closes_on: text(formData, "closes_on"),
    parent_consent: ticked(formData, "parent_consent"),
    no_child_details: ticked(formData, "no_child_details"),
    funds_to_organisation: ticked(formData, "funds_to_organisation"),
  };
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("save_support_request", { p_id: id || null, p_listing_id: listingId, p_data: data });
  if (error) redirect(`${back}?error=${encodeURIComponent(friendlyError(error.message))}`);
  redirect(`${back}?done=${encodeURIComponent("Sent. Our team checks it, then it appears on the Support athletes page.")}`);
}

export async function finishSupportRequest(formData: FormData) {
  const id = text(formData, "id");
  const listingId = text(formData, "listing_id");
  if (!UUID.test(id) || !UUID.test(listingId)) redirect("/account");
  const completed = text(formData, "how") === "COMPLETED";
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("finish_support_request", {
    p_id: id,
    p_completed: completed,
    p_note: text(formData, "note").slice(0, 500),
  });
  const back = `/account/support/${listingId}`;
  redirect(
    error
      ? `${back}?error=${encodeURIComponent(friendlyError(error.message))}`
      : `${back}?done=${encodeURIComponent(completed ? "Marked as completed. Thank you for sharing the good news." : "Request closed.")}`,
  );
}

export async function reviewSupportRequest(formData: FormData) {
  const id = text(formData, "id");
  const approve = text(formData, "decision") === "APPROVE";
  if (!UUID.test(id)) redirect("/admin/support");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("review_support_request", {
    p_id: id,
    p_approve: approve,
    p_message: text(formData, "message"),
  });
  redirect(
    `/admin/support?${error ? "error" : "done"}=${encodeURIComponent(error ? error.message : approve ? "Approved and public." : "Rejected. The owner sees your reason.")}`,
  );
}

export async function removeSupportRequest(formData: FormData) {
  const id = text(formData, "id");
  if (!UUID.test(id)) redirect("/admin/support");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("remove_support_request", { p_id: id });
  redirect(`/admin/support?${error ? "error" : "done"}=${encodeURIComponent(error ? error.message : "Removed from the website.")}`);
}

export async function reportSupportRequest(formData: FormData) {
  const id = text(formData, "id");
  const slug = text(formData, "slug");
  const reason = text(formData, "reason");
  if (!UUID.test(id) || !SLUG.test(slug)) redirect("/support");
  const back = `/support/${slug}`;
  if (!REASONS.includes(reason)) redirect(`${back}?error=${encodeURIComponent("Please choose a reason.")}#report`);
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("submit_support_report", {
    p_request_id: id,
    p_reason: reason,
    p_message: text(formData, "message").slice(0, 1000),
  });
  redirect(error ? `${back}?error=${encodeURIComponent(error.message)}#report` : `${back}?reported=1#report`);
}
