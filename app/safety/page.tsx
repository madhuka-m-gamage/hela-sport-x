import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "../../components/legal-page";

export const metadata: Metadata = {
  alternates: { canonical: "/safety" }, // Update 67e: one address for Google
  title: "Safety and helplines",
  description: "How to stay safe when you meet a coach, gym or club found on HELASPORTX, and official helplines.",
};

/*
 * Update 26b. Helpline numbers checked on 27 November 2026 on these
 * official pages:
 * - 1929: National Child Protection Authority, childprotection.gov.lk
 * - 1938: National Committee on Women, childwomenmin.gov.lk
 * - 119: Sri Lanka Police emergency
 */
export default function SafetyPage() {
  return (
    <LegalPage
      eyebrow="Safety"
      title="Safety and helplines"
      intro={
        <p>
          HELASPORTX lists coaches, places and services. We care about the
          safety of children and women on and off the website. Please read
          these simple rules before you meet someone.
        </p>
      }
    >
      <LegalSection title="If someone is in danger now">
        <ul>
          <li><strong>119</strong>: Police emergency.</li>
          <li>
            <strong>1929</strong>: Child Helpline of the National Child Protection
            Authority (free, all day and night).{" "}
            <a href="https://childprotection.gov.lk/" target="_blank" rel="noopener noreferrer">childprotection.gov.lk</a>
          </li>
          <li>
            <strong>1938</strong>: Women&apos;s Helpline of the National Committee
            on Women (free).{" "}
            <a href="https://childwomenmin.gov.lk/" target="_blank" rel="noopener noreferrer">childwomenmin.gov.lk</a>
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="For parents">
        <ul>
          <li>Meet a new coach in a public place, such as a ground, pool or hall.</li>
          <li>Stay during the first sessions, and ask to watch sessions later too.</li>
          <li>Ask for references from other parents, and ask which club or school the coach works with.</li>
          <li>Qualifications on HELASPORTX are added by the owner. Ask to see the certificate if it matters to you.</li>
          <li>Be careful if a coach asks your child to keep secrets, to meet alone, or to chat in private apps.</li>
        </ul>
      </LegalSection>

      <LegalSection title="For women">
        <ul>
          <li>Use the &quot;Who is it for&quot; filter in the directory to find women-only times or a woman coach.</li>
          <li>Tell a friend where you are going the first time you visit a new place.</li>
          <li>You do not have to share your home address for a class or session.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Before you pay">
        <ul>
          <li>Visit the place or meet the coach before paying for many months.</li>
          <li>Ask for a receipt.</li>
          <li>HELASPORTX does not take payments for listings. Nobody from HELASPORTX will ask you to pay a coach for us.</li>
        </ul>
      </LegalSection>

      <LegalSection title="How HELASPORTX helps">
        <ul>
          <li>Accounts and profiles are for people 18 and older.</li>
          <li>There are no private chats inside HELASPORTX. Contact is through the owner&apos;s public WhatsApp or phone.</li>
          <li>Photos are checked by our team before they appear. Photos of children need a parent&apos;s permission.</li>
          <li>Bad words and hidden phone numbers in descriptions are blocked automatically.</li>
          <li>Every profile has a &quot;Report this listing&quot; link. Safety reports are checked first.</li>
        </ul>
        <p>
          See something wrong? Open the profile and tap &quot;Report this
          listing&quot;, or use the <Link href="/contact">contact form</Link>.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
