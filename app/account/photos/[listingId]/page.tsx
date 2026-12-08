import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import PhotoUploader from "../../../../components/photo-uploader";
import {
  getMyListingPhotos,
  MAX_PHOTOS_PER_LISTING,
  photoStatusColours,
  photoStatusLabels,
  photoUrl,
} from "../../../../lib/listing-photos";
import { getMyListings } from "../../../../lib/provider-applications";
import { getSignedInUser } from "../../../../lib/supabase/auth-server";
import { removePhoto } from "../actions";

export const metadata: Metadata = {
  title: "Your photos",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ listingId: string }>;
  searchParams: Promise<{ error?: string; removed?: string }>;
};

async function PhotoManager({ params, searchParams }: Props) {
  const user = await getSignedInUser();
  if (!user) {
    redirect("/login");
  }
  const [{ listingId }, query, listings] = await Promise.all([
    params,
    searchParams,
    getMyListings(),
  ]);
  const listing = listings.find((item) => item.listing_id === listingId);
  if (!listing) {
    notFound();
  }
  const allPhotos = await getMyListingPhotos(listingId);
  // Update 26: logo kept apart from the gallery photos
  const logos = allPhotos.filter((p) => p.purpose === "LOGO");
  const photos = allPhotos.filter((p) => p.purpose !== "LOGO");
  const active = photos.filter((p) => p.status === "PENDING" || p.status === "APPROVED");
  const liveLogo = logos.find((p) => p.status === "APPROVED");
  const waitingLogo = logos.find((p) => p.status === "PENDING");

  return (
    <>
      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">
        Photos
      </p>
      <h1 className="mt-2 text-3xl font-black tracking-tight">{listing.name}</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">
        Up to {MAX_PHOTOS_PER_LISTING} photos. Each photo is checked by our team
        before it appears on your public profile.
      </p>

      {query.error && (
        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
          {query.error}
        </p>
      )}
      {query.removed && (
        <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          Photo removed.
        </p>
      )}

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5" aria-labelledby="logo-heading">
        <h2 id="logo-heading" className="text-xl font-extrabold">Logo or profile picture</h2>
        <div className="mt-4 flex flex-wrap items-center gap-5">
          {[liveLogo, waitingLogo].filter(Boolean).map((logo) => (
            <div key={logo!.id} className="text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoUrl(logo!.storage_path)} alt="" className="h-24 w-24 rounded-2xl border border-slate-200 object-cover" />
              <span className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold ${photoStatusColours[logo!.status]}`}>
                {logo!.status === "APPROVED" ? "Shown now" : photoStatusLabels[logo!.status]}
              </span>
            </div>
          ))}
          {!liveLogo && !waitingLogo && (
            <p className="text-sm text-slate-600">No logo yet. Profiles with a logo get more clicks.</p>
          )}
        </div>
        {logos.filter((p) => p.status === "REJECTED").slice(0, 1).map((logo) => (
          <p key={logo.id} className="mt-3 text-sm text-red-800">
            Last logo not approved{logo.review_message ? `: ${logo.review_message}` : "."}
          </p>
        ))}
        <div className="mt-4">
          {waitingLogo ? (
            <p className="text-sm text-slate-600">Your new logo is waiting for review.</p>
          ) : (
            <PhotoUploader listingId={listingId} purpose="LOGO" />
          )}
        </div>
      </section>

      <h2 className="mt-10 text-xl font-extrabold">Gallery photos</h2>
      <div className="mt-4">
        {active.length < MAX_PHOTOS_PER_LISTING ? (
          <PhotoUploader listingId={listingId} />
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">
            This profile has {MAX_PHOTOS_PER_LISTING} photos. Remove one to add another.
          </p>
        )}
      </div>

      <h3 className="mt-8 text-lg font-extrabold">Your photos ({active.length})</h3>
      {photos.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">
          No photos yet.
        </p>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {photos.map((photo) => (
            <li key={photo.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              {photo.status !== "REJECTED" && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoUrl(photo.storage_path)}
                  alt={photo.caption ?? `Photo of ${listing.name}`}
                  className="aspect-[4/3] w-full bg-slate-100 object-cover"
                  loading="lazy"
                />
              )}
              <div className="p-4">
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${photoStatusColours[photo.status]}`}>
                  {photoStatusLabels[photo.status]}
                </span>
                {photo.caption && <p className="mt-2 text-sm text-slate-700">{photo.caption}</p>}
                {photo.status === "REJECTED" && photo.review_message && (
                  <p className="mt-2 text-sm text-red-800">Reason: {photo.review_message}</p>
                )}
                {(photo.status === "PENDING" || photo.status === "APPROVED") && (
                  <form action={removePhoto} className="mt-3">
                    <input type="hidden" name="id" value={photo.id} />
                    <input type="hidden" name="listing_id" value={listingId} />
                    <button type="submit" className="text-sm font-bold text-slate-500 hover:text-red-700">
                      Remove photo
                    </button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function PhotosPage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <section className="mx-auto max-w-3xl">
        <Link href="/account" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
          ← My account
        </Link>
        <div className="mt-6">
          <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
            <PhotoManager {...props} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
