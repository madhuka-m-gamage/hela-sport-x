import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { categories } from "../../data/taxonomy";
import { categoryImage } from "../../lib/site-images";
import { filterByCategory, getDirectoryDataset } from "../../lib/directory-data";

export const metadata: Metadata = {
  alternates: { canonical: "/categories" }, // Update 67e: one address for Google
  title: "Browse sports categories in Sri Lanka",
  description:
    "Explore sports places, clubs, academies, coaches, health services, events and more across Sri Lanka, grouped into eight categories.",
};

/*
 * Update 60c: the numbers on the cards come from the same live listings as
 * each category page (before, they came from the old built-in list).
 */
async function CategoryCount({ categoryId, related }: { categoryId: string; related: boolean }) {
  const dataset = await getDirectoryDataset();
  const count = filterByCategory(dataset, categoryId).length;
  return <>{count > 0 ? `${count.toLocaleString("en-US")} ${related ? "related" : count === 1 ? "listing" : "listings"}` : "Coming soon"}</>;
}

export default function CategoriesPage() {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-950 sm:py-16">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/"
          className="text-sm font-semibold text-emerald-800 hover:text-emerald-950"
        >
          ← HELASPORTX
        </Link>

        <header className="mt-8 max-w-3xl">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">
            Explore the ecosystem
          </p>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">
            Browse by category
          </h1>
          <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">
            Explore eight connected areas of sports and wellness. Categories
            remain visible while research and source-backed listings grow.
            Empty categories are intentional, not evidence that services do
            not exist.
          </p>
        </header>

        <ul className="mt-9 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {categories.map((category) => {
            const image = categoryImage(category.slug);

            return (
              <li key={category.id}>
                <Link
                  href={`/categories/${category.slug}`}
                  className="group flex h-full min-h-64 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg sm:p-6"
                >
                  {image && (
                    <div className="relative -mx-5 -mt-5 mb-5 h-36 overflow-hidden sm:-mx-6 sm:-mt-6">
                      <Image
                        src={image}
                        alt=""
                        fill
                        sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
                        className="object-cover transition duration-500 group-hover:scale-105"
                      />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-2xl"
                    >
                      {category.icon}
                    </span>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                      <Suspense fallback={"…"}>
                        <CategoryCount
                          categoryId={category.id}
                          related={category.listingMode === "RELATED_SPORT_ORGANISATIONS"}
                        />
                      </Suspense>
                    </span>
                  </div>

                  <h2 className="mt-5 text-lg font-extrabold leading-snug text-slate-950 group-hover:text-emerald-900">
                    {category.name}
                  </h2>
                  <p className="mt-1 text-xs font-semibold text-emerald-800">
                    {category.subcategories.length} subcategories
                  </p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {category.shortDescription}
                  </p>

                  <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-bold text-emerald-800">
                    Explore category <span aria-hidden="true">→</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-600">
          Select a category to explore its approved subcategories. An empty
          result means this directory does not yet contain a supported listing
          for that subcategory.
        </p>
      </div>
    </main>
  );
}
