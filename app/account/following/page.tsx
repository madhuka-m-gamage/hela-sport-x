import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { locationOptions } from "../../../data/directory-options";
import { getMyFollowedListings, getMyPlaces } from "../../../lib/posts";
import { getSignedInUser } from "../../../lib/supabase/auth-server";
import { saveMyPlaces, toggleFollow } from "../../posts/actions";
import NotificationToggle from "../../../components/notification-toggle";

export const metadata: Metadata = {
  title: "Following and my districts",
  robots: { index: false, follow: false },
};

type Query = { saved?: string; error?: string };

function maxTripDate() {
  const d = new Date();
  d.setDate(d.getDate() + 14);
  return d.toISOString().slice(0, 10);
}

async function Body({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await getSignedInUser();
  if (!user) redirect("/login?next=/account/following");
  const [query, follows, places] = await Promise.all([searchParams, getMyFollowedListings(), getMyPlaces()]);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      {query.saved && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">Saved.</p>}
      {query.error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.error}</p>}

      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6" aria-labelledby="following-heading">
        <h2 id="following-heading" className="text-lg font-extrabold">Places and coaches you follow ({follows.length})</h2>
        {follows.length === 0 ? (
          <p className="mt-2 text-sm text-slate-600">
            You do not follow anyone yet. Open a profile in the{" "}
            <Link href="/directory" className="font-bold text-emerald-700 underline">directory</Link> and tap
            &quot;Follow&quot;.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {follows.map((listing) => (
              <li key={listing.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <Link href={`/directory/${listing.slug}`} className="font-bold text-slate-900 hover:text-emerald-800">
                  {listing.name}
                  {listing.district && <span className="ml-2 text-sm font-normal text-slate-500">{listing.district}</span>}
                </Link>
                <form action={toggleFollow}>
                  <input type="hidden" name="listing_id" value={listing.id} />
                  <input type="hidden" name="slug" value={listing.slug} />
                  <input type="hidden" name="follow" value="false" />
                  <input type="hidden" name="back" value="/account/following" />
                  <button className="text-sm font-semibold text-slate-500 underline hover:text-red-700">Unfollow</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6" aria-labelledby="notify-heading">
        <h2 id="notify-heading" className="text-lg font-extrabold">Notifications on this device</h2>
        <p className="mt-1 mb-3 text-sm text-slate-600">
          Turn this on while you are logged in, so updates from the places you
          follow reach this phone or laptop. If it already says it is on but
          you turned it on before logging in, tap &quot;Turn off&quot; and then
          turn it on again.
        </p>
        <NotificationToggle />
      </section>

      <form action={saveMyPlaces} className="mt-6 space-y-6 rounded-3xl border border-slate-200 bg-white p-6">
        <fieldset>
          <legend className="text-lg font-extrabold">My districts (up to 5)</legend>
          <p className="mt-1 text-sm text-slate-600">
            Get a notification when a group activity is posted in these districts.
          </p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {locationOptions.map((location) => (
              <div key={location.province}>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{location.province}</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {location.districts.map((district) => (
                    <label
                      key={district}
                      className="flex cursor-pointer items-center gap-2 rounded-full border border-slate-300 px-3 py-1.5 text-sm has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50"
                    >
                      <input
                        type="checkbox"
                        name="districts"
                        value={district}
                        defaultChecked={places.districts.includes(district)}
                        className="accent-emerald-700"
                      />
                      {district}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </fieldset>

        <fieldset className="rounded-2xl bg-slate-50 p-4">
          <legend className="text-lg font-extrabold">I&apos;m travelling to…</legend>
          <p className="mt-1 text-sm text-slate-600">
            Going on a trip? Get activities from that district until your last
            day. We never track your location: you choose the district, and it
            switches off by itself.
          </p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <label className="text-sm font-bold text-slate-800">
              District
              <select
                name="trip_district"
                defaultValue={places.trip && places.trip.until_date >= today ? places.trip.district : ""}
                className="mt-1 block rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-normal"
              >
                <option value="">No trip</option>
                {locationOptions.flatMap((l) => l.districts).sort().map((district) => (
                  <option key={district} value={district}>{district}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-bold text-slate-800">
              Last day
              <input
                type="date"
                name="trip_until"
                min={today}
                max={maxTripDate()}
                defaultValue={places.trip?.until_date ?? ""}
                className="mt-1 block rounded-xl border border-slate-300 px-3 py-2.5 font-normal"
              />
            </label>
          </div>
        </fieldset>

        <p className="text-xs text-slate-500">
          Save first, then turn on notifications below on each phone or laptop you use.
        </p>
        <button className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-900">Save</button>
      </form>
    </>
  );
}

export default function FollowingPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <Link href="/account" className="text-sm font-semibold text-emerald-700">← My account</Link>
        <h1 className="mt-3 font-display text-3xl font-bold">Following and my districts</h1>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <Body searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
