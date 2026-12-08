import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import PostComposer from "../../../../components/post-composer";
import { deletePost, keepInHighlight } from "../../../posts/actions";
import { getManagerPosts, pendingPhotoUrl } from "../../../../lib/posts";
import { requirePostingListing } from "../../../../components/owner-guard";
import { createAuthServerClient, getSignedInUser, needsSecondStep } from "../../../../lib/supabase/auth-server";

export const metadata: Metadata = {
  title: "Posts, stories and activities",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ listingId: string }>;
  searchParams: Promise<{ done?: string; error?: string }>;
};

const kindLabel = { POST: "Update", STORY: "Story", ACTIVITY: "Group activity" } as const;
const photoLabel = { NONE: "", PENDING: "Photo waiting for review", APPROVED: "", REJECTED: "Photo not approved" } as const;

async function Body({ params, searchParams }: Props) {
  const user = await getSignedInUser();
  if (!user) redirect("/login");
  if (await needsSecondStep()) redirect("/login/verify?next=/account");
  const [{ listingId }, query] = await Promise.all([params, searchParams]);
  const listing = await requirePostingListing(listingId);
  const supabase = await createAuthServerClient();
  const [{ posts, followers, highlights }, { data: phone }] = await Promise.all([
    getManagerPosts(listingId),
    supabase.rpc("my_phone_confirmation"),
  ]);
  const trusted = (phone as { status?: string } | null)?.status === "CONFIRMED";
  const back = `/account/posts/${listingId}`;

  return (
    <>
      <h1 className="mt-3 font-display text-3xl font-bold">{listing.name}</h1>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
        <span className="rounded-full bg-emerald-50 px-3 py-1 font-bold text-emerald-900">
          {followers} {followers === 1 ? "follower" : "followers"}
        </span>
        <Link href={`/poster/${listing.slug}`} className="font-bold text-emerald-800 underline">
          QR poster for your gym or club
        </Link>
        <Link href={`/directory/${listing.slug}#posts`} className="font-semibold text-slate-600 underline">
          See your public profile
        </Link>
      </div>
      <p className="mt-2 text-xs text-slate-500">Only you see the number of followers. Names of followers are private.</p>

      {query.done && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{query.done}</p>}
      {query.error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.error}</p>}
      {!trusted && (
        <p className="mt-5 rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-950">
          Tip: <Link href="/account/security#phone" className="font-bold underline">confirm your phone</Link> and your
          photos go live at once. Until then, our team checks each photo first.
        </p>
      )}

      <div className="mt-6">
        <PostComposer listingId={listingId} trusted={trusted} />
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Limits per day: 3 updates, 10 stories, 3 group activities. Followers get
        a notification for updates and activities (not for stories).
      </p>

      <h2 className="mt-10 text-xl font-extrabold">Your posts ({posts.length})</h2>
      {posts.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">Nothing posted yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {posts.map((post) => {
            const expired = post.kind === "STORY" && post.expires_at && new Date(post.expires_at).getTime() < new Date().getTime();
            return (
              <li key={post.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  {kindLabel[post.kind]} · {new Date(post.created_at).toLocaleString("en-GB")}
                  {expired && !post.highlight_id ? " · ended" : ""}
                  {photoLabel[post.photo_status] ? ` · ${photoLabel[post.photo_status]}` : ""}
                </p>
                <p className="mt-1 whitespace-pre-line text-sm text-slate-800">{post.body}</p>
                {post.photo_path && post.photo_status !== "REJECTED" && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={pendingPhotoUrl(post.photo_path)} alt="" className="mt-2 h-24 w-24 rounded-xl object-cover" />
                )}
                {post.kind === "ACTIVITY" && <p className="mt-1 text-sm text-slate-600">Going: {post.going_count}</p>}
                <div className="mt-3 flex flex-wrap items-end gap-3">
                  {post.kind === "STORY" && (
                    <form action={keepInHighlight} className="flex flex-wrap items-end gap-2">
                      <input type="hidden" name="post_id" value={post.id} />
                      <input type="hidden" name="back" value={back} />
                      <label className="text-xs font-semibold text-slate-600">
                        Keep in highlight
                        <input
                          name="title"
                          list={`highlights-${listingId}`}
                          maxLength={20}
                          defaultValue={highlights.find((h) => h.id === post.highlight_id)?.title ?? ""}
                          placeholder="e.g. Classes"
                          className="mt-1 block w-40 rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal"
                        />
                      </label>
                      <button className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold">Save</button>
                    </form>
                  )}
                  <form action={deletePost}>
                    <input type="hidden" name="post_id" value={post.id} />
                    <input type="hidden" name="back" value={back} />
                    <button className="rounded-xl px-3 py-2 text-sm font-bold text-slate-500 hover:text-red-700">Delete</button>
                  </form>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <datalist id={`highlights-${listingId}`}>
        {highlights.map((h) => (
          <option key={h.id} value={h.title} />
        ))}
      </datalist>
      <p className="mt-3 text-xs text-slate-500">
        Highlights: up to 6 per profile, 10 stories each. Leave the box empty and press Save to take a story out.
      </p>
    </>
  );
}

export default function OwnerPostsPage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <Link href="/account" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">← My account</Link>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <Body {...props} />
        </Suspense>
      </div>
    </main>
  );
}
