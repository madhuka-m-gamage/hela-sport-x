import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import {
  claimRoleLabel,
  claimStatusColours,
  claimStatusLabels,
  getClaimForAdmin,
  getClaimantEmail,
  getListingSourceLinks,
  proofMethodLabel,
} from "../../../../lib/listing-claims";
import { isAdmin } from "../../../../lib/provider-applications";
import { getSignedInUser } from "../../../../lib/supabase/auth-server";
import { reviewClaim } from "../../claims-actions";

export const metadata: Metadata = {
  title: "Review claim",
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

async function ClaimReview({ params, searchParams }: Props) {
  const user = await getSignedInUser();
  if (!user) redirect("/login");
  if (!(await isAdmin())) notFound();

  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const claim = await getClaimForAdmin(id);
  if (!claim) notFound();
  const [email, sources] = await Promise.all([
    getClaimantEmail(id),
    getListingSourceLinks(claim.listing_id),
  ]);

  return (
    <>
      <Link href="/admin" className="text-sm font-semibold text-emerald-700">← All requests</Link>
      <h1 className="mt-4 text-3xl font-black tracking-tight">
        Claim: {claim.listing?.name ?? "Listing"}
      </h1>
      <span className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-bold ${claimStatusColours[claim.status]}`}>
        {claimStatusLabels[claim.status]}
      </span>

      {error && (
        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>
      )}

      <dl className="mt-6 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white text-sm">
        {[
          ["Listing", claim.listing ? (
            <Link key="l" className="text-emerald-700 underline" href={`/directory/${claim.listing.slug}`} target="_blank">
              {claim.listing.name}
            </Link>
          ) : "Unknown"],
          ["Name", claim.claimant_name],
          ["Role", claimRoleLabel(claim.claimant_role)],
          ["Google login email", email ?? "Not available"],
          ["How to check", proofMethodLabel(claim.proof_method)],
          ["Details", <span key="d" className="whitespace-pre-line">{claim.proof_details}</span>],
          ["Sent", new Date(claim.created_at).toLocaleString("en-GB")],
        ].map(([label, value]) => (
          <div key={String(label)} className="grid gap-1 p-4 sm:grid-cols-[180px_1fr]">
            <dt className="font-semibold text-slate-500">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-7 text-amber-950">
        <h2 className="font-extrabold">Before approving, check independently</h2>
        <ul className="mt-2 list-disc pl-5">
          <li>Contact the business using the details on its <strong>own</strong> page below, not details the claimant gave you.</li>
          <li>Approve only when the business confirms this person may manage the listing.</li>
          <li>Approving gives management access only. It does not verify the listing.</li>
        </ul>
        {sources.length > 0 && (
          <ul className="mt-3 space-y-1">
            {sources.map((s) => (
              <li key={s.url}>
                <a className="font-semibold underline" href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.label ?? s.url}
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      {claim.status === "SUBMITTED" && (
        <form action={reviewClaim} className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <input type="hidden" name="id" value={claim.id} />
          <label className="block text-sm font-bold">
            Message to the claimant (they can see this)
            <textarea name="message" rows={3} maxLength={1000} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
          </label>
          <div className="flex flex-wrap gap-3">
            <button name="decision" value="APPROVE" className="rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-900">
              Approve claim
            </button>
            <button name="decision" value="REJECT" className="rounded-xl border border-red-300 px-5 py-2.5 text-sm font-bold text-red-700 hover:bg-red-50">
              Reject
            </button>
          </div>
        </form>
      )}
    </>
  );
}

export default function AdminClaimPage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <section className="mx-auto max-w-3xl">
        <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
          <ClaimReview {...props} />
        </Suspense>
      </section>
    </main>
  );
}
