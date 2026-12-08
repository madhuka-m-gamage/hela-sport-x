import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { sendContactMessage } from "./actions";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" }, // Update 67e: one address for Google
  title: "Contact us",
  description: "Send a message to HELASPORTX.",
};

type Query = { subject?: string; message?: string; error?: string; sent?: string };

const field =
  "mt-1.5 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100";

/* Update 62b: the form shows at once (no "Loading…"); the address text only fills
   the subject and message, or shows "sent" / an error, a moment later. */
async function ContactForm({ searchParams }: { searchParams: Promise<Query> }) {
  return <ContactFormBody query={await searchParams} />;
}

function ContactFormBody({ query }: { query: Query }) {

  if (query.sent) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950">
        <h2 className="font-display text-xl font-bold">Thank you. Your message was sent.</h2>
        <p className="mt-2 leading-7">
          We read every message and reply to the email address you gave,
          usually within a few days.
        </p>
        <Link href="/" className="mt-4 inline-flex font-bold text-emerald-800 underline underline-offset-4">
          Back to the home page
        </Link>
      </div>
    );
  }

  return (
    <form action={sendContactMessage} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      {query.error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">{query.error}</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-bold text-slate-800">
          Your name
          <input name="name" required minLength={2} maxLength={120} autoComplete="name" className={field} />
        </label>
        <label className="block text-sm font-bold text-slate-800">
          Your email (we reply here)
          <input name="email" type="email" required maxLength={200} autoComplete="email" className={field} />
        </label>
      </div>
      <label className="block text-sm font-bold text-slate-800">
        Subject
        <input name="subject" maxLength={200} defaultValue={query.subject ?? ""} className={field} />
      </label>
      <label className="block text-sm font-bold text-slate-800">
        Message
        <textarea
          name="message"
          required
          minLength={5}
          maxLength={4000}
          rows={8}
          defaultValue={query.message ?? ""}
          className={field}
        />
      </label>
      {/* Hidden from people: a trap for spam robots. */}
      <div aria-hidden="true" className="hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <p className="text-xs leading-5 text-slate-500">
        Please do not send ID cards or other private documents. Your message
        and email address are seen only by the HELASPORTX team and used only
        to answer you. See the <Link href="/privacy" className="underline">privacy policy</Link>.
      </p>
      <button
        type="submit"
        className="rounded-xl bg-emerald-800 px-6 py-3 font-bold text-white hover:bg-emerald-900"
      >
        Send message
      </button>
    </form>
  );
}

export default function ContactPage({ searchParams }: { searchParams: Promise<Query> }) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-10 text-slate-900 sm:py-14">
      <section className="mx-auto max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Contact us</h1>
        <p className="mt-2 leading-7 text-slate-600">
          Questions, a mistake in a listing, a removal request or an idea:
          write to us here.
        </p>
        <div className="mt-6">
          <Suspense fallback={<ContactFormBody query={{}} />}>
            <ContactForm searchParams={searchParams} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
