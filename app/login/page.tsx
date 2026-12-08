import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSignedInUser, needsSecondStep } from "../../lib/supabase/auth-server";
import { signInWithGoogle } from "./actions";

export const metadata: Metadata = {
  title: "Log in",
};

const errorMessages: Record<string, string> = {
  start: "We could not start Google sign-in. Please try again.",
  callback: "Google sign-in did not finish. Please try again.",
};

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

async function LoginBox({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const { error, next: rawNext } = await searchParams;
  const next =
    rawNext && /^\/(account|claim|report\/listing|admin|directory|support)(\/[a-z0-9\-\/]*)?$/.test(rawNext) ? rawNext : "/account";
  const user = await getSignedInUser();
  if (user) {
    if (await needsSecondStep()) {
      redirect(`/login/verify?next=${encodeURIComponent(next)}`);
    }
    redirect(next);
  }
  const message = error ? errorMessages[error] ?? errorMessages.start : null;

  return (
    <>
      {message && (
        <p className="mt-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {message}
        </p>
      )}
      <form action={signInWithGoogle} className="mt-6">
        <input type="hidden" name="next" value={next} />
        <button
          type="submit"
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-slate-800 shadow-sm transition hover:border-emerald-600 hover:bg-emerald-50"
        >
          <GoogleIcon />
          Continue with Google
        </button>
      </form>
    </>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-20">
      <section className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">
          For businesses and coaches
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight">Log in</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          Log in to create and manage your profile on HELASPORTX.
          You do not need an account to browse the directory.
        </p>

        <Suspense
          fallback={<p className="mt-6 text-sm text-slate-500">Loading…</p>}
        >
          <LoginBox searchParams={searchParams} />
        </Suspense>

        <p className="mt-6 text-xs leading-5 text-slate-500">
          By continuing you agree to our{" "}
          <Link className="font-semibold text-emerald-700 underline" href="/terms">
            terms of use
          </Link>{" "}
          and{" "}
          <Link className="font-semibold text-emerald-700 underline" href="/privacy">
            privacy policy
          </Link>
          . Google shares your name, email address and profile picture with
          us. We never see your Google password.
        </p>
      </section>
    </main>
  );
}
