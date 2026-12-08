"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/*
 * Update 43b: keeps the ranking up to date without pressing reload.
 * Every few seconds it asks the server for the latest ranking, but only
 * while the page is open on screen (not in a hidden tab), to save data.
 * The game itself keeps going; only the ranking numbers change.
 */
export default function LiveRefresh({ seconds = 10 }: { seconds?: number }) {
  const router = useRouter();
  const [stamp, setStamp] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => {
      if (document.visibilityState !== "visible") return;
      router.refresh();
      setStamp(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    };
    const id = window.setInterval(tick, seconds * 1000);
    const onShow = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onShow);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [router, seconds]);

  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
      <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
      </span>
      Live · updates every {seconds} s{stamp ? ` · last ${stamp}` : ""}
    </span>
  );
}
