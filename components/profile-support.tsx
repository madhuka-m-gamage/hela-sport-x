import Link from "next/link";
import { getListingSupportRequests } from "../lib/support";
import SupportCard from "./support-card";

/* Update 32: "Support our athletes" on an organisation profile. Shows nothing when empty. */
export default async function ProfileSupport({ listingId }: { listingId: string | null }) {
  const requests = await getListingSupportRequests(listingId);
  if (requests.length === 0) return null;
  return (
    <section id="support" className="scroll-mt-28 rounded-3xl border border-orange-200 bg-orange-50/40 p-5 sm:p-6" aria-labelledby="support-heading">
      <h2 id="support-heading" className="text-lg font-extrabold text-slate-900">Support our athletes</h2>
      <p className="mt-1 text-sm text-slate-600">
        Requests from this organisation, checked by HELASPORTX. Support goes to the organisation only.{" "}
        <Link href="/support" className="font-semibold text-emerald-700 underline">How it works</Link>
      </p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {requests.map((r) => (
          <li key={r.id}>
            <SupportCard request={r} showOrganiser={false} />
          </li>
        ))}
      </ul>
    </section>
  );
}
