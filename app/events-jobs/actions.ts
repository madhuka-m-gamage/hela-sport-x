"use server";

import { redirect } from "next/navigation";
import { friendlyError } from "../../lib/provider-applications";
import { createAuthServerClient } from "../../lib/supabase/auth-server";

/* Update 28: owners add events and jobs; the administrator reviews them. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();

export async function saveEvent(formData: FormData) {
  const listingId = text(formData, "listing_id");
  const id = text(formData, "id");
  if (!UUID.test(listingId) || (id && !UUID.test(id))) redirect("/account");
  const back = `/account/events/${listingId}`;
  const startDate = text(formData, "start_date");
  const startTime = text(formData, "start_time") || "08:00";
  const endDate = text(formData, "end_date");
  const endTime = text(formData, "end_time") || "18:00";
  const data = {
    title: text(formData, "title"),
    description: text(formData, "description"),
    event_type: text(formData, "event_type"),
    sport: text(formData, "sport"),
    starts_at: startDate ? `${startDate}T${startTime}:00+05:30` : "",
    ends_at: endDate ? `${endDate}T${endTime}:00+05:30` : "",
    venue_name: text(formData, "venue_name"),
    district: text(formData, "district"),
    city: text(formData, "city"),
    price_text: text(formData, "price_text"),
    registration_url: text(formData, "registration_url"),
    for_kids: formData.get("for_kids") === "true" ? "true" : "false",
  };
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("save_event", { p_id: id || null, p_listing_id: listingId, p_data: data });
  if (error) redirect(`${back}?error=${encodeURIComponent(friendlyError(error.message))}`);
  redirect(`${back}?done=${encodeURIComponent("Saved. Our team checks it, then it appears in the calendar.")}`);
}

export async function cancelEvent(formData: FormData) {
  const id = text(formData, "id");
  const listingId = text(formData, "listing_id");
  if (!UUID.test(id) || !UUID.test(listingId)) redirect("/account");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("cancel_event", { p_id: id });
  const back = `/account/events/${listingId}`;
  redirect(error ? `${back}?error=${encodeURIComponent(error.message)}` : `${back}?done=${encodeURIComponent("Event cancelled.")}`);
}

export async function saveJob(formData: FormData) {
  const listingId = text(formData, "listing_id");
  const id = text(formData, "id");
  if (!UUID.test(listingId) || (id && !UUID.test(id))) redirect("/account");
  const back = `/account/jobs/${listingId}`;
  const data = {
    title: text(formData, "title"),
    job_type: text(formData, "job_type"),
    employment: text(formData, "employment"),
    district: text(formData, "district"),
    city: text(formData, "city"),
    description: text(formData, "description"),
    requirements: text(formData, "requirements"),
    pay_text: text(formData, "pay_text"),
    apply_url: text(formData, "apply_url"),
    apply_email: text(formData, "apply_email"),
    apply_whatsapp: text(formData, "apply_whatsapp"),
    closes_on: text(formData, "closes_on"),
    works_with_children: formData.get("works_with_children") === "true" ? "true" : "false",
    no_fee: formData.get("no_fee") === "true" ? "true" : "false",
  };
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("save_job", { p_id: id || null, p_listing_id: listingId, p_data: data });
  if (error) redirect(`${back}?error=${encodeURIComponent(friendlyError(error.message))}`);
  redirect(`${back}?done=${encodeURIComponent("Saved. Our team checks it, then it appears on the Jobs page.")}`);
}

export async function closeJob(formData: FormData) {
  const id = text(formData, "id");
  const listingId = text(formData, "listing_id");
  if (!UUID.test(id) || !UUID.test(listingId)) redirect("/account");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("close_job", { p_id: id });
  const back = `/account/jobs/${listingId}`;
  redirect(error ? `${back}?error=${encodeURIComponent(error.message)}` : `${back}?done=${encodeURIComponent("Job closed.")}`);
}

export async function reviewItem(formData: FormData) {
  const kind = text(formData, "kind");
  const id = text(formData, "id");
  const approve = text(formData, "decision") === "APPROVE";
  if (!UUID.test(id) || !["EVENT", "JOB"].includes(kind)) redirect("/admin/events-jobs");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("review_event_or_job", {
    p_kind: kind,
    p_id: id,
    p_approve: approve,
    p_message: text(formData, "message"),
  });
  redirect(
    `/admin/events-jobs?${error ? "error" : "done"}=${encodeURIComponent(error ? error.message : approve ? "Approved and public." : "Rejected. The owner sees your reason.")}`,
  );
}

export async function removeItem(formData: FormData) {
  const kind = text(formData, "kind");
  const id = text(formData, "id");
  if (!UUID.test(id) || !["EVENT", "JOB"].includes(kind)) redirect("/admin/events-jobs");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("remove_event_or_job", { p_kind: kind, p_id: id });
  redirect(`/admin/events-jobs?${error ? "error" : "done"}=${encodeURIComponent(error ? error.message : "Removed from the website.")}`);
}
