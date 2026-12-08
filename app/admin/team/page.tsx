import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getSignedInUser, needsSecondStep } from "../../../lib/supabase/auth-server";
import { ROLE_LABELS, actionLabel, getActivityForAdmin, getCleanupPreview, getMyTeam, getTeamForAdmin } from "../../../lib/team";
import { addTeamMember, removeTeamMember, runCleanup } from "./actions";

export const metadata: Metadata = { title: "Admin: team", robots: { index: false, follow: false } };

type Query = { done?: string; error?: string };

const card = "mt-3 rounded-2xl border border-slate-200 bg-white p-5";

function when(iso: string | null) {
  return iso ? new Date(iso).toLocaleString("en-GB", { timeZone: "Asia/Colombo", dateStyle: "medium", timeStyle: "short" }) : "never";
}

async function Body({ searchParams }: { searchParams: Promise<Query> }) {
  const user = await getSignedInUser();
  if (!user) redirect("/login?next=/admin/team");
  if (await needsSecondStep()) redirect("/login/verify?next=/admin/team");
  const me = await getMyTeam();
  if (!me.admin) notFound();
  const [query, { team, error }, activity, cleanup] = await Promise.all([
    searchParams,
    getTeamForAdmin(),
    getActivityForAdmin(),
    getCleanupPreview(),
  ]);
  const toDelete = cleanup.reduce((total, c) => total + c.records, 0);

  return (
    <>
      {query.done && <p className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">{query.done}</p>}
      {(query.error || error) && <p className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{query.error ?? error}</p>}

      <div className="mt-6 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-950">
        <p><strong>Moderator:</strong> reviews, reports, profile and post photos, posts, events and jobs, support requests, blocked words, game nicknames.</p>
        <p><strong>Data editor:</strong> reports about listings, and undo owners&apos; quick edits.</p>
        <p className="mt-2">They never see claims, identity documents, applications, phone numbers, contact messages, fitness results, ads or this page. Their role works only with 2-step login switched on.</p>
      </div>

      <h2 className="mt-8 text-xl font-extrabold">Team ({team.length})</h2>
      <ul className="mt-3 space-y-3">
        {team.map((m) => (
          <li key={`${m.user_id}-${m.role}`} className={card}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold">{m.email}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${m.role === "ADMIN" ? "bg-slate-900 text-white" : m.role === "MODERATOR" ? "bg-amber-100 text-amber-900" : "bg-sky-100 text-sky-900"}`}>{ROLE_LABELS[m.role]}</span>
              {m.two_step_on ? (
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-900">2-step on</span>
              ) : (
                <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800">2-step OFF: role not working yet</span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500">Added {when(m.granted_at)} · last log in {when(m.last_sign_in_at)}</p>
            {m.role !== "ADMIN" && (
              <form action={removeTeamMember} className="mt-3">
                <input type="hidden" name="user_id" value={m.user_id} />
                <input type="hidden" name="role" value={m.role} />
                <button className="rounded-xl border border-red-300 px-3 py-2 text-xs font-bold text-red-800 hover:bg-red-50">Remove {ROLE_LABELS[m.role].toLowerCase()} role</button>
              </form>
            )}
          </li>
        ))}
      </ul>

      <h2 className="mt-8 text-xl font-extrabold">Add a team member</h2>
      <form action={addTeamMember} className={`${card} space-y-3`}>
        <p className="text-sm text-slate-600">First ask the person to log in to HELASPORTX once with Google. Then write the same email here.</p>
        <label className="block text-sm font-bold">
          Their Google email
          <input name="email" type="email" required maxLength={200} className="mt-1 block w-full rounded-xl border border-slate-300 px-3 py-2 font-normal" />
        </label>
        <fieldset className="text-sm">
          <legend className="font-bold">Role</legend>
          <label className="mt-1 flex items-center gap-2"><input type="radio" name="role" value="MODERATOR" required /> Moderator</label>
          <label className="mt-1 flex items-center gap-2"><input type="radio" name="role" value="DATA_EDITOR" /> Data editor</label>
        </fieldset>
        <button className="rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-900">Add</button>
      </form>

      <h2 className="mt-8 text-xl font-extrabold">Activity (last 100)</h2>
      <p className="mt-1 text-sm text-slate-600">Actions the system records, with who did them: approvals, hides, team changes and more.</p>
      {activity.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-slate-300 p-5 text-sm text-slate-600">Nothing recorded yet.</p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[34rem] text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs text-slate-500">
                <th className="p-3">When</th><th className="p-3">Who</th><th className="p-3">What</th>
              </tr>
            </thead>
            <tbody>
              {activity.map((a, i) => (
                <tr key={i} className="border-b border-slate-100 last:border-0">
                  <td className="whitespace-nowrap p-3 text-xs text-slate-500">{when(a.created_at)}</td>
                  <td className="p-3">{a.actor_email}</td>
                  <td className="p-3">{actionLabel(a.action)} <span className="text-xs text-slate-400">({a.target_table})</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 id="cleanup" className="mt-8 scroll-mt-24 text-xl font-extrabold">Delete old records</h2>
      <div className={card}>
        <p className="text-sm text-slate-600">
          The Privacy page promises we do not keep these longer than needed. Nothing is deleted automatically:
          check the numbers, then press the button (for example once a month). Deleted records cannot be brought back.
        </p>
        <ul className="mt-3 space-y-1 text-sm">
          {cleanup.map((c) => (
            <li key={c.item} className="flex justify-between gap-3 border-b border-slate-100 py-1 last:border-0">
              <span>{c.item}</span><strong>{c.records}</strong>
            </li>
          ))}
        </ul>
        {toDelete > 0 ? (
          <form action={runCleanup} className="mt-4 space-y-2">
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="confirm" value="yes" required className="mt-1" />
              <span>Yes, permanently delete these {toDelete} old records.</span>
            </label>
            <button className="rounded-xl bg-red-700 px-4 py-2 text-sm font-bold text-white hover:bg-red-800">Delete old records</button>
          </form>
        ) : (
          <p className="mt-3 text-sm font-semibold text-emerald-800">Nothing old to delete right now.</p>
        )}
      </div>
    </>
  );
}

export default function AdminTeamPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <Link href="/admin" className="text-sm font-semibold text-emerald-700">← Admin</Link>
        <h1 className="mt-3 font-display text-3xl font-bold">Team, activity and old records</h1>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <Body searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
