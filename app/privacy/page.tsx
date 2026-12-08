import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, LegalSection } from "../../components/legal-page";
import { mailtoLink, siteInfo } from "../../lib/site-info";

export const metadata: Metadata = {
  alternates: { canonical: "/privacy" }, // Update 67e: one address for Google
  title: "Privacy policy",
};

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Privacy policy"
      intro={
        <p>
          This page explains what information {siteInfo.name} handles, why,
          and what you can ask us to do with it.
        </p>
      }
    >
      <LegalSection title="Who is responsible">
        <p>
          The HELASPORTX team, Sri Lanka, is responsible for the personal
          information described on this page (the &quot;controller&quot;).
          {siteInfo.name} is an independent project, not a registered company
          yet; when it becomes one, its name will be added here. For any
          privacy question or request, use our{" "}
          <a href={mailtoLink("Privacy request")}>contact form</a> and choose
          &quot;Privacy&quot;.
        </p>
      </LegalSection>

      <LegalSection title="What the website does today">
        <p>
          The website is a public directory of sports organisations,
          facilities and coaches in Sri Lanka, built from published sources.
          Businesses and coaches can log in to manage their profile. Members
          can follow profiles and write reviews. The Arena has free sports
          games with optional online rankings. There are no payments.
        </p>
      </LegalSection>

      <LegalSection title="Why we are allowed to use your information">
        <ul>
          <li>
            <strong>To give you the service you asked for</strong> (your
            account, managing a profile, reviews, follows, online rankings,
            replying to your messages).
          </li>
          <li>
            <strong>Your consent</strong>, which you can take back at any time
            (saving fitness results to your account, notifications, phone
            confirmation, photos that show you). Taking it back does not make
            earlier use unlawful.
          </li>
          <li>
            <strong>Our legitimate interest</strong> in running a useful and
            safe directory (listing organisations from published sources,
            preventing abuse and cheating, security records, counting profile
            views as numbers). You can object to this; see &quot;Your
            rights&quot;.
          </li>
          <li>
            <strong>A legal duty</strong>, where a law requires us to keep or
            share something.
          </li>
        </ul>
        <p>
          Fitness results are health information. We only save them to an
          account with your clear consent, and you can delete them at any
          time.
        </p>
      </LegalSection>

      <LegalSection title="Accounts (log in with Google)">
        <p>
          You only need an account if you want to create or manage a
          profile. When you log in with Google, Google shares your name,
          email address and profile picture with us. We never see your
          Google password.
        </p>
        <ul>
          <li>We use these details only to run your account and to contact you about your profile.</li>
          <li>
            If you create a profile, we store the details you enter. Only the
            details you agree to show publicly appear in the directory, and
            only after our team has reviewed them. Our review decisions are
            kept as a history record.
          </li>
          <li>Login details are stored by our database provider, Supabase, in the European Union.</li>
          <li>The website uses essential cookies to keep you logged in. They are not used for advertising.</li>
          <li>
            My fitness check: your numbers are worked out in your browser. They are
            saved only if you tick the consent box and choose to save, either on
            your device or in your account (18 or older only). Saved results are
            health information: only you can see them, they are never shown to
            providers or sold, and you can delete them at any time on the My
            fitness check page. Deleting your account deletes them too.
          </li>
          <li>
            You can delete your account yourself at any time: My account, then
            &quot;Delete my account&quot;. Profiles you created are then hidden,
            claimed listings go back to &quot;not confirmed by the owner&quot;,
            and open requests are withdrawn. You can also ask us through our{" "}
            <a href={mailtoLink("Delete my account")}>contact form</a>.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Information about listed organisations">
        <p>
          Listings show information that has already been published by the
          organisation itself or by an official source, such as a government
          directory. This can include the organisation&apos;s name, sport,
          location and public contact details (address, phone, email,
          website). Each listing links to the source it came from.
        </p>
        <p>
          Some public contact details may be linked to a person, for example
          an official office email. We do not publish personal home addresses
          or private phone numbers. If you appear in a listing and want a
          detail corrected or removed, see{" "}
          <Link href="/report">Report a mistake</Link>.
        </p>
      </LegalSection>

      <LegalSection title="Your picture, phone confirmation, reports and login safety">
        <p>
          You can upload your own account picture. It is shown in your menu
          and may later be shown next to things you post. You can remove it
          at any time.
        </p>
        <p>
          If you confirm your phone number, we keep the number, a one-time
          code and the date. The number is not shown publicly unless you add
          it as a public contact. Profiles you manage show only a &quot;Phone
          confirmed&quot; badge.
        </p>
        <p>
          If you report a listing, we keep your report and your account so we
          can stop false reports. Your name is never shown to the listing
          owner.
        </p>
        <p>
          If you turn on two-step login, the login service (Supabase) keeps
          the secret for your authenticator app. Quick edits to profiles are
          recorded (old and new version) so we can undo misuse.
        </p>
      </LegalSection>

      <LegalSection title="Follows, districts, trips and posts">
        <p>
          When you follow a profile, choose your districts or say where you
          are travelling, we keep that list with your account so we can send
          you the right updates. The owner of a profile sees only how many
          people follow it, never who. Trips end by themselves on the last day
          you chose. We do not track your location.
        </p>
        <p>
          When you tap &quot;I&apos;m going&quot; on a group activity, others
          see only the number of people going. Stories disappear after 24
          hours and their photos are deleted, unless the owner keeps them in a
          highlight. You can unfollow, change your districts or delete your
          account at any time.
        </p>
      </LegalSection>

      <LegalSection title="Reviews" id="reviews">
        <p>
          When you write a review, we keep your star rating, your comment
          (if any), the name you choose to show, the dates, and which account
          wrote it. The public sees only the stars, the comment, the name you
          chose and the date, never your account name or email. The owner of
          the profile can reply publicly but cannot see who you are.
        </p>
        <p>
          If you report a review, we keep the report and your account so we
          can stop false reports; the reviewer is not told who reported it.
          You can edit or delete your own review at any time. Our team may
          hide reviews that break the{" "}
          <Link href="/terms#reviews">review rules</Link>. Deleting your
          account deletes your reviews.
        </p>
      </LegalSection>

      <LegalSection title="Statistics for profile owners">
        <p>
          When someone opens a profile or taps its WhatsApp, Call,
          Directions, website or Share buttons, we add 1 to a daily counter
          for that profile. Only the number is stored: no name, account, IP
          address or device. Owners see weekly totals and how many people
          follow them, never who.
        </p>
      </LegalSection>

      <LegalSection title="Games and the Arena">
        <ul>
          <li>
            You can play every game without an account. Your best scores,
            levels, stars, coins, your athlete and settings are saved on your
            own device (browser storage), not with us.
          </li>
          <li>
            Online rankings are optional. To appear, you log in, choose a
            nickname (3 to 16 letters) and an optional district, and confirm
            you are 18 or older. Rankings show only the nickname, district
            and score. We keep your scores and the account they belong to so
            we can stop cheating.
          </li>
          <li>
            If you save your coins online, we keep the coin balance and a
            short history of changes with your account.
          </li>
          <li>
            In a live room with friends, the other players in the room see
            your nickname and each throw or jump. Rooms are only for the
            people who have the room code.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Saved on your device">
        <p>
          The website saves some small settings in your browser so it works
          the way you left it: game progress and settings, whether you have
          seen a game&apos;s instructions, the vibration switch, the play
          break reminder, and which profiles you opened in this visit (so a
          view is counted only once). These stay on your device, are not used
          for advertising, and you can remove them by clearing your
          browser&apos;s site data. Clearing them also removes game progress
          that you did not save online.
        </p>
      </LegalSection>

      <LegalSection title="Reading pages in Sinhala or Tamil">
        <p>
          If you choose සිංහල or தமிழ், the page is opened through Google
          Translate, a free service run by Google. Google then receives the
          page address and the text of the page to translate it, under
          Google&apos;s own privacy policy. If you do not use these buttons,
          nothing is sent to Google Translate. Log in, forms and games always
          open on our normal English page.
        </p>
      </LegalSection>

      <LegalSection title="Athlete profiles">
        <p>
          Athlete information (sport, level, team, achievements and personal
          bests) is shown only when the athlete adds it themselves and
          confirms they are 18 or older and agree to show it publicly. We do
          not list children as athletes, and parents or coaches may not create
          an athlete profile for someone else. Athletes can change or remove
          this information at any time, or delete their account.
        </p>
      </LegalSection>

      <LegalSection title="Support requests for athletes">
        <p>
          Clubs, academies and school teams can ask for support for a group of
          their athletes. A request shows the sport, age group, district, what
          is needed and the organisation&apos;s name. It never shows a
          child&apos;s name, photo, school, address or phone number, and the
          organisation confirms that parents or guardians agreed. Sponsors
          contact the organisation directly. HELASPORTX does not collect, hold
          or pass on any money and does not see what sponsors and organisations
          agree. The organisation can close a request at any time.
        </p>
      </LegalSection>

      <LegalSection title="Photos on profiles">
        <p>
          People who manage a profile can add up to 10 photos of their place,
          team or events. Before sending a photo they confirm that they may
          use it, that no child can be recognised without their
          parents&apos; agreement, and that it shows no personal details such
          as ID cards or phone numbers.
        </p>
        <p>
          Every photo is checked by HELASPORTX before it appears publicly.
          Rejected and removed photos are deleted. Photos are stored with our
          database provider (Supabase). If a photo shows you and you want it
          removed, see <Link href="/report">Report a mistake</Link> and we will
          take it down.
        </p>
      </LegalSection>

      <LegalSection title="Notifications">
        <p>
          Notifications are off unless you turn them on (on the{" "}
          <Link href="/app">Get the app</Link> page). When you turn them on,
          your browser gives us an address for sending notifications to that
          device, and we store it with our database provider (Supabase). We do
          not get your name or phone number this way. If you are logged in, we
          also note which account turned them on, so they are removed with
          the account.
        </p>
        <p>
          Notifications are delivered through your browser&apos;s own service
          (for example Google for Chrome, Apple for Safari). Only the{" "}
          {siteInfo.name} administrator can send them. Turn them off at any time on the
          same page or in your phone&apos;s settings; the address is then
          deleted.
        </p>
      </LegalSection>

      <LegalSection title="Information about visitors">
        <ul>
          <li>We do not ask you for any personal information to use the website.</li>
          <li>We do not use advertising or tracking cookies at present. Essential login cookies are only set if you log in.</li>
          <li>Profile views and button taps are counted as numbers only (see &quot;Statistics for profile owners&quot;).</li>
          <li>
            Like any website, our hosting and database providers
            automatically record technical data (such as your IP address,
            browser type and the pages requested) to deliver the website and
            keep it secure.
          </li>
          <li>
            If you send a message through our contact form, we keep your name,
            email address and message. Only the HELASPORTX administrator can
            read them, and we use them only to reply and to keep a record of
            the request.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Our team">
        <p>
          A small team may help us check reviews, reports, photos, posts,
          events and listing details. Team members can only see what that
          task needs, must use two-step login, and every action is recorded.
          They cannot see identity documents, claim evidence, phone numbers,
          contact messages or fitness results; only the administrator can.
        </p>
      </LegalSection>

      <LegalSection title="Profile teams">
        <p>
          The owner of a profile can add managers and staff by their email.
          The owner and managers of that profile see the team members&apos;
          emails and roles. Removed members lose access at once; we keep a
          short record that they were in the team.
        </p>
      </LegalSection>

      <LegalSection title="Service providers and where data is stored">
        <ul>
          <li>
            <strong>Supabase</strong> (database, log in, photos): data stored
            in the European Union (Ireland).
          </li>
          <li>
            <strong>Vercel</strong> (website hosting): a US company that may
            process technical data, such as addresses of pages visited, in
            other countries. Vercel is certified under the EU-US Data Privacy
            Framework.
          </li>
          <li>
            <strong>Google</strong> (log in with Google, and Google Translate
            only if you choose Sinhala or Tamil): a US company certified under
            the EU-US Data Privacy Framework.
          </li>
        </ul>
        <p>
          When data goes outside the European Union, we rely on these
          providers&apos; Data Privacy Framework certification or the European
          Commission&apos;s standard contractual clauses. We only use
          providers that need the data to run the website, and they protect
          it with security measures such as encryption.
        </p>
        <p>We do not sell personal information and we do not show advertising based on your data.</p>
      </LegalSection>

      <LegalSection title="How long we keep information">
        <ul>
          <li><strong>Account, profile you manage, reviews, follows, posts, fitness results saved to your account, game nickname and scores:</strong> until you delete them or delete your account.</li>
          <li><strong>Listings from published sources:</strong> while they are useful and supported by a source, or until a valid removal request.</li>
          <li><strong>Contact form messages:</strong> up to 12 months after we answer them.</li>
          <li><strong>Reports about listings or reviews:</strong> up to 12 months after they are closed.</li>
          <li><strong>Phone confirmation codes that were never confirmed:</strong> up to 30 days. A confirmed phone number is kept with the profile until you remove it or delete your account.</li>
          <li><strong>Rejected photos:</strong> deleted straight away.</li>
          <li><strong>Notification addresses:</strong> until you turn notifications off.</li>
          <li><strong>Profile statistics:</strong> numbers only, kept while the profile exists.</li>
          <li>
            <strong>Security record:</strong> a short note of important
            actions (for example &quot;account deleted&quot;, &quot;review
            hidden&quot;) stays in our admin history to protect the website
            and show what was done. It contains no messages or documents.
          </li>
        </ul>
        <p>We regularly check for old records and delete them.</p>
      </LegalSection>

      <LegalSection title="Your rights">
        <p>
          Sri Lanka&apos;s Personal Data Protection Act No. 9 of 2022 (as
          amended), whose main rules for organisations apply from 1 January
          2027, and, where it applies, the EU General Data Protection
          Regulation, protect your personal information. Whatever the law
          requires at the time, we will help you if you ask us to:
        </p>
        <ul>
          <li>tell you what information we hold about you and give you a copy,</li>
          <li>correct information that is wrong,</li>
          <li>remove information about you,</li>
          <li>limit how we use it while a question is being checked,</li>
          <li>give you your data in a common format to take elsewhere, where this applies,</li>
          <li>stop using it where we rely on our legitimate interest (you can object),</li>
          <li>take back a consent you gave, at any time.</li>
        </ul>
        <p>
          Some of these rights in Sri Lanka&apos;s law have not started yet,
          but we will still help you with every request above.
        </p>
        <p>
          Use our <a href={mailtoLink("Privacy request")}>contact form</a>{" "}
          and we aim to reply within 14 days. You can also complain to the
          Data Protection Authority of Sri Lanka or, in the EU, to your local
          data protection authority.
        </p>
      </LegalSection>

      <LegalSection title="Changes to this policy">
        <p>
          This policy is updated whenever we add or change a feature that uses
          personal information, before that feature goes live. The date at
          the top shows the latest version. If a change is important, we will
          also say so on the website.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
