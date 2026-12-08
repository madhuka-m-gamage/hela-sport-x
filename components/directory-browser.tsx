"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { locationOptions } from "../data/directory-options";
import type { Profile } from "../types/profile";
import {
  builtInDirectoryLinks,
  directoryEntityKinds,
  discoverDirectoryProfiles,
  getDirectoryTaxonomyLabels,
  type DirectoryLinks,
} from "../data/directory-discovery";
import { categories } from "../data/taxonomy";
import type { CategoryId } from "../types/taxonomy";
import type { EntityKind } from "../types/directory-entity";
import { ListingCard } from "./premium-ui";
import ListingMap from "./listing-map";
import { toMapPoints } from "../lib/map-points";
import { audienceOptions } from "../lib/profile-details";

type DirectoryBrowserProps = {
  profiles: Profile[];
  /** Category and sport links from the database. Built-in links if omitted. */
  links?: DirectoryLinks;
};

const fieldClassName =
  "mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm text-slate-800 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";


const PAGE_SIZE = 24;

export default function DirectoryBrowser({
  profiles,
  links = builtInDirectoryLinks,
}: DirectoryBrowserProps) {
  const searchParams = useSearchParams();
  const requestedKind = searchParams.get("kind");
  const legacyRecordType = searchParams.get("type");
  const legacyKindByType: Record<string, EntityKind> = {
    organization: "ORGANIZATION",
    club: "CLUB",
    facility: "FACILITY",
    professional: "PROFESSIONAL",
    service: "HEALTH_PERFORMANCE_SERVICE",
  };
  const initialKind =
    directoryEntityKinds.find((option) => option.value === requestedKind)
      ?.value ??
    (legacyRecordType ? legacyKindByType[legacyRecordType] : undefined) ??
    "";
  const requestedCategory = searchParams.get("category") ?? "";
  const initialCategory =
    categories.find((category) => category.id === requestedCategory)?.id ??
    "";
  const initialSubcategory = initialCategory
    ? (categories
        .find((category) => category.id === initialCategory)
        ?.subcategories.find(
          (subcategory) =>
            subcategory.id === searchParams.get("subcategory"),
        )?.id ?? "")
    : "";
  const sportsCategory = categories.find(
    (category) => category.id === "sports-activities",
  );
  const requestedSport = searchParams.get("sport") ?? "";
  const initialSport =
    sportsCategory?.subcategories.find(
      (subcategory) => subcategory.id === requestedSport,
    )?.id ?? "";
  const provinceNames = locationOptions.map((location) => location.province);
  const requestedProvince = searchParams.get("province") ?? "";
  const initialProvince = provinceNames.some(
    (province) => province === requestedProvince,
  )
    ? requestedProvince
    : "";
  const requestedDistrict = searchParams.get("district") ?? "";
  const initialDistrict = locationOptions
    .filter(
      (location) =>
        !initialProvince || location.province === initialProvince,
    )
    .some((location) =>
      location.districts.some((district) => district === requestedDistrict),
    )
    ? requestedDistrict
    : "";

  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  // Update 26: "Who is it for" filter (from the owner's profile sections)
  const requestedAudience = searchParams.get("for") ?? "";
  const [selectedAudience, setSelectedAudience] = useState(
    audienceOptions.some((option) => option.value === requestedAudience) ? requestedAudience : "",
  );
  const [selectedSport, setSelectedSport] = useState(initialSport);
  // Update 26c: quick filters and sort order
  const [onlyContact, setOnlyContact] = useState(false);
  const [onlyClaimed, setOnlyClaimed] = useState(false);
  const [onlyVerified, setOnlyVerified] = useState(false);
  const [sortBy, setSortBy] = useState<"best" | "recent" | "name" | "near">("best");
  // "Nearest to me": the visitor's position, asked only when they pick that sort. Never stored or sent anywhere.
  const [here, setHere] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState<"idle" | "asking" | "denied">("idle");
  function chooseSort(value: typeof sortBy) {
    if (value === "near" && !here) {
      if (!("geolocation" in navigator)) {
        setLocating("denied");
        return;
      }
      setLocating("asking");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setHere({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setLocating("idle");
          setSortBy("near");
        },
        () => setLocating("denied"),
        { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 },
      );
      return;
    }
    setLocating("idle");
    setSortBy(value);
  }
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryId | "">(initialCategory);
  const [selectedSubcategory, setSelectedSubcategory] =
    useState(initialSubcategory);
  const [selectedKind, setSelectedKind] =
    useState<EntityKind | "">(initialKind);
  const [selectedProvince, setSelectedProvince] = useState(initialProvince);
  const [selectedDistrict, setSelectedDistrict] =
    useState(initialDistrict);
  const selectedCategoryDefinition = categories.find(
    (category) => category.id === selectedCategory,
  );

  const districts = locationOptions
    .filter(
      (location) =>
        !selectedProvince || location.province === selectedProvince,
    )
    .flatMap((location) => location.districts)
    .sort((first, second) => first.localeCompare(second));

  const [limit, setLimit] = useState(PAGE_SIZE);
  // Update 67: the filters panel on phones
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    if (!sheet) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheet(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [sheet]);
  // Update 37: list or map view (?view=map opens the map).
  const [view, setView] = useState<"list" | "map">(searchParams.get("view") === "map" ? "map" : "list");
  // A changed filter starts the list from the first page again
  const filterKey = JSON.stringify([search, selectedSport, selectedCategory, selectedSubcategory, selectedKind, selectedProvince, selectedDistrict, selectedAudience, onlyContact, onlyClaimed, onlyVerified, sortBy]);
  const [limitFilterKey, setLimitFilterKey] = useState(filterKey);
  if (limitFilterKey !== filterKey) {
    setLimitFilterKey(filterKey);
    setLimit(PAGE_SIZE);
  }

  const filteredProfiles = discoverDirectoryProfiles(profiles, {
    query: search,
    sportSubcategoryId: selectedSport,
    categoryId: selectedCategory,
    subcategoryId: selectedSubcategory,
    entityKind: selectedKind,
    province: selectedProvince,
    district: selectedDistrict,
  }, links)
    .filter((profile) => !selectedAudience || (profile.details?.audience ?? []).includes(selectedAudience))
    .filter((profile) => !onlyContact || hasAnyContact(profile))
    .filter((profile) => !onlyClaimed || profile.ownership_status === "CLAIMED")
    .filter((profile) => !onlyVerified || profile.verification_status === "VERIFIED");
  const distanceTo = (profile: Profile) =>
    here && profile.latitude != null && profile.longitude != null
      ? distanceKm(here.lat, here.lng, profile.latitude, profile.longitude)
      : null;
  if (sortBy === "near" && here) {
    // Listings without a map location go last.
    filteredProfiles.sort((a, b) => (distanceTo(a) ?? Infinity) - (distanceTo(b) ?? Infinity));
  } else if (sortBy === "recent") {
    filteredProfiles.sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));
  } else if (sortBy === "name") {
    filteredProfiles.sort((a, b) => a.name.localeCompare(b.name));
  } else {
    // Best match: managed profiles with contact details first, then the rest
    filteredProfiles.sort((a, b) => usefulness(b) - usefulness(a));
  }

  const suggestions = Array.from(
    new Set([
      ...(sportsCategory?.subcategories.map((sport) => sport.name) ?? []),
      ...profiles.map((profile) => profile.city).filter((city): city is string => Boolean(city)),
      ...locationOptions.flatMap((location) => location.districts),
    ]),
  ).slice(0, 400);

  function resetFilters() {
    setSearch("");
    setSelectedSport("");
    setSelectedCategory("");
    setSelectedSubcategory("");
    setSelectedKind("");
    setSelectedProvince("");
    setSelectedDistrict("");
    setSelectedAudience("");
    setOnlyContact(false);
    setOnlyClaimed(false);
    setOnlyVerified(false);
    setSortBy("best");
    window.history.replaceState(null, "", window.location.pathname);
  }

  const visibleProfiles = filteredProfiles.slice(0, limit);

  /* ---------- Update 67: chips for the filters that are on ---------- */
  const nameOf = (list: { id?: string; value?: string; name?: string; label?: string }[] | undefined, id: string) =>
    list?.find((item) => (item.id ?? item.value) === id)?.name ?? list?.find((item) => (item.id ?? item.value) === id)?.label ?? id;
  const chips: { key: string; label: string; clear: () => void }[] = [
    selectedSport && { key: "sport", label: nameOf(sportsCategory?.subcategories as { id: string; name: string }[] | undefined, selectedSport), clear: () => setSelectedSport("") },
    selectedDistrict && { key: "district", label: selectedDistrict, clear: () => setSelectedDistrict("") },
    selectedProvince && { key: "province", label: `${selectedProvince} Province`, clear: () => { setSelectedProvince(""); setSelectedDistrict(""); } },
    selectedCategory && { key: "category", label: selectedCategoryDefinition?.name ?? selectedCategory, clear: () => { setSelectedCategory(""); setSelectedSubcategory(""); } },
    selectedSubcategory && { key: "sub", label: nameOf(selectedCategoryDefinition?.subcategories as { id: string; name: string }[] | undefined, selectedSubcategory), clear: () => setSelectedSubcategory("") },
    selectedKind && { key: "kind", label: directoryEntityKinds.find((k) => k.value === selectedKind)?.label ?? selectedKind, clear: () => setSelectedKind("") },
    selectedAudience && { key: "for", label: audienceOptions.find((o) => o.value === selectedAudience)?.label ?? selectedAudience, clear: () => setSelectedAudience("") },
    onlyContact && { key: "contact", label: "Has phone or website", clear: () => setOnlyContact(false) },
    onlyClaimed && { key: "claimed", label: "Managed by owner", clear: () => setOnlyClaimed(false) },
    onlyVerified && { key: "verified", label: "Verified", clear: () => setOnlyVerified(false) },
  ].filter((c): c is { key: string; label: string; clear: () => void } => Boolean(c));
  const filterCount = chips.length + (sortBy !== "best" ? 1 : 0);

  const fields = (
    <div className="grid gap-3">
      <label className="text-sm font-bold text-slate-700">
        Sport
        <select className={fieldClassName} value={selectedSport} onChange={(event) => setSelectedSport(event.target.value)}>
          <option value="">All sports</option>
          {sportsCategory?.subcategories.map((sport) => (
            <option key={sport.id} value={sport.id}>
              {sport.name}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-bold text-slate-700">
        District
        <select className={fieldClassName} value={selectedDistrict} onChange={(event) => setSelectedDistrict(event.target.value)}>
          <option value="">All districts</option>
          {districts.map((district) => (
            <option key={district} value={district}>
              {district}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-bold text-slate-700">
        Province
        <select
          className={fieldClassName}
          value={selectedProvince}
          onChange={(event) => {
            setSelectedProvince(event.target.value);
            setSelectedDistrict("");
          }}
        >
          <option value="">All provinces</option>
          {locationOptions.map((location) => (
            <option key={location.province} value={location.province}>
              {location.province}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-bold text-slate-700">
        Category
        <select
          className={fieldClassName}
          value={selectedCategory}
          onChange={(event) => {
            const category = categories.find((candidate) => candidate.id === event.target.value);
            setSelectedCategory(category?.id ?? "");
            setSelectedSubcategory("");
          }}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>
      {selectedCategoryDefinition && (
        <label className="text-sm font-bold text-slate-700">
          Type of place
          <select className={fieldClassName} value={selectedSubcategory} onChange={(event) => setSelectedSubcategory(event.target.value)}>
            <option value="">All types</option>
            {selectedCategoryDefinition.subcategories.map((subcategory) => (
              <option key={subcategory.id} value={subcategory.id}>
                {subcategory.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="text-sm font-bold text-slate-700">
        Listing type
        <select
          className={fieldClassName}
          value={selectedKind}
          onChange={(event) => {
            const kind = directoryEntityKinds.find((option) => option.value === event.target.value);
            setSelectedKind(kind?.value ?? "");
          }}
        >
          <option value="">All types</option>
          {directoryEntityKinds.map((kind) => (
            <option key={kind.value} value={kind.value}>
              {kind.label}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm font-bold text-slate-700">
        Who is it for
        <select className={fieldClassName} value={selectedAudience} onChange={(event) => setSelectedAudience(event.target.value)}>
          <option value="">Everyone</option>
          {audienceOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <fieldset>
        <legend className="text-sm font-bold text-slate-700">Show only</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {(
            [
              [onlyContact, setOnlyContact, "Has phone or website"],
              [onlyClaimed, setOnlyClaimed, "Managed by owner"],
              [onlyVerified, setOnlyVerified, "Verified"],
            ] as const
          ).map(([on, set, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={on}
              onClick={() => set(!on)}
              className={`min-h-10 rounded-full border px-3.5 text-sm font-semibold transition ${
                on ? "border-emerald-700 bg-emerald-700 text-white" : "border-slate-300 bg-white text-slate-700 hover:border-emerald-600"
              }`}
            >
              {on ? "✓ " : ""}
              {label}
            </button>
          ))}
        </div>
      </fieldset>
      <label className="text-sm font-bold text-slate-700">
        Sort
        <select className={fieldClassName} value={sortBy} onChange={(event) => chooseSort(event.target.value as typeof sortBy)}>
          <option value="best">Most useful first</option>
          <option value="near">📍 Nearest to me</option>
          <option value="recent">Recently updated</option>
          <option value="name">A to Z</option>
        </select>
        {locating === "asking" && <span className="mt-1 block text-xs font-normal text-slate-500" role="status">Finding your location…</span>}
        {locating === "denied" && (
          <span className="mt-1 block text-xs font-normal text-amber-700" role="status">
            Your location is not available. Allow location for this site in your browser, or choose a district instead.
          </span>
        )}
      </label>
    </div>
  );

  return (
    <section aria-label="Directory search and results" className="lg:grid lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start lg:gap-6">
      {/* Computers: filters in a column on the left that stays in view */}
      <aside aria-label="Filters" className="hidden max-h-[calc(100vh-7rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-24 lg:block">
        <div className="mb-2 flex items-center justify-between">
          <p className="font-display text-base font-extrabold text-[#101B2D]">Filters</p>
          {(filterCount > 0 || search) && (
            <button type="button" onClick={resetFilters} className="text-xs font-bold text-emerald-700 hover:underline">
              Clear all
            </button>
          )}
        </div>
        {fields}
      </aside>

      <div className="min-w-0">
        {/* Search row: search box, Filters button (phones) and the number of results */}
        <div className="flex items-center gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-sm focus-within:border-emerald-500">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-[#FF8A36]" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span className="sr-only">Search</span>
            <input
              className="min-w-0 flex-1 bg-transparent py-3 text-base text-slate-800 outline-none"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name, sport, town or district"
              list="directory-suggestions"
              autoComplete="off"
            />
            <datalist id="directory-suggestions">
              {suggestions.map((word) => (
                <option key={word} value={word} />
              ))}
            </datalist>
          </label>
          <button
            type="button"
            onClick={() => setSheet(true)}
            className="flex min-h-12 shrink-0 items-center gap-1.5 rounded-xl bg-[#101B2D] px-3.5 text-sm font-bold text-white lg:hidden"
            aria-haspopup="dialog"
          >
            ⚙ Filters{filterCount > 0 && <span className="rounded-full bg-[#FF8A36] px-1.5 text-xs text-[#101B2D]">{filterCount}</span>}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-600" aria-live="polite">
            <span className="font-bold text-slate-900">{filteredProfiles.length}</span> {filteredProfiles.length === 1 ? "result" : "results"}
          </p>
          <span className="inline-flex rounded-xl border border-slate-200 bg-white p-1" role="group" aria-label="View">
            <button
              type="button"
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-bold ${view === "list" ? "bg-[#101B2D] text-white" : "text-slate-600 hover:text-[#101B2D]"}`}
            >
              List
            </button>
            <button
              type="button"
              aria-pressed={view === "map"}
              onClick={() => setView("map")}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-bold ${view === "map" ? "bg-[#101B2D] text-white" : "text-slate-600 hover:text-[#101B2D]"}`}
            >
              Map
            </button>
          </span>
        </div>

        {chips.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Filters in use">
            {chips.map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={chip.clear}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-900 ring-1 ring-emerald-200 hover:bg-emerald-100"
                aria-label={`Remove filter: ${chip.label}`}
              >
                {chip.label} <span aria-hidden="true">✕</span>
              </button>
            ))}
            <button type="button" onClick={resetFilters} className="px-2 text-sm font-bold text-emerald-700 hover:underline">
              Clear all
            </button>
          </div>
        )}

        {/* Phones and tablets: the filters slide up from the bottom */}
        {sheet && (
          <div className="fixed inset-0 z-[100] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
            <button type="button" aria-label="Close filters" className="absolute inset-0 bg-black/50" onClick={() => setSheet(false)} />
            <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl bg-[#F5F7FA] pb-[env(safe-area-inset-bottom)] shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
                <p className="font-display text-lg font-extrabold text-[#101B2D]">Filters</p>
                <button type="button" onClick={() => setSheet(false)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold" aria-label="Close filters">
                  ✕ Close
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-5 py-4">{fields}</div>
              <div className="grid grid-cols-[auto_1fr] gap-2 border-t border-slate-200 bg-white px-5 py-3">
                <button type="button" onClick={resetFilters} className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-700">
                  Clear all
                </button>
                <button type="button" onClick={() => setSheet(false)} className="rounded-xl bg-[#FF8A36] px-4 py-3 text-sm font-extrabold text-[#101B2D]">
                  Show {filteredProfiles.length} {filteredProfiles.length === 1 ? "result" : "results"}
                </button>
              </div>
            </div>
          </div>
        )}

      {view === "map" && filteredProfiles.length > 0 ? (
        <MapPanel profiles={filteredProfiles} />
      ) : filteredProfiles.length > 0 ? (
        <>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
            {visibleProfiles.map((profile) => {
              const labels = getDirectoryTaxonomyLabels(profile.id, links);
              return (
                <li key={profile.id}>
                  <ListingCard
                    profile={profile}
                    subtitle={[profile.category, profile.sport_or_service].filter(Boolean).join(" · ")}
                    extra={
                      <span className="mt-1 flex flex-col">
                        {sortBy === "near" && distanceTo(profile) != null && (
                          <span className="mb-1 text-xs font-bold text-emerald-700">📍 {formatKm(distanceTo(profile) as number)} away</span>
                        )}
                        <ContactLine profile={profile} />
                        {labels.slice(0, 1).map((label) => (
                          <span key={label} className="mt-2 w-fit rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                            {label}
                          </span>
                        ))}
                      </span>
                    }
                  />
                </li>
              );
            })}
          </ul>
          {filteredProfiles.length > visibleProfiles.length && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setLimit(limit + PAGE_SIZE)}
                className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 hover:border-emerald-600"
              >
                Show more ({filteredProfiles.length - visibleProfiles.length} more)
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <h2 className="font-extrabold text-slate-900">Nothing found</h2>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-600">
            Try another word, or clear a filter. Many places have no district
            added yet, so a district filter can hide them.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-900"
          >
            Clear all filters
          </button>
        </div>
      )}
      </div>
    </section>
  );
}

/* ---------- Update 26c helpers ---------- */

/** Straight-line distance between two points on Earth, in kilometres. */
function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatKm(km: number) {
  return km < 1 ? `${Math.round(km * 1000)} m` : km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

function hasAnyContact(profile: Profile) {
  const f = profile.contact_flags;
  return Boolean(f && (f.phone || f.whatsapp || f.website || f.email || f.social));
}

function usefulness(profile: Profile) {
  return (
    (profile.verification_status === "VERIFIED" ? 4 : 0) +
    (profile.ownership_status === "CLAIMED" ? 3 : 0) +
    (hasAnyContact(profile) ? 2 : 0) +
    (profile.district ? 1 : 0)
  );
}

/* Small line on each card: which contacts exist. No empty buttons. */
function ContactLine({ profile }: { profile: Profile }) {
  const f = profile.contact_flags;
  const items = f
    ? [f.phone && "Phone", f.whatsapp && "WhatsApp", f.website && "Website", f.email && "Email", f.social && "Social media"].filter(
        (item): item is string => Boolean(item),
      )
    : [];
  if (items.length === 0) {
    return <span className="mt-2 text-xs text-slate-500">No contact details yet</span>;
  }
  return (
    <span className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
        <path d="M5 12l5 5L20 7" />
      </svg>
      {items.join(" · ")}
    </span>
  );
}

/* Update 37: the map view of the current results. */
function MapPanel({ profiles }: { profiles: Profile[] }) {
  const points = toMapPoints(profiles);
  return (
    <div className="mt-5">
      <p className="mb-3 text-sm text-slate-600">
        <span className="font-bold text-slate-900">{points.length}</span> of {profiles.length} results have a map location.
      </p>
      {points.length > 0 ? (
        <ListingMap points={points} />
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-600">
          None of these results has a map location yet. Switch to List to see them.
        </div>
      )}
    </div>
  );
}
