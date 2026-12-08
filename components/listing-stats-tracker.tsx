"use client";

import { useEffect } from "react";
import { createClient } from "../lib/supabase/client";

/*
 * Update 60: counts profile views and taps on WhatsApp, Call, Directions, website/social and Share
 * for the owner's statistics. Only numbers are stored (no name, no IP address).
 * A view is counted once per browser tab session per profile. Elements marked
 * data-stat="CALL" (etc.) are counted when tapped.
 */
const SESSION_KEY = "helasportx-viewed-v1";

export default function ListingStatsTracker({ listingId }: { listingId: string | null }) {
  useEffect(() => {
    if (!listingId) return;
    // Google's translated copy and bots: skip
    if (window.location.hostname.endsWith("translate.goog") || /bot|crawl|spider|preview/i.test(navigator.userAgent)) return;
    const supabase = createClient();
    const hit = (kind: string) => {
      supabase.rpc("listing_stat_hit", { p_listing_id: listingId, p_kind: kind }).then(() => undefined, () => undefined);
    };

    try {
      const seen = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "[]") as string[];
      if (!seen.includes(listingId)) {
        hit("VIEW");
        sessionStorage.setItem(SESSION_KEY, JSON.stringify([...seen, listingId].slice(-200)));
      }
    } catch {
      hit("VIEW");
    }

    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.("[data-stat]");
      const kind = el?.getAttribute("data-stat");
      if (kind) hit(kind);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [listingId]);
  return null;
}
