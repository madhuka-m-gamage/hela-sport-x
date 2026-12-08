import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import ApplicationPreview from "../../../../components/application-preview";
import ReasonPicker from "../../../../components/reason-picker";
import {
  categoryLabels,
  getApplicantEmail,
  getApplicationForAdmin,
  getListingDetailsSnapshot,
  getListingSnapshot,
  getSimilarListings,
  isAdmin,
  profileKindLabel,
  type ListingSnapshot,
  type ProviderApplication,
  statusColours,
  statusLabels,
} from "../../../../lib/provider-applications";
import { getSignedInUser } from "../../../../lib/supabase/auth-server";
import { reviewApplication } from "../../actions";
import { detailsSummary, type ProfileDetails } from "../../../../lib/profile-details";

export const metadata: Metadata = {
  title: "Review application",
  robots: { index: false, follow: false },
};

/** Rows for the before / after table of an edit request. */
function comparisonRows(
  before: ListingSnapshot,
  after: ProviderApplication,
  beforeDetails: ProfileDetails | null,
) {
  const beforeLabels = categoryLabels(before.category_id, before.subcategory_id);
  const afterLabels = categoryLabels(after.category_id, after.subcategory_id);
  const rows: [string, string | null, string | null][] = [
    ["Name", before.name, after.name],
    ["Type", profileKindLabel(before.profile_kind), profileKindLabel(after.profile_kind)],
    ["Category", beforeLabels.category, afterLabels.category],
    ["Subcategory", beforeLabels.subcategory, afterLabels.subcategory],
    ["Sport or service", before.sport_or_service, after.sport_or_service],
    ["Description", before.description, after.description],
    ["Province", before.province, after.province],
    ["District", before.district, after.district],
    ["Town or city", before.city, after.city],
    ["Address", before.address, after.address],
    ["Phone", before.public_phone, after.public_phone],
    ["Email", before.public_email, after.public_email],
    ["Website", before.website_url, after.website_url],
    ["WhatsApp", before.whatsapp_number, after.whatsapp_number],
    ["Facebook", before.facebook_url, after.facebook_url],
    ["Instagram", before.instagram_url, after.instagram_url],
    ["Opening hours", before.opening_hours, after.opening_hours],
    ["Source (own page)", before.source_url, after.source_url],
    ["Profile sections", detailsSummary(beforeDetails), detailsSummary(after.details)],
  ];
  return rows.map(([label, oldValue, newValue]) => ({
    label,
    oldValue: oldValue ?? "",
    newValue: newValue ?? "",
    changed: (oldValue ?? "") !== (newValue ?? ""),
  }));
}

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

const checklist = [
  "Open their public page (source link). Does it exist and match the name?",
  "Is the category right? Is the description about sport, fitness or health?",
  "Are the contacts business contacts (not a private home address)?",
  "Is it a duplicate of an existing listing (see the blue box)?",
];

