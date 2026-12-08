import type { Metadata } from "next";
import Link from "next/link";
import InstallApp from "../../components/install-app";
import NotificationToggle from "../../components/notification-toggle";

// Update 24: "Use HELASPORTX as an app" help page.
export const metadata: Metadata = {
  alternates: { canonical: "/app" }, // Update 67e: one address for Google
  title: "Get the app",
  description:
    "Put HELASPORTX on your phone's home screen. Free, no app store needed. Works on Android and iPhone.",
};

const androidSteps = [
  "Open HELASPORTX in the Chrome app.",
  "Tap the three dots ⋮ at the top right.",
  "Tap \"Install app\" or \"Add to Home screen\".",
  "Tap \"Install\". The green HELASPORTX icon appears on your home screen.",
];

const iphoneSteps = [
  "Open HELASPORTX in Safari (the blue compass app).",
  "Tap the Share button: the square with an arrow, at the bottom of the screen.",
  "Scroll down and tap \"Add to Home Screen\".",
  "Tap \"Add\" at the top right. The icon appears on your home screen.",
];

const laptopSteps = [
  "Open HELASPORTX in Chrome or Edge.",
  "Click the install icon at the right end of the address bar (a small screen with an arrow), or the menu ⋮ > \"Install HELASPORTX\".",
  "Click \"Install\". It opens in its own window.",
];

function StepList({ title, steps }: { title: string; steps: string[] }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <h3 className="font-display text-xl font-bold text-white">{title}</h3>
      <ol className="mt-4 space-y-3">
        {steps.map((step, index) => (
          <li key={step} className="flex gap-3 text-slate-300">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-400 text-sm font-bold text-slate-950">
              {index + 1}
            </span>
            <span className="leading-7">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function AppPage() {
  return (
    <main className="flex-1 bg-slate-950 text-slate-200">
      <div className="mx-auto max-w-4xl px-5 pb-16 pt-10 sm:pt-14">
        <p className="text-sm font-bold uppercase tracking-widest text-green-400">Get the app</p>
        <h1 className="mt-3 font-display text-4xl font-bold leading-tight text-white sm:text-5xl">
          Use HELASPORTX as an app
        </h1>
        <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
          Put HELASPORTX on your phone&apos;s home screen. It opens full screen,
          like an app. It is free, needs no app store, takes almost no space,
          and always shows the latest version.
        </p>

        <InstallApp showHelpLink={false} />

        <h2 className="mt-12 font-display text-2xl font-bold text-white">How to add it</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <StepList title="Android phone" steps={androidSteps} />
          <StepList title="iPhone or iPad" steps={iphoneSteps} />
        </div>
        <div className="mt-4">
          <StepList title="Laptop or computer (optional)" steps={laptopSteps} />
        </div>

        <h2 id="notifications" className="mt-12 font-display text-2xl font-bold text-white">
          Notifications
        </h2>
        <p className="mt-2 max-w-2xl text-slate-400">
          Turn them on to hear about new events and important news. We send
          only a few, never adverts dressed up as news, and you can turn them
          off at any time on this page.
        </p>
        <div className="mt-5 max-w-xl">
          <NotificationToggle />
        </div>

        <h2 className="mt-12 font-display text-2xl font-bold text-white">Questions</h2>
        <dl className="mt-4 space-y-5">
          <div>
            <dt className="font-bold text-white">Is it a real app?</dt>
            <dd className="mt-1 text-slate-400">
              It is our website, saved to your home screen so it works like an
              app. Updates reach you automatically, with nothing to download.
            </dd>
          </div>
          <div>
            <dt className="font-bold text-white">The install option does not appear</dt>
            <dd className="mt-1 text-slate-400">
              Open the site in Chrome (Android) or Safari (iPhone), not inside
              Facebook or another app&apos;s browser. Reload once and try the
              steps again.
            </dd>
          </div>
          <div>
            <dt className="font-bold text-white">What do you store for notifications?</dt>
            <dd className="mt-1 text-slate-400">
              Only the address your browser gives us for sending notifications.
              Not your name or phone number. See the{" "}
              <Link href="/privacy" className="font-semibold text-green-400 underline underline-offset-4">
                privacy page
              </Link>
              .
            </dd>
          </div>
          <div>
            <dt className="font-bold text-white">How do I remove it?</dt>
            <dd className="mt-1 text-slate-400">
              Press and hold the icon on your home screen and choose Remove or
              Uninstall.
            </dd>
          </div>
        </dl>
      </div>
    </main>
  );
}
