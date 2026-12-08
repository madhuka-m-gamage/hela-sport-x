import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import ProfileSectionsFields from "../../../../components/profile-sections-fields";
import { sectionsFor } from "../../../../lib/profile-details";
import {
  getListingDetailsSnapshot,
  getListingSnapshot,
  getMyListings,
} from "../../../../lib/provider-applications";
import { getSignedInUser, needsSecondStep } from "../../../../lib/supabase/auth-server";
import { saveListingSections } from "../actions";

export const metadata: Metadata = {
  title: "Quick edit: profile sections",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ listingId: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
};

async function QuickEdit({ params, searchParams }: Props) {
  const user = await getSignedInUser();
  if (!user) redirect("/login");
  if (await needsSecondStep()) redirect("/login/verify?next=/account");
  const [{ listingId }, query] = await Promise.all([params, searchParams]);
  const listings = await getMyListings();
  const listing = listings.find((l) => l.listing_id === listingId);
  if (!listing) notFound();
  const [snapshot, details] = await Promise.all([
    getListingSnapshot(listingId),
    getListingDetailsSnapshot(listingId),
  ]);
  const sections = sectionsFor(snapshot?.profile_kind ?? null);

  return (
    <>
      <h1 className="mt-3 font-display text-3xl font-bold">{listing.name}</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Change who it is for, facilities, prices, coaching details,
        qualifications, Sinhala and Tamil text and social links. These changes
        go <strong>live at once</strong>. Our team can still see every change
        and undo it if something breaks the rules.
      </p>
      <p className="mt-2 text-sm text-slate-600">
        To change the name, description, category or contact details, use{" "}
        <Link href="/account#profiles" className="font-semibold text-emerald-800 underline">
          Edit my public profile
        </Link>{" "}
        (checked by our team first).
      </p>

      {query.saved && (
        <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          Saved and live.{" "}
          <Link href={`/directory/${listing.slug}`} className="font-bold underline">
            See your public profile
          </Link>
        </p>
      )}
      {query.error && (
        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.error}</p>
      )}

      {listing.open_update_id ? (
        <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          You have an open edit request for this profile. Please{" "}
          <Link href={`/account/profile/${listing.open_update_id}`} className="font-bold underline">
            send or withdraw it
          </Link>{" "}
          first, then come back here.
        </p>
      ) : (
        <form action={saveListingSections} className="mt-6 space-y-4">
          <input type="hidden" name="listing_id" value={listingId} />
          <ProfileSectionsFields details={details ?? {}} sections={sections} />
          <button
            type="submit"
            className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-emerald-900"
          >
            Save (goes live now)
          </button>
        </form>
      )}
    </>
  );
}

export default function QuickEditPage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <Link href="/account" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
          ← My account
        </Link>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <QuickEdit {...props} />
        </Suspense>
      </div>
    </main>
  );
}
