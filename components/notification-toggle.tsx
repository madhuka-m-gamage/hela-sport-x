"use client";

import { useEffect, useState } from "react";
import { createClient } from "../lib/supabase/client";

/*
 * Update 24: "Turn on notifications" switch.
 * Saves only the browser's push address (no name, no phone number).
 * iPhone: works only after "Add to Home Screen" and opening from the icon.
 */

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

type State =
  | "loading"
  | "unsupported"
  | "ios-install-first"
  | "blocked"
  | "off"
  | "on"
  | "working"
  | "not-ready";

function keyToBytes(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

export default function NotificationToggle() {
  const [state, setState] = useState<State>("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function check() {
      if (!PUBLIC_KEY) return setState("not-ready");
      const ua = navigator.userAgent;
      const isIos = /iPhone|iPad|iPod/i.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return setState(isIos && !standalone ? "ios-install-first" : "unsupported");
      }
      if (Notification.permission === "denied") return setState("blocked");
      const registration = await navigator.serviceWorker.register("/sw.js");
      const existing = await registration.pushManager.getSubscription();
      setState(existing ? "on" : "off");
    }
    check().catch(() => setState("unsupported"));
  }, []);

  async function turnOn() {
    setState("working");
    setMessage("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "blocked" : "off");
        return;
      }
      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyToBytes(PUBLIC_KEY),
        }));
      const json = subscription.toJSON();
      const { error } = await createClient().rpc("save_push_subscription", {
        p_endpoint: json.endpoint,
        p_p256dh: json.keys?.p256dh,
        p_auth: json.keys?.auth,
      });
      if (error) throw new Error(error.message);
      setState("on");
      setMessage("Done. You will get HELASPORTX news on this device.");
    } catch (err) {
      setState("off");
      setMessage(err instanceof Error && err.message.length < 150 ? err.message : "Something went wrong. Please try again.");
    }
  }

  async function turnOff() {
    setState("working");
    setMessage("");
    try {
      const registration = await navigator.serviceWorker.getRegistration("/sw.js");
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await createClient().rpc("delete_push_subscription", { p_endpoint: subscription.endpoint });
        await subscription.unsubscribe();
      }
      setState("off");
      setMessage("Notifications are off for this device.");
    } catch {
      setState("on");
      setMessage("Could not turn off. Please try again.");
    }
  }

  const text: Record<State, string> = {
    loading: "Checking this device…",
    "not-ready": "Notifications are coming soon.",
    unsupported: "This browser cannot show notifications. Try Chrome on Android, or the installed app on iPhone.",
    "ios-install-first":
      "On iPhone, first add HELASPORTX to your Home Screen (steps above), then open it from the icon and come back here.",
    blocked:
      "Notifications are blocked for this site. Allow them in your browser or phone settings (Site settings > Notifications), then reload.",
    off: "Get a notification for new events and important news. About 1 or 2 a week at most.",
    on: "Notifications are on for this device.",
    working: "One moment…",
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <p className="font-bold text-white">Notifications</p>
      <p className="mt-1 text-sm text-slate-400">{text[state]}</p>
      {state === "off" && (
        <button
          type="button"
          onClick={turnOn}
          className="mt-4 rounded-xl bg-green-400 px-5 py-3 font-bold text-slate-950 transition hover:bg-green-300"
        >
          Turn on notifications
        </button>
      )}
      {state === "on" && (
        <button
          type="button"
          onClick={turnOff}
          className="mt-4 rounded-xl border border-slate-600 px-5 py-3 font-bold text-slate-200 transition hover:border-red-400"
        >
          Turn off
        </button>
      )}
      {message && <p className="mt-3 text-sm text-green-300" role="status">{message}</p>}
    </div>
  );
}
