import { getPublicPhotos, photoUrl } from "../lib/listing-photos";

/* Approved gallery photos on a public profile, as a grid like Instagram.
   Shows nothing when there are none. */
export default async function ListingGallery({
  listingId,
  name,
}: {
  listingId: string | null;
  name: string;
}) {
  const photos = await getPublicPhotos(listingId);
  if (photos.length === 0) return null;

  return (
    <section id="photos" className="scroll-mt-28 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6" aria-labelledby="photos-heading">
      <h2 id="photos-heading" className="text-lg font-extrabold text-slate-900">
        Photos <span className="font-semibold text-slate-500">({photos.length})</span>
      </h2>
      <ul className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
        {photos.map((photo) => (
          <li key={photo.id}>
            <a href={photoUrl(photo.storage_path)} target="_blank" rel="noopener noreferrer" title={photo.caption ?? undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl(photo.storage_path)}
                alt={photo.caption ?? `Photo of ${name}`}
                className="aspect-square w-full rounded-xl bg-slate-100 object-cover transition hover:opacity-90"
                loading="lazy"
              />
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-500">Photos added by the profile owner. Tap a photo to see it bigger.</p>
    </section>
  );
}

/* The cover across the top of a profile: the first gallery photo, or a calm
   pattern when there is none. */
export async function ListingCover({
  listingId,
  fallback,
}: {
  listingId: string | null;
  /** Update 38: a general photo shown (with a label) until the owner adds photos. */
  fallback?: string;
}) {
  const photos = await getPublicPhotos(listingId);
  const first = photos[0];
  if (!first && !fallback) return <CoverPattern />;
  const src = first ? photoUrl(first.storage_path) : (fallback as string);
  return (
    <div className="relative h-52 w-full overflow-hidden bg-[#101B2D] sm:h-80">
      {first ? (
        <>
          {/* Update 38b: owner photos are shown whole (not cut), on a blurred copy of themselves. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-2xl" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" className="relative h-full w-full object-contain" />
        </>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="h-full w-full object-cover opacity-75 saturate-[0.85]" />
      )}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0B1422]/80 via-[#0B1422]/10 to-transparent" />
      {first ? (
        <a
          href="#photos"
          className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-xl bg-[#0B1422]/70 px-3 py-2 text-sm font-bold text-white backdrop-blur hover:bg-[#0B1422]/85"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
          {photos.length} {photos.length === 1 ? "photo" : "photos"}
        </a>
      ) : (
        <span className="absolute bottom-3 right-4 text-[11px] font-semibold text-white/75">
          General photo, not this place
        </span>
      )}
    </div>
  );
}

export function CoverPattern() {
  return (
    <div className="relative h-36 w-full overflow-hidden bg-emerald-900 sm:h-52" aria-hidden="true">
      <svg viewBox="0 0 1200 260" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <path d="M0 200 C300 140 500 240 800 170 S1100 120 1200 150 L1200 260 L0 260Z" fill="#065F46" />
        <path d="M0 230 C350 190 650 250 1200 210 L1200 260 L0 260Z" fill="#047857" />
      </svg>
    </div>
  );
}

/* How many approved gallery photos (for the tabs). */
export async function countPublicPhotos(listingId: string | null) {
  return (await getPublicPhotos(listingId)).length;
}
