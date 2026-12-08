"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

/*
 * Update 67: the same search and filters for the Events and Jobs pages.
 * - One search row on top: search box, "Filters" button (phones) and Search.
 * - Phones: the filters slide up from the bottom, with "Show results".
 * - Computers: the filters stay in a column on the left; changing one
 *   updates the results straight away.
 * - Filters that are on show as chips; one tap removes one.
 * It is a normal form (the address keeps ?district=…&type=…), so links from
 * the menu such as /events?type=COMPETITION keep working.
 */

export type FilterSelect = {
  name: string;
  label: string;
  value: string;
  allLabel: string;
  options: { value: string; label: string }[];
};

export default function ListFilters({
  action,
  q,
  placeholder,
  selects,
  hidden = {},
  chips,
  clearHref,
  resultText,
  children,
}: {
  action: string;
  q: string;
  placeholder: string;
  selects: FilterSelect[];
  hidden?: Record<string, string>;
  chips: { label: string; href: string }[];
  clearHref: string;
  resultText: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const used = selects.filter((s) => s.value).length;

  useEffect(() => {
    if (!open) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const field =
    "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-[#101B2D] outline-none focus:border-[#FF8A36] focus:ring-2 focus:ring-orange-100";

  return (
    <form ref={form} action={action} method="get" role="search" className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start lg:gap-6">
      {Object.entries(hidden).map(([name, value]) => (value ? <input key={name} type="hidden" name={name} value={value} /> : null))}

      {/* Filters: a column on computers, a panel from the bottom on phones */}
      <div className={open ? "fixed inset-0 z-[100] lg:static lg:z-auto" : "hidden lg:block"} role={open ? "dialog" : undefined} aria-modal={open || undefined} aria-label="Filters">
        {open && <button type="button" aria-label="Close filters" className="absolute inset-0 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}
        <div
          className={
            open
              ? "absolute inset-x-0 bottom-0 flex max-h-[85vh] flex-col rounded-t-3xl bg-[#F5F7FA] pb-[env(safe-area-inset-bottom)] shadow-2xl lg:static lg:max-h-none lg:rounded-2xl lg:bg-white lg:shadow-sm"
              : "rounded-2xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-24"
          }
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 lg:px-4">
            <p className="font-display text-lg font-extrabold text-[#101B2D] lg:text-base">Filters</p>
            {open ? (
              <button type="button" onClick={() => setOpen(false)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold lg:hidden">
                ✕ Close
              </button>
            ) : (
              used > 0 && (
                <Link href={clearHref} className="text-xs font-bold text-emerald-700 hover:underline">
                  Clear all
                </Link>
              )
            )}
          </div>
          <div className="grid flex-1 gap-3 overflow-y-auto px-5 py-4 lg:px-4">
            {selects.map((s) => (
              <label key={s.name} className="text-sm font-bold text-slate-700">
                {s.label}
                <select
                  name={s.name}
                  defaultValue={s.value}
                  className={field}
                  onChange={() => {
                    // computers: show the new results straight away
                    if (!open && window.matchMedia("(min-width: 1024px)").matches) form.current?.requestSubmit();
                  }}
                >
                  <option value="">{s.allLabel}</option>
                  {s.options.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className={`grid grid-cols-[auto_1fr] gap-2 border-t border-slate-200 bg-white px-5 py-3 lg:px-4 ${open ? "" : "rounded-b-2xl"}`}>
            <Link href={clearHref} className="flex items-center rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-700">
              Clear
            </Link>
            <button type="submit" className="rounded-xl bg-[#FF8A36] px-4 py-3 text-sm font-extrabold text-[#101B2D]">
              Show results
            </button>
          </div>
        </div>
      </div>

      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 shadow-sm focus-within:border-[#FF8A36]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-[#FF8A36]" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <span className="sr-only">Search</span>
            <input name="q" defaultValue={q} placeholder={placeholder} className="min-w-0 flex-1 bg-transparent py-3 text-base text-[#101B2D] outline-none" />
          </label>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="flex min-h-12 shrink-0 items-center gap-1.5 rounded-xl bg-[#101B2D] px-3.5 text-sm font-bold text-white lg:hidden"
            aria-haspopup="dialog"
          >
            ⚙ Filters{used > 0 && <span className="rounded-full bg-[#FF8A36] px-1.5 text-xs text-[#101B2D]">{used}</span>}
          </button>
          <button type="submit" className="hidden min-h-12 shrink-0 rounded-xl bg-[#FF8A36] px-5 text-sm font-bold text-[#101B2D] lg:block">
            Search
          </button>
        </div>
        <p className="mt-3 text-sm text-slate-600">{resultText}</p>
        {chips.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-2" aria-label="Filters in use">
            {chips.map((chip) => (
              <Link
                key={chip.label}
                href={chip.href}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-900 ring-1 ring-emerald-200 hover:bg-emerald-100"
                aria-label={`Remove filter: ${chip.label}`}
              >
                {chip.label} <span aria-hidden="true">✕</span>
              </Link>
            ))}
            <Link href={clearHref} className="px-2 text-sm font-bold text-emerald-700 hover:underline">
              Clear all
            </Link>
          </div>
        )}
        {children}
      </div>
    </form>
  );
}
