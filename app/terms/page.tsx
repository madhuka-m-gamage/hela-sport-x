import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "../../components/legal-page";
import { mailtoLink, siteInfo } from "../../lib/site-info";

export const metadata: Metadata = {
  alternates: { canonical: "/terms" }, // Update 67e: one address for Google
  title: "Terms of use",
};

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms"
      title="Terms of use"
      intro={
        <p>
          By using {siteInfo.name}, you agree to these terms. Please read them
          together with the <Link className="font-semibold text-emerald-700 underline underline-offset-4" href="/privacy">privacy policy</Link>.
        </p>
      }
    >
      <LegalSection title="Information only">
        <p>
          The website helps you discover sports organisations and facilities.
          The information is provided for general guidance only. Before you
          rely on it, for example before travelling to a venue or paying a
          fee, please check directly with the organisation.
        </p>
      </LegalSection>

      <LegalSection title="Listings are not endorsements">
        <ul>
          <li>
            A listing means the organisation or facility appears in the cited
            source. It does not mean {siteInfo.name} recommends it, has a
            partnership with it, or has checked its services, quality, safety
            or prices.
          </li>
          <li>
            Organisations have not claimed or approved their listings unless
            the listing says so.
          </li>
          <li>
            A &quot;Verified&quot; status only comes from our own checks. It
            cannot be bought, and reviews do not change it.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Accuracy">
        <p>
          We work to keep listings accurate and linked to sources, but
          information can change or contain mistakes. We do not guarantee
          that any listing is complete, current or error-free. If you find a
          mistake, please <Link href="/report">report it</Link>.
        </p>
      </LegalSection>

      <LegalSection title="Reviews" id="reviews">
        <p>Reviews must be your own honest experience of the place, club, coach or service. Please do not:</p>
        <ul>
          <li>write a review of a profile you manage, or of a competitor,</li>
          <li>write reviews in exchange for money, gifts or discounts, or ask others to,</li>
          <li>use rude words, threats or hate, or attack a person rather than the service,</li>
          <li>include phone numbers, addresses, emails or other personal details, or name or describe a child,</li>
          <li>post the same review many times or from several accounts.</li>
        </ul>
        <p>
          Reviews are the opinions of the people who wrote them, not of{" "}
          {siteInfo.name}. Profile owners can reply publicly but cannot delete
          reviews. Anyone logged in can report a review, and our team may hide
          reviews that break these rules. We do not hide a review only because
          it is negative, and no one can pay to add, move or remove a review.
        </p>
      </LegalSection>

      <LegalSection title="Games, coins and rankings">
        <ul>
          <li>The games are free. Coins, stars, athletes and food in the games are for fun only: they have no money value and cannot be bought, sold, exchanged or paid out.</li>
          <li>Online rankings are for people aged 18 or older. Nicknames must not be rude or pretend to be another person.</li>
          <li>We may remove scores, coins or nicknames, or reset a ranking, if we find cheating, misuse or a mistake in a game.</li>
          <li>Please take breaks. The games remind you after 30 minutes of play.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Sinhala and Tamil pages">
        <p>
          The Sinhala and Tamil versions are automatic translations made by
          Google Translate. They may contain mistakes. If the translation and
          the English page differ, the English page is the correct one.
        </p>
      </LegalSection>

      <LegalSection title="Links to other websites">
        <p>
          Listings link to official sources and organisation websites. We are
          not responsible for the content of other websites.
        </p>
      </LegalSection>

      <LegalSection title="Fair use of the website">
        <p>Please do not:</p>
        <ul>
          <li>copy listing contact details in bulk to send unsolicited messages,</li>
          <li>try to disrupt, overload or break into the website,</li>
          <li>use the website for anything unlawful or harmful.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Bookings and payments">
        <p>
          The website does not currently take bookings or payments. Any
          arrangement you make with a listed organisation is between you and
          that organisation.
        </p>
      </LegalSection>

      <LegalSection title="Responsibility">
        <p>
          To the extent the law allows, {siteInfo.name} is not responsible
          for loss or damage that results from relying on information in the
          directory. Nothing in these terms removes rights you have under law.
        </p>
      </LegalSection>

      <LegalSection title="Changes and contact">
        <p>
          These terms will be updated as new features are added. Questions:{" "}
          <a href={mailtoLink("Question about the terms of use")}>
            contact us
          </a>
          .
        </p>
      </LegalSection>
    </LegalPage>
  );
}
