import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ArticleView from "../../../../components/article-view";
import { articles, getArticleBySlug } from "../../../../data/articles";
import {
  availableLanguages,
  getArticleTranslation,
  type ArticleLanguage,
} from "../../../../data/article-translations";

type Props = { params: Promise<{ slug: string; lang: string }> };

// One page per translated guide, e.g. /articles/<guide>/si and /ta
export function generateStaticParams() {
  return articles.flatMap((article) =>
    availableLanguages(article.slug).map((lang) => ({ slug: article.slug, lang })),
  );
}

function isLanguage(value: string): value is ArticleLanguage {
  return value === "si" || value === "ta";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, lang } = await params;
  const translation = isLanguage(lang) ? getArticleTranslation(slug, lang) : null;
  if (!translation) return { title: "Guide not found" };
  return {
    title: translation.title,
    description: translation.summary,
    alternates: { canonical: `/articles/${slug}/${lang}`, languages: { en: `/articles/${slug}` } }, // Update 67e
  };
}

async function Content({ params }: Props) {
  const { slug, lang } = await params;
  const article = getArticleBySlug(slug);
  if (!article || !isLanguage(lang) || !getArticleTranslation(slug, lang)) {
    notFound();
  }
  return <ArticleView article={article} language={lang} />;
}

export default function TranslatedArticlePage(props: Props) {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-12 text-slate-900 sm:py-16">
      <div className="mx-auto max-w-3xl">
        <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
          <Content {...props} />
        </Suspense>
      </div>
    </main>
  );
}
