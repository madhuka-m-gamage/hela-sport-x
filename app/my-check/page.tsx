import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import WellnessCheck from "../../components/wellness-check";
import { createAuthServerClient, getSignedInUser } from "../../lib/supabase/auth-server";
import type { SavedCheck, WellnessInput, MetricKey } from "../../lib/wellness";

/* Update 39: "My fitness check" - a one-page personal report with tracking. */

export const metadata: Metadata = {
  title: "My fitness check: free personal report",
  description:
    "Enter your own numbers (body, activity, sleep, simple fitness tests) and get a one-page report with plain explanations, who could help, and progress tracking.",
  alternates: { canonical: "/my-check" },
};

type Query = { saved?: string; deleted?: string; error?: string };

const notices: Record<string, string> = {
  saved: "Saved to your account. Retest in 6 to 8 weeks to see your progress.",
  deleted: "Deleted.",
  all: "All your saved checks were deleted.",
  consent: "Please tick both boxes (18 or older, and consent) before saving.",
  age: "Saving is for adults (18 or older) only.",
  empty: "Nothing to save yet. Add some numbers first.",
  limit: "You can keep up to 60 saved checks. Delete older ones first.",
  save: "Sorry, saving did not work. Please try again.",
  data: "Sorry, something went wrong. Please try again.",
};

async function CheckBody({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const user = await getSignedInUser();
  let accountChecks: SavedCheck[] = [];
  if (user) {
    const supabase = await createAuthServerClient();
    const { data } = await supabase
      .from("wellness_checks")
      .select("id, checked_on, results")
      .order("checked_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(60);
    accountChecks = ((data ?? []) as { id: string; checked_on: string; results: { input?: WellnessInput; values?: Partial<Record<MetricKey, number>> } }[]).map((row) => ({
      id: row.id,
      date: row.checked_on,
      input: row.results?.input ?? {},
      values: row.results?.values ?? {},
    }));
  }
  const notice = query.saved
    ? notices.saved
    : query.deleted === "all"
      ? notices.all
      : query.deleted
        ? notices.deleted
        : query.error
          ? notices[query.error] ?? notices.data
          : undefined;
  return <WellnessCheck signedIn={Boolean(user)} accountChecks={accountChecks} notice={notice} />;
}

const steps = [
  { n: "1", title: "Check", text: "Enter what you know: body, activity, sleep and, if you like, simple fitness tests." },
  { n: "2", title: "Report", text: "See each result with a colour, plain words and who could help." },
  { n: "3", title: "Improve", text: "Find a coach, physio, dietitian or doctor near you, then retest in 6 to 8 weeks." },
];

export default function MyCheckPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <main className="flex-1 bg-[#F5F7FA] text-slate-900">
      <section className="print-hidden relative isolate overflow-hidden bg-[#101B2D] text-white">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_85%_15%,rgba(74,222,128,0.18),transparent_36%),radial-gradient(circle_at_10%_100%,rgba(255,138,54,0.16),transparent_40%)]" />
        <div className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-slate-400">
            <Link href="/" className="hover:text-white">Home</Link>
            <span aria-hidden="true">›</span>
            <Link href="/tools" className="hover:text-white">Tools</Link>
            <span aria-hidden="true">›</span>
            <span className="text-white">My fitness check</span>
          </nav>
          <p className="mt-6 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-slate-300">
            <span className="h-px w-10 bg-[#FF8A36]" aria-hidden="true" /> Free · about 5 minutes
          </p>
          <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
            My fitness <span className="text-[#4ade80]">check</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
            Your own one-page health and fitness report, with plain explanations, who could help, and progress tracking over time.
          </p>
          <ol className="mt-8 grid gap-3 sm:grid-cols-3">
            {steps.map((s) => (
              <li key={s.n} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FF8A36] font-display font-extrabold text-[#101B2D]">{s.n}</span>
                <p className="mt-3 font-display font-bold">{s.title}</p>
                <p className="mt-1 text-sm leading-6 text-slate-300">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-8 sm:py-12">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-3xl bg-slate-200/60" aria-label="Loading" />}>
          <CheckBody searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
