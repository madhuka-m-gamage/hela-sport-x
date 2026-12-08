import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import ProviderApplicationForm from "../../../../components/provider-application-form";
import { getSignedInUser } from "../../../../lib/supabase/auth-server";

export const metadata: Metadata = {
  title: "Create a profile",
};

async function NewProfileForm({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getSignedInUser();
  if (!user) {
    redirect("/login?next=/account/profile/new");
  }
  const { error } = await searchParams;
  return <ProviderApplicationForm error={error ?? null} />;
}

export default function NewProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <section className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <Link href="/account" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
          ← My account
        </Link>
        <h1 className="mt-4 text-3xl font-black tracking-tight">Create a profile</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Fields marked <span className="text-red-600">*</span> are needed before
          you can send your profile for review. You can save a draft at any time.
        </p>
        <div className="mt-8">
          <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
            <NewProfileForm searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
