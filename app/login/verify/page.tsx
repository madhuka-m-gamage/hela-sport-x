import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import TwoStepCode from "../../../components/two-step-code";
import { signOut } from "../../account/actions";
import { getSignedInUser, needsSecondStep } from "../../../lib/supabase/auth-server";

export const metadata: Metadata = {
  title: "Enter your code",
  robots: { index: false, follow: false },
};

async function VerifyBox({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next: rawNext } = await searchParams;
  const next =
    rawNext && /^\/(account|claim|report\/listing|admin|directory|support)(\/[a-z0-9\-\/]*)?$/.test(rawNext) ? rawNext : "/account";
  const user = await getSignedInUser();
  if (!user) redirect("/login");
  if (!(await needsSecondStep())) redirect(next);
  return (
    <>
      <TwoStepCode next={next} />
      <form action={signOut} className="mt-6">
        <button type="submit" className="text-sm font-semibold text-slate-500 underline">
          Log out instead
        </button>
      </form>
    </>
  );
}

export default function VerifyPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <section className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">Two-step login</p>
        <h1 className="mt-2 font-display text-2xl font-bold">Enter your code</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Open your authenticator app (for example Google Authenticator or
          Microsoft Authenticator) and type the code shown for HELASPORTX.
        </p>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}>
          <VerifyBox searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}
