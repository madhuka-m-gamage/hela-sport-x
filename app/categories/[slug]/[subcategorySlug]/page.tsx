import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import DirectoryBrowser from "../../../../components/directory-browser";
import {
  categories,
  getCategoryBySlug,
  getSubcategoryBySlug,
} from "../../../../data/taxonomy";
import {
  filterByCategory,
  getDirectoryDataset,
} from "../../../../lib/directory-data";

// Update 60c: own title and description for each subcategory.
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; subcategorySlug: string }>;
}): Promise<Metadata> {
  const { slug, subcategorySlug } = await params;
  const category = getCategoryBySlug(slug);
  const subcategory = getSubcategoryBySlug(slug, subcategorySlug);
  if (!category || !subcategory) return { title: "Category not found", robots: { index: false } };
  return {
    title: `${subcategory.name} in Sri Lanka`,
    description: subcategory.description ?? `${subcategory.name}: part of ${category.name} on HELASPORTX, Sri Lanka's sports directory.`,
    alternates: { canonical: `/categories/${category.slug}/${subcategory.slug}` },
  };
}

// Listings come from the database (built-in data as a fallback).
async function SubcategoryListings({
  categoryId,
  subcategoryId,
}: {
  categoryId: string;
  subcategoryId: string;
}) {
  const dataset = await getDirectoryDataset();
  const profiles = filterByCategory(dataset, categoryId, subcategoryId);

  if (profiles.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
        <h2 className="font-extrabold">No supported listings yet</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-600">
          This subcategory is available for discovery, but none of the
          current directory records supports a listing here. We have not
          added a provider or inferred availability.
        </p>
      </div>
    );
  }

  return <DirectoryBrowser profiles={profiles} links={dataset.links} />;
}

export function generateStaticParams() {
  return categories.flatMap((category) =>
    category.subcategories.map((subcategory) => ({
      slug: category.slug,
      subcategorySlug: subcategory.slug,
    })),
  );
}

// Update 4 fix: the web address (params) is read inside Suspense.
export default function SubcategoryPage({
  params,
}: {
  params: Promise<{ slug: string; subcategorySlug: string }>;
}) {
  return (
    <main className="flex-1 bg-slate-50 px-4 py-4 text-slate-950 sm:px-5 sm:py-16">
      <div className="mx-auto max-w-7xl">
        <Suspense
          fallback={
            <div className="rounded-3xl border border-slate-200 bg-white p-6 text-sm text-slate-600 shadow-sm sm:p-9">
              Loading…
            </div>
          }
        >
          <SubcategoryContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function SubcategoryContent({
  params,
}: {
  params: Promise<{ slug: string; subcategorySlug: string }>;
}) {
  const { slug, subcategorySlug } = await params;
  const category = getCategoryBySlug(slug);
  const subcategory = getSubcategoryBySlug(slug, subcategorySlug);

  if (!category || !subcategory) {
    notFound();
  }

  return (
    <>
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm"
      >
        <Link
          href="/categories"
          className="font-semibold text-emerald-800 hover:text-emerald-950"
        >
          Categories
        </Link>
        <span aria-hidden="true" className="text-slate-400">
          /
        </span>
        <Link
          href={`/categories/${category.slug}`}
          className="font-semibold text-emerald-800 hover:text-emerald-950"
        >
          {category.name}
        </Link>
      </nav>

      {/* Update 67: short title on phones, the listings come first */}
      <header className="mt-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:mt-8 sm:p-9">
        <p className="hidden text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800 sm:block">
          {category.name}
        </p>
        <h1 className="text-2xl font-black tracking-tight sm:mt-2 sm:text-4xl">
          {subcategory.name}
        </h1>
        {subcategory.description && (
          <p className="mt-1 line-clamp-2 max-w-3xl text-sm leading-6 text-slate-600 sm:mt-3 sm:line-clamp-none sm:text-base sm:leading-7">
            {subcategory.description}
          </p>
        )}
        <p className="mt-3 hidden max-w-3xl text-sm leading-6 text-slate-600 sm:block">
          Listings appear here only when an existing record supports a
          connection to this subcategory. This taxonomy page does not confirm
          service availability, public access or booking.
        </p>
      </header>

      <section className="mt-5 sm:mt-9" aria-labelledby="subcategory-listings-heading">
        <h2
          id="subcategory-listings-heading"
          className="mb-3 text-xl font-black tracking-tight sm:mb-5 sm:text-2xl"
        >
          Source-supported listings
        </h2>
        <Suspense
          fallback={
            <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
              Loading listings…
            </div>
          }
        >
          <SubcategoryListings
            categoryId={category.id}
            subcategoryId={subcategory.id}
          />
        </Suspense>
      </section>

      <Link
        href={`/categories/${category.slug}`}
        className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-emerald-800 hover:text-emerald-950"
      >
        Back to {category.name} <span aria-hidden="true">→</span>
      </Link>
    </>
  );
}
