"use client";

import { useEffect, useState } from "react";
import { SITE_LANGS, inLang, isEnglishOnly, isOurSite, isProxyHost, langOf, toOriginal, type SiteLang } from "../lib/translate-url";

/*
 * Update 59b: language box (top right of every page) and "translated mode".
 * English / සිංහල / தமிழ். Sinhala and Tamil are Google's automatic translation of the
 * same page. The address is read at the moment of the tap, so it is always the page
 * you are on. Everything opens in the same tab, so the Back button works.
 */

function go(lang: SiteLang) {
  window.location.assign(inLang(window.location.href, lang));
}

function useLang() {
  const [lang, setLang] = useState<SiteLang | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setLang(langOf(window.location.href)), 0);
    return () => clearTimeout(t);
  }, []);
  return lang;
}

export function LanguageSwitch() {
  const lang = useLang();
  const current = SITE_LANGS.find((l) => l.code === (lang ?? "en"))!;
  return (
    <details className="relative" data-autoclose translate="no">
      <summary
        aria-label="Change language"
        title="Language"
        className="notranslate flex h-9 cursor-pointer list-none items-center gap-1 rounded-xl border border-slate-700 px-2 text-xs font-bold text-slate-100 hover:border-green-400 hover:text-green-300 sm:h-10 sm:px-2.5 sm:text-sm"
      >
        <span aria-hidden="true">🌐</span>
        <span className="hidden min-[430px]:inline">{current.short}</span>
        <span aria-hidden="true" className="hidden text-slate-400 sm:inline">▾</span>
      </summary>
      <div className="notranslate absolute right-0 top-12 z-50 w-56 rounded-2xl border border-slate-700 bg-[#142238] p-2 shadow-2xl">
        {SITE_LANGS.map((l) => {
          const on = l.code === current.code;
          return (
            <button
              key={l.code}
              type="button"
              lang={l.code}
              onClick={() => (on ? undefined : go(l.code))}
              aria-current={on ? "true" : undefined}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-bold ${on ? "bg-green-400/15 text-green-300" : "text-slate-100 hover:bg-white/5"}`}
            >
              <span>{l.name}</span>
              {on ? <span aria-hidden="true">✓</span> : l.code !== "en" ? <span className="text-[10px] font-semibold text-slate-500">Google</span> : null}
            </button>
          );
        })}
        <p className="px-3 pb-1 pt-2 text-[11px] leading-4 text-slate-400">
          සිංහල / தமிழ்: automatic Google translation, may contain mistakes. Log in, forms and games open in English.
        </p>
      </div>
    </details>
  );
}

/*
 * Mounted once in the layout. Only does something on Google's translated copy:
 * - links to our pages keep the chosen language and load the full page (so every page is fully translated)
 * - log in, account, forms and games open on the normal English site
 * - a thin note at the top with an "English" button
 */
export function TranslateMode() {
  const lang = useLang();
  const active = lang !== null && lang !== "en" && typeof window !== "undefined" && isProxyHost(window.location.hostname);

  useEffect(() => {
    if (!active || !lang) return;
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const raw = a.getAttribute("href") ?? "";
      if (!raw || raw.startsWith("#") || /^(mailto|tel|javascript):/i.test(raw)) return;
      let abs: string;
      try {
        abs = new URL(a.href, window.location.href).toString();
      } catch {
        return;
      }
      if (!isOurSite(abs, window.location.href)) return;
      const orig = new URL(toOriginal(abs));
      const here = new URL(toOriginal(window.location.href));
      if (orig.pathname === here.pathname && orig.search === here.search && orig.hash) return; // same-page jump
      e.preventDefault();
      e.stopPropagation();
      window.location.assign(isEnglishOnly(orig.pathname) ? orig.toString() : inLang(orig.toString(), lang!));
    }
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [active, lang]);

  if (!active) return null;
  return (
    <div className="bg-[#FF8A36] px-3 py-1.5 text-center text-xs font-semibold text-[#101B2D]">
      🌐 Automatic translation by Google. It may contain mistakes. Log in, forms and games open in English.{" "}
      <button type="button" translate="no" onClick={() => go("en")} className="notranslate ml-1 rounded-lg bg-[#101B2D] px-2 py-0.5 font-bold text-white">
        English
      </button>
    </div>
  );
}
