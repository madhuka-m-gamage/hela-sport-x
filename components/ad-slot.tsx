import { getLiveAds } from "../lib/listing-extras";

/* Update 26b: advertisement space. Shows nothing while ads are switched
   off in Admin, or when there is no approved ad for this place. */
export default async function AdSlot({
  placement,
  className = "",
}: {
  placement: "HOME" | "DIRECTORY" | "PROFILE";
  className?: string;
}) {
  const ads = await getLiveAds(placement);
  if (ads.length === 0) return null;
  return (
    <aside className={`grid gap-3 ${className}`} aria-label="Sponsored">
      {ads.map((ad) => {
        const inner = (
          <>
            <span className="text-xs font-bold uppercase tracking-widest text-slate-500">Sponsored</span>
            <span className="mt-1 block font-extrabold text-slate-900">{ad.title}</span>
            {ad.body && <span className="mt-1 block text-sm leading-6 text-slate-600">{ad.body}</span>}
            <span className="mt-1 block text-xs text-slate-500">{ad.advertiser_name}</span>
          </>
        );
        return ad.link_url ? (
          <a
            key={ad.id}
            href={ad.link_url}
            target="_blank"
            rel="sponsored noopener noreferrer"
            className="block rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-emerald-500"
          >
            {inner}
          </a>
        ) : (
          <div key={ad.id} className="rounded-2xl border border-slate-200 bg-white p-4">
            {inner}
          </div>
        );
      })}
    </aside>
  );
}
