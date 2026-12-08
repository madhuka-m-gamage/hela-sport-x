import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { claimRoles, getClaimableListing, proofMethods } from "../../../lib/listing-claims";
import { mailtoLink } from "../../../lib/site-info";
import { getSignedInUser } from "../../../lib/supabase/auth-server";
import { submitClaim } from "../actions";

export const metadata: Metadata = {
  title: "Claim this listing",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string }>;
};

const field =
  "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100";

async function ClaimContent({ params, searchParams }: Props) {
  const [{ slug }, { error }] = await Promise.all([params, searchParams]);
  const [listing, user] = await Promise.all([getClaimableListing(slug), getSignedInUser()]);
  if (!listing) notFound();

  const back = (
    <Link href={`/directory/${listing.slug}`} className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
      ← Back to {listing.name}
    </Link>
  );

  if (listing.ownership_status === "CLAIMED") {
    return (
      <>
        {back}
        <h1 className="mt-6 text-3xl font-black tracking-tight">{listing.name}</h1>
        <p className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 text-sm leading-7 text-slate-700">
          This listing is already managed by its owner. If you believe this is
          wrong,{" "}
          <a className="font-semibold text-emerald-700 underline" href={mailtoLink(`Claim dispute: ${listing.name}`)}>
            email us
          </a>
          .
        </p>
      </>
    );
  }

  if (!user) {
    return (
      <>
        {back}
        <h1 className="mt-6 text-3xl font-black tracking-tight">Claim {listing.name}</h1>
        <p className="mt-3 text-slate-600">
          Claiming is free. Once approved, you can add your phone number,
          description and website, keep the details up to date, or hide the
          listing.
        </p>
        <Link
          href={`/login?next=${encodeURIComponent(`/claim/${listing.slug}`)}`}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-900"
        >
          Log in with Google to continue <span aria-hidden="true">→</span>
        </Link>
      </>
    );
  }

  return (
    <>
      {back}
      <h1 className="mt-6 text-3xl font-black tracking-tight">Claim {listing.name}</h1>
      <p className="mt-3 leading-7 text-slate-600">
        Tell us who you are and how we can check that you represent{" "}
        <span className="font-semibold text-slate-800">{listing.name}</span>. We
        review every claim by hand, usually within a few days.
      </p>

      {error && (
        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>
      )}

      <form action={submitClaim} className="mt-6 space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <input type="hidden" name="slug" value={listing.slug} />
        <input type="hidden" name="listing_id" value={listing.id} />

        <label className="block text-sm font-bold">
          Your full name *
          <input name="claimant_name" required minLength={2} maxLength={120} className={field} />
        </label>

        <label className="block text-sm font-bold">
          Your role *
          <select name="claimant_role" required defaultValue="" className={field}>
            <option value="" disabled>Choose…</option>
            {claimRoles.map((role) => (
              <option key={role.value} value={role.value}>{role.label}</option>
            ))}
          </select>
        </label>

        <fieldset>
          <legend className="text-sm font-bold">How can we check? *</legend>
          <div className="mt-2 space-y-2">
            {proofMethods.map((method) => (
              <label key={method.value} className="flex gap-3 rounded-xl border border-slate-200 p-3 text-sm hover:border-emerald-300">
                <input type="radio" name="proof_method" value={method.value} required className="mt-1" />
                <span>
                  <span className="font-semibold">{method.label}</span>
                  <span className="block text-slate-500">{method.help}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block text-sm font-bold">
          Details for checking *
          <span className="block font-normal text-slate-500">
            Which email address or page? Anything else that helps us check.
            Do not send ID documents.
          </span>
          <textarea name="proof_details" required minLength={5} maxLength={1000} rows={4} className={field} />
        </label>

        <label className="flex gap-3 text-sm">
          <input type="checkbox" name="confirms_authorised" required className="mt-1" />
          <span>
            I confirm I am allowed to manage this listing for {listing.name}.
            I understand that claiming does not mark the listing as verified.
          </span>
        </label>

        <button type="submit" className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-900">
          Send claim for review
        </button>
      </form>
    </>
  );
}

export default function ClaimPage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-2xl">
        <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
          <ClaimContent {...props} />
        </Suspense>
      </div>
    </main>
  );
}
