/*
 * Home page content: the sliding banner and the upcoming events list.
 * Edit this file to change them.
 *
 * Update 22:
 * - Every event is a real event, checked against the source written next to it.
 * - "until" is the last day of the event (YYYY-MM-DD). After that day the
 *   slide or event hides by itself, so old events never show. Still, remove
 *   old ones from this file now and then to keep it tidy.
 * - "art" picks the drawn picture. "photo" is an optional file name in
 *   public/images (without .jpg). If that file exists it is shown instead of
 *   the drawing. If not, the drawing stays. Nothing breaks.
 * - Only general photos (unsplash.com / pexels.com). Never a photo that
 *   pretends to be the real event, and no clear faces, logos or kits.
 */

import type { ArtKind } from "../components/sport-art";

export type HomeSlide = {
  tag: string;
  title: string;
  text: string;
  cta: string;
  /** Our own page ("/directory/...") or the organiser's page ("https://...") */
  href: string;
  /** "orange" | "green" | "yellow": colour of the tag */
  tone: "orange" | "green" | "yellow";
  art: ArtKind;
  photo?: string;
  /** Last day to show it, YYYY-MM-DD. Leave out for slides that never expire. */
  until?: string;
};

export const homeSlides: HomeSlide[] = [
  {
    // Source: worldsmarathons.com/marathon/run-for-sri-lanka-kandy-half-marathon
    tag: "Event · 6 Dec 2026 · Kandy",
    title: "Run for Sri Lanka: Kandy Half Marathon",
    text: "21.1 km, 10 km, 5 km and a 2 km family run. Registration closes 30 November.",
    cta: "Organiser page",
    href: "https://worldsmarathons.com/marathon/run-for-sri-lanka-kandy-half-marathon",
    tone: "orange",
    art: "run",
    photo: "home-run",
    until: "2026-12-06",
  },
  {
    // Source: icainternationalmarathon.com, Daily Mirror and LMD (13 Aug 2026)
    tag: "Event · 13 Dec 2026 · Colombo",
    title: "ICA International Marathon",
    text: "Half marathon, 10 km and 5 km at Galle Face Green, Colombo.",
    cta: "See event",
    href: "/directory/ica-international-marathon",
    tone: "green",
    art: "run",
    photo: "home-marathon",
    until: "2026-12-13",
  },
  {
    // Source: newswire.lk/frq5 (4 Nov 2026)
    tag: "Sailing · 12 to 19 Dec 2026",
    title: "Asian and Oceanian Optimist Championship",
    text: "About 130 young sailors from 20 countries racing at Port City Colombo.",
    cta: "Read the news",
    href: "https://www.newswire.lk/frq5",
    tone: "yellow",
    art: "sail",
    photo: "home-sailing",
    until: "2026-12-19",
  },
  {
    // Source: dailymirror.lk (16 Sep 2026), Asia U-19 rugby qualifier
    tag: "Rugby · 15 to 19 Dec 2026",
    title: "Asia U-19 Rugby comes back to Colombo",
    text: "Four nations at Longdon Place, the first time in Sri Lanka in 26 years. Final on 19 December.",
    cta: "Read the news",
    href: "https://www.dailymirror.lk/sports/Sri-Lanka-hosts-U-19-Asia-rugby-qualifier-after-26-year-wait/244-350425",
    tone: "orange",
    art: "rugby",
    photo: "home-rugby",
    until: "2026-12-19",
  },
  {
    // Source: icc-cricket.com, "Sri Lanka to host England for white-ball series in 2027"
    tag: "Cricket · Feb and Mar 2027",
    title: "England Women tour Sri Lanka",
    text: "Three T20Is in Kandy (1, 3, 5 Feb) and three ODIs in Dambulla (4, 6, 8 Mar).",
    cta: "See the schedule",
    href: "https://www.icc-cricket.com/news/sri-lanka-to-host-england-for-white-ball-series-in-2027",
    tone: "green",
    art: "cricket",
    photo: "home-cricket",
    until: "2027-03-08",
  },
  {
    tag: "For owners",
    title: "Your place, your photos",
    text: "Claim your listing free and add photos of your place and events.",
    cta: "Claim your place",
    href: "/providers",
    tone: "yellow",
    art: "photos",
    photo: "home-owners",
  },
];

