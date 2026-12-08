import Link from "next/link";
import type { Article, ArticleBlock } from "../data/articles";
import {
  availableLanguages,
  getArticleTranslation,
  languageNames,
  type ArticleLanguage,
} from "../data/article-translations";
import ShareButtons from "./share-buttons";
import { mailtoLink, siteInfo } from "../lib/site-info";

type Language = "en" | ArticleLanguage;

/** Words around the article, in each language. */
const ui: Record<
  Language,
  {
    minutes: (n: number) => string;
    by: string;
    published: string;
    reviewedBy: string;
    sources: string;
    allGuides: string;
    readIn: string;
    disclaimer: string;
    unreviewedTranslation: string;
    reportTranslation: string;
    share: string;
  }
> = {
  en: {
    minutes: (n) => `${n} min read`,
    by: "By",
    published: "Published",
    reviewedBy: "Reviewed by",
    sources: "Sources",
    allGuides: "← All guides",
    readIn: "Read in",
    disclaimer:
      "This guide is general information, not personal medical advice. If you have a health condition, an injury or symptoms that worry you, speak to a doctor. In an emergency in Sri Lanka, call 1990 for a free ambulance.",
    unreviewedTranslation: "",
    reportTranslation: "",
    share: "Share this guide",
  },
  si: {
    minutes: (n) => `කියවීමට මිනිත්තු ${n}`,
    by: "ලියූයේ",
    published: "ප්‍රකාශිත",
    reviewedBy: "පරීක්ෂා කළේ",
    sources: "මූලාශ්‍ර (ඉංග්‍රීසියෙන්)",
    allGuides: "← සියලු මාර්ගෝපදේශ",
    readIn: "කියවන්න",
    disclaimer:
      "මෙම මාර්ගෝපදේශය සාමාන්‍ය තොරතුරු පමණක් වන අතර පුද්ගලික වෛද්‍ය උපදෙස් නොවේ. ඔබට සෞඛ්‍ය තත්ත්වයක්, තුවාලයක් හෝ කනස්සල්ලට පත් කරන රෝග ලක්ෂණ ඇත්නම්, වෛද්‍යවරයෙකු සමඟ කතා කරන්න. ශ්‍රී ලංකාවේ හදිසි අවස්ථාවක, නොමිලේ ගිලන් රථයක් සඳහා 1990 අමතන්න.",
    unreviewedTranslation:
      "මෙම පරිවර්තනය තවමත් සිංහල භාෂාව මව් භාෂාව වන අයෙකු විසින් පරීක්ෂා කර නැත. ඉංග්‍රීසි මුල් පිටපත ප්‍රධාන අනුවාදයයි.",
    reportTranslation: "පරිවර්තන දෝෂයක් වාර්තා කරන්න",
    share: "මෙම මාර්ගෝපදේශය බෙදාගන්න",
  },
  ta: {
    minutes: (n) => `${n} நிமிட வாசிப்பு`,
    by: "எழுதியவர்",
    published: "வெளியிடப்பட்டது",
    reviewedBy: "சரிபார்த்தவர்",
    sources: "மூலங்கள் (ஆங்கிலத்தில்)",
    allGuides: "← அனைத்து வழிகாட்டிகளும்",
    readIn: "வாசிக்க",
    disclaimer:
      "இந்த வழிகாட்டி பொதுவான தகவல் மட்டுமே, தனிப்பட்ட மருத்துவ ஆலோசனை அல்ல. உங்களுக்கு உடல்நலப் பிரச்சினை, காயம் அல்லது கவலையளிக்கும் அறிகுறிகள் இருந்தால், மருத்துவரிடம் பேசுங்கள். இலங்கையில் அவசர நிலையில், இலவச அம்புலன்ஸுக்கு 1990 ஐ அழையுங்கள்.",
    unreviewedTranslation:
      "இந்த மொழிபெயர்ப்பு இன்னும் தமிழைத் தாய்மொழியாகக் கொண்ட ஒருவரால் சரிபார்க்கப்படவில்லை. ஆங்கில மூலமே முதன்மைப் பதிப்பாகும்.",
    reportTranslation: "மொழிபெயர்ப்புப் பிழையைத் தெரிவிக்கவும்",
    share: "இந்த வழிகாட்டியைப் பகிரவும்",
  },
};

