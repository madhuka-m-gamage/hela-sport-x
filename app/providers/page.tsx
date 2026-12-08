import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  alternates: { canonical: "/providers" }, // Update 67e: one address for Google
  title: "Add your profile free",
  description:
    "Coaches, trainers, physios, clubs, academies, gyms and sports businesses in Sri Lanka can add a free profile to HELASPORTX.",
};

const providerTypes = [
  {
    title: "Sports organisations and clubs",
    description:
      "Help people discover sports bodies, clubs, associations and community organisations.",
    icon: "🏛️",
  },
  {
    title: "Facilities and venues",
    description:
      "Share information about grounds, courts, pools, gyms and other sports facilities.",
    icon: "🏟️",
  },
  {
    title: "Coaches and professionals",
    description:
      "Coaches, trainers, instructors and other sports professionals can build a public profile.",
    icon: "🧑‍🏫",
  },
  {
    title: "Health and wellness providers",
    description:
      "Health, rehabilitation, fitness and performance providers have a place to be discovered.",
    icon: "🩺",
  },
  {
    title: "Academies and programmes",
    description:
      "Training academies and programmes can describe their work and who it is for.",
    icon: "🎓",
  },
  {
    title: "Sports businesses",
    description:
      "Sports-related businesses can introduce their products and services to the community.",
    icon: "🛍️",
  },
];

export default function ProvidersPage() {
  return (
    <main className="flex-1 bg-slate-50 px-5 py-10 text-slate-950 sm:py-14">
      <div className="mx-auto max-w-7xl">
        <Link
          href="/"
          className="text-sm font-semibold text-emerald-800 hover:text-emerald-950"
        >
          ← HELASPORTX
        </Link>

        <section className="mt-7 overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-[#073b32] to-slate-950 px-6 py-10 text-white shadow-sm sm:px-10 sm:py-14">
          <div className="max-w-3xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-300">
              For sports providers
            </p>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">
              Make it easier for Sri Lanka to discover your work.
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-emerald-50/85 sm:text-base">
              Coaches, trainers, physios, clubs, academies, facilities and
              sports businesses can add a public profile so people across Sri
              Lanka can find them. Creating a profile is free.
            </p>
            <ol className="mt-6 grid max-w-2xl gap-2 text-sm text-emerald-50/90 sm:grid-cols-2">
              <li><span className="font-extrabold text-white">1.</span> Sign in with your Google account</li>
              <li><span className="font-extrabold text-white">2.</span> Fill in one short form (about 5 minutes)</li>
              <li><span className="font-extrabold text-white">3.</span> Preview it and send it for review</li>
              <li><span className="font-extrabold text-white">4.</span> We check it, then it goes live</li>
            </ol>
            <Link
              href="/login?next=/account/profile/new"
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-emerald-50"
            >
              Add your profile free <span aria-hidden="true">→</span>
            </Link>
            <p className="mt-4 max-w-2xl text-xs leading-5 text-emerald-50/70">
              You can edit or hide your profile at any time from &quot;My
              account&quot;. Do not upload ID documents. A published profile
              shows that you added it yourself; it is not a verification.
            </p>
          </div>
        </section>

        <section className="py-12 sm:py-16" aria-labelledby="provider-types">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">
              Who can join
            </p>
            <h2
              id="provider-types"
              className="mt-3 text-2xl font-black tracking-tight sm:text-3xl"
            >
              Profiles for the whole sports community
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Every new profile is reviewed before it is published. These are
              examples of who can join, not a list of who has joined.
            </p>
          </div>

          <ul className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {providerTypes.map((providerType) => (
              <li
                key={providerType.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <span className="text-2xl" aria-hidden="true">
                  {providerType.icon}
                </span>
                <h3 className="mt-4 font-extrabold text-slate-900">
                  {providerType.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {providerType.description}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section
          id="claiming"
          className="grid gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9 lg:grid-cols-[1.1fr_0.9fr]"
          aria-labelledby="claiming-heading"
        >
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-emerald-800">
              Existing public listings
            </p>
            <h2
              id="claiming-heading"
              className="mt-3 text-2xl font-black tracking-tight"
            >
              How claiming a profile works
            </h2>
            <ol className="mt-5 space-y-4 text-sm leading-6 text-slate-600">
              <li>
                <span className="font-bold text-slate-900">1. Find the listing.</span>{" "}
                Check that the public directory profile represents the right
                organisation, facility or provider.
              </li>
              <li>
                <span className="font-bold text-slate-900">2. Request access.</span>{" "}
                Press &quot;Claim this listing&quot; on the profile, log in with
                Google and tell us privately how we can check that it is yours.
              </li>
              <li>
                <span className="font-bold text-slate-900">3. Wait for review.</span>{" "}
                HELASPORTX will review the request before changing who can
                manage the listing.
              </li>
            </ol>
            <Link
              href="/directory"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-900"
            >
              Browse public listings <span aria-hidden="true">→</span>
            </Link>
          </div>

          <aside className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950">
            <h3 className="font-extrabold">A claim is not a verification</h3>
            <p className="mt-2 text-sm leading-6">
              Claim approval gives management access only: you can then edit
              the profile and add photos, after our review. Verification is a
              separate review, and a pending claim does not remove the public
              listing.
            </p>
            <p className="mt-3 text-sm font-semibold leading-6">
              Never send ID cards or other personal documents. A message from
              your official page or email is enough.
            </p>
          </aside>
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-extrabold">What stays private</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Your Google login email and our review notes are never shown on
              your profile. Only the details you choose to make public appear,
              and only after review.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-extrabold">Separate status, separate decisions</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Publishing, claiming and verification are separate decisions.
              Paying for any future paid feature will never make a profile
              verified.
            </p>
          </div>
        </section>

        <p className="mt-8 text-center text-sm text-slate-600">
          Looking to explore the directory instead?{" "}
          <Link
            href="/categories"
            className="font-bold text-emerald-800 underline underline-offset-4 hover:text-emerald-950"
          >
            Browse sports categories
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
