import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import ListFilters from "../../components/list-filters";
import { locationOptions } from "../../data/directory-options";
import { employmentLabels, getOpenJobs, jobTypeLabels } from "../../lib/events-jobs";

export const metadata: Metadata = {
  title: "Sports jobs, scholarships and trials in Sri Lanka",
  description: "Coaching jobs, trainer and lifeguard vacancies, internships, scholarships and trials at sports clubs, gyms and academies across Sri Lanka.",
  alternates: { canonical: "/jobs" },
};

type Query = { district?: string; type?: string; q?: string };
const districts: string[] = locationOptions.flatMap((l) => [...l.districts]).sort();

function daysLeft(date: string) {
  const days = Math.ceil((new Date(`${date}T23:59:59+05:30`).getTime() - Date.now()) / 86400000);
  return days <= 0 ? "Closes today" : days === 1 ? "1 day left" : `${days} days left`;
}

async function JobsList({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const district = districts.includes(query.district ?? "") ? query.district : undefined;
  const type = query.type && jobTypeLabels[query.type] ? query.type : undefined;
  const q = (query.q ?? "").slice(0, 60);
  const jobs = await getOpenJobs({ district, type, q });
  // Update 67: same search and filters as the Events page
  const link = (changes: Partial<Query>) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries({ district, type, q, ...changes })) if (value) params.set(key, value);
    const text = params.toString();
    return text ? `/jobs?${text}` : "/jobs";
  };
  const chips = [
    q && { label: `"${q}"`, href: link({ q: "" }) },
    district && { label: district, href: link({ district: "" }) },
    type && { label: jobTypeLabels[type], href: link({ type: "" }) },
  ].filter((c): c is { label: string; href: string } => Boolean(c));

  return (
    <ListFilters
      action="/jobs"
      q={q}
      placeholder="Swimming coach, gym, Colombo…"
      selects={[
        { name: "district", label: "District", value: district ?? "", allLabel: "All districts", options: districts.map((d) => ({ value: d, label: d })) },
        { name: "type", label: "Type", value: type ?? "", allLabel: "All types", options: Object.entries(jobTypeLabels).map(([value, label]) => ({ value, label })) },
      ]}
      chips={chips}
      clearHref="/jobs"
      resultText={`${jobs.length} open ${jobs.length === 1 ? "opportunity" : "opportunities"}`}
    >
      <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-900">
        Never pay to apply for a job. Report any job that asks for money.
      </p>

      {jobs.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="font-bold text-slate-900">No open jobs found.</p>
          <p className="mt-2 text-sm text-slate-600">
            Hiring at your club, gym or academy?{" "}
            <Link href="/account" className="font-bold text-emerald-700 underline">Add a job from your profile</Link>.
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {jobs.map((job) => (
            <li key={job.id}>
              <Link href={`/jobs/${job.slug}`} className="block rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-emerald-400">
                <span className="block font-bold text-slate-900">{job.title}</span>
                <span className="mt-0.5 block text-sm text-slate-600">
                  {[jobTypeLabels[job.job_type], employmentLabels[job.employment]].join(" · ")}
                </span>
                <span className="mt-0.5 block text-sm text-slate-500">
                  {job.organiser?.name ? `${job.organiser.name} · ` : ""}
                  {job.city ? `${job.city}, ` : ""}
                  {job.district}
                </span>
                <span className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
                  {job.pay_text && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-900">{job.pay_text}</span>}
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">{daysLeft(job.closes_on)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </ListFilters>
  );
}

export default function JobsPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <main className="flex-1 bg-[#F5F7FA] text-slate-950">
      <section className="relative overflow-hidden bg-[#101B2D] text-white"><div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,138,54,0.24),transparent_34%),radial-gradient(circle_at_15%_100%,rgba(52,211,153,0.16),transparent_35%)]"/><div className="relative mx-auto max-w-7xl px-5 py-5 sm:px-8 sm:py-16"><p className="hidden text-xs font-extrabold uppercase tracking-[0.18em] text-[#FF8A36] sm:block">Grow your future in sport</p><h1 className="max-w-3xl font-display text-2xl font-black tracking-tight sm:mt-3 sm:text-5xl">Your next opportunity <span className="text-[#FF8A36]">starts here.</span></h1><p className="mt-4 hidden max-w-2xl text-base leading-7 text-slate-300 sm:block">Explore sports jobs, coaching roles, internships, scholarships and athlete trials shared by organisations across Sri Lanka.</p><div className="mt-7 hidden flex-wrap gap-3 sm:flex"><span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200">Jobs & coaching roles</span><span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200">Scholarships & internships</span><span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200">Athlete trials</span></div></div></section>
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-8 sm:py-14"><div className="mx-auto max-w-6xl">
        <Suspense fallback={<div className="mt-6 h-64 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading" />}>
          <JobsList searchParams={searchParams} />
        </Suspense>
        </div></div>
    </main>
  );
}
