import Link from "next/link";
import { Suspense } from "react";
import UserMenu from "./user-menu";
import { LanguageSwitch } from "./language-switch";
import { LogoMark, Wordmark } from "./brand-logo";
import { DesktopMenus, DetailsAutoClose, MobileDrawer, type Menu, type MenuGroup } from "./header-menus";
import { categories } from "../data/taxonomy";
import { ARENA_GAMES, CATEGORIES } from "../lib/arena";

/*
 * Update 66b: one clear menu, every page in one place only.
 *   Explore · Events & Jobs · Learn · Arena (green) · For providers (orange)
 *   and the account button. Menus open on click and close when a page is picked.
 * The Arena pages keep their own top bar (arena-shell.tsx); this header is
 * hidden there.
 * All old pages still exist; the long lists (every event type, every
 * calculator, every district) are inside the "All…" pages.
 */

const exploreMenu: Menu = {
  id: "explore",
  label: "Explore",
  href: "/directory",
  description: "Coaches, places, clubs and services across Sri Lanka",
  match: ["/directory", "/categories", "/districts", "/search"],
  groups: [
    {
      title: "Find",
      links: [
        { href: "/directory", label: "Sports directory", detail: "Search every listing" },
        { href: "/directory?view=map", label: "Map", detail: "Listings near you on the map" },
        { href: "/districts", label: "Browse by district", detail: "All 25 districts" },
      ],
    },
    {
      title: "Categories",
      links: categories.map((c) => ({ href: `/categories/${c.slug}`, label: c.name, detail: c.shortDescription })),
    },
  ],
};

const eventsMenu: Menu = {
  id: "events",
  label: "Events & Jobs",
  href: "/events",
  description: "What's happening in sport, and your next step",
  match: ["/events", "/jobs"],
  groups: [
    {
      title: "Events",
      links: [
        { href: "/events", label: "All events", detail: "Everything coming up" },
        { href: "/events?type=COMPETITION", label: "Competitions" },
        { href: "/events?type=RACE", label: "Races and runs" },
        { href: "/events?type=COURSE", label: "Courses" },
      ],
    },
    {
      title: "Jobs and opportunities",
      links: [
        { href: "/jobs", label: "All jobs and opportunities", detail: "Jobs, internships and more" },
        { href: "/jobs?type=SCHOLARSHIP", label: "Scholarships" },
        { href: "/jobs?type=TRIALS", label: "Trials and selection" },
        { href: "/jobs?type=VOLUNTEER", label: "Volunteering" },
      ],
    },
  ],
};

const learnMenu: Menu = {
  id: "learn",
  label: "Learn",
  href: "/articles",
  description: "Guides, your fitness check and free tools",
  match: ["/articles", "/tools", "/my-check", "/faq"],
  groups: [
    {
      title: "",
      links: [
        { href: "/articles", label: "Guides", detail: "Learn, train and make informed decisions" },
        { href: "/my-check", label: "My fitness check", detail: "Your one-page report with tracking" },
        { href: "/tools", label: "Fitness tools", detail: "10 free calculators, worked out on your device" },
        { href: "/faq", label: "FAQ and help", detail: "Answers to common questions" },
      ],
    },
  ],
};

const games = ARENA_GAMES.filter((g) => g.href && !g.hidden);
const arenaGroups: MenuGroup[] = CATEGORIES.map((c) => ({
  title: `${c.icon} ${c.name}`,
  links: games.filter((g) => g.category === c.id).map((g) => ({ href: g.href as string, label: g.name })),
})).filter((g) => g.links.length > 0);
const arenaMenu: Menu = {
  id: "arena",
  label: "Arena",
  href: "/games",
  description: `${games.length} free sports games. Play alone, climb the rankings or invite friends`,
  tone: "green",
  match: ["/games", "/play"],
  groups: [
    ...arenaGroups,
    {
      title: "🏆 More",
      links: [
        { href: "/games", label: "All games" },
        { href: "/play/career", label: "Javelin career" },
        { href: "/play#ranking", label: "Rankings" },
        { href: "/play/rooms", label: "Play with friends" },
      ],
    },
  ],
};

const providersMenu: Menu = {
  id: "providers",
  label: "For providers",
  href: "/providers",
  description: "Clubs, gyms, coaches and organisations",
  tone: "orange",
  match: ["/providers", "/about-listings", "/claim"],
  groups: [
    {
      title: "",
      links: [
        { href: "/providers", label: "Join HELASPORTX", detail: "A free public profile" },
        { href: "/login?next=/account/profile/new", label: "Add a listing", detail: "Submit a profile for review" },
        { href: "/providers#claiming", label: "Claim a listing", detail: "How to claim your existing listing" },
        { href: "/about-listings", label: "How listings work", detail: "Sources, claims and verification" },
      ],
    },
  ],
};

const menus: Menu[] = [exploreMenu, eventsMenu, learnMenu, arenaMenu, providersMenu];

/** Shown for a moment while the page loads: the same menu names, as plain links. */
function StaticMenus() {
  return (
    <div className="flex items-center gap-1">
      {menus.map((menu) => (
        <Link
          key={menu.id}
          href={menu.href}
          className={`flex h-10 items-center whitespace-nowrap rounded-xl px-3 text-sm font-bold ${menu.tone === "green" ? "bg-green-400 text-[#101B2D]" : menu.tone === "orange" ? "bg-[#FF8A36] text-[#101B2D]" : "text-slate-300"}`}
        >
          {menu.tone === "green" && <span aria-hidden="true" className="mr-1">🏆</span>}
          {menu.label}
        </Link>
      ))}
    </div>
  );
}

function MenuButtonPlaceholder() {
  return (
    <span className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-700 px-2.5 text-sm font-bold text-white sm:h-10 sm:px-3.5" aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      <span className="hidden min-[420px]:inline">Menu</span>
    </span>
  );
}

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#101B2D]/95 pt-[env(safe-area-inset-top)] text-white shadow-xl shadow-slate-950/10 backdrop-blur-xl">
      {/* Update 66b fix: these read the page address, so they wait inside Suspense
          (the header is also drawn while a page is still loading) */}
      <Suspense fallback={null}>
        <DetailsAutoClose />
      </Suspense>
      <div className="mx-auto flex max-w-[1500px] items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-3.5 lg:px-8">
        <Link href="/" translate="no" className="notranslate flex shrink-0 items-center gap-2 sm:gap-2.5" aria-label="HELASPORTX home">
          <LogoMark size={34} />
          <span className="flex flex-col leading-none">
            <Wordmark className="text-[16px] min-[380px]:text-[18px] sm:text-[19px]" />
            <span className="mt-1 hidden text-[9px] font-semibold uppercase tracking-[0.26em] text-slate-400 min-[420px]:block">Sri Lanka</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden min-w-0 flex-1 items-center justify-center lg:flex">
          <Suspense fallback={<StaticMenus />}>
            <DesktopMenus menus={menus} />
          </Suspense>
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <LanguageSwitch />
          <Link href="/search" aria-label="Search the site" className="hidden h-9 w-9 items-center min-[400px]:flex justify-center rounded-xl border border-slate-700 text-slate-200 transition hover:border-green-400 hover:text-green-300 sm:h-10 sm:w-10">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          </Link>
          <UserMenu />
          <div className="lg:hidden">
            <Suspense fallback={<MenuButtonPlaceholder />}>
              <MobileDrawer menus={menus} />
            </Suspense>
          </div>
        </div>
      </div>
    </header>
  );
}
