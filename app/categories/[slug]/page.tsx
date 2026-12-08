import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import DirectoryBrowser from "../../../components/directory-browser";
import { getCategoryBySlug, categories } from "../../../data/taxonomy";
import {
  filterByCategory,
  getDirectoryDataset,
  linkedSubcategoryIds,
} from "../../../lib/directory-data";
import type { CategoryDefinition } from "../../../types/taxonomy";
import { categoryImage } from "../../../lib/site-images";

export function generateStaticParams() {
  return categories.map((category) => ({ slug: category.slug }));
}

// Update 60c: own title and description for each category.
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) return { title: "Category not found", robots: { index: false } };
  return {
    title: `${category.name} in Sri Lanka`,
    description: category.shortDescription,
    alternates: { canonical: `/categories/${category.slug}` },
  };
}

// Everything that depends on listings is loaded from the database here
// (with the built-in data as a fallback), inside Suspense.
async function CategoryBody({ category }: { category: CategoryDefinition }) {
  const dataset = await getDirectoryDataset();
  const profiles = filterByCategory(dataset, category.id);
  const linkedSubcategories = linkedSubcategoryIds(dataset);
  const isSportRelationship =
    category.listingMode === "RELATED_SPORT_ORGANISATIONS";
  const relatedSports = isSportRelationship
    ? Array.from(
        new Set(
          profiles.flatMap((profile) =>
            profile.sport_or_service ? [profile.sport_or_service] : [],
          ),
        ),
      ).sort((first, second) => first.localeCompare(second))
    : [];

  return (
    <>
      {/* Update 67: subcategories as one row of small buttons, so the listings come straight after */}
      {category.subcategories.length > 0 ? (
        <nav className="mt-4" aria-labelledby="subcategories-heading">
          <h2 id="subcategories-heading" className="text-xs font-extrabold uppercase tracking-[0.14em] text-slate-500">
            Subcategories
          </h2>
          <ul className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
            {category.subcategories.map((subcategory) => {
              const hasSupportedListing = linkedSubcategories.has(subcategory.id);
              return (
                <li key={subcategory.id} className="shrink-0">
                  <Link
                    href={`/categories/${category.slug}/${subcategory.slug}`}
                    title={subcategory.description ?? undefined}
                    className={`inline-flex items-center rounded-full border px-3.5 py-2 text-sm font-semibold transition hover:border-emerald-500 ${
                      hasSupportedListing ? "border-slate-200 bg-white text-slate-900" : "border-dashed border-slate-300 bg-slate-50 text-slate-500"
                    }`}
                  >
                    {subcategory.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : (
        <p className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-sm leading-6 text-slate-600">
          Approved subcategories have not been added to the project taxonomy
          yet.
        </p>
      )}

      <section className="mt-6" aria-labelledby="category-listings-heading">
        <div className="mb-3">
          <h2
            id="category-listings-heading"
            className="text-xl font-black tracking-tight sm:text-2xl"
          >
            {isSportRelationship
              ? "Related source-listed organisations"
              : "Listings in this category"}
          </h2>
          {isSportRelationship && (
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              These organisations are related through their source-listed
              sport or service label. They are not activity, coaching or
              service listings.
            </p>
          )}
        </div>

        {profiles.length > 0 ? (
          <DirectoryBrowser profiles={profiles} links={dataset.links} />
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
            <h2 className="font-extrabold">No supported listings yet</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-600">
              This category remains available for discovery, but the current
              directory has no source-supported records to show here.
            </p>
          </div>
        )}
      </section>

      {relatedSports.length > 0 && (
        <section className="mt-10" aria-labelledby="sport-labels-heading">
          <h2
            id="sport-labels-heading"
            className="text-xl font-extrabold tracking-tight"
          >
            Sport labels in current organisation records
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            These labels come from source-linked organisation records. They
            are not a complete approved sports taxonomy and do not confirm
            local classes, coaching or bookable activities.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {relatedSports.map((sport) => (
              <li key={sport}>
                <Link
                  href={`/directory?q=${encodeURIComponent(sport)}`}
                  className="inline-flex rounded-full border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-50"
                >
                  {sport}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

    </>
  );
}

// Update 4 fix: the web address (params) is read inside Suspense, so the
// page frame shows instantly and Next.js no longer warns about it.
export default function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="flex-1 bg-slate-50 px-4 py-4 text-slate-950 sm:px-5 sm:py-16">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/categories"
          className="text-sm font-semibold text-emerald-800 hover:text-emerald-950"
        >
          ← All categories
        </Link>

        <Suspense
          fallback={
            <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm sm:p-9">
              Loading category…
            </div>
          }
        >
          <CategoryContent params={params} />
        </Suspense>

        <Link
          href="/categories"
          className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-emerald-800 hover:text-emerald-950"
        >
          Browse all categories <span aria-hidden="true">→</span>
        </Link>
      </div>
    </main>
  );
}

async function CategoryContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const image = categoryImage(category.slug);

  return (
    <>
      {image && (
        <div className="relative mt-8 hidden h-64 overflow-hidden rounded-3xl bg-emerald-950 sm:block">
          <Image
            src={image}
            alt=""
            fill
            priority
            sizes="(min-width: 1280px) 1280px, 100vw"
            className="object-cover"
          />
        </div>
      )}
      <header className="mt-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:mt-8 sm:p-9">
        <div className="flex items-start gap-3 sm:gap-5">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-2xl sm:h-14 sm:w-14 sm:text-3xl"
          >
            {category.icon}
          </span>
          <div className="max-w-3xl">
            <p className="hidden text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800 sm:block">
              HELASPORTX categories
            </p>
            <h1 className="text-2xl font-black tracking-tight sm:mt-2 sm:text-4xl">
              {category.name}
            </h1>
            <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-600 sm:mt-3 sm:line-clamp-none sm:text-base sm:leading-7">
              {category.description}
            </p>
          </div>
        </div>
      </header>

      <Suspense
        fallback={
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            Loading category listings…
          </div>
        }
      >
        <CategoryBody category={category} />
      </Suspense>
    </>
  );
}
