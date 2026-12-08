"use server";

import { redirect } from "next/navigation";
import { createAuthServerClient } from "../../lib/supabase/auth-server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SLUG = /^[a-z0-9-]{1,200}$/;
const REASONS = ["SAFETY_CONCERN", "WRONG_INFORMATION", "CLOSED", "DUPLICATE", "INAPPROPRIATE", "OTHER"];

/* Update 26b: "Report this listing". */
export async function reportListing(formData: FormData) {
  const listingId = String(formData.get("listing_id") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const reason = String(formData.get("reason") ?? "");
  const message = String(formData.get("message") ?? "").slice(0, 1000);
  if (!UUID.test(listingId) || !SLUG.test(slug)) redirect("/directory");
  if (!REASONS.includes(reason)) {
    redirect(`/report/listing/${slug}?error=${encodeURIComponent("Please choose a reason.")}`);
  }
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("submit_listing_report", {
    p_listing_id: listingId,
    p_reason: reason,
    p_message: message,
  });
  if (error) redirect(`/report/listing/${slug}?error=${encodeURIComponent(error.message)}`);
  redirect(`/report/listing/${slug}?sent=1`);
}
