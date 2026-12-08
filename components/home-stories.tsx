import Link from "next/link";
import { connection } from "next/server";
import StoryViewer from "./story-viewer";
import { getMyFollowIds, getStoryGroups, postPhotoUrl } from "../lib/posts";

/* Update 27: today's stories on the home page, like Instagram.
   From the places you follow; if none of them posted today, from everyone. */
export default async function HomeStories() {
  // Update 36: stories depend on the visitor's login and today's time, so
  // they are made fresh for each visit, never prepared in advance. Without
  // this, Next.js showed the red "Blocking Route ... Date.now()" issue.
  await connection();
  const follows = await getMyFollowIds();
  let groups = follows && follows.length > 0 ? await getStoryGroups(follows) : [];
  const fromFollows = groups.length > 0;
  if (!fromFollows) groups = await getStoryGroups(null);
  if (groups.length === 0) return null;

  return (
    <section className="mt-10" aria-labelledby="stories-heading">
      <h2 id="stories-heading" className="text-sm font-extrabold uppercase tracking-widest text-slate-500">
        {fromFollows ? "Today from places you follow" : "Today on HELASPORTX"}
      </h2>
      <ul className="mt-3 flex gap-4 overflow-x-auto pb-2">
        {groups.map((group) => (
          <li key={group.listingId} className="flex w-20 shrink-0 flex-col items-center gap-1.5">
            <StoryViewer
              stories={group.stories.map((s) => ({ id: s.id, body: s.body, photo: postPhotoUrl(s), created_at: s.created_at }))}
              name={group.name}
              label={`See today's stories from ${group.name}`}
            >
              <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-white bg-emerald-50 text-xl font-bold text-emerald-800">
                {group.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={group.logo} alt="" className="h-full w-full object-cover" />
                ) : (
                  group.name.charAt(0).toUpperCase()
                )}
              </span>
            </StoryViewer>
            <Link href={`/directory/${group.slug}`} className="w-full truncate text-center text-xs font-semibold text-slate-700 hover:text-emerald-800">
              {group.name}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
