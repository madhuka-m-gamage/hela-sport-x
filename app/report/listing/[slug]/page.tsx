import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getListingDetail } from "../../../../lib/directory-data";
import { getSignedInUser } from "../../../../lib/supabase/auth-server";
import { reportListing } from "../../actions";

export const metadata: Metadata = {
  title: "Report this listing",
  robots: { index: false, follow: false },
};

const reasons = [
  ["SAFETY_CONCERN", "Safety concern (children, women, harassment, danger)"],
  ["WRONG_INFORMATION", "Wrong information"],
  ["CLOSED", "The place or service has closed"],
  ["DUPLICATE", "It is listed twice"],
  ["INAPPROPRIATE", "Bad words, bad pictures or spam"],
  ["OTHER", "Something else"],
] as const;

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string; sent?: string }>;
};

async function ReportBox({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const detail = await getListingDetail(slug);
  if (!detail) notFound();
  const user = await getSignedInUser();
  const name = detail.profile.name;

  return (
    <>
      <h1 className="mt-3 font-display text-3xl font-bold">Report this listing</h1>
      <p className="mt-2 text-slate-600">
        <Link href={`/directory/${slug}`} className="font-semibold text-emerald-800 underline">{name}</Link>
      </p>

      <div className="mt-5 rounded-2xl border border-orange-200 bg-orange-50 p-4 text-sm leading-6 text-orange-950">
        <p className="font-bold">If someone is in danger now, call 119 (Police).</p>
        <p className="mt-1">
          Child abuse: call 1929 (National Child Protection Authority).
          Violence against women: call 1938 (Women&apos;s Helpline).{" "}
          <Link href="/safety" className="font-bold underline">More on safety</Link>
        </p>
      </div>

      {query.sent ? (
        <p className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
          Thank you. We received your report and will check this listing. Safety
          reports are checked first.
        </p>
      ) : !detail.listingId ? (
        <p className="mt-6 text-sm text-slate-600">
          This listing cannot be reported online yet. Please use the{" "}
          <Link href="/contact" className="font-semibold underline">contact form</Link>.
        </p>
      ) : !user ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-700">
            Please log in first, so we can stop false reports. Your name is
            never shown to the listing owner.
          </p>
          <Link
            href={`/login?next=/report/listing/${slug}`}
            className="mt-3 inline-flex rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900"
          >
            Log in to report
          </Link>
        </div>
      ) : (
        <form action={reportListing} className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <input type="hidden" name="listing_id" value={detail.listingId} />
          <input type="hidden" name="slug" value={slug} />
          {query.error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{query.error}</p>}
          <fieldset>
            <legend className="text-sm font-bold text-slate-800">What is the problem?</legend>
            <div className="mt-2 space-y-2">
              {reasons.map(([value, label]) => (
                <label key={value} className="flex items-start gap-3 text-sm text-slate-700">
                  <input type="radio" name="reason" value={value} required className="mt-1 accent-emerald-700" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block text-sm font-bold text-slate-800">
            Tell us more (optional)
            <textarea
              name="message"
              rows={4}
              maxLength={1000}
              className="mt-1.5 w-full rounded-xl border border-slate-300 p-3 font-normal"
            />
          </label>
          <p className="text-xs text-slate-500">
            Do not write other people&apos;s phone numbers or addresses here.
            Your report is seen only by the HELASPORTX team.
          </p>
          <button type="submit" className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-900">
            Send report
          </button>
        </form>
      )}
    </>
  );
}

export default function ReportListingPage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <Link href="/directory" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
          ← Back to search
        </Link>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <ReportBox {...props} />
        </Suspense>
      </div>
    </main>
  );
}
