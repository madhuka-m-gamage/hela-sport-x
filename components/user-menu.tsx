"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { signOut } from "../app/account/actions";
import { createClient, hasSupabaseBrowserEnv } from "../lib/supabase/client";

type Me = { name: string; email: string; avatar: string | null; admin: boolean };

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? name;
}

/* Shows who is logged in, with a small menu. Reads the login in the browser,
   so public pages stay fast and can still be prepared in advance. */
export default function UserMenu() {
  const [me, setMe] = useState<Me | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!hasSupabaseBrowserEnv()) {
      // No Supabase settings (for example a fresh test folder): show "Sign in".
      const timer = setTimeout(() => setChecked(true), 0);
      return () => clearTimeout(timer);
    }
    const supabase = createClient();
    let alive = true;

    async function load() {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!alive) return;
      if (!user) {
        setMe(null);
        setChecked(true);
        return;
      }
      const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
      const name =
        (typeof meta.custom_name === "string" && meta.custom_name) ||
        (typeof meta.full_name === "string" && meta.full_name) ||
        (typeof meta.name === "string" && meta.name) ||
        user.email ||
        "Me";
      const avatar =
        typeof meta.custom_avatar_url === "string"
          ? meta.custom_avatar_url
          : typeof meta.avatar_url === "string"
            ? meta.avatar_url
            : null;
      const { data: admin } = await supabase.rpc("is_platform_admin");
      if (!alive) return;
      setMe({ name, email: user.email ?? "", avatar, admin: admin === true });
      setChecked(true);
    }

    load();
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      load();
    });
    return () => {
      alive = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  if (!checked) {
    return <span className="inline-block h-10 w-24" aria-hidden="true" />;
  }

  if (!me) {
    return (
      <Link
        href="/login"
        className="whitespace-nowrap rounded-xl border border-slate-600 px-3 py-2 text-sm font-bold text-white transition hover:border-[#4ade80] hover:text-[#4ade80] sm:px-4 sm:py-2.5"
      >
        Log in<span className="hidden sm:inline"> / Join</span>
      </Link>
    );
  }

  return (
    <details className="relative" data-autoclose>
      <summary
        className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-slate-700 p-0.5 text-sm font-bold text-white hover:border-green-400 sm:py-1 sm:pl-1 sm:pr-3"
        aria-label={`Menu for ${me.name}`}
      >
        {me.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={me.avatar} alt="" className="h-8 w-8 rounded-full object-cover" referrerPolicy="no-referrer" />
        ) : (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-400 text-slate-950">
            {firstName(me.name).charAt(0).toUpperCase()}
          </span>
        )}
        <span className="hidden max-w-28 truncate sm:inline">{firstName(me.name)}</span>
      </summary>
      <div className="absolute right-0 top-12 z-50 grid w-[min(15rem,calc(100vw-1.5rem))] gap-1 rounded-2xl border border-slate-700 bg-slate-900 p-2 shadow-xl">
        <p className="px-3 pb-2 pt-1 text-xs text-slate-400">
          Logged in as
          <span className="block truncate font-semibold text-slate-200">{me.email}</span>
        </p>
        <Link href="/account" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-green-400">
          My account
        </Link>
        <Link href="/account#profiles" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-green-400">
          My profiles and photos
        </Link>
        <Link href="/account/following" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-green-400">
          Following and my districts
        </Link>
        <Link href="/account/security" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-800 hover:text-green-400">
          Picture, phone and security
        </Link>
        {me.admin && (
          <Link href="/admin" className="rounded-xl px-3 py-2.5 text-sm font-semibold text-orange-300 hover:bg-slate-800">
            Admin: review requests
          </Link>
        )}
        <form action={signOut}>
          <button type="submit" className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-slate-400 hover:bg-slate-800 hover:text-red-300">
            Log out
          </button>
        </form>
      </div>
    </details>
  );
}
