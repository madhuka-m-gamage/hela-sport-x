import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireMyListing } from "../../../../components/owner-guard";
import { PROFILE_ROLE_LABELS, getListingTeam } from "../../../../lib/profile-team";
import { addProfileHelper, removeProfileHelper } from "./actions";

export const metadata: Metadata = { title: "Profile team", robots: { index: false, follow: false } };

/* Update 62: who helps manage this profile. Only the owner adds or removes people. */

type Props = { params: Promise<{ listingId: string }>; searchParams: Promise<{ done?: string; error?: string }> };

const card = "mt-3 rounded-2xl border border-slate-200 bg-white p-5";

async function Body({ params, searchParams }: Props) {
  const [{ listingId }, query] = await Promise.all([params, searchParams]);
  const listing = await requireMyListing(listingId);
  const { team, isOwner, error } = await getListingTeam(listingId);

  return (
    <>
      <h1 className="mt-3 font-display text-3xl font-bold">Team: <span translate="no" className="notranslate">{listing.name}</span></h1>
      {query.done === "added" && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">Added. They will see this profile in My account the next time they open it.</p>}
      {query.done === "removed" && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">Removed. Their access stopped now.</p>}
      {(query.error || error) && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.error ?? "The team could not be loaded. Please try again."}</p>}

      <div className="mt-6 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-950">
        <p><strong>Manager:</strong> edits the profile, photos, posts, events, jobs and support requests, replies to reviews and sees statistics.</p>
        <p><strong>Staff:</strong> posts, stories and events only. Good for a coach who shares training news.</p>
        <p className="mt-2">Only the owner adds or removes people. If your organisation has more than one profile, the team helps with all of them. At most 10 people.</p>
      </div>

      <h2 className="mt-8 text-xl font-extrabold">People ({team.length})</h2>
      <ul className="mt-3 space-y-3">
        {team.map((m) => (
          <li key={m.membership_id} className={card}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold">{m.email}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${m.role === "OWNER" ? "bg-slate-900 text-white" : m.role === "MANAGER" ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>{PROFILE_ROLE_LABELS[m.role]}</span>
              {m.is_me && <span className="text-xs text-slate-500">(you)</span>}
            </div>
            <p className="mt-1 text-xs text-slate-500">Since {new Date(m.added_at).toLocaleDateString("en-GB", { timeZone: "Asia/Colombo" })}</p>
            {m.role !== "OWNER" && (isOwner || m.is_me) && (
              <form action={removeProfileHelper} className="mt-3">
                <input type="hidden" name="listing_id" value={listingId} />
                <input type="hidden" name="membership_id" value={m.membership_id} />
                {m.is_me && <input type="hidden" name="leaving" value="yes" />}
                <button className="rounded-xl border border-red-300 px-3 py-2 text-xs font-bold text-red-800 hover:bg-red-50">
                  {m.is_me ? "Leave this team" : "Remove"}
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>

      {isOwner ? (
        <>
          <h2 className="mt-8 text-xl font-extrabold">Add a person</h2>
          <form action={addProfileHelper} className={`${card} space-y-3`}>
            <input type="hidden" name="listing_id" value={listingId} />
            <p className="text-sm text-slate-600">First ask them to log in to HELASPORTX once with Google. Then write the same email here.</p>
            <label className="block text-sm font-bold">
              Their Google email
              <input name="email" type="email" required maxLength={200} className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 font-normal" />
            </label>
            <fieldset className="text-sm">
              <legend className="font-bold">Role</legend>
              <label className="mt-1 flex items-center gap-2"><input type="radio" name="role" value="MANAGER" required /> Manager</label>
              <label className="mt-1 flex items-center gap-2"><input type="radio" name="role" value="STAFF" /> Staff</label>
            </fieldset>
            <p className="text-xs text-slate-500">Only add people you trust. Everything they do appears under your profile&apos;s name.</p>
            <button className="rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-900">Add</button>
          </form>
        </>
      ) : (
        <p className="mt-6 rounded-xl bg-slate-100 p-3 text-sm text-slate-600">Only the owner of this profile can add or remove people.</p>
      )}
    </>
  );
}

export default function ProfileTeamPage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <Link href="/account" className="text-sm font-semibold text-emerald-700">← My account</Link>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <Body {...props} />
        </Suspense>
      </div>
    </main>
  );
}
