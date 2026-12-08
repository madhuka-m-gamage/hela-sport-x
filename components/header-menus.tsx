"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/*
 * Update 66b: the website menus.
 * - Computers: a menu opens when the mouse rests on it (or on click / Enter),
 *   one at a time, right under its button. It closes when the mouse leaves,
 *   when you pick a page, click outside, or press Esc. The current section
 *   is highlighted.
 * - Phones: a full-height menu with a Close button, search at the top and the
 *   sections as tap-to-open groups. It closes when you pick a page.
 * - Other small pop-up menus (account, language) close the same way.
 * The menu contents are built on the server (site-header.tsx) and passed in.
 */

export type MenuLink = { href: string; label: string; detail?: string };
export type MenuGroup = { title: string; links: MenuLink[] };
export type Menu = {
  id: string;
  label: string;
  href: string;
  description: string;
  groups: MenuGroup[];
  tone?: "green" | "orange";
  /** Paths that belong to this section (for highlighting). */
  match: string[];
};

function isActive(menu: Menu, pathname: string) {
  return menu.match.some((m) => pathname === m || pathname.startsWith(`${m}/`));
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg className={`ml-1 h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ---------------- computers ---------------- */

export function DesktopMenus({ menus }: { menus: Menu[] }) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState<string | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const items = useRef<Record<string, HTMLDivElement | null>>({});
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // after a page is picked, the menu stays closed until the mouse leaves it
  const resting = useRef<string | null>(null);

  const later = (fn: () => void, ms: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(fn, ms);
  };
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  // close after moving to another page
  useEffect(() => {
    const t = setTimeout(() => setOpen(null), 0);
    return () => clearTimeout(t);
  }, [pathname]);

  // close on Esc and on a click outside
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
    };
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(null);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  // Update 66b: the panel starts under its button and never runs off the screen
  useLayoutEffect(() => {
    if (!open) return;
    const item = items.current[open];
    const box = panel.current;
    if (!item || !box) return;
    const r = item.getBoundingClientRect();
    const w = box.offsetWidth;
    const x = Math.min(Math.max(r.left, 12), window.innerWidth - w - 12);
    setLeft(x - r.left);
  }, [open]);

  const pick = (id: string) => {
    resting.current = id;
    setOpen(null);
  };

  return (
    <div ref={wrap} className="flex items-center gap-1">
      {menus.map((menu) => {
        const on = open === menu.id;
        const active = isActive(menu, pathname);
        const tone =
          menu.tone === "green"
            ? "bg-green-400 text-[#101B2D] hover:bg-green-300"
            : menu.tone === "orange"
              ? "bg-[#FF8A36] text-[#101B2D] hover:bg-[#ff9d57]"
              : on || active
                ? "bg-white/10 text-white"
                : "text-slate-300 hover:bg-white/5 hover:text-white";
        const cols = menu.groups.length >= 3 ? "grid-cols-3 w-[min(720px,calc(100vw-1.5rem))]" : menu.groups.length === 2 ? "grid-cols-2 w-[min(560px,calc(100vw-1.5rem))]" : "grid-cols-1 w-72";
        return (
          <div
            key={menu.id}
            ref={(el) => {
              items.current[menu.id] = el;
            }}
            className="relative"
            // opens when the mouse rests on it, closes a moment after it leaves
            onMouseEnter={() => {
              if (resting.current === menu.id) return;
              later(() => setOpen(menu.id), open ? 0 : 120);
            }}
            onMouseLeave={() => {
              if (resting.current === menu.id) resting.current = null;
              later(() => setOpen((cur) => (cur === menu.id ? null : cur)), 250);
            }}
          >
            <button
              type="button"
              aria-expanded={on}
              aria-controls={`menu-${menu.id}`}
              onClick={() => {
                resting.current = null;
                if (timer.current) clearTimeout(timer.current);
                setOpen(on ? null : menu.id);
              }}
              className={`flex h-10 items-center whitespace-nowrap rounded-xl px-3 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-300 ${tone} ${active && !menu.tone ? "underline decoration-[#FF8A36] decoration-2 underline-offset-[6px]" : ""}`}
            >
              {menu.tone === "green" && <span aria-hidden="true" className="mr-1">🏆</span>}
              {menu.label}
              <Chevron open={on} />
            </button>
            {on && (
              // pt-2 is an invisible bridge, so moving the mouse down does not close it
              <div className="absolute top-full z-50 pt-2" style={{ left: left ?? 0, visibility: left === null ? "hidden" : "visible" }}>
                <div
                  ref={panel}
                  id={`menu-${menu.id}`}
                  className="max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-slate-700 bg-[#142238] p-4 shadow-2xl shadow-slate-950/60"
                >
                  <p className="mb-3 border-b border-slate-700 px-2 pb-2 text-xs text-slate-400">{menu.description}</p>
                  <div className={`grid gap-x-4 gap-y-3 ${cols}`}>
                    {menu.groups.map((group) => (
                      <div key={group.title}>
                        {group.title && <p className="px-2 pb-1 text-[11px] font-extrabold uppercase tracking-wide text-green-300/90">{group.title}</p>}
                        {group.links.map((link) => {
                          const here = pathname === link.href && !link.href.includes("?") && !link.href.includes("#");
                          return (
                            <Link
                              key={link.href + link.label}
                              href={link.href}
                              onClick={() => pick(menu.id)}
                              aria-current={here ? "page" : undefined}
                              className={`block rounded-xl px-2 py-2 transition hover:bg-white/5 focus-visible:bg-white/10 ${here ? "bg-white/5" : ""}`}
                            >
                              <span className={`block text-[13px] font-bold ${here ? "text-green-300" : "text-slate-100"}`}>{link.label}</span>
                              {link.detail && <span className="mt-0.5 block line-clamp-1 text-[11px] leading-4 text-slate-400">{link.detail}</span>}
                            </Link>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ---------------- phones and tablets ---------------- */

export function MobileDrawer({ menus }: { menus: Menu[] }) {
  const pathname = usePathname() ?? "/";
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setOpen(false);
      setSection(null);
    }, 0);
    return () => clearTimeout(t);
  }, [pathname]);

  // the page behind does not scroll while the menu is open; Esc closes it
  useEffect(() => {
    if (!open) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    setSection(null);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-700 px-2.5 text-sm font-bold text-white hover:border-green-400 sm:h-10 sm:px-3.5"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
        <span className="hidden min-[420px]:inline">Menu</span>
      </button>
      {/* The header has a blur effect, which would trap a fixed panel inside it,
          so the menu is drawn straight into the page body. */}
      {open && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/50" onClick={close} />
          <nav
            aria-label="Mobile navigation"
            className="absolute inset-y-0 right-0 flex w-[min(24rem,100%)] flex-col overflow-hidden bg-[#101B2D] pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <p className="font-display text-lg font-extrabold">Menu</p>
              <button type="button" onClick={close} className="flex h-10 items-center gap-1 rounded-xl border border-slate-600 px-3 text-sm font-bold" aria-label="Close menu">
                ✕ Close
              </button>
            </div>
            <form action="/search" method="get" role="search" className="px-4 pt-3" onSubmit={close}>
              <label className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-[#101B2D]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <span className="sr-only">Search HELASPORTX</span>
                <input name="q" placeholder="Coach, gym, club, district..." className="w-full min-w-0 bg-transparent text-base outline-none placeholder:text-slate-400" />
              </label>
            </form>
            <div className="flex-1 overflow-y-auto px-2 py-3">
              {menus.map((menu) => {
                const on = section === menu.id;
                const active = isActive(menu, pathname);
                return (
                  <div key={menu.id} className="border-b border-white/5">
                    <button
                      type="button"
                      aria-expanded={on}
                      onClick={() => setSection(on ? null : menu.id)}
                      className="flex min-h-14 w-full items-center justify-between rounded-xl px-3 py-2 text-left hover:bg-white/5"
                    >
                      <span>
                        <span className={`block text-base font-extrabold ${menu.tone === "green" ? "text-green-300" : menu.tone === "orange" ? "text-[#FF8A36]" : active ? "text-green-300" : "text-white"}`}>
                          {menu.label}
                        </span>
                        <span className="block text-xs text-slate-400">{menu.description}</span>
                      </span>
                      <span className={`ml-3 text-xl text-slate-400 transition-transform ${on ? "rotate-45" : ""}`} aria-hidden="true">
                        +
                      </span>
                    </button>
                    {on && (
                      <div className="px-3 pb-3">
                        {menu.groups.map((group) => (
                          <div key={group.title} className="mt-2">
                            {group.title && <p className="pb-1.5 text-[11px] font-extrabold uppercase tracking-wide text-green-300/80">{group.title}</p>}
                            <div className="grid grid-cols-2 gap-1.5">
                              {group.links.map((link) => (
                                <Link
                                  key={link.href + link.label}
                                  href={link.href}
                                  onClick={close}
                                  className="flex min-h-11 items-center rounded-xl bg-white/5 px-3 py-2 text-sm font-semibold leading-tight text-slate-100 hover:bg-white/10"
                                >
                                  {link.label}
                                </Link>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2 border-t border-white/10 p-3">
              <Link href="/account" onClick={close} className="flex min-h-11 items-center justify-center rounded-xl border border-slate-600 text-sm font-bold">
                👤 My account
              </Link>
              <Link href="/app" onClick={close} className="flex min-h-11 items-center justify-center rounded-xl border border-slate-600 text-sm font-bold text-green-300">
                Get the app
              </Link>
            </div>
          </nav>
        </div>,
        document.body,
      )}
    </>
  );
}

/* ---------------- small pop-up menus (account, language) ---------------- */

/**
 * Closes every <details data-autoclose> menu in the header when a link or
 * button inside it is used, when the user clicks outside it, presses Esc,
 * or moves to another page.
 */
export function DetailsAutoClose() {
  const pathname = usePathname();

  const closeAll = (except?: Element | null) => {
    document.querySelectorAll("details[data-autoclose][open]").forEach((d) => {
      if (d !== except) d.removeAttribute("open");
    });
  };

  useEffect(() => {
    const t = setTimeout(() => closeAll(), 0);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target as Element | null;
      const box = el?.closest?.("details[data-autoclose]") ?? null;
      if (box && el?.closest("a, button") && !el.closest("summary")) {
        // picked something inside: close after the click has done its job
        setTimeout(() => box.removeAttribute("open"), 0);
        return;
      }
      closeAll(box);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAll();
    };
    document.addEventListener("click", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return null;
}
