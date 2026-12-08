import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import SupportCard from "../../components/support-card";
import { locationOptions } from "../../data/directory-options";
import { getSupportRequests, needKindLabels } from "../../lib/support";

export const metadata: Metadata = {
  title: "Support young athletes in Sri Lanka",
  description:
    "Sports clubs, academies and school teams in Sri Lanka asking for equipment, travel, kit and competition fees for their athletes. You contact the organisation directly.",
  alternates: { canonical: "/support" },
};

type Query = { district?: string; need?: string; q?: string };
const districts: string[] = locationOptions.flatMap((l) => [...l.districts]).sort();

async function RequestList({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const district = districts.includes(query.district ?? "") ? query.district : undefined;
  const need = query.need && needKindLabels[query.need] ? query.need : undefined;
  const q = (query.q ?? "").slice(0, 60);
  const requests = await getSupportRequests({ district, need, q });
  const field = "mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm";

  return (
    <>
      <form className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-4" role="search">
        <label className="text-sm font-bold text-slate-700 sm:col-span-2">
          Search
          <input name="q" defaultValue={q} placeholder="Swimming, cricket, Galle…" className={field} />
        </label>
        <label className="text-sm font-bold text-slate-700">
          District
          <select name="district" defaultValue={district ?? ""} className={field}>
            <option value="">All districts</option>
            {districts.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className="text-sm font-bold text-slate-700">
          What is needed
          <select name="need" defaultValue={need ?? ""} className={field}>
            <option value="">Everything</option>
            {Object.entries(needKindLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <div className="flex gap-3 sm:col-span-4">
          <button className="rounded-xl bg-emerald-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-900">Show requests</button>
          <Link href="/support" className="rounded-xl px-4 py-2.5 text-sm font-bold text-emerald-700">Clear</Link>
        </div>
      </form>

      {requests.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm leading-6 text-slate-600">
          <p className="font-bold text-slate-800">No requests yet.</p>
          <p className="mt-1">
            Clubs, academies and school teams on HELASPORTX can add requests from
            &quot;My account&quot;. Each one is checked by our team before it appears here.
          </p>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {requests.map((r) => (
            <li key={r.id}>
              <SupportCard request={r} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function SupportPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-4xl">
        <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Support athletes</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-4xl">Help young athletes in Sri Lanka</h1>
        <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
          Clubs, academies and school teams ask here for shoes, kit, travel to
          a competition or entry fees for their athletes. You contact the
          organisation directly and support goes to the organisation, not to a
          child or a private person.
        </p>

        <div className="mt-6 grid gap-3 text-sm leading-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-emerald-200 bg-white p-4">
            <p className="font-bold text-emerald-950">Organisations only</p>
            <p className="mt-1 text-slate-600">Only clubs and organisations with a confirmed phone number or a verified profile can ask. Our team checks every request.</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-white p-4">
            <p className="font-bold text-emerald-950">Children stay private</p>
            <p className="mt-1 text-slate-600">No names, photos, schools or addresses of children. Parents or guardians agreed to each request.</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-white p-4">
            <p className="font-bold text-emerald-950">HELASPORTX takes no money</p>
            <p className="mt-1 text-slate-600">We never collect or pass on money. Pay only to the organisation&apos;s official account and ask for a receipt.</p>
          </div>
        </div>

        <Suspense fallback={<div className="mt-6 h-64 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading" />}>
          <RequestList searchParams={searchParams} />
        </Suspense>

        <p className="mt-8 text-sm text-slate-600">
          Are you a club or academy? Add a request from{" "}
          <Link href="/account" className="font-bold text-emerald-700 underline">My account</Link>. Adult athletes (18+)
          can show &quot;Open to sponsors&quot; on their own athlete profile instead.
        </p>
      </div>
    </main>
  );
}
