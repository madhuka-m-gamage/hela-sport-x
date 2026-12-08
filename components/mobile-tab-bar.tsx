"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isArenaPath } from "../lib/arena";

const tabs = [
  { href: "/", label: "Home", icon: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" },
  { href: "/search", label: "Search", icon: "M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm9 16l-4.3-4.3" },
  { href: "/games", label: "Play", icon: "M6 9h12a3 3 0 0 1 3 3v3a3 3 0 0 1-5.2 2L14 15h-4l-1.8 2A3 3 0 0 1 3 15v-3a3 3 0 0 1 3-3zM8 11v3M6.5 12.5h3M15 12h.01M17 14h.01", main: true },
  { href: "/categories", label: "Categories", icon: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  { href: "/account", label: "Account", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0" },
];

/* Bottom navigation on phones, like most apps. Hidden on larger screens.
 * Update 50: floating rounded bar with Play in the middle. */
export default function MobileTabBar() {
  const pathname = usePathname();
  // Update 49: listing pages show their own contact bar here instead.
  if (/^\/directory\/[^/]+/.test(pathname)) return null;
  // Update 53: the Arena has its own top bar.
  if (isArenaPath(pathname)) return null;

  return (
    <>
    {/* Update 53: space for the floating bar (was padding on the page body) */}
    <div aria-hidden="true" className="h-24 md:hidden" />
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-4 bottom-[calc(0.5rem+env(safe-area-inset-bottom))] z-50 rounded-2xl border border-white/10 bg-[#101B2D]/95 shadow-2xl shadow-black/40 backdrop-blur-xl md:hidden"
    >
      <ul className="grid grid-cols-5 items-end">
        {tabs.map((tab) => {
          const active = tab.href === "/" ? pathname === "/" : tab.href === "/games" ? pathname.startsWith("/games") || pathname.startsWith("/play") : pathname.startsWith(tab.href);
          const icon = (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={tab.icon} />
            </svg>
          );
          return (
            <li key={tab.href}>
              {tab.main ? (
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className="flex min-h-[52px] flex-col items-center justify-end gap-0.5 pb-1.5 text-[10px] font-bold text-[#FF8A36]"
                >
                  <span className="-mt-4 flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF8A36] text-[#101B2D] shadow-lg shadow-orange-500/40 ring-[3px] ring-[#F5F7FA]">
                    {icon}
                  </span>
                  {tab.label}
                </Link>
              ) : (
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
                    active ? "text-[#4ade80]" : "text-slate-400"
                  }`}
                >
                  {icon}
                  {tab.label}
                                  </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
    </>
  );
}
