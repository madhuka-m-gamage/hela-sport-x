import { hideJavelinPlayer } from "../play/actions";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import {
  getApplicationsForAdmin,
  profileKindLabel,
  statusColours,
  statusLabels,
} from "../../lib/provider-applications";
import { getClaimsForAdmin } from "../../lib/listing-claims";
import { getPendingPhotosForAdmin } from "../../lib/listing-photos";
import AdminPhotos from "../../components/admin-photos";
import { getCleanupPreview, getMyTeam, ROLE_LABELS } from "../../lib/team";
import { getContactMessagesForAdmin, topicLabels } from "../../lib/contact-messages";
import { markMessage } from "./message-actions";
import { getAnnouncementsForAdmin } from "../../lib/announcements";
import { sendAnnouncement } from "./announcement-actions";
import { getSignedInUser, needsSecondStep } from "../../lib/supabase/auth-server";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

const doneMessages: Record<string, string> = {
  APPROVE: "Approved. The profile is now in the directory.",
  NEEDS_INFORMATION: "Sent back to the applicant with your message.",
  REJECT: "Rejected. The applicant can see your message.",
  CLAIM_APPROVE: "Claim approved. That person now manages the listing.",
  CLAIM_REJECT: "Claim rejected. The claimant can see your message.",
  PHOTO_APPROVE: "Photo approved. It is now on the public profile.",
  PHOTO_REJECT: "Photo rejected and its file deleted. The owner can see your reason.",
};

