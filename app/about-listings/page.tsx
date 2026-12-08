import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "../../components/legal-page";
import {
  evidenceStatusLabels,
  ownershipStatusLabels,
  researchStatusLabels,
  verificationStatusLabels,
} from "../../data/directory-options";
import { siteInfo } from "../../lib/site-info";

export const metadata: Metadata = {
  alternates: { canonical: "/about-listings" }, // Update 67e: one address for Google
  title: "About the listings",
};

const labelExplanations = [
  {
    label: evidenceStatusLabels.INSTITUTIONAL_SOURCE,
    meaning:
      "The record appears in an official or institutional source, such as a government directory. The source is linked on the listing.",
  },
  {
    label: researchStatusLabels.RESEARCH_CANDIDATE,
    meaning:
      "The record has been added from a source but not yet researched in depth.",
  },
  {
    label: researchStatusLabels.RESEARCHED,
    meaning:
      "We have looked for further published information, such as contact details, and linked what we found.",
  },
  {
    label: ownershipStatusLabels.UNCLAIMED,
    meaning:
      "The organisation has not claimed or approved this listing.",
  },
  {
    label: verificationStatusLabels.NOT_CHECKED,
    meaning:
      "We have not independently confirmed that the organisation is active or that its services are available.",
  },
];

export default function AboutListingsPage() {
  return (
    <LegalPage
      eyebrow="How the directory works"
      title="About the listings"
      intro={
        <p>
          {siteInfo.name} only lists what can be traced to a published
          source. Here is what that means and what the labels on each listing
          tell you.
        </p>
      }
    >
      <LegalSection title="Where the information comes from">
        <p>
          Every listing is linked to at least one source, such as the
          Department of Sports Development directories, official ministry or
          federation pages, or the organisation&apos;s own documents. We do
          not invent organisations, contact details, statistics or
          partnerships. If something cannot be traced to a source, it is not
          shown.
        </p>
      </LegalSection>

      <LegalSection title="What the labels mean">
        <dl className="space-y-3">
          {labelExplanations.map((item) => (
            <div key={item.label}>
              <dt className="font-bold text-slate-900">{item.label}</dt>
              <dd>{item.meaning}</dd>
            </div>
          ))}
        </dl>
      </LegalSection>

      <LegalSection title="Notices on some listings">
        <p>
          Some listings show an amber notice, for example when an official
          source reports that a registration was suspended. The notice
          summarises what the linked source says and when. It is not our own
          judgement of the organisation.
        </p>
      </LegalSection>

      <LegalSection title="What a listing does not mean">
        <ul>
          <li>It is not a recommendation or an endorsement.</li>
          <li>It does not mean we have a partnership with the organisation.</li>
          <li>
            It does not confirm public access, prices, opening hours or
            booking availability.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Verification will never be for sale">
        <p>
          In future, organisations may be able to claim their listing and
          pay for extra visibility. Paid placements will always be labelled
          (for example &quot;Featured&quot; or &quot;Advertisement&quot;).
          A &quot;Verified&quot; status will only come from our own checks
          and cannot be bought.
        </p>
      </LegalSection>

      <LegalSection title="Something wrong or missing?">
        <p>
          Organisations and members of the public can ask for corrections,
          updates or removal. See <Link href="/report">Report a mistake</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
