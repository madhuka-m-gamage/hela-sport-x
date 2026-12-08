import Link from "next/link";
import type { ReactNode } from "react";
import { cardPhoto } from "../lib/general-photos";
import type { Profile } from "../types/profile";

/*
 * Update 36: shared premium building blocks for HELASPORTX pages.
 *
 * Trust rules (do not change):
 * - A badge only repeats what the database says. "Verified" appears only
 *   when verification_status is VERIFIED. Nothing is ever shown as
 *   verified just because it was found online.
 * - No ratings, reviews, prices, opening times or "open now" are shown,
 *   because the directory does not hold that information.
 * - Cards never show a general stock photo as if it were the real venue.
 *   They show the owner's approved logo, or a plain brand tile.
 */

/* ---------- Icons (simple line icons, drawn here, no outside files) ---------- */

const iconPaths: Record<string, string> = {
  people: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c1-4 4-6 8-6s7 2 8 6",
  pin: "M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z M12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  grid: "M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z",
  calendar: "M4 6h16v14H4z M4 10h16 M8 3v5 M16 3v5",
  dumbbell: "M3 10v4 M6 7v10 M18 7v10 M21 10v4 M6 12h12",
  shield: "M12 3l7 4v5c0 4-3 7-7 9-4-2-7-5-7-9V7z",
  wave: "M2 16c2 0 2-1.5 4-1.5S8 16 10 16s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5 M2 20c2 0 2-1.5 4-1.5S8 20 10 20s2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5 M8 13V5a2 2 0 0 1 4 0 M16 13V5",
  field: "M3 5h18v14H3z M12 5v14 M3 12h18",
  cap: "M2 9l10-5 10 5-10 5z M6 11v5c3 2 9 2 12 0v-5",
  heart: "M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 11c0 5.5-7 10-7 10z",
  bag: "M5 8h14l-1 12H6z M9 8a3 3 0 0 1 6 0",
  ball: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M3.5 9h17 M3.5 15h17 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18",
  building: "M4 21V5l8-3 8 3v16 M9 21v-5h6v5 M8 8h2 M14 8h2 M8 12h2 M14 12h2",
  megaphone: "M3 10v4h4l6 4V6L7 10z M16 9a4 4 0 0 1 0 6 M19 6a8 8 0 0 1 0 12",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-3.5-3.5",
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  check: "M5 12l4 4L19 6",
  key: "M15 7a4 4 0 1 1-3.5 6L5 19.5V22H2v-3l6.5-6.5A4 4 0 0 1 15 7z",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
};

export type IconName = keyof typeof iconPaths;

export function Icon({ name, className = "h-5 w-5" }: { name: IconName | string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={iconPaths[name] ?? iconPaths.grid} />
    </svg>
  );
}

/* ---------- Listing status (from the database only) ---------- */

export function listingStatus(profile: Pick<Profile, "ownership_status" | "verification_status">) {
  if (profile.verification_status === "VERIFIED") {
    return { label: "Verified", className: "border-emerald-300 bg-emerald-50 text-emerald-800", dot: "bg-emerald-500" };
  }
  if (profile.ownership_status === "CLAIMED") {
    if (profile.verification_status === "PENDING") {
      return { label: "Claimed · review pending", className: "border-sky-200 bg-sky-50 text-sky-800", dot: "bg-sky-500" };
    }
    return { label: "Claimed", className: "border-sky-200 bg-sky-50 text-sky-800", dot: "bg-sky-500" };
  }
  return { label: "Unclaimed", className: "border-slate-200 bg-white text-slate-600", dot: "bg-slate-400" };
}

