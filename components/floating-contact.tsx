"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/* Update 25: small "Need help?" button at the bottom right of every page.
 * Opens the contact form. Hidden on the contact page itself and on admin.
 * Update 44f: also hidden on the game pages (/play), where it covered the controls. */
export default function FloatingContact() {
  const pathname = usePathname();
  if (pathname.startsWith("/contact") || pathname.startsWith("/admin") || pathname.startsWith("/play") || pathname.startsWith("/games")) return null;
  // Update 49: on listing pages phones show the contact bar instead, so hide it there on phones only.
  const listing = /^\/directory\/[^/]+/.test(pathname);

  return (
    <Link
      href="/contact"
      aria-label="Contact HELASPORTX"
      className={`fixed bottom-24 right-3 z-40 ${listing ? "hidden md:flex" : "flex"} h-11 w-11 items-center justify-center gap-2 rounded-full bg-green-500/90 font-bold text-slate-950 shadow-lg shadow-black/30 backdrop-blur transition hover:bg-green-400 sm:h-14 sm:w-auto sm:px-4 md:bottom-6 md:right-6`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z" />
      </svg>
      <span className="hidden sm:inline">Need help?</span>
    </Link>
  );
}