async function AdminList({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; photoError?: string; sent?: string }>;
}) {
  const user = await getSignedInUser();
  if (!user) {
    redirect("/login");
  }
  if (await needsSecondStep()) {
    redirect("/login/verify?next=/admin");
  }
  const team = await getMyTeam();
  if (!team.admin) {
    if (team.any) {
      const [{ done, photoError }, photos] = await Promise.all([searchParams, team.moderator ? getPendingPhotosForAdmin() : Promise.resolve([])]);
      return <TeamHome team={team} photos={photos} done={done} photoError={photoError} />;
    }
    if (team.waitingForTwoStep) {
      return (
        <p className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-950">
          You are in the HELASPORTX team, but your role works only with 2-step login. Turn it on in{" "}
          <Link href="/account/security" className="font-bold underline">My account &gt; Security</Link>, then log out and log in again.
        </p>
      );
    }
    notFound();
  }
  const [{ done, photoError, sent }, applications, claims, photos, messages, push, cleanup] = await Promise.all([
    searchParams,
    getApplicationsForAdmin(),
    getClaimsForAdmin(),
    getPendingPhotosForAdmin(),
    getContactMessagesForAdmin(),
    getAnnouncementsForAdmin(),
    getCleanupPreview(),
  ]);
  const newMessages = messages.filter((m) => m.status === "NEW");
  const waitingClaims = claims.filter((c) => c.status === "SUBMITTED");
  const waiting = applications.filter((a) => a.status === "SUBMITTED");
  const others = applications.filter((a) => a.status !== "SUBMITTED");

  return (
    <>
      {done && doneMessages[done] && (
        <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          {doneMessages[done]}
        </p>
      )}

      {cleanup.reduce((t, c) => t + c.records, 0) > 0 && (
        <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
          There are {cleanup.reduce((t, c) => t + c.records, 0)} old records the Privacy page says we delete.{" "}
          <Link href="/admin/team#cleanup" className="font-bold underline">Check and delete them</Link>
        </p>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link href="/admin/safety" className="rounded-2xl border border-red-200 bg-red-50 p-4 hover:border-red-400">
          <span className="block font-extrabold text-red-950">Safety, reports and phone codes</span>
          <span className="block text-sm text-red-900">Reports, phone codes to send, quick edits to undo, blocked words</span>
        </Link>
        <Link href="/admin/events-jobs" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 hover:border-emerald-400">
          <span className="block font-extrabold text-emerald-950">Events and jobs to review</span>
          <span className="block text-sm text-emerald-900">Approve or reject events and job posts</span>
        </Link>
        <Link href="/admin/support" className="rounded-2xl border border-orange-200 bg-orange-50 p-4 hover:border-orange-400">
          <span className="block font-extrabold text-orange-950">Support requests to review</span>
          <span className="block text-sm text-orange-900">Requests from clubs for their athletes (child safety check)</span>
        </Link>
        <Link href="/admin/reviews" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 hover:border-amber-400">
          <span className="block font-extrabold text-amber-950">Reviews and review reports</span>
          <span className="block text-sm text-amber-900">Hide or show reviews; reported ones come first</span>
        </Link>
        <Link href="/admin/team" className="rounded-2xl border border-sky-200 bg-sky-50 p-4 hover:border-sky-400">
          <span className="block font-extrabold text-sky-950">Team, activity and old records</span>
          <span className="block text-sm text-sky-900">Add moderators and data editors, see who did what</span>
        </Link>
        <Link href="/admin/ads" className="rounded-2xl border border-slate-200 bg-white p-4 hover:border-emerald-400">
          <span className="block font-extrabold text-slate-900">Advertisement board</span>
          <span className="block text-sm text-slate-600">Switched off until you turn it on</span>
        </Link>
      </div>

      <h2 className="mt-8 text-xl font-extrabold">
        Claims waiting ({waitingClaims.length})
      </h2>
      {waitingClaims.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">
          No claims to review.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {waitingClaims.map((c) => (
            <li key={c.id}>
              <Link
                href={`/admin/claims/${c.id}`}
                className="block rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-emerald-300"
              >
                <span className="mr-2 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-bold text-sky-800">
                  Claim
                </span>
                <span className="font-bold">{c.listing?.name ?? "Listing"}</span>
                <span className="ml-2 text-sm text-slate-500">by {c.claimant_name}</span>
                <span className="mt-1 block text-xs text-slate-500">
                  Sent {new Date(c.created_at).toLocaleString("en-GB")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}



      <h2 id="notifications" className="mt-8 text-xl font-extrabold">
        Send a notification ({push.devices} {push.devices === 1 ? "device" : "devices"} signed up)
      </h2>
      {sent && (
        <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900" role="status">
          {sent}
        </p>
      )}
      {!push.ready ? (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Not set up yet: add the two VAPID keys to .env.local and to Vercel
          (see READ-ME-FIRST of update 24).
        </p>
      ) : (
        <form action={sendAnnouncement} className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          <label className="block text-sm font-semibold">
            Title (3 to 60 characters)
            <input name="title" required minLength={3} maxLength={60} placeholder="New events in December" className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            Text (3 to 180 characters)
            <textarea name="body" required minLength={3} maxLength={180} rows={2} placeholder="Kandy Half Marathon, sailing at Port City and Asia U-19 rugby. See the dates." className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal" />
          </label>
          <label className="block text-sm font-semibold">
            Opens this page when tapped
            <input name="url" defaultValue="/" maxLength={300} placeholder="/ or /directory/... or https://..." className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal" />
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="checked" value="true" className="mt-1" />
            <span>
              I checked the text. It is useful to everyone, true, and not an
              advert. (It goes to every device at once and cannot be undone.)
            </span>
          </label>
          <button type="submit" className="rounded-xl bg-slate-950 px-5 py-3 font-bold text-green-400 hover:bg-slate-800">
            Send to all devices
          </button>
        </form>
      )}
      {push.announcements.length > 0 && (
        <ul className="mt-3 space-y-2 text-sm">
          {push.announcements.map((a) => (
            <li key={a.id} className="rounded-xl border border-slate-200 bg-white p-3">
              <span className="font-bold">{a.title}</span>{" "}
              <span className="text-slate-500">
                · {a.created_at.slice(0, 10)} ·{" "}
                {a.finished_at ? `delivered ${a.delivered} of ${a.sent_to}` : "not finished"}
              </span>
              <p className="text-slate-600">{a.body}</p>
            </li>
          ))}
        </ul>
      )}

      <h2 id="messages" className="mt-8 text-xl font-extrabold">
        Messages ({newMessages.length} new)
      </h2>
      {messages.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">
          No messages yet.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {messages.map((m) => (
            <li
              key={m.id}
              className={`rounded-2xl border bg-white p-4 text-sm ${
                m.status === "NEW" ? "border-amber-300" : "border-slate-200 opacity-70"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">
                  {m.sender_name}{" "}
                  <span className="font-normal text-slate-500">· {topicLabels[m.topic] ?? m.topic}</span>
                </span>
                <span className="text-xs text-slate-500">
                  {new Date(m.created_at).toLocaleString("en-GB")}
                </span>
              </div>
              {m.subject && <p className="mt-1 font-semibold text-slate-800">{m.subject}</p>}
              <p className="mt-2 whitespace-pre-line leading-6 text-slate-700">{m.message}</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <a
                  href={`mailto:${m.sender_email}?subject=${encodeURIComponent(`Re: ${m.subject ?? "your message to HELASPORTX"}`)}`}
                  className="rounded-lg bg-emerald-800 px-3 py-1.5 font-bold text-white hover:bg-emerald-900"
                >
                  Reply by email
                </a>
                <span className="text-xs text-slate-500">{m.sender_email}</span>
                <form action={markMessage}>
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="status" value={m.status === "NEW" ? "HANDLED" : "NEW"} />
                  <button type="submit" className="text-sm font-bold text-slate-600 hover:text-emerald-800">
                    {m.status === "NEW" ? "Mark as handled" : "Mark as new"}
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      <AdminPhotos photos={photos} photoError={photoError} />

      <h2 className="mt-10 text-xl font-extrabold">
        Profiles and edits waiting ({waiting.length})
      </h2>
      {waiting.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">
          Nothing to review right now.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {waiting.map((a) => (
            <li key={a.id}>
              <Link
                href={`/admin/applications/${a.id}`}
                className="block rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-emerald-300"
              >
                {a.application_kind === "LISTING_UPDATE" && (
                  <span className="mr-2 rounded-full bg-violet-50 px-2 py-0.5 text-xs font-bold text-violet-800">
                    Edit request
                  </span>
                )}
                <span className="font-bold">{a.name}</span>
                <span className="ml-2 text-sm text-slate-500">
                  {profileKindLabel(a.profile_kind)} · {a.district}
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  Sent {a.submitted_at ? new Date(a.submitted_at).toLocaleString("en-GB") : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {others.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-extrabold">Earlier decisions</h2>
          <ul className="mt-3 space-y-2">
            {others.map((a) => (
              <li key={a.id}>
                <Link
                  href={`/admin/applications/${a.id}`}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm hover:border-emerald-300"
                >
                  <span className="font-semibold">
                    {a.application_kind === "LISTING_UPDATE" ? "Edit request: " : ""}
                    {a.name}
                  </span>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${statusColours[a.status]}`}>
                    {statusLabels[a.status]}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

export default function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; photoError?: string; sent?: string; javelin?: string }>;
}) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <section className="mx-auto max-w-3xl">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">
          Admin
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight">Requests to review</h1>
        <p className="mt-2 text-sm text-slate-600">
          Approving publishes a profile as &quot;Self-reported&quot; and &quot;Not checked&quot;.
          It does not verify it.
        </p>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <AdminList searchParams={searchParams} />
        </Suspense>
        <Suspense fallback={null}>
          <JavelinAdminBox searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}

/* Update 41: hide or show a player in the javelin ranking (bad nickname or cheating). */
async function JavelinAdminBox({ searchParams }: { searchParams: Promise<{ javelin?: string }> }) {
  if (!(await getMyTeam()).moderator) return null;
  const { javelin } = await searchParams;
  return (
    <section id="javelin" className="mt-10 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-black">Javelin ranking: hide a player</h2>
      <p className="mt-1 text-sm text-slate-600">For a rude nickname or an impossible score. The player keeps playing but disappears from the public ranking.</p>
      {javelin && (
        <p className="mt-3 rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold">
          {javelin === "OK" ? "Done." : javelin === "NOT_FOUND" ? "No player with that nickname." : "Not allowed or failed."}
        </p>
      )}
      <form action={hideJavelinPlayer} className="mt-3 flex flex-wrap gap-2">
        <input name="nickname" required maxLength={32} placeholder="Nickname" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
        <select name="hidden" className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm">
          <option value="yes">Hide</option>
          <option value="no">Show again</option>
        </select>
        <button className="rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-bold text-white">Save</button>
      </form>
    </section>
  );
}

/* Update 61: what moderators and data editors see on the Admin page. */
function TeamHome({
  team,
  photos,
  done,
  photoError,
}: {
  team: Awaited<ReturnType<typeof getMyTeam>>;
  photos: Awaited<ReturnType<typeof getPendingPhotosForAdmin>>;
  done?: string;
  photoError?: string;
}) {
  return (
    <>
      <p className="mt-4 text-sm text-slate-600">
        Your role: <strong>{team.roles.filter((r) => r !== "ADMIN").map((r) => ROLE_LABELS[r]).join(", ")}</strong>. Every action is recorded.
      </p>
      {done && doneMessages[done] && (
        <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{doneMessages[done]}</p>
      )}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link href="/admin/safety" className="rounded-2xl border border-red-200 bg-red-50 p-4 hover:border-red-400">
          <span className="block font-extrabold text-red-950">Reports{team.moderator ? ", post photos and blocked words" : " and quick edits"}</span>
        </Link>
        {team.moderator && (
          <>
            <Link href="/admin/reviews" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 hover:border-amber-400">
              <span className="block font-extrabold text-amber-950">Reviews and review reports</span>
            </Link>
            <Link href="/admin/events-jobs" className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 hover:border-emerald-400">
              <span className="block font-extrabold text-emerald-950">Events and jobs to review</span>
            </Link>
            <Link href="/admin/support" className="rounded-2xl border border-orange-200 bg-orange-50 p-4 hover:border-orange-400">
              <span className="block font-extrabold text-orange-950">Support requests to review</span>
            </Link>
          </>
        )}
      </div>
      {team.moderator && <AdminPhotos photos={photos} photoError={photoError} />}
    </>
  );
}
