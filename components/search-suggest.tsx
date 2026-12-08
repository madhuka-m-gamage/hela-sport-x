"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import type { SearchIndexEntry } from "../app/search-index.json/route";

/*
 * The search box with live suggestions. While someone types, up to six
 * matching listings appear under the box. Arrow keys move through them,
 * Enter opens one, Escape closes the list. Pressing Enter without picking
 * one searches the whole directory as before (the form still works
 * without JavaScript).
 *
 * The listing names are loaded once, the first time the box is used.
 * The list is placed under the nearest positioned parent (the search form).
 */

let indexPromise: Promise<SearchIndexEntry[]> | null = null;
function loadIndex() {
  indexPromise ??= fetch("/search-index.json")
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => {
      indexPromise = null;
      return [];
    });
  return indexPromise;
}

const fold = (text: string) =>
  text.toLocaleLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Best matches first: name starts with the words, then name contains them, then the rest. */
function findMatches(index: SearchIndexEntry[], query: string, limit = 6) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const scored: { entry: SearchIndexEntry; score: number }[] = [];
  for (const entry of index) {
    const name = fold(entry.n);
    const all = `${name} ${fold(entry.k ?? "")} ${fold(entry.p ?? "")} ${fold(entry.a ?? "")}`;
    if (!words.every((w) => all.includes(w))) continue;
    let score = 0;
    if (name.startsWith(words[0])) score += 4;
    if (words.every((w) => name.includes(w))) score += 2;
    if (name.split(/[\s,.'-]+/).some((part) => part.startsWith(words[0]))) score += 1;
    scored.push({ entry, score });
  }
  scored.sort((a, b) => b.score - a.score || a.entry.n.length - b.entry.n.length);
  return scored.slice(0, limit).map((s) => s.entry);
}

export default function SearchSuggest({
  name = "q",
  placeholder,
  className,
}: {
  name?: string;
  placeholder?: string;
  className?: string;
}) {
  const router = useRouter();
  const listId = useId();
  const [index, setIndex] = useState<SearchIndexEntry[] | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const matches = index && query.trim().length >= 2 ? findMatches(index, query) : [];
  const showList = open && matches.length > 0;

  function prepare() {
    if (!index) loadIndex().then(setIndex);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showList) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % matches.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? matches.length - 1 : i - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      setOpen(false);
      router.push(`/directory/${matches[active].s}`);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <span className="block w-full min-w-0">
      <input
        name={name}
        value={query}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        onFocus={() => {
          prepare();
          setOpen(true);
        }}
        onBlur={() => {
          // Wait a moment so a tap on a suggestion still counts.
          blurTimer.current = setTimeout(() => setOpen(false), 150);
        }}
        onChange={(e) => {
          prepare();
          setQuery(e.target.value);
          setActive(-1);
          setOpen(true);
        }}
        onKeyDown={onKeyDown}
        className={className}
      />
      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Suggested listings"
          className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 text-left shadow-2xl shadow-slate-900/20 sm:right-auto sm:w-[32rem]"
          onMouseDown={() => blurTimer.current && clearTimeout(blurTimer.current)}
        >
          {matches.map((m, i) => (
            <li key={m.s} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
              <Link
                href={`/directory/${m.s}`}
                onClick={() => setOpen(false)}
                onMouseEnter={() => setActive(i)}
                className={`flex items-center gap-3 px-4 py-2.5 ${i === active ? "bg-emerald-50" : ""}`}
              >
                <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#101B2D] font-display text-sm font-extrabold text-[#4ade80]">
                  {m.n.trim().charAt(0).toUpperCase()}
                </span>
                <span className="min-w-0">
                  <span translate="no" className="notranslate block truncate text-sm font-bold text-[#101B2D]">{m.n}</span>
                  <span className="block truncate text-xs text-slate-500">
                    {[m.k, m.p].filter(Boolean).join(" · ") || "Listing"}
                  </span>
                </span>
              </Link>
            </li>
          ))}
          <li role="presentation" className="border-t border-slate-100 px-4 pb-1 pt-2 text-xs text-slate-500">
            Press Enter to see all results for “{query.trim()}”
          </li>
        </ul>
      )}
    </span>
  );
}
