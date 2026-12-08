import type { Metadata } from "next";
import Link from "next/link";
import { claimStatusColours, claimStatusLabels, getMyClaims } from "../../lib/listing-claims";
import { withdrawClaim } from "../claim/actions";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  getMyApplications,
  getMyListings,
  isAdmin,
  statusColours,
  statusLabels,
} from "../../lib/provider-applications";
import { getMyTeam } from "../../lib/team";
import { getMyStaffListings } from "../../lib/profile-team";
import { getSignedInUser, needsSecondStep } from "../../lib/supabase/auth-server";
import { deleteMyAccount, signOut } from "./actions";
import {
  hideListing,
  showListing,
  startListingUpdate,
} from "./profile/actions";

export const metadata: Metadata = {
  title: "My account",
};

type Query = { error?: string; hidden?: string; shown?: string; claimed?: string; deleteError?: string };

async function AccountDetails({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  const user = await getSignedInUser();
  if (!user) {
    redirect("/login");
  }
  if (await needsSecondStep()) {
    redirect("/login/verify?next=/account");
  }
  const [query, applications, listings, admin, claims, team, staffListings] = await Promise.all([
    searchParams,
    getMyApplications(),
    getMyListings(),
    isAdmin(),
    getMyClaims(),
    getMyTeam(),
    getMyStaffListings(),
  ]);

  return (
    <>
      <div className="flex flex-wrap items-center gap-4 rounded-3xl bg-slate-950 p-5 text-white sm:p-6">
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatarUrl} alt="" className="h-16 w-16 rounded-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-green-400 font-display text-2xl font-bold text-slate-950">
            {(user.name ?? user.email ?? "?").charAt(0).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            Welcome{user.name ? `, ${user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="truncate text-sm text-slate-400">{user.email}</p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm font-bold">
          {listings?.[0] && (
            <Link
              href={`/directory/${listings[0].slug}`}
              className="rounded-xl bg-green-400 px-4 py-2.5 text-slate-950 hover:bg-green-300"
            >
              View my profile
            </Link>
          )}
          {(admin || team.any || team.waitingForTwoStep) && (
            <Link href="/admin" className="rounded-xl bg-orange-500 px-4 py-2.5 text-slate-950 hover:bg-orange-400">
              {admin ? "Admin" : "Team tools"}
            </Link>
          )}
        </div>
      </div>

      <Link
        href="/account/following"
        className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 hover:border-emerald-500"
      >
        <span>
          <span className="block font-bold text-slate-900">Following and my districts</span>
          <span className="block text-sm text-slate-600">Places you follow, your districts, &quot;I&apos;m travelling to…&quot;, notifications</span>
        </span>
        <span aria-hidden="true" className="text-emerald-700">→</span>
      </Link>
      <Link
        href="/account/security"
        className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 hover:border-emerald-500"
      >
        <span>
          <span className="block font-bold text-slate-900">Picture, phone and security</span>
          <span className="block text-sm text-slate-600">Your picture, confirm your phone, two-step login</span>
        </span>
        <span aria-hidden="true" className="text-emerald-700">→</span>
      </Link>

      {!listings?.length && !applications?.length && !claims?.length && (
        <section className="mt-6" aria-labelledby="start-heading">
          <h2 id="start-heading" className="text-xl font-extrabold">What would you like to do?</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <Link href="/directory" className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-emerald-400">
              <span className="font-bold text-slate-900">Find sports places</span>
              <span className="mt-1 block text-sm text-slate-600">Search clubs, gyms, pools, courts and events.</span>
            </Link>
            <Link href="/account/profile/new" className="rounded-2xl border-2 border-emerald-600 bg-emerald-50 p-5 hover:bg-emerald-100">
              <span className="font-bold text-emerald-950">Add my business or coaching</span>
              <span className="mt-1 block text-sm text-emerald-900">Create your free public profile. We check it, then it goes live.</span>
            </Link>
            <Link href="/directory" className="rounded-2xl border border-slate-200 bg-white p-5 hover:border-emerald-400">
              <span className="font-bold text-slate-900">My place is already listed</span>
              <span className="mt-1 block text-sm text-slate-600">Find it, open it and press &quot;Claim this listing&quot;.</span>
            </Link>
          </div>
        </section>
      )}

      {query.error && (
        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {query.error}
        </p>
      )}
      {query.hidden && (
        <p className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800">
          Your profile is now hidden from the directory. You can show it again at any time.
        </p>
      )}
      {query.claimed && (
        <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          Your claim was sent. We will check it and you will see the result here.
        </p>
      )}
      {claims.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-extrabold">Your claims</h2>
          <ul className="mt-3 space-y-3">
            {claims.map((claim) => (
              <li key={claim.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {claim.listing ? (
                    <Link href={`/directory/${claim.listing.slug}`} className="font-bold text-slate-900 hover:text-emerald-800">
                      {claim.listing.name}
                    </Link>
                  ) : (
                    <span className="font-bold">Listing</span>
                  )}
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${claimStatusColours[claim.status]}`}>
                    {claimStatusLabels[claim.status]}
                  </span>
                </div>
                {claim.message_to_claimant && (
                  <p className="mt-2 rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                    Message from HELASPORTX: {claim.message_to_claimant}
                  </p>
                )}
                {claim.status === "SUBMITTED" && (
                  <form action={withdrawClaim} className="mt-2">
                    <input type="hidden" name="id" value={claim.id} />
                    <button className="text-sm font-semibold text-slate-500 underline hover:text-red-700">
                      Withdraw claim
                    </button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {query.shown && (
        <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          Your profile is back in the directory.
        </p>
      )}

      {listings.length > 0 && (
        <section id="profiles" className="mt-8 scroll-mt-24">
          <h2 className="text-xl font-extrabold">Your public profiles</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            <strong>Quick edit</strong> (who it is for, facilities, prices,
            coaching, qualifications, Sinhala and Tamil, social links) goes
            live at once. <strong>Edit my public profile</strong> (name,
            description, category, contacts) and photos are checked by our
            team first.
          </p>
          <ul className="mt-4 space-y-3">
            {listings.map((listing) => {
              const hidden = listing.listing_status !== "PUBLIC";
              return (
                <li key={listing.listing_id} className="rounded-2xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{listing.name}</span>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        hidden ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {hidden ? "Hidden" : "Public"}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-sm font-bold">
                    {!hidden && (
                      <Link
                        href={`/directory/${listing.slug}`}
                        className="rounded-xl border border-slate-300 px-3 py-2 text-slate-800 hover:border-emerald-600"
                      >
                        View
                      </Link>
                    )}
                    <Link
                      href={`/account/posts/${listing.listing_id}`}
                      className="rounded-xl bg-emerald-700 px-3 py-2 text-white hover:bg-emerald-800"
                    >
                      Posts and stories
                    </Link>
                    {!hidden && (
                      <Link
                        href={`/account/stats/${listing.listing_id}`}
                        className="rounded-xl border border-slate-300 px-3 py-2 text-slate-800 hover:border-emerald-600"
                      >
                        Statistics and reviews
                      </Link>
                    )}
                    <Link
                      href={`/account/events/${listing.listing_id}`}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-slate-800 hover:border-emerald-600"
                    >
                      Events
                    </Link>
                    <Link
                      href={`/account/jobs/${listing.listing_id}`}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-slate-800 hover:border-emerald-600"
                    >
                      Jobs
                    </Link>
                    <Link
                      href={`/account/support/${listing.listing_id}`}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-slate-800 hover:border-emerald-600"
                    >
                      Support athletes
                    </Link>
                    <Link
                      href={`/account/sections/${listing.listing_id}`}
                      className="rounded-xl bg-orange-500 px-3 py-2 text-slate-950 hover:bg-orange-400"
                    >
                      Quick edit
                    </Link>
                    <Link
                      href={`/account/photos/${listing.listing_id}`}
                      className="rounded-xl border border-slate-300 px-3 py-2 text-slate-800 hover:border-emerald-600"
                    >
                      Logo and photos
                    </Link>
                    <Link
                      href={`/account/team/${listing.listing_id}`}
                      className="rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-sky-900 hover:border-sky-600"
                    >
                      Team
                    </Link>
                    {listing.open_update_id ? (
                      <Link
                        href={`/account/profile/${listing.open_update_id}`}
                        className="rounded-xl bg-emerald-800 px-3 py-2 text-white hover:bg-emerald-900"
                      >
                        Continue your edit request
                      </Link>
                    ) : (
                      <form action={startListingUpdate}>
                        <input type="hidden" name="listing_id" value={listing.listing_id} />
                        <button
                          type="submit"
                          className="rounded-xl bg-emerald-800 px-3 py-2 text-white hover:bg-emerald-900"
                        >
                          Edit my public profile
                        </button>
                      </form>
                    )}
                    {hidden ? (
                      listing.hidden_by_owner && (
                        <form action={showListing}>
                          <input type="hidden" name="listing_id" value={listing.listing_id} />
                          <button
                            type="submit"
                            className="rounded-xl border border-slate-300 px-3 py-2 text-slate-700 hover:border-emerald-600"
                          >
                            Show in directory again
                          </button>
                        </form>
                      )
                    ) : (
                      <form action={hideListing}>
                        <input type="hidden" name="listing_id" value={listing.listing_id} />
                        <button
                          type="submit"
                          className="rounded-xl px-3 py-2 text-slate-500 hover:text-red-700"
                        >
                          Remove from directory
                        </button>
                      </form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Update 62: profiles where this person is STAFF (posts, stories and events only) */}
      {staffListings.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-extrabold">Profiles you help with (staff)</h2>
          <ul className="mt-3 space-y-3">
            {staffListings.map((s) => (
              <li key={s.listing_id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="font-bold">{s.name}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-sm font-bold">
                  <Link href={`/account/posts/${s.listing_id}`} className="rounded-xl bg-emerald-700 px-3 py-2 text-white hover:bg-emerald-800">Posts and stories</Link>
                  <Link href={`/account/events/${s.listing_id}`} className="rounded-xl border border-slate-300 px-3 py-2 text-slate-800 hover:border-emerald-600">Events</Link>
                  <Link href={`/directory/${s.slug}`} className="rounded-xl border border-slate-300 px-3 py-2 text-slate-800 hover:border-emerald-600">View</Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold">Your profiles and requests</h2>
          <Link
            href="/account/profile/new"
            className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900"
          >
            + Add my business or coaching profile
          </Link>
        </div>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          A profile is your public page in the directory (club, gym, academy,
          coach or service). Every new profile is checked by our team before
          it appears.
        </p>

        {applications && applications.length > 0 ? (
          <ul className="mt-5 space-y-3">
            {applications.map((application) => (
              <li key={application.id}>
                <Link
                  href={`/account/profile/${application.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4 transition hover:border-emerald-300 hover:bg-emerald-50/40"
                >
                  <span className="font-bold text-slate-900">
                    {application.application_kind === "LISTING_UPDATE" && (
                      <span className="mr-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                        Edit request:
                      </span>
                    )}
                    {application.name ?? "Untitled profile"}
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${statusColours[application.status]}`}
                  >
                    {statusLabels[application.status]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-5 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">
            You have not added a profile yet.
          </p>
        )}

        <p className="mt-5 text-sm text-slate-600">
          Is your organisation already listed?{" "}
          <Link className="font-semibold text-emerald-700 underline" href="/directory">
            Find it in the directory
          </Link>
          , open it and press &quot;Claim this listing&quot;.
        </p>
      </section>

      <form action={signOut} className="mt-10 border-t border-slate-100 pt-6">
        <button
          type="submit"
          className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-red-300 hover:text-red-700"
        >
          Log out
        </button>
      </form>

      {/* Update 25b: delete my account */}
      <details
        id="delete-account"
        open={Boolean(query.deleteError)}
        className="mt-6 scroll-mt-24 rounded-2xl border border-red-200 bg-white p-5"
      >
        <summary className="cursor-pointer font-bold text-red-700">Delete my account</summary>
        {admin ? (
          <p className="mt-3 text-sm text-slate-700">
            You are an administrator. Administrator accounts cannot be deleted here.
          </p>
        ) : (
          <form action={deleteMyAccount} className="mt-3 space-y-3 text-sm text-slate-700">
            <p>This cannot be undone. When you delete your account:</p>
            <ul className="list-disc space-y-1 pl-5">
              <li>Your login is removed and you are logged out.</li>
              <li>Profiles you created yourself are hidden from the public.</li>
              <li>Listings you claimed stay in the directory, but are shown as not confirmed by the owner.</li>
              <li>Unfinished requests and claims are withdrawn, and notifications are turned off.</li>
            </ul>
            {query.deleteError && (
              <p className="rounded-xl bg-red-50 p-3 font-semibold text-red-800" role="alert">
                {query.deleteError}
              </p>
            )}
            <label className="block font-semibold text-slate-900">
              Type DELETE to confirm
              <input
                name="confirm"
                autoComplete="off"
                required
                className="mt-1 block w-full max-w-xs rounded-xl border border-slate-300 px-3 py-2.5 font-normal"
              />
            </label>
            <button
              type="submit"
              className="rounded-xl bg-red-700 px-4 py-2.5 font-bold text-white transition hover:bg-red-800"
            >
              Delete my account for ever
            </button>
          </form>
        )}
      </details>
    </>
  );
}

export default function AccountPage({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <section className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">
          My account
        </p>
        <Suspense
          fallback={<p className="mt-4 text-sm text-slate-500">Loading…</p>}
        >
          <AccountDetails searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}