function Block({ block }: { block: ArticleBlock }) {
  switch (block.type) {
    case "h2":
      return <h2 className="mt-9 text-xl font-extrabold tracking-tight text-slate-950">{block.text}</h2>;
    case "p":
      return <p className="mt-4 leading-8 text-slate-700">{block.text}</p>;
    case "list":
      return (
        <ul className="mt-4 list-disc space-y-2 pl-6 leading-8 text-slate-700">
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case "callout":
      return (
        <aside
          className={`mt-6 rounded-2xl border p-5 ${
            block.tone === "warning"
              ? "border-red-200 bg-red-50 text-red-950"
              : "border-emerald-200 bg-emerald-50 text-emerald-950"
          }`}
        >
          <p className="font-extrabold">{block.title}</p>
          <p className="mt-1 leading-8">{block.text}</p>
        </aside>
      );
  }
}

/** Language links: English | සිංහල | தமிழ் */
function LanguageSwitch({ article, current }: { article: Article; current: Language }) {
  const languages: Language[] = ["en", ...availableLanguages(article.slug)];
  if (languages.length < 2) return null;

  return (
    <nav aria-label="Language" className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-slate-500">{ui[current].readIn}:</span>
      {languages.map((language) =>
        language === current ? (
          <span
            key={language}
            lang={language}
            aria-current="page"
            className="rounded-full bg-emerald-800 px-3 py-1 font-bold text-white"
          >
            {languageNames[language]}
          </span>
        ) : (
          <Link
            key={language}
            lang={language}
            hrefLang={language}
            href={
              language === "en"
                ? `/articles/${article.slug}`
                : `/articles/${article.slug}/${language}`
            }
            className="rounded-full border border-slate-300 px-3 py-1 font-semibold text-slate-700 hover:border-emerald-600 hover:text-emerald-800"
          >
            {languageNames[language]}
          </Link>
        ),
      )}
    </nav>
  );
}

export default function ArticleView({
  article,
  language,
}: {
  article: Article;
  language: Language;
}) {
  const translation =
    language === "en" ? null : getArticleTranslation(article.slug, language);
  const words = ui[language];
  const title = translation?.title ?? article.title;
  const summary = translation?.summary ?? article.summary;
  const topic = translation?.topic ?? article.topic;
  const blocks = translation?.blocks ?? article.blocks;
  const relatedLabel = translation?.relatedLabel ?? article.related?.label;

  return (
    <>
      <Link href="/articles" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">
        {words.allGuides}
      </Link>
      <article
        lang={language}
        className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10"
      >
        <LanguageSwitch article={article} current={language} />

        <p className="mt-6 text-xs font-bold uppercase tracking-wider text-emerald-700">
          {topic} · {words.minutes(article.readMinutes)}
        </p>
        <h1 className="mt-2 text-3xl font-black leading-tight tracking-tight sm:text-4xl">
          {title}
        </h1>
        <p className="mt-3 text-lg leading-8 text-slate-600">{summary}</p>
        <p className="mt-4 text-xs text-slate-500">
          {words.by} {article.author} · {words.published} {article.publishedOn}
          {article.reviewedBy ? ` · ${words.reviewedBy} ${article.reviewedBy}` : ""}
        </p>

        {translation && !translation.reviewedBy && (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-7 text-amber-900">
            {words.unreviewedTranslation}{" "}
            <a
              className="font-semibold underline"
              href={mailtoLink(`Translation (${language}): ${article.title}`)}
            >
              {words.reportTranslation}
            </a>
          </p>
        )}

        <div className="mt-4 border-t border-slate-100">
          {blocks.map((block, index) => (
            <Block key={index} block={block} />
          ))}
        </div>

        {article.related && relatedLabel && (
          <Link
            href={article.related.href}
            className="mt-8 inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-900"
          >
            {relatedLabel} <span aria-hidden="true">→</span>
          </Link>
        )}

        <div className="mt-8">
          <ShareButtons
            url={`${siteInfo.url}/articles/${article.slug}${language === "en" ? "" : `/${language}`}`}
            text={`${title}:`}
            label={words.share}
          />
        </div>

        <section className="mt-10 border-t border-slate-100 pt-6">
          <h2 className="text-sm font-extrabold uppercase tracking-widest text-slate-500">
            {words.sources}
          </h2>
          <ol lang="en" className="mt-3 list-decimal space-y-2 pl-5 text-sm text-slate-600">
            {article.sources.map((source) => (
              <li key={source.url}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 underline decoration-emerald-200 underline-offset-4 hover:text-emerald-900"
                >
                  {source.label}
                </a>
              </li>
            ))}
          </ol>
          <p className="mt-6 rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-500">
            {words.disclaimer}
          </p>
        </section>
      </article>
    </>
  );
}
