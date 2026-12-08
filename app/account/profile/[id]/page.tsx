import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import ApplicationPreview, { CompletenessBar } from "../../../../components/application-preview";
import {
  getListingSlug,
  getMyApplication,
  getSimilarListings,
  statusColours,
  statusLabels,
} from "../../../../lib/provider-applications";
import { getSignedInUser } from "../../../../lib/supabase/auth-server";
import { submitApplication, withdrawApplication } from "../actions";

export const metadata: Metadata = {
  title: "Your profile",
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; saved?: string; sent?: string }>;
};

async function ProfileStatus({ params, searchParams }: Props) {
  const user = await getSignedInUser();
  if (!user) {
    redirect("/login");
  }
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const application = await getMyApplication(id);
  if (!application) {
    notFound();
  }

  const editable =
    application.status === "DRAFT" || application.status === "NEEDS_INFORMATION";
  const withdrawable = editable || application.status === "SUBMITTED";
  const isUpdate = application.application_kind === "LISTING_UPDATE";
  const [similar, slug] = await Promise.all([
    editable && !isUpdate ? getSimilarListings(application.name) : Promise.resolve([]),
    getListingSlug(isUpdate ? application.target_listing_id : application.created_listing_id),
  ]);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-black tracking-tight">
          {isUpdate && (
            <span className="block text-sm font-bold uppercase tracking-widest text-slate-500">
              Edit request
            </span>
          )}
          {application.name ?? "Untitled profile"}
        </h1>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusColours[application.status]}`}>
          {statusLabels[application.status]}
        </span>
      </div>

      {isUpdate && application.status !== "APPROVED" && (
        <p className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          These are your requested changes. Your public profile stays as it
          is until our team approves them.
        </p>
      )}

      {query.error && (
        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {query.error}
        </p>
      )}
      {query.saved && !query.error && (
        <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          Draft saved. Check the preview below, then send it for review.
        </p>
      )}
      {query.sent && (
        <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          Thank you! Your profile was sent for review. We will check it soon.
        </p>
      )}

      {application.message_to_applicant && (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-extrabold">Message from HELASPORTX</p>
          <p className="mt-1 whitespace-pre-line">{application.message_to_applicant}</p>
        </div>
      )}

      {application.status === "APPROVED" && slug && (
        <Link
          href={`/directory/${slug}`}
          className="mt-5 inline-flex rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-900"
        >
          {isUpdate ? "See your updated public profile →" : "See your public profile →"}
        </Link>
      )}

      {similar.length > 0 && (
        <div className="mt-6 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
          <p className="font-extrabold">Is one of these already you?</p>
          <p className="mt-1">
            These listings have a similar name. If one of them is your
            organisation, please do not create a second profile:{" "}
            <Link className="font-semibold underline" href="/report">tell us</Link>{" "}
            and we will help you take it over.
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {similar.map((listing) => (
              <li key={listing.slug}>
                <Link className="font-semibold underline" href={`/directory/${listing.slug}`}>
                  {listing.name}
                </Link>
                {listing.district ? ` (${listing.district})` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      {editable && (
        <div className="mt-6">
          <CompletenessBar application={application} />
        </div>
      )}

      <h2 className="mt-8 text-sm font-extrabold uppercase tracking-widest text-slate-500">
        Preview
      </h2>
      <div className="mt-3">
        <ApplicationPreview application={application} />
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        {editable && (
          <>
            <Link
              href={`/account/profile/${application.id}/edit`}
              className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-800 hover:border-emerald-600"
            >
              Edit
            </Link>
            <form action={submitApplication}>
              <input type="hidden" name="id" value={application.id} />
              <button
                type="submit"
                className="rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-extrabold text-white hover:bg-emerald-900"
              >
                Send for review
              </button>
            </form>
          </>
        )}
        {withdrawable && (
          <form action={withdrawApplication}>
            <input type="hidden" name="id" value={application.id} />
            <button
              type="submit"
              className="rounded-xl px-4 py-2.5 text-sm font-bold text-slate-500 hover:text-red-700"
            >
              Withdraw
            </button>
          </form>
        )}
      </div>
    </>
  );
}

export default function ProfileStatusPage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <section className="mx-auto max-w-2xl">
        <Link href="/account" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
          ← My account
        </Link>
        <div className="mt-6">
          <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
            <ProfileStatus {...props} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
