import { connection } from "next/server";
import { createAuthServerClient } from "./supabase/auth-server";
import { createPublicServerClient } from "./supabase/server";

/* Update 27: posts, stories, highlights and group activities. */

export type PostKind = "POST" | "STORY" | "ACTIVITY";

export type Post = {
  id: string;
  listing_id: string;
  kind: PostKind;
  body: string;
  photo_path: string | null;
  photo_status: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
  starts_at: string | null;
  meeting_place: string | null;
  for_kids: boolean;
  going_count: number;
  highlight_id: string | null;
  status: string;
  created_at: string;
  expires_at: string | null;
};

export type Highlight = { id: string; title: string; stories: Post[] };

const COLUMNS =
  "id, listing_id, kind, body, photo_path, photo_status, starts_at, meeting_place, for_kids, going_count, highlight_id, status, created_at, expires_at";

export function postPhotoUrl(post: Pick<Post, "photo_path" | "photo_status">) {
  if (!post.photo_path || post.photo_status !== "APPROVED") return null;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const safe = post.photo_path.split("/").map(encodeURIComponent).join("/");
  return `${base}/storage/v1/object/public/listing-photos/${safe}`;
}

/** Posts and activities on a public profile (newest first). */
export async function getPublicPosts(listingId: string | null) {
  if (!listingId) return [];
  await connection();
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("listing_posts")
    .select(COLUMNS)
    .eq("listing_id", listingId)
    .in("kind", ["POST", "ACTIVITY"])
    .order("created_at", { ascending: false })
    .limit(20);
  return (data ?? []) as Post[];
}

/** Stories from the last 24 hours, oldest first (the order to watch them). */
export async function getLiveStories(listingId: string | null) {
  if (!listingId) return [];
  await connection(); // uses the current time
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("listing_posts")
    .select(COLUMNS)
    .eq("listing_id", listingId)
    .eq("kind", "STORY")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: true })
    .limit(10);
  return (data ?? []) as Post[];
}

export async function getHighlights(listingId: string | null): Promise<Highlight[]> {
  if (!listingId) return [];
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  const [{ data: highlights }, { data: stories }] = await Promise.all([
    supabase.from("story_highlights").select("id, title").eq("listing_id", listingId).order("created_at"),
    supabase
      .from("listing_posts")
      .select(COLUMNS)
      .eq("listing_id", listingId)
      .eq("kind", "STORY")
      .not("highlight_id", "is", null)
      .order("created_at"),
  ]);
  const all = (stories ?? []) as Post[];
  return ((highlights ?? []) as { id: string; title: string }[])
    .map((h) => ({ ...h, stories: all.filter((s) => s.highlight_id === h.id) }))
    .filter((h) => h.stories.length > 0);
}

export type StoryGroup = { listingId: string; name: string; slug: string; logo: string | null; stories: Post[] };

/** Home page: today's stories, from followed profiles when the person follows some. */
export async function getStoryGroups(onlyListingIds: string[] | null): Promise<StoryGroup[]> {
  await connection(); // uses the current time
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  let query = supabase
    .from("listing_posts")
    .select(`${COLUMNS}, listing:directory_listings!listing_posts_listing_id_fkey(name, slug)`)
    .eq("kind", "STORY")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: true })
    .limit(200);
  if (onlyListingIds && onlyListingIds.length > 0) query = query.in("listing_id", onlyListingIds);
  const { data } = await query;
  const rows = (data ?? []) as unknown as (Post & { listing: { name: string; slug: string } | null })[];
  const groups = new Map<string, StoryGroup>();
  for (const row of rows) {
    if (!row.listing) continue;
    const group = groups.get(row.listing_id) ?? {
      listingId: row.listing_id,
      name: row.listing.name,
      slug: row.listing.slug,
      logo: null,
      stories: [],
    };
    group.stories.push(row);
    groups.set(row.listing_id, group);
  }
  const list = [...groups.values()].slice(0, 20);
  if (list.length > 0) {
    const { data: logos } = await supabase
      .from("listing_photos")
      .select("listing_id, storage_path")
      .eq("purpose", "LOGO")
      .in("listing_id", list.map((g) => g.listingId));
    for (const logo of (logos ?? []) as { listing_id: string; storage_path: string }[]) {
      const group = groups.get(logo.listing_id);
      if (group) group.logo = postPhotoUrl({ photo_path: logo.storage_path, photo_status: "APPROVED" });
    }
  }
  return list;
}

