import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { getDirectoryDataset } from "../../lib/directory-data";
import { searchSite, type SearchHit } from "../../lib/site-search";

// Update 25: search the whole site from the magnifying glass in the header.
export const metadata: Metadata = {
  title: "Search",
  description: "Search HELASPORTX: places, clubs, categories, guides and pages.",
  robots: { index: false, follow: true },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function Group({ title, hits, more }: { title: string; hits: SearchHit[]; more?: ReactNode }) {
  if (hits.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500">{title}</h2>
      <ul className="mt-3 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {hits.map((hit) => (
          <li key={hit.href}>
            <Link href={hit.href} className="flex items-center justify-between gap-4 px-4 py-3.5 transition hover:bg-slate-50">
              <span className="min-w-0">
                <span className="block font-semibold text-slate-950">{hit.title}</span>
                {hit.detail && <span className="block truncate text-sm text-slate-500">{hit.detail}</span>}
              </span>
              <span className="shrink-0 font-bold text-green-700" aria-hidden="true">→</span>
            </Link>
          </li>
        ))}
      </ul>
      {more}
    </section>
  );
}

async function ResultList({ query }: { query: string }) {
  const { profiles } = await getDirectoryDataset();
  const results = searchSite(query, profiles);
  const total = results.placesTotal + results.categories.length + results.guides.length + results.pages.length;

  return (
    <div className="mt-2 pb-4">
      <p className="mt-6 text-slate-600" role="status">
        {total === 0 ? (
          <>No results for <strong className="text-slate-950">&ldquo;{query}&rdquo;</strong>. Try fewer words, or a sport or town name.</>
        ) : (
          <>Results for <strong className="text-slate-950">&ldquo;{query}&rdquo;</strong></>
        )}
      </p>
      <Group
        title={`Places and organisations (${results.placesTotal})`}
        hits={results.places}
        more={
          results.placesTotal > results.places.length ? (
            <Link href={`/directory?q=${encodeURIComponent(query)}`} className="mt-3 inline-block font-bold text-green-700 hover:text-green-800">
              See all {results.placesTotal} in the directory →
            </Link>
          ) : null
        }
      />
      <Group title="Categories" hits={results.categories} />
      <Group title="Guides" hits={results.guides} />
      <Group title="Pages" hits={results.pages} />
      {total === 0 && <Suggestions />}
    </div>
  );
}

function Suggestions() {
  const ideas = ["Swimming", "Gyms", "Cricket", "Physiotherapy", "Badminton", "Matale", "Kandy", "Get the app"];
  return (
    <section className="mt-8">
      <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500">Popular searches</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {ideas.map((idea) => (
          <Link
            key={idea}
            href={`/search?q=${encodeURIComponent(idea)}`}
            className="rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:border-green-600"
          >
            {idea}
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function SearchPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="flex-1 bg-slate-50 text-slate-900">
      <div className="bg-slate-950 px-5 pb-8 pt-8 sm:pt-12">
        <div className="mx-auto max-w-3xl">
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">Search HELASPORTX</h1>
          <p className="mt-2 text-slate-300">Places, clubs, categories, guides and pages, all in one search.</p>
          <Suspense fallback={<div className="mt-6 h-16 rounded-2xl bg-white/10" />}>
            <SearchForm searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
      <div className="mx-auto max-w-3xl px-5 pb-16">
        <Suspense fallback={<p className="mt-8 text-slate-500">Searching…</p>}>
          <SearchBody searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function SearchForm({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  return (
    <form action="/search" method="get" role="search" className="mt-6 flex gap-2 rounded-2xl bg-white p-2 shadow-lg shadow-black/20">
      <label htmlFor="site-search" className="sr-only">Search HELASPORTX</label>
      <input
        id="site-search"
        name="q"
        type="search"
        defaultValue={query}
        autoFocus
        placeholder="Try: swimming Kandy, physiotherapy, badminton coach…"
        className="min-w-0 flex-1 rounded-xl px-4 py-3 text-base text-slate-950 outline-none placeholder:text-slate-400"
      />
      <button type="submit" className="rounded-xl bg-orange-500 px-5 font-bold text-slate-950 transition hover:bg-orange-400 sm:px-6">
        Search
      </button>
    </form>
  );
}

async function SearchBody({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  return query ? <ResultList query={query} /> : <Suggestions />;
}
