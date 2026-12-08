"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/*
 * Update 23: "Install the app" box.
 * - Android / Chrome / Edge: a real "Install app" button.
 * - iPhone / iPad (Safari): short steps (Share, then Add to Home Screen).
 * - Hidden when already opened as the installed app.
 */

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export default function InstallApp({ showHelpLink = true }: { showHelpLink?: boolean }) {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [mode, setMode] = useState<"hidden" | "button" | "ios" | "other">("hidden");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) return;

    const ua = navigator.userAgent;
    const isIos = /iPhone|iPad|iPod/i.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
    const timer = setTimeout(() => setMode(isIos ? "ios" : "other"), 0);

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
      setMode("button");
    };
    const onInstalled = () => setDone(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (mode === "hidden") return null;

  async function install() {
    if (!promptEvent) return;
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === "accepted") setDone(true);
    setPromptEvent(null);
  }

  return (
    <section className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-slate-800 bg-slate-900 px-5 py-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />
      <div className="min-w-0 flex-[1_1_220px]">
        <p className="font-bold text-white">
          {done ? "HELASPORTX is on your home screen" : "Get HELASPORTX on your phone"}
        </p>
        <p className="mt-0.5 text-sm text-slate-400">
          {done
            ? "Open it any time from your home screen."
            : mode === "ios"
              ? "In Safari, tap Share (the square with an arrow), then \"Add to Home Screen\"."
              : mode === "button"
                ? "Free. Opens full screen, like an app. No app store needed."
                : "Open your browser menu (⋮) and tap \"Install app\" or \"Add to Home screen\"."}
        </p>
      </div>
      {showHelpLink && (
        <Link href="/app" className="text-sm font-semibold text-green-400 hover:text-green-300">
          How it works →
        </Link>
      )}
      {mode === "button" && !done && (
        <button
          type="button"
          onClick={install}
          className="rounded-xl bg-green-400 px-5 py-3 font-bold text-slate-950 transition hover:bg-green-300"
        >
          Install app
        </button>
      )}
    </section>
  );
}
