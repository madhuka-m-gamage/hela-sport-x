import type { Metadata } from "next";
import Link from "next/link";

// Update 25b: shown after someone deletes their account.
export const metadata: Metadata = {
  title: "Account deleted",
  robots: { index: false, follow: false },
};

export default function GoodbyePage() {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-16 text-slate-900">
      <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="font-display text-3xl font-bold">Your account has been deleted</h1>
        <p className="mt-3 text-slate-600">
          Thank you for using HELASPORTX. You can still search the directory
          without an account, and you are welcome back any time.
        </p>
        <Link
          href="/"
          className="mt-6 inline-block rounded-xl bg-slate-950 px-5 py-3 font-bold text-green-400 hover:bg-slate-800"
        >
          Back to the home page
        </Link>
      </div>
    </main>
  );
}
