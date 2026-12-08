import type { Metadata } from "next";
import { LegalPage, LegalSection } from "../../components/legal-page";
import { mailtoLink } from "../../lib/site-info";

export const metadata: Metadata = {
  alternates: { canonical: "/report" }, // Update 67e: one address for Google
  title: "Report a mistake",
};

const requestTypes = [
  {
    title: "Report a mistake",
    description: "A wrong name, address, phone number, website or category.",
    subject: "Report a mistake",
  },
  {
    title: "Request removal",
    description:
      "Remove a listing, or a detail about you that appears in a listing.",
    subject: "Removal request",
  },
  {
    title: "Update my organisation",
    description:
      "You represent a listed organisation and want to update its details.",
    subject: "Update my organisation's listing",
  },
  {
    title: "Suggest a new listing",
    description:
      "An organisation or facility that is missing. Please include a source link.",
    subject: "Suggest a new listing",
  },
];

const messageTemplate = [
  "Listing name or link:",
  "",
  "What is wrong or what should change:",
  "",
  "Source link that shows the correct information (if you have one):",
  "",
  "Your name and your connection to the organisation (optional):",
].join("\n");

export default function ReportPage() {
  return (
    <LegalPage
      eyebrow="Contact"
      title="Report a mistake or request a change"
      intro={
        <p>
          Choose the type of request below. It opens our contact form with
          a short template to fill in.
        </p>
      }
    >
      <ul className="grid gap-3 sm:grid-cols-2">
        {requestTypes.map((request) => (
          <li key={request.subject}>
            <a
              href={mailtoLink(request.subject, messageTemplate)}
              className="group block h-full rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
            >
              <h2 className="font-extrabold text-slate-900 group-hover:text-emerald-900">
                {request.title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {request.description}
              </p>
              <span className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-emerald-800">
                Write message <span aria-hidden="true">→</span>
              </span>
            </a>
          </li>
        ))}
      </ul>

      <LegalSection title="What happens next">
        <ul>
          <li>We aim to reply within 14 days.</li>
          <li>
            Corrections are checked against a source before they are
            published.
          </li>
          <li>
            Removal requests about a person&apos;s own details are handled
            first.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Please do not send identity documents">
        <p>
          Do not email copies of ID cards, passports or other private
          documents. If we need to confirm that you represent an
          organisation, we will explain a safe way to do it.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