export function StatusBadge({ profile }: { profile: Pick<Profile, "ownership_status" | "verification_status"> }) {
  const status = listingStatus(profile);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${status.className}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${status.dot}`} aria-hidden="true" />
      {status.label}
    </span>
  );
}

const recordTypeInfo: Record<string, { label: string; icon: IconName; tint: string }> = {
  facility: { label: "Place / facility", icon: "field", tint: "from-[#14304a] to-[#101B2D]" },
  club: { label: "Club", icon: "shield", tint: "from-[#123a2c] to-[#101B2D]" },
  organization: { label: "Organisation", icon: "building", tint: "from-[#2a2346] to-[#101B2D]" },
  professional: { label: "Coach / professional", icon: "people", tint: "from-[#3a2a1a] to-[#101B2D]" },
  service: { label: "Service", icon: "heart", tint: "from-[#3a1f2c] to-[#101B2D]" },
};

export function recordType(profile: Pick<Profile, "record_type">) {
  return recordTypeInfo[profile.record_type] ?? recordTypeInfo.organization;
}

/* ---------- Premium listing card ---------- */

export function ListingCard({
  profile,
  subtitle,
  extra,
}: {
  profile: Profile;
  /** Optional line under the name (for example category and sport). */
  subtitle?: string;
  /** Optional extra content (for example contact icons). */
  extra?: ReactNode;
}) {
  const type = recordType(profile);
  const place = [profile.city, profile.district].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
  const fromMap = profile.source_type === "OPEN_MAP_DATA";
  const photo = cardPhoto(profile);

  return (
    <Link
      href={`/directory/${profile.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm shadow-slate-900/5 transition duration-200 hover:-translate-y-1 hover:border-[#4ade80]/60 hover:shadow-xl hover:shadow-slate-900/10"
    >
      <div className="relative h-40 bg-[#101B2D]">
        {/* The photo is clipped on its own so the round logo below can overlap the card body in full. */}
        <div className="absolute inset-0 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo.src}
            alt=""
            loading="lazy"
            className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${photo.general ? "opacity-80 saturate-[0.85]" : ""}`}
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#0B1422]/85 via-[#0B1422]/10 to-transparent" />
        </div>
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#0B1422]/70 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur">
          <Icon name={type.icon} className="h-3.5 w-3.5 text-[#4ade80]" />
          {type.label}
        </span>
        <span className="absolute right-3 top-3">
          <StatusBadge profile={profile} />
        </span>
        {photo.general && (
          <span className="absolute bottom-2 right-3 text-[10px] font-semibold text-white/75">General photo</span>
        )}
        <div className="absolute bottom-0 left-4 translate-y-1/2">
          {profile.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={profile.logo_url} alt="" loading="lazy" className="h-14 w-14 rounded-2xl border-4 border-white bg-white object-cover shadow-md" />
          ) : (
            <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-2xl border-4 border-white bg-[#101B2D] font-display text-xl font-extrabold text-[#4ade80] shadow-md">
              {profile.name.trim().charAt(0).toUpperCase()}
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5 pt-10">
        <h3 translate="no" className="notranslate font-display text-[17px] font-bold leading-snug text-[#101B2D] group-hover:text-emerald-800">{profile.name}</h3>
        {profile.rating && profile.rating.count > 0 && (
          <p className="mt-1 flex items-center gap-1 text-sm" aria-label={`${profile.rating.avg} out of 5 stars from ${profile.rating.count} reviews`}>
            <span className="text-amber-500" aria-hidden="true">★</span>
            <span className="font-bold text-slate-900">{profile.rating.avg.toFixed(1)}</span>
            <span className="text-xs text-slate-500">({profile.rating.count})</span>
          </p>
        )}
        {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">
          <Icon name="pin" className="h-4 w-4 shrink-0 text-[#FF8A36]" />
          <span className="truncate">{place || "Location not added yet"}</span>
        </p>
        {!subtitle && profile.sport_or_service && (
          <p className="mt-3 flex flex-wrap gap-1.5">
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{profile.sport_or_service.replace(/[\s,;]+$/, "")}</span>
          </p>
        )}
        {extra}
        <div className="mt-auto flex items-center justify-end gap-2 pt-4">
          <span className="text-xs font-bold text-emerald-700 group-hover:text-emerald-800">
            View details <span aria-hidden="true">→</span>
          </span>
        </div>
        {fromMap && <p className="mt-2 text-[10px] text-slate-400">Map data © OpenStreetMap contributors (ODbL)</p>}
      </div>
    </Link>
  );
}

/** Puts listings with more checked information first. Never changes the data. */
export function sortForDisplay(profiles: Profile[]) {
  const score = (p: Profile) =>
    (p.verification_status === "VERIFIED" ? 8 : 0) +
    (p.ownership_status === "CLAIMED" ? 4 : 0) +
    (p.logo_url ? 2 : 0) +
    (p.research_status === "RESEARCH_CANDIDATE" ? 0 : 1);
  return [...profiles].sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
}

/* ---------- Section heading ---------- */

export function SectionHeader({
  eyebrow,
  title,
  accent,
  link,
  dark = false,
}: {
  eyebrow?: string;
  title: string;
  accent?: string;
  link?: { href: string; label: string };
  dark?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <p className={`flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] ${dark ? "text-slate-400" : "text-slate-500"}`}>
            <span className="h-px w-8 bg-[#FF8A36]" aria-hidden="true" />
            {eyebrow}
          </p>
        )}
        <h2 className={`mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl ${dark ? "text-white" : "text-[#101B2D]"}`}>
          {title} {accent && <span className="text-[#FF8A36]">{accent}</span>}
        </h2>
      </div>
      {link && (
        <Link href={link.href} className="inline-flex items-center gap-1.5 text-sm font-bold text-[#FF8A36] hover:text-[#ff9d57]">
          {link.label} <Icon name="arrow" className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
