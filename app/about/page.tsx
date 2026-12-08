import type { Metadata } from "next";
import Link from "next/link";
import { mailtoLink } from "../../lib/site-info";

export const metadata: Metadata = {
  alternates: { canonical: "/about" }, // Update 67e: one address for Google
  title: "About us",
  description:
    "Who runs HELASPORTX, our mission and vision, and how the directory works.",
};

const steps = [
  {
    title: "Search",
    text: "Find clubs, gyms, pools, courts, academies, events and health services by sport and district.",
  },
  {
    title: "Check the source",
    text: "Every listing links to where its information came from, such as an official page or a news report.",
  },
  {
    title: "Contact them",
    text: "Use the contact details on the listing. Owners who claim their page keep them up to date.",
  },
];

const ownerSteps = [
  "Find your place in the directory, or add a new profile.",
  "Log in with Google and claim it. We check that it is really yours.",
  "Add your description, contact details and photos. We review changes before they go live.",
];

const principles = [
  "Listing your place is free.",
  "Every listing has a source link. We do not invent organisations, contacts or numbers.",
  "“Verified” is never sold. Paid features, when they come, are always labelled.",
  "We do not publish private phone numbers or home addresses.",
  "Anyone can ask us to correct or remove a listing.",
];

export default function AboutPage() {
  return (
    <main className="flex-1 bg-slate-50 text-slate-900">
      <section className="bg-slate-950 px-5 py-14 text-white sm:py-20">
        <div className="mx-auto max-w-4xl">
          <p className="text-sm font-bold uppercase tracking-widest text-green-400">About us</p>
          <h1 className="mt-3 font-display text-4xl font-bold leading-tight sm:text-5xl">
            One place to find sport in Sri Lanka
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-8 text-slate-300">
            HELASPORTX is an independent directory of sports places,
            clubs, academies, events and services, built so that anyone can
            find where to play, train or get help, in every district.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-5 py-12">
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-xl font-bold">Our mission</h2>
            <p className="mt-2 leading-7 text-slate-600">
              To connect people in Sri Lanka with the sports places, clubs,
              coaches and services near them, using information they can trust.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-xl font-bold">Our vision</h2>
            <p className="mt-2 leading-7 text-slate-600">
              A Sri Lanka where every person, in every district, can easily find
              a way to play sport and stay active, and where good providers are
              easy to find.
            </p>
          </div>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold">How it works</h2>
          <ol className="mt-5 grid gap-4 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="rounded-2xl border border-slate-200 bg-white p-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-400 font-display font-bold text-slate-950">
                  {index + 1}
                </span>
                <h3 className="mt-3 font-bold">{step.title}</h3>
                <p className="mt-1 text-sm leading-6 text-slate-600">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-12 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="font-display text-2xl font-bold">For clubs, gyms and other providers</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 leading-7 text-slate-600">
            {ownerSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <Link
            href="/providers"
            className="mt-5 inline-flex rounded-xl bg-orange-500 px-5 py-3 font-bold text-slate-950 hover:bg-orange-400"
          >
            Add or claim your place
          </Link>
        </section>

        <section className="mt-12">
          <h2 className="font-display text-2xl font-bold">What we promise</h2>
          <ul className="mt-4 space-y-2">
            {principles.map((item) => (
              <li key={item} className="flex gap-3 leading-7 text-slate-700">
                <span className="mt-2.5 h-2 w-2 shrink-0 rounded-full bg-green-500" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12 rounded-2xl bg-slate-950 p-6 text-slate-200">
          <h2 className="font-display text-2xl font-bold text-white">Who runs HELASPORTX</h2>
          <p className="mt-2 leading-7">
            HELASPORTX is an independent project. It is not part of
            any government body or sports federation.
          </p>
          <a
            href={mailtoLink("Hello from the About page")}
            className="mt-4 inline-flex font-bold text-green-400 underline underline-offset-4"
          >
            Send us a message
          </a>
        </section>
      </div>
    </main>
  );
}
