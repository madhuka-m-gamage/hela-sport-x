/*
 * Update 59b: helpers for reading pages in Sinhala / Tamil through Google Translate.
 * Google serves a translated copy of the site from its own address, for example
 *   https://www.helasportx.lk/directory
 *   -> https://www-helasportx-lk.translate.goog/directory?_x_tr_sl=en&_x_tr_tl=si&_x_tr_hl=si
 * ("-" becomes "--" and "." becomes "-" in the address). These helpers go both ways.
 */

export type SiteLang = "en" | "si" | "ta";

export const SITE_LANGS: { code: SiteLang; name: string; short: string }[] = [
  { code: "en", name: "English", short: "EN" },
  { code: "si", name: "සිංහල", short: "සිං" },
  { code: "ta", name: "தமிழ்", short: "த" },
];

const PROXY_SUFFIX = ".translate.goog";

/* Pages that need log in, forms or games: always open these in English. */
const ENGLISH_ONLY = ["/login", "/auth", "/account", "/admin", "/claim", "/play", "/games", "/my-check", "/report", "/contact", "/poster"];

export function isProxyHost(host: string) {
  return host.toLowerCase().endsWith(PROXY_SUFFIX);
}

export function encodeHost(host: string) {
  return host.replace(/-/g, "--").replace(/\./g, "-");
}

export function decodeHost(code: string) {
  return code.replace(/--/g, "\u0000").replace(/-/g, ".").replace(/\u0000/g, "-");
}

/* Language of an address: "en" unless it is a Google Translate copy. */
export function langOf(href: string): SiteLang {
  try {
    const u = new URL(href);
    if (!isProxyHost(u.hostname)) return "en";
    const tl = u.searchParams.get("_x_tr_tl");
    return tl === "si" || tl === "ta" ? tl : "en";
  } catch {
    return "en";
  }
}

/* Turn any address (ours or Google's copy) back into our own English address. */
export function toOriginal(href: string): string {
  const u = new URL(href);
  if (isProxyHost(u.hostname)) {
    u.hostname = decodeHost(u.hostname.slice(0, -PROXY_SUFFIX.length));
    u.protocol = "https:";
    u.port = "";
  }
  for (const key of [...u.searchParams.keys()]) {
    if (key.startsWith("_x_tr_")) u.searchParams.delete(key);
  }
  return u.toString();
}

/* Address of a page in the chosen language. English gives our own address. */
export function inLang(href: string, lang: SiteLang): string {
  const orig = new URL(toOriginal(href));
  if (lang === "en" || isEnglishOnly(orig.pathname)) return orig.toString();
  const u = new URL(orig.toString());
  u.hostname = encodeHost(orig.hostname) + PROXY_SUFFIX;
  u.protocol = "https:";
  u.port = "";
  u.searchParams.set("_x_tr_sl", "en");
  u.searchParams.set("_x_tr_tl", lang);
  u.searchParams.set("_x_tr_hl", lang);
  u.searchParams.set("_x_tr_pto", "wapp");
  return u.toString();
}

export function isEnglishOnly(pathname: string) {
  return ENGLISH_ONLY.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

/* Is this address part of our site (our own address or Google's copy of it)? */
export function isOurSite(href: string, currentHref: string): boolean {
  try {
    const target = new URL(toOriginal(href)).hostname;
    const here = new URL(toOriginal(currentHref)).hostname;
    return target === here;
  } catch {
    return false;
  }
}
