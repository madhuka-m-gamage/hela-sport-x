import Link from "next/link";
import type { ReactNode } from "react";
import { siteInfo } from "../lib/site-info";

export function LegalPage({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <article className="mx-auto max-w-3xl">
        <Link
          className="text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          href="/"
        >
          ← Home
        </Link>
        <header className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">
            {eyebrow}
          </p>
          <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">
            {title}
          </h1>
          <div className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">
            {intro}
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Last updated: {siteInfo.legalPagesUpdated}
          </p>
        </header>
        <div className="mt-6 space-y-4">{children}</div>
        <nav
          aria-label="Site information pages"
          className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold"
        >
          <Link className="text-emerald-800 hover:text-emerald-950" href="/about-listings">
            About the listings
          </Link>
          <Link className="text-emerald-800 hover:text-emerald-950" href="/privacy">
            Privacy policy
          </Link>
          <Link className="text-emerald-800 hover:text-emerald-950" href="/terms">
            Terms of use
          </Link>
          <Link className="text-emerald-800 hover:text-emerald-950" href="/report">
            Report a mistake
          </Link>
        </nav>
      </article>
    </main>
  );
}

export function LegalSection({
  title,
  children,
  id,
}: {
  title: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-7 text-slate-700 [&_li]:ml-5 [&_li]:list-disc [&_a]:font-semibold [&_a]:text-emerald-700 [&_a]:underline [&_a]:underline-offset-4">
        {children}
      </div>
    </section>
  );
}
