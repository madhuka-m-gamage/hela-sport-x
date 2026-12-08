"use server";

import { redirect } from "next/navigation";
import { createAuthServerClient } from "../../lib/supabase/auth-server";

/* Update 60: reviews (write, edit, delete, report, owner reply) and admin show/hide. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SLUG = /^[a-z0-9-]{1,200}$/;

function back(slug: string, kind: "done" | "error", message: string) {
  return `/directory/${slug}?${kind}=${encodeURIComponent(message)}#reviews`;
}

function clean(message: string) {
  return message.replace(/^.*?ERROR:\s*/i, "").slice(0, 200) || "Something went wrong. Please try again.";
}

async function signedIn(next: string) {
  const supabase = await createAuthServerClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return supabase;
}

export async function saveReview(formData: FormData) {
  const listingId = String(formData.get("listing_id") ?? "");
  const slug = String(formData.get("slug") ?? "");
  if (!UUID.test(listingId) || !SLUG.test(slug)) redirect("/directory");
  const supabase = await signedIn(`/directory/${slug}`);
  if (formData.get("agree") !== "yes") redirect(back(slug, "error", "Please tick the box to confirm your review is honest."));
  const { error } = await supabase.rpc("review_save", {
    p_listing_id: listingId,
    p_rating: Number(formData.get("rating") ?? 0),
    p_body: String(formData.get("body") ?? "").slice(0, 1200),
    p_name: String(formData.get("shown_name") ?? "").slice(0, 60),
  });
  redirect(error ? back(slug, "error", clean(error.message)) : back(slug, "done", "Thank you. Your review is saved."));
}

export async function deleteReview(formData: FormData) {
  const listingId = String(formData.get("listing_id") ?? "");
  const slug = String(formData.get("slug") ?? "");
  if (!UUID.test(listingId) || !SLUG.test(slug)) redirect("/directory");
  const supabase = await signedIn(`/directory/${slug}`);
  const { error } = await supabase.rpc("review_delete", { p_listing_id: listingId });
  redirect(error ? back(slug, "error", clean(error.message)) : back(slug, "done", "Your review was deleted."));
}

export async function reportReview(formData: FormData) {
  const reviewId = String(formData.get("review_id") ?? "");
  const slug = String(formData.get("slug") ?? "");
  if (!UUID.test(reviewId) || !SLUG.test(slug)) redirect("/directory");
  const supabase = await signedIn(`/directory/${slug}`);
  const { error } = await supabase.rpc("review_report", {
    p_review_id: reviewId,
    p_reason: String(formData.get("reason") ?? ""),
    p_message: String(formData.get("message") ?? "").slice(0, 500),
  });
  redirect(error ? back(slug, "error", clean(error.message)) : back(slug, "done", "Thank you. Our team will check this review."));
}

export async function replyToReview(formData: FormData) {
  const reviewId = String(formData.get("review_id") ?? "");
  const slug = String(formData.get("slug") ?? "");
  if (!UUID.test(reviewId) || !SLUG.test(slug)) redirect("/directory");
  const supabase = await signedIn(`/directory/${slug}`);
  const { error } = await supabase.rpc("review_reply", {
    p_review_id: reviewId,
    p_reply: String(formData.get("reply") ?? "").slice(0, 1200),
  });
  redirect(error ? back(slug, "error", clean(error.message)) : back(slug, "done", "Your reply is saved."));
}

export async function adminSetReview(formData: FormData) {
  const reviewId = String(formData.get("review_id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!UUID.test(reviewId) || !["PUBLIC", "HIDDEN"].includes(status)) redirect("/admin/reviews");
  const supabase = await signedIn("/admin/reviews");
  const { error } = await supabase.rpc("admin_set_review_status", { p_review_id: reviewId, p_status: status });
  redirect(
    error
      ? `/admin/reviews?error=${encodeURIComponent(clean(error.message))}`
      : `/admin/reviews?done=${encodeURIComponent(status === "HIDDEN" ? "Review hidden." : "Review shown again.")}`,
  );
}
