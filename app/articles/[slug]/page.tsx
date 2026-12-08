import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ArticleView from "../../../components/article-view";
import { articles, getArticleBySlug } from "../../../data/articles";
import { availableLanguages } from "../../../data/article-translations";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) return { title: "Guide not found" };
  return {
    title: article.title,
    description: article.summary,
    alternates: {
      canonical: `/articles/${slug}`, // Update 67e
      languages: Object.fromEntries(
        availableLanguages(slug).map((language) => [language, `/articles/${slug}/${language}`]),
      ),
    },
  };
}

async function Content({ params }: Props) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) {
    notFound();
  }
  return <ArticleView article={article} language="en" />;
}

export default function ArticlePage(props: Props) {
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
