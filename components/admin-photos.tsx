import Link from "next/link";
import type { getPendingPhotosForAdmin } from "../lib/listing-photos";
import { photoUrl } from "../lib/listing-photos";
import { reviewPhoto } from "../app/admin/photo-actions";

/* Update 61: profile photos waiting for review (shared by the Admin page and the moderators' page). */
type Photo = Awaited<ReturnType<typeof getPendingPhotosForAdmin>>[number];

export default function AdminPhotos({ photos, photoError }: { photos: Photo[]; photoError?: string }) {
  return (
    <>
      <h2 id="photos" className="mt-8 text-xl font-extrabold">
        Photos waiting ({photos.length})
      </h2>
      {photoError && (
        <p className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
          {photoError}
        </p>
      )}
      {photos.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">
          No photos to review.
        </p>
      ) : (
        <ul className="mt-3 grid gap-4 sm:grid-cols-2">
          {photos.map((photo) => (
            <li key={photo.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <a href={photoUrl(photo.storage_path)} target="_blank" rel="noopener noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl(photo.storage_path)}
                  alt={photo.caption ?? "Photo waiting for review"}
                  className="aspect-[4/3] w-full bg-slate-100 object-cover"
                  loading="lazy"
                />
              </a>
              <div className="p-4 text-sm">
                <p className="font-bold">
                  {photo.purpose === "LOGO" && (
                    <span className="mr-2 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-bold text-violet-800">Logo</span>
                  )}
                  {photo.listing ? (
                    <Link href={`/directory/${photo.listing.slug}`} className="hover:text-emerald-800">
                      {photo.listing.name}
                    </Link>
                  ) : (
                    "Listing"
                  )}
                </p>
                {photo.caption && <p className="mt-1 text-slate-600">{photo.caption}</p>}
                <p className="mt-1 text-xs text-slate-500">
                  Sent {new Date(photo.created_at).toLocaleString("en-GB")}
                </p>
                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Check: a real photo of this place or event, no recognisable
                  children without consent, no personal details, not copied.
                </p>
                <form action={reviewPhoto} className="mt-3 space-y-2">
                  <input type="hidden" name="id" value={photo.id} />
                  <input
                    name="message"
                    maxLength={500}
                    placeholder="Reason (needed when rejecting)"
                    className="block w-full rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      name="decision"
                      value="APPROVE"
                      className="rounded-lg bg-emerald-800 px-3 py-1.5 font-bold text-white hover:bg-emerald-900"
                    >
                      Approve
                    </button>
                    <button
                      type="submit"
                      name="decision"
                      value="REJECT"
                      className="rounded-lg border border-red-300 px-3 py-1.5 font-bold text-red-800 hover:bg-red-50"
                    >
                      Reject
                    </button>
                  </div>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

    </>
  );
}
