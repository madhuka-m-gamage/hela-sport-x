import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Icon } from "../../components/premium-ui";
import { locationOptions } from "../../data/directory-options";
import { getDirectoryDataset } from "../../lib/directory-data";
import { districtSlug } from "../../lib/districts";

/* Update 36: premium districts page. Counts come from the live directory. */

export const metadata: Metadata = {
  title: "Sports by district: all 25 districts of Sri Lanka",
  description: "Choose a district to find sports clubs, gyms, coaches, pools, courts and health services near you in Sri Lanka.",
  alternates: { canonical: "/districts" },
};

async function ProvinceGrid() {
  const { profiles } = await getDirectoryDataset();
  const counts: Record<string, number> = {};
  for (const profile of profiles) {
    if (profile.district) counts[profile.district] = (counts[profile.district] ?? 0) + 1;
  }
  return <Provinces counts={counts} />;
}

function Provinces({ counts }: { counts?: Record<string, number> }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {locationOptions.map((location) => {
        const total = location.districts.reduce((sum, name) => sum + (counts?.[name] ?? 0), 0);
        return (
          <section key={location.province} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
            <div className="flex items-end justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Province</p>
                <h2 className="mt-1 font-display text-xl font-bold text-[#101B2D]">{location.province}</h2>
              </div>
              {counts && <span className="rounded-full bg-[#101B2D] px-3 py-1 text-xs font-bold text-white">{total.toLocaleString("en-US")} listed</span>}
            </div>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {location.districts.map((name) => (
                <li key={name}>
                  <Link
                    href={`/districts/${districtSlug(name)}`}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-slate-200 px-4 py-3.5 transition hover:-translate-y-0.5 hover:border-[#4ade80] hover:shadow-md"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon name="pin" className="h-4 w-4 text-[#FF8A36]" />
                      <span className="font-bold text-[#101B2D] group-hover:text-emerald-800">{name}</span>
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {counts ? `${(counts[name] ?? 0).toLocaleString("en-US")}` : ""}
                      <span aria-hidden="true" className="ml-2 text-slate-400 group-hover:text-[#FF8A36]">→</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export default function DistrictsPage() {
  return (
    <main className="flex-1 bg-[#F5F7FA] text-slate-950">
      <section className="relative isolate overflow-hidden bg-[#101B2D] text-white">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_82%_18%,rgba(255,138,54,0.18),transparent_34%),radial-gradient(circle_at_12%_100%,rgba(74,222,128,0.14),transparent_38%)]" />
        <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-400">
            <Link href="/" className="hover:text-white">Home</Link>
            <span aria-hidden="true">›</span>
            <span className="text-white">Districts</span>
          </nav>
          <p className="mt-6 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-slate-300">
            <span className="h-px w-10 bg-[#FF8A36]" aria-hidden="true" />
            Island-wide discovery
          </p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl font-extrabold tracking-tight sm:text-6xl">
            Explore sport across <span className="text-[#FF8A36]">25 districts.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
            Choose a district to discover sports places, clubs, organisations and
            services. Coverage grows as source-supported listings are added.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <Suspense fallback={<Provinces />}>
          <ProvinceGrid />
        </Suspense>
      </div>
    </main>
  );
}