export type HomeEvent = {
  day: string;
  month: string;
  name: string;
  place: string;
  href: string;
  art: ArtKind;
  /** Last day of the event, YYYY-MM-DD. It hides itself after this day. */
  until: string;
};

export const homeEvents: HomeEvent[] = [
  {
    day: "6",
    month: "DEC",
    name: "Run for Sri Lanka: Kandy Half Marathon",
    place: "Kandy",
    href: "https://worldsmarathons.com/marathon/run-for-sri-lanka-kandy-half-marathon",
    art: "run",
    until: "2026-12-06",
  },
  {
    day: "12",
    month: "DEC",
    name: "IODA Asian and Oceanian Optimist Championship (to 19 Dec)",
    place: "Port City Colombo",
    href: "https://www.newswire.lk/frq5",
    art: "sail",
    until: "2026-12-19",
  },
  {
    day: "13",
    month: "DEC",
    name: "ICA International Marathon",
    place: "Galle Face Green, Colombo",
    href: "/directory/ica-international-marathon",
    art: "run",
    until: "2026-12-13",
  },
  {
    // Source: island.lk/?p=246265 (venue not given in the source)
    day: "14",
    month: "DEC",
    name: "MCA D Division League Cricket final (under lights)",
    place: "Mercantile Cricket Association, Colombo",
    href: "https://island.lk/?p=246265",
    art: "cricket",
    until: "2026-12-14",
  },
  {
    day: "15",
    month: "DEC",
    name: "Asia U-19 Rugby Championship (final 19 Dec)",
    place: "Longdon Place, Colombo",
    href: "https://www.dailymirror.lk/sports/Sri-Lanka-hosts-U-19-Asia-rugby-qualifier-after-26-year-wait/244-350425",
    art: "rugby",
    until: "2026-12-19",
  },
  {
    day: "1",
    month: "FEB",
    name: "Sri Lanka Women v England Women, 3 T20Is (1, 3, 5 Feb 2027)",
    place: "Kandy",
    href: "https://www.icc-cricket.com/news/sri-lanka-to-host-england-for-white-ball-series-in-2027",
    art: "cricket",
    until: "2027-02-05",
  },
  {
    day: "4",
    month: "MAR",
    name: "Sri Lanka Women v England Women, 3 ODIs (4, 6, 8 Mar 2027)",
    place: "Dambulla",
    href: "https://www.icc-cricket.com/news/sri-lanka-to-host-england-for-white-ball-series-in-2027",
    art: "cricket",
    until: "2027-03-08",
  },
];

/** Sport buttons on the home page. */
export const homeSports = [
  { label: "Cricket", href: "/directory?sport=sports-activities-cricket", dot: "bg-green-400" },
  { label: "Football", href: "/directory?sport=sports-activities-football", dot: "bg-orange-500" },
  { label: "Swimming", href: "/directory?sport=sports-activities-swimming-and-aquatic-sports", dot: "bg-sky-400" },
  { label: "Gyms", href: "/categories/places-facilities/places-facilities-gyms", dot: "bg-yellow-400" },
  { label: "Rugby", href: "/directory?sport=sports-activities-rugby", dot: "bg-violet-400" },
  { label: "Volleyball", href: "/directory?sport=sports-activities-volleyball", dot: "bg-rose-400" },
  { label: "Tennis", href: "/directory?sport=sports-activities-tennis", dot: "bg-teal-400" },
  { label: "Martial arts", href: "/directory?sport=sports-activities-martial-arts-and-combat-sports", dot: "bg-pink-400" },
];

/** True while the item should still show (today is on or before "until"). */
export function stillOn(until: string | undefined, today: string) {
  return !until || until >= today;
}

/** Today's date in Sri Lanka as YYYY-MM-DD. */
export function sriLankaToday() {
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
