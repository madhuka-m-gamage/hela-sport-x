import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getMyTeam } from "../../../lib/team";
import { getSignedInUser, needsSecondStep } from "../../../lib/supabase/auth-server";
import { ageGroupLabels, athleteGroupLabels, getPendingSupportRequests, lkr, needKindLabels } from "../../../lib/support";
import { reviewSupportRequest } from "../../support/actions";

export const metadata: Metadata = { title: "Admin: support requests", robots: { index: false, follow: false } };

type Query = { done?: string; error?: string };

async function Body({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await getSignedInUser();
  if (!user) redirect("/login?next=/admin/support");
  if (await needsSecondStep()) redirect("/login/verify?next=/admin/support");
  if (!(await getMyTeam()).moderator) notFound(); // Update 61: moderators too
  const [query, requests] = await Promise.all([searchParams, getPendingSupportRequests()]);

  return (
    <>
      {query.done && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{query.done}</p>}
      {query.error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.error}</p>}

      <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-950">
        <p className="font-bold">Reject when:</p>
        <ul className="mt-1 list-disc space-y-1 pl-5">
          <li>a child can be recognised (a name, nickname, school, village, or a very unique result such as &quot;the only under 12 national champion&quot;)</li>
          <li>it asks to send money to a person or a private account, or to contact a coach or parent privately</li>
          <li>the organisation does not look real, or the request does not fit what the organisation does</li>
          <li>the amount looks far too high for what is needed</li>
        </ul>
        <p className="mt-2">If in doubt, phone the organisation using the number on its profile before approving.</p>
      </div>

      <h2 className="mt-8 text-xl font-extrabold">Requests waiting ({requests.length})</h2>
      {requests.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">No requests waiting.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {requests.map((r) => (
            <li key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="font-bold">{r.title}</p>
              <p className="text-sm text-slate-600">
                {needKindLabels[r.need_kind]} · {r.sport} · {ageGroupLabels[r.age_group]} · {athleteGroupLabels[r.athlete_group]} ·{" "}
                {r.athletes_count} athletes · {r.district} · open until {r.closes_on}
                {r.amount_lkr && <> · {lkr(r.amount_lkr)}</>}
              </p>
              <p className="text-sm text-slate-600">
                By {r.organiser ? <Link href={`/directory/${r.organiser.slug}`} target="_blank" className="underline">{r.organiser.name}</Link> : "?"}
              </p>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-800">{r.need_details}</p>
              {r.achievements && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">Results: {r.achievements}</p>}
              <form action={reviewSupportRequest} className="mt-3 flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={r.id} />
                <label className="text-xs font-semibold text-slate-600">
                  Reason (needed to reject; the owner sees it)
                  <input name="message" maxLength={1000} className="mt-1 block w-72 rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
                </label>
                <button name="decision" value="APPROVE" className="rounded-xl bg-emerald-800 px-3 py-2 text-sm font-bold text-white">Approve</button>
                <button name="decision" value="REJECT" className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold">Reject</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function AdminSupportPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900">
      <div className="mx-auto max-w-4xl">
        <Link href="/admin" className="text-sm font-semibold text-emerald-700">← Admin</Link>
        <h1 className="mt-3 font-display text-3xl font-bold">Support requests to review</h1>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <Body searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
