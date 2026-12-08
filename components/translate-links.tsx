"use client";

import { useEffect, useState } from "react";
import { SITE_LANGS, inLang, langOf, type SiteLang } from "../lib/translate-url";

/*
 * Update 59 / 59b: footer buttons to read the page in Sinhala, Tamil or English.
 * 59b: the address is read at the moment of the tap (always the page you are on),
 * same tab (Back works), and shown on translated pages too with an English button.
 */

const LABEL: Record<SiteLang, string> = {
  en: "Read in English",
  si: "සිංහලෙන් කියවන්න",
  ta: "தமிழில் படிக்க",
};

export default function TranslateLinks() {
  const [lang, setLang] = useState<SiteLang | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setLang(langOf(window.location.href)), 0);
    return () => clearTimeout(t);
  }, []);
  if (lang === null) return null;

  return (
    <div className="notranslate mt-6 rounded-2xl border border-white/10 bg-white/5 px-4 py-3" translate="no">
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <span aria-hidden="true">🌐</span>
        {SITE_LANGS.filter((l) => l.code !== lang).map((l) => (
          <button
            key={l.code}
            type="button"
            lang={l.code}
            onClick={() => window.location.assign(inLang(window.location.href, l.code))}
            className="rounded-xl bg-white/10 px-3 py-1.5 font-bold text-white hover:bg-white/20"
          >
            {LABEL[l.code]}
          </button>
        ))}
      </p>
      <p className="mt-2 text-xs leading-5 text-slate-500">
        Sinhala and Tamil: automatic translation by Google, it may contain mistakes. Log in, forms and games open in English.
      </p>
    </div>
  );
}
