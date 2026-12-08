import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { employmentLabels, getJobBySlug, jobTypeLabels } from "../../../lib/events-jobs";
import { siteInfo } from "../../../lib/site-info";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const job = await getJobBySlug(slug);
  if (!job) return { title: "Job not found" };
  return {
    title: `${job.title}, ${job.district}`,
    description: `${jobTypeLabels[job.job_type]} at ${job.organiser?.name ?? "a sports organisation"} in ${job.district}. Closes ${job.closes_on}.`,
    alternates: { canonical: `/jobs/${slug}` },
  };
}

const schemaEmployment: Record<string, string> = {
  FULL_TIME: "FULL_TIME",
  PART_TIME: "PART_TIME",
  CONTRACT: "CONTRACTOR",
  VOLUNTEER: "VOLUNTEER",
};

async function JobBody({ params }: Props) {
  const { slug } = await params;
  const job = await getJobBySlug(slug);
  if (!job) notFound();
  const isJob = job.employment !== "NOT_APPLICABLE";
  const structured = isJob
    ? {
        "@context": "https://schema.org",
        "@type": "JobPosting",
        title: job.title,
        description: [job.description, job.requirements].filter(Boolean).join("\n\n").replace(/</g, ""),
        datePosted: job.created_at.slice(0, 10),
        validThrough: `${job.closes_on}T23:59:59+05:30`,
        employmentType: schemaEmployment[job.employment],
        hiringOrganization: {
          "@type": "Organization",
          name: job.organiser?.name ?? "Sports organisation",
          ...(job.organiser && { sameAs: `${siteInfo.url}/directory/${job.organiser.slug}` }),
        },
        jobLocation: {
          "@type": "Place",
          address: { "@type": "PostalAddress", ...(job.city && { addressLocality: job.city }), addressRegion: job.district, addressCountry: "LK" },
        },
        directApply: false,
      }
    : null;
  const whatsapp = job.apply_whatsapp?.replace(/\D/g, "");

  return (
    <article>
      {structured && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }} />
      )}
      <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
        {[jobTypeLabels[job.job_type], employmentLabels[job.employment]].join(" · ")}
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">{job.title}</h1>
      <p className="mt-2 text-slate-600">
        {job.organiser && (
          <Link href={`/directory/${job.organiser.slug}`} className="font-semibold text-emerald-800 underline">{job.organiser.name}</Link>
        )}
        {" · "}
        {job.city ? `${job.city}, ` : ""}
        {job.district}
      </p>

      <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-900">
        Never pay to apply for a job or a trial. If anyone asks you for money, stop and report it.
      </p>

      <dl className="mt-5 grid gap-3 rounded-3xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <div>
          <dt className="text-xs font-bold uppercase text-slate-500">Closing date</dt>
          <dd className="mt-1 font-semibold">{new Date(`${job.closes_on}T12:00:00+05:30`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</dd>
        </div>
        {job.pay_text && (
          <div>
            <dt className="text-xs font-bold uppercase text-slate-500">Pay</dt>
            <dd className="mt-1 font-semibold">{job.pay_text}</dd>
          </div>
        )}
      </dl>

      <h2 className="mt-6 text-lg font-extrabold">About the role</h2>
      <p className="mt-2 whitespace-pre-line text-base leading-7 text-slate-700">{job.description}</p>
      {job.requirements && (
        <>
          <h2 className="mt-6 text-lg font-extrabold">What they are looking for</h2>
          <p className="mt-2 whitespace-pre-line text-base leading-7 text-slate-700">{job.requirements}</p>
        </>
      )}
      {job.works_with_children && (
        <p className="mt-5 rounded-xl border border-sky-200 bg-sky-50 p-3 text-sm text-sky-950">
          This role works with children. The employer should check references
          and background before hiring. Applicants: meet the employer at the
          workplace, not at a private place.
        </p>
      )}

      <h2 className="mt-6 text-lg font-extrabold">How to apply</h2>
      <p className="mt-1 text-sm text-slate-600">You apply directly to the organisation. HELASPORTX does not see your application.</p>
      <div className="mt-3 flex flex-wrap gap-3">
        {job.apply_url && (
          <a href={job.apply_url} target="_blank" rel="noopener noreferrer nofollow" className="rounded-2xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800">
            Apply on their website
          </a>
        )}
        {job.apply_email && (
          <a href={`mailto:${job.apply_email}?subject=${encodeURIComponent(`Application: ${job.title}`)}`} className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:border-emerald-600">
            Email: {job.apply_email}
          </a>
        )}
        {whatsapp && (
          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hello, I saw your job "${job.title}" on HELASPORTX.`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-2xl bg-[#25D366] px-5 py-3 text-sm font-bold text-slate-950"
          >
            WhatsApp
          </a>
        )}
      </div>

      <p className="mt-8 text-xs leading-5 text-slate-500">
        Added by the organisation and checked by HELASPORTX. Something wrong or
        a fee requested?{" "}
        {job.organiser && <Link href={`/report/listing/${job.organiser.slug}`} className="underline">Report it</Link>}
      </p>
    </article>
  );
}

export default function JobPage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-10 text-slate-900 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <Link href="/jobs" className="text-sm font-semibold text-emerald-700">← All jobs</Link>
        <div className="mt-4">
          <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading" />}>
            <JobBody {...props} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
