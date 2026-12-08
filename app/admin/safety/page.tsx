import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import {
  getBlockedWords,
  getOpenReports,
  getPhoneRequests,
  getRecentLiveChanges,
  reportReasonLabels,
} from "../../../lib/admin-safety";
import { detailsSummary, type ProfileDetails } from "../../../lib/profile-details";
import { getMyTeam } from "../../../lib/team";
import { getSignedInUser, needsSecondStep } from "../../../lib/supabase/auth-server";
import { addBlockedWord, closeReport, markCodeSent, removeBlockedWord, undoLiveChange } from "../safety-actions";
import { adminRemovePost, reviewPostPhoto } from "../../posts/actions";
import { removeSupportRequest } from "../../support/actions";
import { getPendingPostPhotos, pendingPhotoUrl } from "../../../lib/posts";

export const metadata: Metadata = {
  title: "Admin: safety",
  robots: { index: false, follow: false },
};

type Query = { done?: string; error?: string };

const card = "mt-3 rounded-2xl border border-slate-200 bg-white p-5";
const empty = "mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600";
const smallButton = "rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-800 hover:border-emerald-600";

function digitsForWhatsApp(phone: string) {
  return phone.replace(/\D/g, "");
}

async function SafetyBody({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await getSignedInUser();
  if (!user) redirect("/login?next=/admin");
  if (await needsSecondStep()) redirect("/login/verify?next=/admin");
  // Update 61: each team role sees only its own parts. Phone codes: admin only.
  const team = await getMyTeam();
  if (!team.any) notFound();
  const none = Promise.resolve([] as never[]);
  const [query, reports, phones, changes, words, postPhotos] = await Promise.all([
    searchParams,
    team.moderator || team.editor ? getOpenReports() : none,
    team.admin ? getPhoneRequests() : none,
    team.editor ? getRecentLiveChanges() : none,
    team.moderator ? getBlockedWords() : none,
    team.moderator ? getPendingPostPhotos() : none,
  ]);

  return (
    <>
      {query.done && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{query.done}</p>}
      {query.error && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.error}</p>}

      <h2 className="mt-8 text-xl font-extrabold">Reports ({reports.length})</h2>
      {reports.length === 0 ? (
        <p className={empty}>No open reports.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {reports.map((r) => (
            <li key={r.id} className={`rounded-2xl border p-5 ${r.reason === "SAFETY_CONCERN" ? "border-red-300 bg-red-50" : "border-slate-200 bg-white"}`}>
              <p className="text-sm">
                <span className={`mr-2 rounded-full px-2 py-0.5 text-xs font-bold ${r.reason === "SAFETY_CONCERN" ? "bg-red-600 text-white" : "bg-slate-100 text-slate-700"}`}>
                  {reportReasonLabels[r.reason] ?? r.reason}
                </span>
                {r.listing ? (
                  <Link href={`/directory/${r.listing.slug}`} target="_blank" className="font-bold underline">{r.listing.name}</Link>
                ) : (
                  "Listing"
                )}
                <span className="ml-2 text-xs text-slate-500">{new Date(r.created_at).toLocaleString("en-GB")}</span>
              </p>
              {r.message && <p className="mt-2 whitespace-pre-line text-sm text-slate-800">{r.message}</p>}
              {r.post && (
                <div className="mt-2 rounded-xl border border-slate-200 bg-white p-3 text-sm">
                  <p className="text-xs font-bold uppercase text-slate-500">Reported post ({r.post.status})</p>
                  <p className="mt-1 text-slate-800">{r.post.body}</p>
                  {r.post.status === "LIVE" && (
                    <form action={adminRemovePost} className="mt-2">
                      <input type="hidden" name="post_id" value={r.post.id} />
                      <button className="rounded-xl border border-red-300 px-3 py-1.5 text-xs font-bold text-red-800">Remove this post</button>
                    </form>
                  )}
                </div>
              )}
              {r.support_request && (
                <div className="mt-2 rounded-xl border border-slate-200 bg-white p-3 text-sm">
                  <p className="text-xs font-bold uppercase text-slate-500">Reported support request ({r.support_request.status})</p>
                  <Link href={`/support/${r.support_request.slug}`} target="_blank" className="mt-1 block font-semibold text-slate-800 underline">
                    {r.support_request.title}
                  </Link>
                  {(r.support_request.status === "APPROVED" || r.support_request.status === "COMPLETED") && (
                    <form action={removeSupportRequest} className="mt-2">
                      <input type="hidden" name="id" value={r.support_request.id} />
                      <button className="rounded-xl border border-red-300 px-3 py-1.5 text-xs font-bold text-red-800">Remove this request</button>
                    </form>
                  )}
                </div>
              )}
              <form action={closeReport} className="mt-3 flex flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={r.id} />
                <label className="text-xs font-semibold text-slate-600">
                  Private note (optional)
                  <input name="note" maxLength={1000} className="mt-1 block w-64 rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" />
                </label>
                <button name="status" value="DONE" className="rounded-xl bg-emerald-800 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-900">Done (fixed)</button>
                <button name="status" value="DISMISSED" className={smallButton}>Nothing wrong</button>
              </form>
              <p className="mt-2 text-xs text-slate-600">
                Serious safety concern? Hide the listing first, then contact the right helpline or the police if needed.
              </p>
            </li>
          ))}
        </ul>
      )}

      {team.moderator && (
        <>
      <h2 className="mt-10 text-xl font-extrabold">Post and story photos waiting ({postPhotos.length})</h2>
      {postPhotos.length === 0 ? (
        <p className={empty}>No post photos waiting.</p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {postPhotos.map((p) => (
            <li key={p.id} className={card}>
              {p.photo_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={pendingPhotoUrl(p.photo_path)} alt="Photo waiting for review" className="h-48 w-full rounded-xl object-cover" />
              )}
              <p className="mt-2 text-sm">
                <span className="mr-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold">{p.kind === "STORY" ? "Story" : p.kind === "ACTIVITY" ? "Activity" : "Update"}</span>
                {p.listing ? <Link href={`/directory/${p.listing.slug}`} target="_blank" className="font-bold underline">{p.listing.name}</Link> : null}
              </p>
              <p className="mt-1 text-sm text-slate-700">{p.body}</p>
              <p className="mt-2 text-xs text-slate-600">Check: no recognisable child without permission, no nudity or violence, no phone numbers or ID cards.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <form action={reviewPostPhoto}>
                  <input type="hidden" name="post_id" value={p.id} />
                  <button name="decision" value="APPROVE" className="rounded-xl bg-emerald-800 px-3 py-2 text-sm font-bold text-white">Approve</button>
                </form>
                <form action={reviewPostPhoto}>
                  <input type="hidden" name="post_id" value={p.id} />
                  <button name="decision" value="REJECT" className={smallButton}>Reject photo</button>
                </form>
                <form action={adminRemovePost}>
                  <input type="hidden" name="post_id" value={p.id} />
                  <button className="rounded-xl px-3 py-2 text-sm font-bold text-slate-500 hover:text-red-700">Remove whole post</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

        </>
      )}

      {team.admin && (
        <>
      <h2 className="mt-10 text-xl font-extrabold">Phone codes to send ({phones.length})</h2>
      {phones.length === 0 ? (
        <p className={empty}>No phone codes waiting.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {phones.map((p) => (
            <li key={p.user_id} className={card}>
              <p className="text-sm">
                <span className="font-bold">{p.phone}</span> · <span className="text-slate-600">{p.email}</span> · code{" "}
                <span className="font-mono text-base font-bold">{p.code}</span>
                <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold">{p.status === "SENT" ? "Sent" : "Waiting"}</span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/${digitsForWhatsApp(p.phone)}?text=${encodeURIComponent(`Your HELASPORTX code is ${p.code}. Type it on My account > Picture, phone and security. If you did not ask for this, ignore this message.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl bg-[#25D366] px-3 py-2 text-sm font-bold text-slate-950"
                >
                  1. Send code on WhatsApp
                </a>
                {p.status === "WAITING" && (
                  <form action={markCodeSent}>
                    <input type="hidden" name="user_id" value={p.user_id} />
                    <button className={smallButton}>2. I sent it</button>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-slate-500">
        The WhatsApp button opens WhatsApp on your phone or laptop with the
        message ready. Use your HELASPORTX WhatsApp (WhatsApp Business is best),
        not a private number you do not want to share.
      </p>

        </>
      )}

      {team.editor && (
        <>
      <h2 className="mt-10 text-xl font-extrabold">Quick edits that went live (last 30)</h2>
      {changes.length === 0 ? (
        <p className={empty}>No quick edits yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {changes.map((c) => (
            <li key={c.id} className={card}>
              <p className="text-sm">
                {c.listing ? (
                  <Link href={`/directory/${c.listing.slug}`} target="_blank" className="font-bold underline">{c.listing.name}</Link>
                ) : (
                  "Listing"
                )}
                <span className="ml-2 text-xs text-slate-500">{new Date(c.created_at).toLocaleString("en-GB")}</span>
                {c.undone_at && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold">Undone</span>}
              </p>
              <details className="mt-2 text-sm">
                <summary className="cursor-pointer font-semibold text-emerald-800">See before and after</summary>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">Before</p>
                    <p className="whitespace-pre-line text-slate-600">{detailsSummary(c.old_details as ProfileDetails) ?? "(empty)"}</p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">After</p>
                    <p className="whitespace-pre-line text-slate-900">{detailsSummary(c.new_details as ProfileDetails) ?? "(empty)"}</p>
                  </div>
                </div>
              </details>
              {!c.undone_at && (
                <form action={undoLiveChange} className="mt-3">
                  <input type="hidden" name="id" value={c.id} />
                  <button className={smallButton}>Undo this change</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}

        </>
      )}

      {team.moderator && (
        <>
      <h2 className="mt-10 text-xl font-extrabold">Blocked words ({words.length})</h2>
      <div className={card}>
        <p className="text-sm text-slate-600">
          Profiles, descriptions and photo captions with these words cannot be
          saved. Add Sinhala, Singlish and Tamil words too.
        </p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {words.map((word) => (
            <li key={word}>
              <form action={removeBlockedWord} className="inline-flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-3 pr-1 text-sm">
                <span>{word}</span>
                <input type="hidden" name="word" value={word} />
                <button aria-label={`Remove ${word}`} className="flex h-6 w-6 items-center justify-center rounded-full text-slate-500 hover:bg-red-100 hover:text-red-700">×</button>
              </form>
            </li>
          ))}
        </ul>
        <form action={addBlockedWord} className="mt-4 flex flex-wrap items-end gap-2">
          <label className="text-sm font-semibold">
            Add a word
            <input name="word" required minLength={2} maxLength={40} className="mt-1 block w-56 rounded-xl border border-slate-300 px-3 py-2 font-normal" />
          </label>
          <button className="rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-900">Add</button>
        </form>
      </div>
        </>
      )}
    </>
  );
}

export default function AdminSafetyPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900">
      <div className="mx-auto max-w-4xl">
        <Link href="/admin" className="text-sm font-semibold text-emerald-700">← Admin</Link>
        <h1 className="mt-3 font-display text-3xl font-bold">Safety, reports and phone codes</h1>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <SafetyBody searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
