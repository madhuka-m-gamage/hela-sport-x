import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import ProviderApplicationForm from "../../../../../components/provider-application-form";
import { getMyApplication } from "../../../../../lib/provider-applications";
import { getSignedInUser } from "../../../../../lib/supabase/auth-server";

export const metadata: Metadata = {
  title: "Edit profile",
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

async function EditForm({ params, searchParams }: Props) {
  const user = await getSignedInUser();
  if (!user) {
    redirect("/login");
  }
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const application = await getMyApplication(id);
  if (!application) {
    notFound();
  }
  if (application.status !== "DRAFT" && application.status !== "NEEDS_INFORMATION") {
    redirect(`/account/profile/${id}`);
  }
  return <ProviderApplicationForm application={application} error={error ?? null} />;
}

export default function EditProfilePage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <section className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-10">
        <Link href="/account" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
          ← My account
        </Link>
        <h1 className="mt-4 text-3xl font-black tracking-tight">Edit profile</h1>
        <div className="mt-8">
          <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
            <EditForm {...props} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