/* ---------- logged-in person ---------- */

export async function getMyFollowIds() {
  await connection(); // personal (login), so always made fresh
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data } = await supabase.from("listing_follows").select("listing_id");
  return ((data ?? []) as { listing_id: string }[]).map((row) => row.listing_id);
}

export async function isFollowing(listingId: string | null) {
  if (!listingId) return { loggedIn: false, following: false };
  const supabase = await createAuthServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { loggedIn: false, following: false };
  const { data } = await supabase.from("listing_follows").select("listing_id").eq("listing_id", listingId).maybeSingle();
  return { loggedIn: true, following: Boolean(data) };
}

export async function getMyFollowedListings() {
  const supabase = await createAuthServerClient();
  const { data } = await supabase
    .from("listing_follows")
    .select("created_at, listing:directory_listings!listing_follows_listing_id_fkey(id, name, slug, district)")
    .order("created_at", { ascending: false });
  return ((data ?? []) as unknown as { listing: { id: string; name: string; slug: string; district: string | null } | null }[])
    .map((row) => row.listing)
    .filter((listing): listing is { id: string; name: string; slug: string; district: string | null } => Boolean(listing));
}

export async function getMyGoing(postIds: string[]) {
  if (postIds.length === 0) return new Set<string>();
  const supabase = await createAuthServerClient();
  const { data } = await supabase.from("activity_going").select("post_id").in("post_id", postIds);
  return new Set(((data ?? []) as { post_id: string }[]).map((row) => row.post_id));
}

export async function getMyPlaces() {
  const supabase = await createAuthServerClient();
  const [{ data: districts }, { data: trip }] = await Promise.all([
    supabase.from("user_districts").select("district"),
    supabase.from("travel_plans").select("district, until_date").maybeSingle(),
  ]);
  return {
    districts: ((districts ?? []) as { district: string }[]).map((row) => row.district),
    trip: (trip ?? null) as { district: string; until_date: string } | null,
  };
}

/* ---------- owner ---------- */

export async function getManagerPosts(listingId: string) {
  const supabase = await createAuthServerClient();
  const [{ data: posts }, { data: count }, { data: highlights }] = await Promise.all([
    supabase
      .from("listing_posts")
      .select(COLUMNS)
      .eq("listing_id", listingId)
      .eq("status", "LIVE")
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.rpc("listing_follower_count", { p_listing_id: listingId }),
    supabase.from("story_highlights").select("id, title").eq("listing_id", listingId).order("created_at"),
  ]);
  return {
    posts: (posts ?? []) as Post[],
    followers: typeof count === "number" ? count : 0,
    highlights: (highlights ?? []) as { id: string; title: string }[],
  };
}

/* ---------- administrator ---------- */

export async function getPendingPostPhotos() {
  const supabase = await createAuthServerClient();
  const { data } = await supabase
    .from("listing_posts")
    .select(`${COLUMNS}, listing:directory_listings!listing_posts_listing_id_fkey(name, slug)`)
    .eq("photo_status", "PENDING")
    .eq("status", "LIVE")
    .order("created_at")
    .limit(50);
  return (data ?? []) as unknown as (Post & { listing: { name: string; slug: string } | null })[];
}

export function pendingPhotoUrl(path: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  return `${base}/storage/v1/object/public/listing-photos/${path.split("/").map(encodeURIComponent).join("/")}`;
}
