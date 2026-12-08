import type { Metadata } from "next";
import Link from "next/link";
import { articles } from "../../data/articles";
import { availableLanguages, languageNames } from "../../data/article-translations";

export const metadata: Metadata = {
  alternates: { canonical: "/articles" }, // Update 67e: one address for Google
  title: "Guides",
  description:
    "Evidence-based guides on training, recovery, safety and choosing a coach, written for Sri Lanka.",
};

export default function ArticlesPage() {
  return (
    <main className="flex-1 bg-[#F5F7FA] text-slate-950">
      <section className="relative overflow-hidden bg-[#101B2D] text-white"><div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_18%,rgba(255,138,54,0.24),transparent_32%),radial-gradient(circle_at_12%_100%,rgba(52,211,153,0.15),transparent_35%)]"/><div className="relative mx-auto max-w-7xl px-5 py-5 sm:px-8 sm:py-16"><p className="hidden text-xs font-extrabold uppercase tracking-[0.18em] text-[#FF8A36] sm:block">The HELASPORTX journal</p><h1 className="max-w-3xl font-display text-2xl font-black tracking-tight sm:mt-3 sm:text-5xl">Knowledge for a <span className="text-[#FF8A36]">stronger sporting community.</span></h1><p className="mt-4 hidden max-w-2xl text-base leading-7 text-slate-300 sm:block">Practical guides on training, recovery, coaching, nutrition and sports science. Clear explanations, transparent references and ideas you can put into practice.</p><div className="mt-7 flex flex-wrap gap-3"><span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200">Research-informed</span><span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200">Sources listed</span><span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200">Practical learning</span></div></div></section>
      <section className="mx-auto max-w-7xl px-4 py-5 sm:px-8 sm:py-16">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-8 sm:gap-4"><div><p className="hidden text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800 sm:block">Read and learn</p><h2 className="font-display text-xl font-black tracking-tight sm:mt-2 sm:text-3xl">Latest guides and articles</h2><p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600 sm:mt-2">Short, practical guides based on research and expert consensus. General information only, not personal medical advice.</p></div><Link href="/tools" className="inline-flex rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:border-emerald-400">Explore performance tools →</Link></div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <li key={article.slug}>
              <Link
                href={`/articles/${article.slug}`}
                className="group flex h-full flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl hover:shadow-slate-900/5"
              >
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  {article.topic} · {article.readMinutes} min read
                </span>
                <h2 className="mt-2 text-lg font-extrabold leading-snug group-hover:text-emerald-900">
                  {article.title}
                </h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">{article.summary}</p>
                {availableLanguages(article.slug).length > 0 && (
                  <p className="mt-3 text-xs font-semibold text-slate-500">
                    Also in{" "}
                    {availableLanguages(article.slug).map((language, index) => (
                      <span key={language} lang={language}>
                        {index > 0 ? " · " : ""}
                        {languageNames[language]}
                      </span>
                    ))}
                  </p>
                )}
                <span className="mt-auto inline-flex items-center gap-2 pt-4 text-sm font-bold text-emerald-800">
                  Read the guide <span aria-hidden="true">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
