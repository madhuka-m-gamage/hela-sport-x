import Link from "next/link";
import { ageGroupLabels, athleteGroupLabels, lkr, needKindLabels, type SupportRequest } from "../lib/support";

/* Update 32: one support request in a list. No child names or photos. */
export default function SupportCard({ request, showOrganiser = true }: { request: SupportRequest; showOrganiser?: boolean }) {
  const completed = request.status === "COMPLETED";
  return (
    <Link
      href={`/support/${request.slug}`}
      className={`block rounded-2xl border p-4 hover:border-emerald-500 ${completed ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white"}`}
    >
      <span className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wide">
        <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-orange-900">{needKindLabels[request.need_kind]}</span>
        {completed && <span className="rounded-full bg-emerald-700 px-2.5 py-0.5 text-white">Completed</span>}
      </span>
      <span className="mt-2 block font-bold text-slate-900">{request.title}</span>
      <span className="mt-1 block text-sm text-slate-600">
        {request.sport} · {ageGroupLabels[request.age_group]} · {athleteGroupLabels[request.athlete_group]} ·{" "}
        {request.athletes_count === 1 ? "1 athlete" : `${request.athletes_count} athletes`} · {request.district}
      </span>
      {showOrganiser && request.organiser && (
        <span className="mt-1 block text-sm font-semibold text-emerald-800">{request.organiser.name}</span>
      )}
      {!completed && request.amount_lkr && (
        <span className="mt-1 block text-sm text-slate-700">About {lkr(request.amount_lkr)} needed</span>
      )}
    </Link>
  );
}
