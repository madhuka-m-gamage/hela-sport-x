import Link from "next/link";
import { getPublicContactsAndNotices } from "../lib/directory-data";
import type { ProfileDetails } from "../lib/profile-details";

/*
 * Update 26b: the big buttons at the top of a profile (WhatsApp, Call,
 * Directions) and the round social icons. Uses only contact details that
 * are PUBLIC in the database.
 * Update 49: app-style action tiles, plus a contact bar fixed to the bottom
 * of the screen on phones (WhatsApp, or Call, plus Directions).
 */

function whatsappDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("0")) return `94${digits.slice(1)}`;
  return digits;
}

const tile =
  "flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-white px-2 text-xs font-bold text-slate-900 transition hover:-translate-y-0.5 hover:border-[#FF8A36] hover:shadow-md sm:text-sm";

type Social = { label: string; href: string; path: string; colour: string };

export default async function ProfileActions({
  listingId,
  legacyId,
  mapQuery,
  directionsUrl,
  details,
}: {
  listingId: string | null;
  legacyId: string | null;
  mapQuery: string;
  directionsUrl?: string;
  details?: ProfileDetails | null;
}) {
  const directions = directionsUrl ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
  const result = await getPublicContactsAndNotices({ listingId, legacyId });
  const contacts = result?.contacts ?? [];
  const first = (type: string) => contacts.find((c) => c.contactType === type)?.value;

  const whatsapp = first("WHATSAPP");
  const phone = first("PHONE");
  const hours = first("OPENING_HOURS");
  const website = first("WEBSITE");
  const facebook = first("FACEBOOK");
  const instagram = first("INSTAGRAM");

  const socials: Social[] = [];
  if (facebook && /^https:\/\//.test(facebook))
    socials.push({ label: "Facebook", href: facebook, colour: "text-blue-700", path: "M15 3h-3a4 4 0 0 0-4 4v3H6v4h2v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h2z" });
  if (instagram && /^https:\/\//.test(instagram))
    socials.push({ label: "Instagram", href: instagram, colour: "text-pink-700", path: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" });
  if (details?.tiktok_url)
    socials.push({ label: "TikTok", href: details.tiktok_url, colour: "text-slate-900", path: "M14 3v11a3 3 0 1 1-3-3M14 3c0 3 2 5 5 5" });
  if (details?.youtube_url)
    socials.push({ label: "YouTube", href: details.youtube_url, colour: "text-red-700", path: "M6 5h12a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4zm4 4v6l5-3z" });
  if (details?.strava_url)
    socials.push({ label: "Strava", href: details.strava_url, colour: "text-orange-600", path: "M10 3l6 12h-4l-2-4-2 4H4zM14 15l2 4 2-4" });
  if (website)
    socials.push({
      label: "Website",
      href: /^https?:\/\//.test(website) ? website : `https://${website}`,
      colour: "text-slate-700",
      path: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
    });

  return (
    <>
      {hours && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-900">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          {hours}
        </p>
      )}
      {whatsapp && (
        <a
          data-stat="WHATSAPP"
          href={`https://wa.me/${whatsappDigits(whatsapp)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-5 text-base font-extrabold text-slate-950 shadow-lg shadow-green-500/20 transition hover:brightness-95 sm:inline-flex"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" fill="currentColor">
            <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z" />
          </svg>
          Message on WhatsApp
        </a>
      )}
      <div className={`mt-3 grid gap-2 ${phone ? "grid-cols-3" : "grid-cols-2"} sm:max-w-md`}>
        {phone && (
          <a data-stat="CALL" href={`tel:${phone.replace(/[^\d+]/g, "")}`} className={tile}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2" />
            </svg>
            Call
          </a>
        )}
        <a data-stat="DIRECTIONS" href={directions} target="_blank" rel="noopener noreferrer" className={tile}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M3 11l18-8-8 18-2-8-8-2z" />
          </svg>
          Directions
        </a>
        <a data-stat="SHARE" href="#share" className={tile}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
          </svg>
          Share
        </a>
      </div>

      {/* Update 49: contact bar fixed to the bottom on phones */}
      <div className="fixed inset-x-0 bottom-0 z-50 flex gap-2 border-t border-slate-200 bg-white/95 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_24px_rgba(16,27,45,0.08)] backdrop-blur md:hidden">
        {whatsapp ? (
          <a
            data-stat="WHATSAPP"
          href={`https://wa.me/${whatsappDigits(whatsapp)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#25D366] text-sm font-extrabold text-slate-950"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" fill="currentColor">
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z" />
            </svg>
            WhatsApp
          </a>
        ) : phone ? (
          <a data-stat="CALL" href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#FF8A36] text-sm font-extrabold text-[#101B2D]">
            Call
          </a>
        ) : (
          <a href="#contact" className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#FF8A36] text-sm font-extrabold text-[#101B2D]">
            Contact details
          </a>
        )}
        <a
          data-stat="DIRECTIONS"
          href={directions}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Directions"
          className="flex min-h-12 w-14 items-center justify-center rounded-2xl bg-[#101B2D] text-white"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M3 11l18-8-8 18-2-8-8-2z" />
          </svg>
        </a>
        <Link href="/" aria-label="Home" className="flex min-h-12 w-14 items-center justify-center rounded-2xl border border-slate-200 text-[#101B2D]">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
          </svg>
        </Link>
      </div>
      {socials.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2" aria-label="Social links">
          {socials.map((s) => (
            <li key={s.label}>
              <a
                data-stat="WEBSITE"
                href={s.href}
                target="_blank"
                rel="noopener noreferrer nofollow"
                aria-label={s.label}
                title={s.label}
                className={`flex h-11 w-11 items-center justify-center rounded-full border border-slate-300 bg-white transition hover:border-emerald-600 ${s.colour}`}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={s.path} />
                </svg>
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
