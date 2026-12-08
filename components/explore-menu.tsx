"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { categories } from "../data/taxonomy";

type Props = { mobile?: boolean };

export default function ExploreMenu({ mobile = false }: Props) {
  const [open, setOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState(categories[0]?.id ?? "");
  const rootRef = useRef<HTMLDivElement>(null);
  const active = categories.find((category) => category.id === activeCategory) ?? categories[0];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (mobile) {
    return (
      <div className="border-b border-slate-800 pb-2">
        <button type="button" aria-expanded={open} onClick={() => setOpen((value) => !value)} className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-sm font-bold text-white hover:bg-slate-800">
          Explore <span aria-hidden="true">{open ? "−" : "+"}</span>
        </button>
        {open && (
          <div className="grid gap-1 px-1 pb-2">
            <Link href="/categories" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-bold text-green-400 hover:bg-slate-800">All categories →</Link>
            {categories.map((category) => (
              <details key={category.id} className="rounded-lg bg-slate-800/60">
                <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold text-slate-100">{category.icon} {category.name}</summary>
                <div className="grid gap-1 px-2 pb-2">
                  <Link href={`/categories/${category.slug}`} onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-xs font-bold text-green-300 hover:bg-slate-700">View category</Link>
                  {category.subcategories.map((subcategory) => (
                    <Link key={subcategory.id} href={`/categories/${category.slug}/${subcategory.slug}`} onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-xs text-slate-300 hover:bg-slate-700 hover:text-white">{subcategory.name}</Link>
                  ))}
                </div>
              </details>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)} onFocus={() => setOpen(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false); }}>
      <button type="button" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 whitespace-nowrap py-3 transition hover:text-green-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-400">
        Explore <span aria-hidden="true" className="text-xs">⌄</span>
      </button>
      {open && (
        <div className="absolute left-1/2 top-full z-[60] w-[min(880px,calc(100vw-2rem))] -translate-x-1/2 pt-2">
          <div className="grid max-h-[min(70vh,620px)] grid-cols-[minmax(220px,0.85fr)_minmax(0,1.5fr)] overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-white shadow-2xl">
            <div className="overflow-y-auto border-r border-slate-700 p-3">
              <Link href="/categories" onClick={() => setOpen(false)} className="mb-2 flex items-center justify-between rounded-xl bg-emerald-400/10 px-3 py-3 text-sm font-bold text-green-300 hover:bg-emerald-400/20">All categories <span aria-hidden="true">→</span></Link>
              {categories.map((category) => (
                <Link key={category.id} href={`/categories/${category.slug}`} onMouseEnter={() => setActiveCategory(category.id)} onFocus={() => setActiveCategory(category.id)} onClick={() => setOpen(false)} className={`flex w-full items-center gap-2 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${activeCategory === category.id ? "bg-slate-700 text-green-300" : "text-slate-200 hover:bg-slate-800"}`}>
                  <span aria-hidden="true">{category.icon}</span><span>{category.name}</span><span className="ml-auto text-xs">›</span>
                </Link>
              ))}
            </div>
            {active && (
              <div className="overflow-y-auto p-5">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div><p className="text-xs font-bold uppercase tracking-wider text-green-400">Explore category</p><h2 className="mt-1 text-lg font-extrabold">{active.name}</h2><p className="mt-1 text-xs leading-5 text-slate-400">{active.shortDescription}</p></div>
                  <Link href={`/categories/${active.slug}`} onClick={() => setOpen(false)} className="shrink-0 rounded-lg border border-slate-600 px-3 py-2 text-xs font-bold text-white hover:border-green-400 hover:text-green-300">View all →</Link>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {active.subcategories.map((subcategory) => (
                    <Link key={subcategory.id} href={`/categories/${active.slug}/${subcategory.slug}`} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 text-xs font-medium leading-5 text-slate-300 transition hover:bg-slate-800 hover:text-green-300">{subcategory.name}</Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
