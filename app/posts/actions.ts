"use server";

import { redirect } from "next/navigation";
import * as webpush from "web-push";
import { friendlyError } from "../../lib/provider-applications";
import { siteInfo } from "../../lib/site-info";
import { createAuthServerClient } from "../../lib/supabase/auth-server";
import { createServiceClient } from "../../lib/supabase/service";

/* Update 27: follow, posts, stories, highlights, "I'm going", districts and trips. */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const SLUG = /^[a-z0-9-]{1,200}$/;

function safeBack(value: FormDataEntryValue | null, fallback: string) {
  const path = String(value ?? "");
  return /^\/[a-z0-9\-\/]*(#[a-z-]+)?$/.test(path) ? path : fallback;
}

/* ---------- follow ---------- */

export async function toggleFollow(formData: FormData) {
  const listingId = String(formData.get("listing_id") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const follow = String(formData.get("follow") ?? "") === "true";
  if (!UUID.test(listingId) || !SLUG.test(slug)) redirect("/directory");
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/login?next=/account`);
  await supabase.rpc("follow_listing", { p_listing_id: listingId, p_follow: follow });
  redirect(safeBack(formData.get("back"), `/directory/${slug}`));
}

/* ---------- "I'm going" ---------- */

export async function toggleGoing(formData: FormData) {
  const postId = String(formData.get("post_id") ?? "");
  const going = String(formData.get("going") ?? "") === "true";
  if (!UUID.test(postId)) redirect("/directory");
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/login?next=/account`);
  await supabase.rpc("set_going", { p_post_id: postId, p_going: going });
  redirect(safeBack(formData.get("back"), "/"));
}

/* ---------- my districts and trip ---------- */

export async function saveMyPlaces(formData: FormData) {
  const districts = formData.getAll("districts").map(String).slice(0, 5);
  const tripDistrict = String(formData.get("trip_district") ?? "");
  const tripUntil = String(formData.get("trip_until") ?? "");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("save_my_districts", { p_districts: districts });
  if (error) redirect(`/account/following?error=${encodeURIComponent(error.message)}`);
  const { error: tripError } = await supabase.rpc("save_travel_plan", {
    p_district: tripDistrict,
    p_until: tripDistrict ? tripUntil || null : null,
  });
  if (tripError) redirect(`/account/following?error=${encodeURIComponent(tripError.message)}`);
  redirect("/account/following?saved=1");
}

/* ---------- owner: posts ---------- */

export async function createPost(formData: FormData) {
  const listingId = String(formData.get("listing_id") ?? "");
  if (!UUID.test(listingId)) redirect("/account");
  const back = `/account/posts/${listingId}`;
  const kind = String(formData.get("kind") ?? "POST");
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const data = {
    kind,
    body: String(formData.get("body") ?? "").slice(0, 500),
    photo_path: String(formData.get("photo_path") ?? ""),
    meeting_place: String(formData.get("meeting_place") ?? ""),
    // Sri Lanka time (+05:30)
    starts_at: date && time ? `${date}T${time}:00+05:30` : "",
    for_kids: formData.get("for_kids") === "true" ? "true" : "false",
  };
  const supabase = await createAuthServerClient();
  const { data: postId, error } = await supabase.rpc("create_listing_post", {
    p_listing_id: listingId,
    p_data: data,
  });
  if (error || typeof postId !== "string") {
    redirect(`${back}?error=${encodeURIComponent(friendlyError(error?.message ?? "Could not post."))}`);
  }
  const notified = await notifyFollowers(postId as string);
  await cleanUpOldStories();
  redirect(`${back}?done=${encodeURIComponent(notified)}`);
}

export async function deletePost(formData: FormData) {
  const postId = String(formData.get("post_id") ?? "");
  if (!UUID.test(postId)) redirect("/account");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("delete_listing_post", { p_post_id: postId });
  const back = safeBack(formData.get("back"), "/account");
  redirect(error ? `${back}?error=${encodeURIComponent(error.message)}` : `${back}?done=${encodeURIComponent("Deleted.")}`);
}

export async function keepInHighlight(formData: FormData) {
  const postId = String(formData.get("post_id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  if (!UUID.test(postId)) redirect("/account");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("add_story_to_highlight", { p_post_id: postId, p_title: title });
  const back = safeBack(formData.get("back"), "/account");
  redirect(
    error
      ? `${back}?error=${encodeURIComponent(error.message)}`
      : `${back}?done=${encodeURIComponent(title ? `Kept in "${title}".` : "Removed from the highlight.")}`,
  );
}

/* ---------- reports ---------- */

export async function reportPost(formData: FormData) {
  const postId = String(formData.get("post_id") ?? "");
  const slug = String(formData.get("slug") ?? "");
  const reason = String(formData.get("reason") ?? "INAPPROPRIATE");
  if (!UUID.test(postId) || !SLUG.test(slug)) redirect("/directory");
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect(`/login?next=/report/listing/${slug}`);
  const { error } = await supabase.rpc("submit_post_report", {
    p_post_id: postId,
    p_reason: ["SAFETY_CONCERN", "INAPPROPRIATE", "WRONG_INFORMATION", "OTHER"].includes(reason) ? reason : "OTHER",
    p_message: String(formData.get("message") ?? "").slice(0, 1000),
  });
  redirect(
    error
      ? `/report/listing/${slug}?error=${encodeURIComponent(error.message)}`
      : `/report/listing/${slug}?sent=1`,
  );
}

/* ---------- administrator ---------- */

export async function reviewPostPhoto(formData: FormData) {
  const postId = String(formData.get("post_id") ?? "");
  const approve = String(formData.get("decision") ?? "") === "APPROVE";
  if (!UUID.test(postId)) redirect("/admin/safety");
  const supabase = await createAuthServerClient();
  const { data, error } = await supabase.rpc("review_post_photo", { p_post_id: postId, p_approve: approve });
  if (error) redirect(`/admin/safety?error=${encodeURIComponent(error.message)}`);
  if (typeof data === "string" && data) {
    await supabase.storage.from("listing-photos").remove([data]);
  }
  redirect(`/admin/safety?done=${encodeURIComponent(approve ? "Photo approved." : "Photo rejected and deleted.")}`);
}

export async function adminRemovePost(formData: FormData) {
  const postId = String(formData.get("post_id") ?? "");
  if (!UUID.test(postId)) redirect("/admin/safety");
  const supabase = await createAuthServerClient();
  const { error } = await supabase.rpc("delete_listing_post", { p_post_id: postId });
  redirect(`/admin/safety?${error ? "error" : "done"}=${encodeURIComponent(error ? error.message : "Post removed.")}`);
}

/* ---------- helpers (server only) ---------- */

async function notifyFollowers(postId: string): Promise<string> {
  const service = createServiceClient();
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!service || !publicKey || !privateKey) return "Posted.";
  try {
    const { data: targets } = await service.rpc("post_push_targets", { p_post_id: postId });
    const list = (targets ?? []) as { endpoint: string; p256dh: string; auth_secret: string }[];
    if (list.length === 0) return "Posted.";
    const { data: post } = await service
      .from("listing_posts")
      .select("kind, body, listing:directory_listings!listing_posts_listing_id_fkey(name, slug)")
      .eq("id", postId)
      .maybeSingle();
    const row = post as unknown as { kind: string; body: string; listing: { name: string; slug: string } | null } | null;
    if (!row?.listing) return "Posted.";
    webpush.setVapidDetails(siteInfo.url, publicKey, privateKey);
    const payload = JSON.stringify({
      title: row.kind === "ACTIVITY" ? `${row.listing.name}: join us` : row.listing.name,
      body: row.body.slice(0, 120),
      url: `/directory/${row.listing.slug}#posts`,
    });
    let delivered = 0;
    for (let i = 0; i < list.length; i += 50) {
      const results = await Promise.allSettled(
        list.slice(i, i + 50).map((t) =>
          webpush.sendNotification({ endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth_secret } }, payload, {
            TTL: 60 * 60 * 24,
            urgency: "normal",
          }),
        ),
      );
      delivered += results.filter((r) => r.status === "fulfilled").length;
    }
    return `Posted. Sent to ${delivered} ${delivered === 1 ? "device" : "devices"}.`;
  } catch {
    return "Posted.";
  }
}

async function cleanUpOldStories() {
  const service = createServiceClient();
  if (!service) return;
  try {
    const { data } = await service.rpc("expired_story_photos");
    const rows = (data ?? []) as { post_id: string; photo_path: string | null }[];
    if (rows.length === 0) return;
    const paths = rows.map((r) => r.photo_path).filter((p): p is string => Boolean(p));
    if (paths.length) await service.storage.from("listing-photos").remove(paths);
    await service.rpc("retire_expired_stories", { p_ids: rows.map((r) => r.post_id) });
  } catch {
    // Not important: it is tried again with the next story.
  }
}
