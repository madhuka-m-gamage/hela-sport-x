import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { LegalPage } from "../../components/legal-page";
import { siteInfo } from "../../lib/site-info";

export const metadata: Metadata = {
  alternates: { canonical: "/faq" }, // Update 67e: one address for Google
  title: "Frequently asked questions",
  description: "Answers about finding coaches and places on HELASPORTX, adding your own profile, safety and privacy.",
};

type QA = { q: string; a: ReactNode; text: string };

const groups: { title: string; items: QA[] }[] = [
  {
    title: "Finding sports and coaches",
    items: [
      {
        q: "Is HELASPORTX free to use?",
        a: <p>Yes. Searching and contacting listings is free.</p>,
        text: "Yes. Searching and contacting listings is free.",
      },
      {
        q: "How do I find something near me?",
        a: (
          <p>
            Open the <Link href="/directory">directory</Link>, choose a sport and
            your district. Under &quot;More filters&quot; you can also choose
            who it is for, for example kids or women-only times.
          </p>
        ),
        text: "Open the directory, choose a sport and your district. Under More filters you can also choose who it is for, for example kids or women-only times.",
      },
      {
        q: "What do the badges on a profile mean?",
        a: (
          <ul>
            <li><strong>Managed by the owner</strong>: the owner looks after this profile.</li>
            <li><strong>Phone confirmed</strong>: the owner showed they receive messages on their phone.</li>
            <li><strong>Verified</strong>: HELASPORTX checked the business. This is never sold.</li>
            <li><strong>Self-reported</strong>: written by the owner and not checked by us.</li>
          </ul>
        ),
        text: "Managed by the owner: the owner looks after this profile. Phone confirmed: the owner showed they receive messages on their phone. Verified: HELASPORTX checked the business, and this is never sold. Self-reported: written by the owner and not checked by HELASPORTX.",
      },
      {
        q: "Are the prices and opening times correct?",
        a: <p>They are given by the owner or taken from public sources, and they can change. Please confirm with the place before you go.</p>,
        text: "They are given by the owner or taken from public sources, and they can change. Please confirm with the place before you go.",
      },
    ],
  },
  {
    title: "For coaches, gyms, clubs and services",
    items: [
      {
        q: "How do I add my profile?",
        a: (
          <p>
            <Link href="/login">Log in with Google</Link>, open My account and
            choose &quot;Add my business or coaching&quot;. Our team checks it before it
            appears. If your place is already listed, open it and choose
            &quot;Claim this listing&quot;.
          </p>
        ),
        text: "Log in with Google, open My account and choose Add my business or coaching. Our team checks it before it appears. If your place is already listed, open it and choose Claim this listing.",
      },
      {
        q: "Does it cost anything to have a profile?",
        a: <p>No. Profiles are free.</p>,
        text: "No. Profiles are free.",
      },
      {
        q: "Which changes go live at once?",
        a: (
          <p>
            &quot;Quick edit&quot; changes (who it is for, facilities, prices,
            coaching details, qualifications, Sinhala and Tamil text, social
            links) go live at once. Name, description, category, contact
            details and photos are checked by our team first.
          </p>
        ),
        text: "Quick edit changes (who it is for, facilities, prices, coaching details, qualifications, Sinhala and Tamil text, social links) go live at once. Name, description, category, contact details and photos are checked by our team first.",
      },
      {
        q: "How do I add an event or a job?",
        a: (
          <p>
            My account, next to your profile: &quot;Events&quot; or &quot;Jobs&quot;. Our team checks
            each one, then it appears in the <Link href="/events">events calendar</Link> or on the{" "}
            <Link href="/jobs">Jobs page</Link>. Jobs must never ask applicants for money.
          </p>
        ),
        text: "My account, next to your profile: Events or Jobs. Our team checks each one, then it appears in the events calendar or on the Jobs page. Jobs must never ask applicants for money.",
      },
      {
        q: "How can a young athlete get sponsorship?",
        a: (
          <p>
            Through a club, academy or school team, never as a private person. The
            organisation adds a request from My account &gt; &quot;Support athletes&quot;. It
            needs a confirmed phone number or a verified profile, and parents must
            agree. Requests show no names, photos or schools of children. Sponsors
            contact the organisation and pay only to its official account.
            HELASPORTX never handles money. See <Link href="/support">Support young athletes</Link>.
          </p>
        ),
        text: "Through a club, academy or school team, never as a private person. The organisation adds a request from My account > Support athletes. It needs a confirmed phone number or a verified profile, and parents must agree. Requests show no names, photos or schools of children. Sponsors contact the organisation and pay only to its official account. HELASPORTX never handles money.",
      },
      {
        q: "Can I make an athlete profile?",
        a: (
          <p>
            Yes, if you are the athlete and 18 or older. Add your profile, then
            fill in the &quot;For athletes&quot; part: sport, level, team,
            achievements (with a public link if you have one) and personal
            bests. We do not list children, and nobody may create a profile for
            another athlete.
          </p>
        ),
        text: "Yes, if you are the athlete and 18 or older. Add your profile, then fill in the For athletes part: sport, level, team, achievements and personal bests. HELASPORTX does not list children, and nobody may create a profile for another athlete.",
      },
      {
        q: "Can I hide a qualification?",
        a: <p>Yes. Tick &quot;Hide&quot; next to it. It stays saved but is not shown.</p>,
        text: "Yes. Tick Hide next to it. It stays saved but is not shown.",
      },
      {
        q: "How many photos can I add?",
        a: <p>Up to 10 photos, plus a logo or profile picture.</p>,
        text: "Up to 10 photos, plus a logo or profile picture.",
      },
      {
        q: "Why was my text refused?",
        a: <p>Bad words are not allowed, and phone numbers or emails must go in the contact boxes, not inside the description.</p>,
        text: "Bad words are not allowed, and phone numbers or emails must go in the contact boxes, not inside the description.",
      },
    ],
  },
  {
    title: "Follow, stories and group activities",
    items: [
      {
        q: "What does Follow do?",
        a: <p>You get updates and group activities from that place or coach. Owners see only how many people follow them, not who.</p>,
        text: "You get updates and group activities from that place or coach. Owners see only how many people follow them, not who.",
      },
      {
        q: "What are stories and highlights?",
        a: <p>Stories are short updates that disappear after 24 hours. A green ring around a logo means there is a new story. Owners can keep stories in highlights on their profile.</p>,
        text: "Stories are short updates that disappear after 24 hours. A green ring around a logo means there is a new story. Owners can keep stories in highlights on their profile.",
      },
      {
        q: "How do group activities work?",
        a: <p>Owners post a run, class or game with a date and a public meeting place. Tap &quot;I&apos;m going&quot; to join. Children may join only with a parent or guardian.</p>,
        text: "Owners post a run, class or game with a date and a public meeting place. Tap I'm going to join. Children may join only with a parent or guardian.",
      },
      {
        q: "What is \"I'm travelling to\"?",
        a: <p>Choose a district and your last day. Until then you also get activities from that district. We do not track your location.</p>,
        text: "Choose a district and your last day. Until then you also get activities from that district. HELASPORTX does not track your location.",
      },
    ],
  },
  {
    title: "Account, safety and privacy",
    items: [
      {
        q: "How do I make my account safer?",
        a: (
          <p>
            Go to <Link href="/account/security">Picture, phone and security</Link>{" "}
            and turn on two-step login. Also turn on 2-Step Verification in your
            Google account.
          </p>
        ),
        text: "Go to Picture, phone and security and turn on two-step login. Also turn on 2-Step Verification in your Google account.",
      },
      {
        q: "How do I report a listing?",
        a: <p>Open the profile and tap &quot;Report this listing&quot;. Safety reports are checked first. See also <Link href="/safety">Safety and helplines</Link>.</p>,
        text: "Open the profile and tap Report this listing. Safety reports are checked first.",
      },
      {
        q: "How do I delete my account?",
        a: <p>My account, at the bottom: &quot;Delete my account&quot;.</p>,
        text: "My account, at the bottom: Delete my account.",
      },
      {
        q: "What do you do with my information?",
        a: <p>Read the <Link href="/privacy">privacy policy</Link>.</p>,
        text: "Read the privacy policy on the website.",
      },
    ],
  },
];

export default function FaqPage() {
  const structured = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: groups.flatMap((g) =>
      g.items.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.text },
      })),
    ),
  };

  return (
    <LegalPage
      eyebrow="Help"
      title="Frequently asked questions"
      intro={
        <p>
          Short answers about {siteInfo.name}. Cannot find your answer? Use the{" "}
          <Link className="font-semibold text-emerald-700 underline" href="/contact">contact form</Link>.
        </p>
      }
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structured).replace(/</g, "\\u003c") }}
      />
      {groups.map((group) => (
        <section key={group.title} className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-tight">{group.title}</h2>
          <div className="mt-3 divide-y divide-slate-100">
            {group.items.map((item) => (
              <details key={item.q} className="group py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-bold text-slate-900">
                  {item.q}
                  <span aria-hidden="true" className="text-emerald-700 transition group-open:rotate-45">+</span>
                </summary>
                <div className="mt-2 space-y-2 text-sm leading-7 text-slate-700 [&_li]:ml-5 [&_li]:list-disc [&_a]:font-semibold [&_a]:text-emerald-700 [&_a]:underline">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}
    </LegalPage>
  );
}
