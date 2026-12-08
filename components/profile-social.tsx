import Link from "next/link";
import ListingLogo from "./listing-logo";
import StoryViewer, { type ViewerStory } from "./story-viewer";
import { reportPost, toggleFollow, toggleGoing } from "../app/posts/actions";
import {
  getHighlights,
  getLiveStories,
  getMyGoing,
  getPublicPosts,
  isFollowing,
  postPhotoUrl,
  type Post,
} from "../lib/posts";

/* Update 27: follow button, stories ring, highlights and posts on a profile. */

function toViewer(posts: Post[]): ViewerStory[] {
  return posts.map((p) => ({ id: p.id, body: p.body, photo: postPhotoUrl(p), created_at: p.created_at }));
}

export async function LogoWithStories({ listingId, name }: { listingId: string | null; name: string }) {
  const stories = await getLiveStories(listingId);
  if (stories.length === 0) return <ListingLogo listingId={listingId} name={name} />;
  return (
    <StoryViewer stories={toViewer(stories)} name={name} label={`See today's stories from ${name}`}>
      <ListingLogo listingId={listingId} name={name} />
    </StoryViewer>
  );
}

export async function FollowButton({ listingId, slug }: { listingId: string | null; slug: string }) {
  if (!listingId) return null;
  const { loggedIn, following } = await isFollowing(listingId);
  const style = following
    ? "border border-emerald-700 bg-emerald-50 text-emerald-900"
    : "bg-orange-500 text-slate-950 hover:bg-orange-400";
  if (!loggedIn) {
    return (
      <Link href={`/login?next=/directory/${slug}`} className={`inline-flex min-h-12 items-center gap-2 rounded-2xl px-5 text-sm font-bold ${style}`}>
        ♡ Follow
      </Link>
    );
  }
  return (
    <form action={toggleFollow}>
      <input type="hidden" name="listing_id" value={listingId} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="follow" value={following ? "false" : "true"} />
      <input type="hidden" name="back" value={`/directory/${slug}`} />
      <button type="submit" className={`inline-flex min-h-12 items-center gap-2 rounded-2xl px-5 text-sm font-bold ${style}`}>
        {following ? "✓ Following" : "♡ Follow"}
      </button>
    </form>
  );
}

export async function HighlightsRow({ listingId, name }: { listingId: string | null; name: string }) {
  const highlights = await getHighlights(listingId);
  if (highlights.length === 0) return null;
  return (
    <ul className="mt-5 flex gap-4 overflow-x-auto pb-1" aria-label="Highlights">
      {highlights.map((h) => {
        const cover = h.stories.map(postPhotoUrl).find(Boolean) ?? null;
        return (
          <li key={h.id} className="flex shrink-0 flex-col items-center gap-1.5">
            <StoryViewer stories={toViewer(h.stories)} name={`${name}: ${h.title}`} label={`Open highlight ${h.title}`} ring={false}>
              <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-slate-200 bg-emerald-50 text-xl font-bold text-emerald-800">
                {cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cover} alt="" className="h-full w-full object-cover" />
                ) : (
                  h.title.charAt(0).toUpperCase()
                )}
              </span>
            </StoryViewer>
            <span className="max-w-20 truncate text-xs font-semibold text-slate-700">{h.title}</span>
          </li>
        );
      })}
    </ul>
  );
}

function when(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Colombo",
  });
}

export async function ProfilePosts({ listingId, slug }: { listingId: string | null; slug: string }) {
  const posts = await getPublicPosts(listingId);
  if (posts.length === 0) return null;
  const activities = posts.filter((p) => p.kind === "ACTIVITY").map((p) => p.id);
  const { loggedIn } = await isFollowing(listingId);
  const going = loggedIn ? await getMyGoing(activities) : new Set<string>();
  const back = `/directory/${slug}#posts`;

  return (
    <section id="posts" className="scroll-mt-28 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6" aria-labelledby="posts-heading">
      <h2 id="posts-heading" className="text-lg font-extrabold text-slate-900">Posts and activities</h2>
      <ul className="mt-4 space-y-4">
        {posts.map((post) => {
          const photo = postPhotoUrl(post);
          const upcoming = post.kind === "ACTIVITY" && post.starts_at && new Date(post.starts_at).getTime() > new Date().getTime() - 2 * 3600000;
          return (
            <li key={post.id} className="rounded-2xl border border-slate-200 p-4">
              {post.kind === "ACTIVITY" && (
                <p className="mb-2 inline-flex rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-900">
                  Group activity
                </p>
              )}
              <p className="whitespace-pre-line text-base leading-7 text-slate-800">{post.body}</p>
              {photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="" loading="lazy" className="mt-3 max-h-96 w-full rounded-xl object-cover" />
              )}
              {post.kind === "ACTIVITY" && post.starts_at && (
                <dl className="mt-3 grid gap-1 text-sm text-slate-700">
                  <div><dt className="inline font-bold">When: </dt><dd className="inline">{when(post.starts_at)}</dd></div>
                  <div><dt className="inline font-bold">Meeting place: </dt><dd className="inline">{post.meeting_place}</dd></div>
                  <div><dt className="inline font-bold">Going: </dt><dd className="inline">{post.going_count}</dd></div>
                </dl>
              )}
              {post.kind === "ACTIVITY" && post.for_kids && (
                <p className="mt-2 rounded-xl bg-amber-50 p-2 text-xs text-amber-900">
                  Children can join with a parent or guardian. Parents: please stay for the activity.
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span>{new Date(post.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span>
                {upcoming &&
                  (loggedIn ? (
                    <form action={toggleGoing}>
                      <input type="hidden" name="post_id" value={post.id} />
                      <input type="hidden" name="going" value={going.has(post.id) ? "false" : "true"} />
                      <input type="hidden" name="back" value={back} />
                      <button
                        type="submit"
                        className={`min-h-10 rounded-full px-4 text-sm font-bold ${
                          going.has(post.id) ? "border border-emerald-700 text-emerald-800" : "bg-emerald-700 text-white"
                        }`}
                      >
                        {going.has(post.id) ? "✓ I'm going" : "I'm going"}
                      </button>
                    </form>
                  ) : (
                    <Link href={`/login?next=/directory/${slug}`} className="rounded-full bg-emerald-700 px-4 py-2 text-sm font-bold text-white">
                      Log in to join
                    </Link>
                  ))}
                {loggedIn && (
                  <form action={reportPost} className="ml-auto">
                    <input type="hidden" name="post_id" value={post.id} />
                    <input type="hidden" name="slug" value={slug} />
                    <input type="hidden" name="reason" value="INAPPROPRIATE" />
                    <button type="submit" className="underline hover:text-red-700">Report post</button>
                  </form>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-slate-500">Posts are written by the profile owner. Meet only in public places.</p>
    </section>
  );
}

export async function countPublicPosts(listingId: string | null) {
  return (await getPublicPosts(listingId)).length;
}
