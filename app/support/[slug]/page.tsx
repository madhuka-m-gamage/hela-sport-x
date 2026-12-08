import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getSignedInUser } from "../../../lib/supabase/auth-server";
import { ageGroupLabels, athleteGroupLabels, getSupportRequestBySlug, lkr, needKindLabels } from "../../../lib/support";
import { reportSupportRequest } from "../actions";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string; reported?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const request = await getSupportRequestBySlug(slug);
  if (!request) return { title: "Request not found", robots: { index: false } };
  return {
    title: `${request.title}, ${request.district}`,
    description: `${request.organiser?.name ?? "A sports organisation"} asks for support: ${needKindLabels[request.need_kind].toLowerCase()} for ${request.sport} athletes in ${request.district}.`,
    alternates: { canonical: `/support/${slug}` },
  };
}

const reasons = [
  ["SAFETY_CONCERN", "Safety concern (a child can be identified, someone asks for private meetings)"],
  ["WRONG_INFORMATION", "Wrong or fake information"],
  ["INAPPROPRIATE", "Asks to pay a private person, or spam"],
  ["OTHER", "Something else"],
] as const;

async function ReportBox({ id, slug, query }: { id: string; slug: string; query: { error?: string; reported?: string } }) {
  const user = await getSignedInUser();
  if (query.reported) {
    return <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">Thank you. We received your report and will check this request.</p>;
  }
  if (!user) {
    return (
      <p className="mt-3 text-sm text-slate-600">
        <Link href={`/login?next=/support/${slug}`} className="font-bold text-emerald-700 underline">Log in</Link> to report this request.
        Your name is never shown to the organisation.
      </p>
    );
  }
  return (
    <form action={reportSupportRequest} className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="slug" value={slug} />
      {query.error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{query.error}</p>}
      <fieldset className="space-y-2">
        <legend className="text-sm font-bold text-slate-800">What is the problem?</legend>
        {reasons.map(([value, label]) => (
          <label key={value} className="flex items-start gap-3 text-sm text-slate-700">
            <input type="radio" name="reason" value={value} required className="mt-1 accent-emerald-700" />
            {label}
          </label>
        ))}
      </fieldset>
      <label className="block text-sm font-bold text-slate-800">
        More details (optional)
        <textarea name="message" rows={3} maxLength={1000} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
      </label>
      <button className="rounded-xl border border-red-300 px-4 py-2 text-sm font-bold text-red-800 hover:bg-red-50">Send report</button>
    </form>
  );
}

async function RequestBody({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const request = await getSupportRequestBySlug(slug);
  if (!request) notFound();
  const completed = request.status === "COMPLETED";
  const fact = (label: string, value: string) => (
    <div>
      <dt className="text-xs font-bold uppercase text-slate-500">{label}</dt>
      <dd className="mt-1 font-semibold">{value}</dd>
    </div>
  );

  return (
    <article>
      <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">{needKindLabels[request.need_kind]}</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">{request.title}</h1>
      <p className="mt-2 text-slate-600">
        Asked by{" "}
        {request.organiser ? (
          <Link href={`/directory/${request.organiser.slug}`} className="font-semibold text-emerald-800 underline">{request.organiser.name}</Link>
        ) : (
          "a sports organisation"
        )}
        {" · "}
        {request.district}
      </p>

      {completed && (
        <div className="mt-5 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
          <p className="font-extrabold">Completed: the athletes received support.</p>
          {request.completed_note && <p className="mt-1 text-sm">{request.completed_note}</p>}
        </div>
      )}

      <dl className="mt-5 grid gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:grid-cols-3">
        {fact("Sport", request.sport)}
        {fact("Age group", ageGroupLabels[request.age_group])}
        {fact("Athletes", `${request.athletes_count} (${athleteGroupLabels[request.athlete_group].toLowerCase()})`)}
        {request.amount_lkr && fact("About how much", lkr(request.amount_lkr) ?? "")}
        {!completed && fact("Open until", new Date(`${request.closes_on}T12:00:00+05:30`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }))}
      </dl>

      <h2 className="mt-6 text-lg font-extrabold">What is needed</h2>
      <p className="mt-2 whitespace-pre-line text-base leading-7 text-slate-700">{request.need_details}</p>
      {request.achievements && (
        <>
          <h2 className="mt-6 text-lg font-extrabold">Results so far</h2>
          <p className="mt-2 whitespace-pre-line text-base leading-7 text-slate-700">{request.achievements}</p>
        </>
      )}

      {!completed && (
        <section className="mt-8 rounded-3xl border border-emerald-200 bg-white p-5">
          <h2 className="text-lg font-extrabold">How to help</h2>
          <p className="mt-2 text-sm leading-6 text-slate-700">
            Contact the organisation using the phone, WhatsApp or email on its
            profile. Ask what is still needed. You can also give the item itself
            (for example shoes or kit) instead of money.
          </p>
          {request.organiser && (
            <Link
              href={`/directory/${request.organiser.slug}`}
              className="mt-4 inline-flex rounded-2xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-800"
            >
              Contact {request.organiser.name}
            </Link>
          )}
        </section>
      )}

      <section className="mt-6 rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950">
        <h2 className="text-base font-extrabold">Safe giving</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Pay only to the organisation&apos;s official bank account, never to a private person, and ask for a receipt.</li>
          <li>HELASPORTX never collects money and never asks you to pay.</li>
          <li>Do not ask for children&apos;s names, photos, schools or home addresses, and do not ask to meet a child alone. Meet coaches at the club or training ground.</li>
          <li>If something feels wrong, stop and report it below. Child abuse: call 1929. Danger now: call 119.</li>
        </ul>
      </section>

      <section id="report" className="mt-8 scroll-mt-28">
        <h2 className="text-sm font-bold text-slate-700">Report this request</h2>
        <Suspense fallback={null}>
          <ReportBox id={request.id} slug={slug} query={query} />
        </Suspense>
      </section>

      <p className="mt-6 text-xs leading-5 text-slate-500">
        Written by the organisation and checked by HELASPORTX before it was
        shown. HELASPORTX does not check how support is used.
      </p>
    </article>
  );
}

export default function SupportRequestPage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-10 text-slate-900 sm:py-14">
      <div className="mx-auto max-w-3xl">
        <Link href="/support" className="text-sm font-semibold text-emerald-700">← All requests</Link>
        <div className="mt-4">
          <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading" />}>
            <RequestBody {...props} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
