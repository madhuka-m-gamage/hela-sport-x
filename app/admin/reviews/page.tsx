import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Stars } from "../../../components/listing-reviews";
import { getMyTeam } from "../../../lib/team";
import { REPORT_REASONS, getAdminReviews } from "../../../lib/reviews";
import { getSignedInUser, needsSecondStep } from "../../../lib/supabase/auth-server";
import { adminSetReview } from "../../reviews/actions";

export const metadata: Metadata = { title: "Admin: reviews", robots: { index: false, follow: false } };

type Query = { done?: string; error?: string };

async function Body({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await getSignedInUser();
  if (!user) redirect("/login?next=/admin/reviews");
  if (await needsSecondStep()) redirect("/login/verify?next=/admin/reviews");
  if (!(await getMyTeam()).moderator) notFound(); // Update 61: moderators too
  const [query, { reviews, error }] = await Promise.all([searchParams, getAdminReviews()]);
  const reported = reviews.filter((r) => r.open_reports > 0);

  return (
    <>
      {query.done && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{query.done}</p>}
      {(query.error || error) && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.error ?? error}</p>}

      <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
        <p className="font-bold">Hide a review when it:</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>has rude words, threats or hate</li>
          <li>shows a phone number, address or other personal details, or names a child</li>
          <li>looks fake (many similar reviews at once, or clearly not about this place)</li>
        </ul>
        <p className="mt-2">Do not hide a review only because it is negative. Hiding closes its open reports.</p>
      </div>

      <h2 className="mt-8 text-xl font-extrabold">All reviews ({reviews.length}), reported first</h2>
      <p className="mt-1 text-sm text-slate-600">{reported.length} with open reports.</p>
      {reviews.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">No reviews yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className={`rounded-2xl border p-4 text-sm ${r.open_reports > 0 ? "border-red-300 bg-red-50" : "border-slate-200 bg-white"}`}>
              <div className="flex flex-wrap items-center gap-2">
                <Stars value={r.rating} />
                <strong>{r.shown_name}</strong>
                <span className="text-xs text-slate-500">on</span>
                <Link href={`/directory/${r.listing_slug}#reviews`} className="font-bold text-emerald-700 underline">{r.listing_name}</Link>
                <span className="text-xs text-slate-500">{new Date(r.created_at).toLocaleDateString("en-GB")}</span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${r.status === "PUBLIC" ? "bg-emerald-100 text-emerald-900" : "bg-slate-200 text-slate-700"}`}>{r.status === "PUBLIC" ? "Shown" : "Hidden"}</span>
                {r.open_reports > 0 && (
                  <span className="rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-bold text-white">
                    {r.open_reports} report{r.open_reports === 1 ? "" : "s"}: {(r.report_reasons ?? "").split(", ").map((x) => REPORT_REASONS[x] ?? x).join(", ")}
                  </span>
                )}
              </div>
              {r.body && <p className="mt-2 whitespace-pre-line text-slate-700">{r.body}</p>}
              {r.owner_reply && <p className="mt-2 text-xs text-slate-600"><strong>Owner reply:</strong> {r.owner_reply}</p>}
              <form action={adminSetReview} className="mt-3 flex flex-wrap gap-2">
                <input type="hidden" name="review_id" value={r.id} />
                {r.status === "PUBLIC" ? (
                  <>
                    <button type="submit" name="status" value="HIDDEN" className="rounded-xl bg-red-700 px-3 py-2 text-xs font-bold text-white">Hide review</button>
                    {r.open_reports > 0 && <button type="submit" name="status" value="PUBLIC" className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold">Keep (dismiss reports)</button>}
                  </>
                ) : (
                  <button type="submit" name="status" value="PUBLIC" className="rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white">Show again</button>
                )}
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function AdminReviewsPage(props: { searchParams: Promise<Query> }) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <Link href="/admin" className="text-sm font-semibold text-emerald-700">← Admin</Link>
        <h1 className="mt-3 font-display text-3xl font-bold">Reviews</h1>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <Body {...props} />
        </Suspense>
      </div>
    </main>
  );
}