async function Review({ params, searchParams }: Props) {
  const user = await getSignedInUser();
  if (!user) {
    redirect("/login");
  }
  if (!(await isAdmin())) {
    notFound();
  }
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const application = await getApplicationForAdmin(id);
  if (!application) {
    notFound();
  }
  const isUpdate = application.application_kind === "LISTING_UPDATE";
  const [email, similar, before, beforeDetails] = await Promise.all([
    getApplicantEmail(id),
    isUpdate ? Promise.resolve([]) : getSimilarListings(application.name),
    isUpdate ? getListingSnapshot(application.target_listing_id) : Promise.resolve(null),
    isUpdate ? getListingDetailsSnapshot(application.target_listing_id) : Promise.resolve(null),
  ]);
  const rows = before ? comparisonRows(before, application, beforeDetails) : [];
  const changedCount = rows.filter((row) => row.changed).length;
  const open = application.status === "SUBMITTED";

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-black tracking-tight">{application.name}</h1>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusColours[application.status]}`}>
          {statusLabels[application.status]}
        </span>
      </div>
      <p className="mt-2 text-sm text-slate-600">
        Applicant login: <span className="font-semibold">{email ?? "account deleted"}</span>
        {" · "}
        {application.provider_type === "INDIVIDUAL" ? "Individual" : "Organisation"}
      </p>

      {error && (
        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>
      )}

      {similar.length > 0 && (
        <div className="mt-5 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-950">
          <p className="font-extrabold">Possible duplicates</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {similar.map((listing) => (
              <li key={listing.slug}>
                <Link className="font-semibold underline" href={`/directory/${listing.slug}`} target="_blank">
                  {listing.name}
                </Link>
                {listing.district ? ` (${listing.district})` : ""}
              </li>
            ))}
          </ul>
        </div>
      )}

      {isUpdate && (
        <section className="mt-6 overflow-hidden rounded-3xl border border-violet-200 bg-white">
          <h2 className="bg-violet-50 px-5 py-3 text-sm font-extrabold text-violet-900">
            Edit request: {changedCount} {changedCount === 1 ? "change" : "changes"}
            {before?.slug && (
              <>
                {" · "}
                <Link className="underline" href={`/directory/${before.slug}`} target="_blank">
                  current public profile
                </Link>
              </>
            )}
          </h2>
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-2">Field</th>
                <th className="px-5 py-2">Now (public)</th>
                <th className="px-5 py-2">Requested</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label} className={row.changed ? "bg-amber-50" : ""}>
                  <td className="px-5 py-2 align-top font-semibold text-slate-700">
                    {row.label}
                    {row.changed && <span className="ml-1 text-amber-700">●</span>}
                  </td>
                  <td className="whitespace-pre-line break-words px-5 py-2 align-top text-slate-500">
                    {row.oldValue || "(empty)"}
                  </td>
                  <td className={`whitespace-pre-line break-words px-5 py-2 align-top ${row.changed ? "font-semibold text-slate-900" : "text-slate-500"}`}>
                    {row.newValue || "(empty)"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <div className="mt-6">
        <ApplicationPreview application={application} />
      </div>
      {application.source_url && (
        <a
          href={application.source_url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="mt-3 inline-flex text-sm font-bold text-emerald-700 underline"
        >
          Open their public page ↗
        </a>
      )}

      {open ? (
        <form action={reviewApplication} className="mt-8 space-y-4 rounded-3xl border border-slate-200 bg-white p-6">
          <input type="hidden" name="id" value={application.id} />
          <h2 className="text-lg font-extrabold">Your decision</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
            {checklist.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <div className="flex flex-wrap gap-4 text-sm font-semibold">
            <label className="flex items-center gap-2"><input type="radio" name="decision" value="APPROVE" required /> {isUpdate ? "Approve changes" : "Approve and publish"}</label>
            <label className="flex items-center gap-2"><input type="radio" name="decision" value="NEEDS_INFORMATION" /> Ask for more information</label>
            <label className="flex items-center gap-2"><input type="radio" name="decision" value="REJECT" /> Reject</label>
          </div>
          <label className="block text-sm">
            <span className="font-bold">Message to the applicant</span>
            <span className="text-slate-500"> (needed for &quot;more information&quot; and &quot;reject&quot;)</span>
            <textarea id="review-message" name="message" rows={3} maxLength={1000} className="mt-1.5 w-full rounded-xl border border-slate-300 p-3" />
          </label>
          <ReasonPicker targetId="review-message" />
          <label className="block text-sm">
            <span className="font-bold">Private note</span>
            <span className="text-slate-500"> (only admins see this)</span>
            <textarea name="internal_note" rows={2} maxLength={2000} className="mt-1.5 w-full rounded-xl border border-slate-300 p-3" />
          </label>
          <button type="submit" className="rounded-xl bg-emerald-800 px-5 py-3 text-sm font-extrabold text-white hover:bg-emerald-900">
            Save decision
          </button>
        </form>
      ) : (
        <p className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
          This application is not waiting for review, so there is nothing to decide.
        </p>
      )}
    </>
  );
}

export default function ReviewPage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <section className="mx-auto max-w-3xl">
        <Link href="/admin" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
          ← All applications
        </Link>
        <div className="mt-6">
          <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
            <Review {...props} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
