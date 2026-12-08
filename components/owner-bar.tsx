"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { startListingUpdate } from "../app/account/profile/actions";
import { createClient } from "../lib/supabase/client";

/* On a profile page: shows the owner their own tools. Visitors see nothing. */
export default function OwnerBar({ listingId }: { listingId: string | null }) {
  const [mine, setMine] = useState(false);

  useEffect(() => {
    if (!listingId) return;
    let alive = true;
    const supabase = createClient();
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) return;
      const { data } = await supabase.rpc("can_manage_listing", { p_listing_id: listingId });
      if (alive && data === true) setMine(true);
    })();
    return () => {
      alive = false;
    };
  }, [listingId]);

  if (!mine || !listingId) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-950 px-5 py-4 text-white">
      <p className="font-bold">
        <span className="text-green-400">This is your profile.</span>{" "}
        <span className="font-normal text-slate-300">Visitors see it as below.</span>
      </p>
      <div className="flex flex-wrap gap-2 text-sm font-bold">
        <form action={startListingUpdate}>
          <input type="hidden" name="listing_id" value={listingId} />
          <button type="submit" className="rounded-xl bg-green-400 px-4 py-2 text-slate-950 hover:bg-green-300">
            Edit profile
          </button>
        </form>
        <Link href={`/account/photos/${listingId}`} className="rounded-xl border border-slate-600 px-4 py-2 hover:border-green-400">
          Photos
        </Link>
        <Link href={`/account/stats/${listingId}`} className="rounded-xl border border-slate-600 px-4 py-2 hover:border-green-400">
          Statistics
        </Link>
        <Link href="/account" className="rounded-xl border border-slate-600 px-4 py-2 hover:border-green-400">
          My account
        </Link>
      </div>
    </div>
  );
}
