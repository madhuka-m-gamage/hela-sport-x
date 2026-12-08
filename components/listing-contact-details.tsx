import { getPublicContactsAndNotices } from "../lib/directory-data";

const contactLabels = {
  ADDRESS: "Address",
  PHONE: "Phone",
  EMAIL: "Email",
  WEBSITE: "Website",
  WHATSAPP: "WhatsApp",
  FACEBOOK: "Facebook",
  INSTAGRAM: "Instagram",
  OPENING_HOURS: "Opening hours",
} as const;

/** "+94 77 123 4567" or "077 123 4567" -> "94771234567" (for wa.me links). */
function whatsappDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("0")) return `94${digits.slice(1)}`;
  return digits;
}

const noticeLabels: Record<string, string> = {
  REGISTRATION_SUSPENDED: "Registration suspended",
  REPORTED_DISSOLVED: "Reported dissolved",
  ELECTION_PENDING: "Election pending",
  NEW_OFFICE_BEARERS: "New office-bearers",
  NAME_CHANGED: "Name changed",
};

function ContactValue({
  type,
  value,
}: {
  type: keyof typeof contactLabels;
  value: string;
}) {
  const linkClass =
    "break-all font-semibold text-emerald-700 underline decoration-emerald-200 underline-offset-4 hover:text-emerald-800";

  if (type === "WHATSAPP") {
    return (
      <a
        className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 font-bold text-slate-950 transition hover:brightness-95"
        href={`https://wa.me/${whatsappDigits(value)}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" fill="currentColor">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4 5.2 5.2 0 0 0 3.2.7 2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" />
        </svg>
        Chat on WhatsApp
        <span className="font-normal">({value})</span>
      </a>
    );
  }
  if (type === "FACEBOOK" || type === "INSTAGRAM") {
    if (!/^https:\/\//.test(value)) return <span className="text-slate-700">{value}</span>;
    return (
      <a data-stat="WEBSITE" translate="no" className={`notranslate ${linkClass}`} href={value} target="_blank" rel="noopener noreferrer nofollow">
        {type === "FACEBOOK" ? "Facebook page" : "Instagram"} ↗
      </a>
    );
  }
  if (type === "WEBSITE") {
    const href = /^https?:\/\//.test(value) ? value : `https://${value}`;
    return (
      <a data-stat="WEBSITE" translate="no" className={`notranslate ${linkClass}`} href={href} target="_blank" rel="noopener noreferrer">
        {value} ↗
      </a>
    );
  }
  if (type === "EMAIL") {
    return (
      <a translate="no" className={`notranslate ${linkClass}`} href={`mailto:${value}`}>
        {value}
      </a>
    );
  }
  if (type === "PHONE") {
    return (
      <a data-stat="CALL" translate="no" className={`notranslate ${linkClass}`} href={`tel:${value.replace(/[^\d+]/g, "")}`}>
        {value}
      </a>
    );
  }
  return <span className="text-slate-700">{value}</span>;
}

/**
 * Shows contact details and governance notices that were researched,
 * approved and marked PUBLIC in the database (migration 003).
 * Renders nothing if the database cannot be reached.
 */
export default async function ListingContactDetails({
  listingId,
  legacyId,
}: {
  listingId?: string | null;
  legacyId?: string | null;
}) {
  const result = await getPublicContactsAndNotices({ listingId, legacyId });
  if (!result) return null;

  const { contacts, notices } = result;

  return (
    <>
      {notices.length > 0 && (
        <section
          className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4"
          aria-labelledby="governance-notices-heading"
        >
          <h2 id="governance-notices-heading" className="font-extrabold text-amber-950">
            Governance notice
          </h2>
          <ul className="mt-2 space-y-3">
            {notices.map((notice) => (
              <li key={`${notice.noticeType}:${notice.reportedPeriod}`} className="text-sm leading-6 text-amber-900">
                <p>
                  <span className="font-bold">
                    {noticeLabels[notice.noticeType] ?? notice.noticeType}
                  </span>{" "}
                  ({notice.reportedPeriod}): {notice.summary}
                </p>
                {notice.sourceUrl && (
                  <a
                    className="break-all text-xs font-semibold underline underline-offset-4"
                    href={notice.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Source: {notice.sourceLabel ?? notice.sourceUrl} ↗
                  </a>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs leading-5 text-amber-800">
            Reported status from the cited source. It may have changed since it
            was checked.
          </p>
        </section>
      )}

      <section aria-labelledby="contact-details-heading">
        <h2 id="contact-details-heading" className="text-lg font-extrabold">
          Contact and location
        </h2>
        {contacts.length === 0 ? (
          <p className="mt-2 text-sm leading-6 text-slate-600">
            No contact details have been confirmed for this listing yet.
          </p>
        ) : (
          <>
            <dl className="mt-3 space-y-3 text-sm">
              {contacts.map((contact) => (
                <div key={`${contact.contactType}:${contact.value}`}>
                  <dt className="font-semibold text-slate-800">
                    {contactLabels[contact.contactType]}
                  </dt>
                  <dd className="mt-1">
                    <ContactValue type={contact.contactType} value={contact.value} />
                    {contact.caveat && (
                      <p className="mt-1 text-xs text-slate-500">{contact.caveat}</p>
                    )}
                    {contact.sourceUrl && (
                      <p className="mt-1 text-xs text-slate-500">
                        Source:{" "}
                        <a
                          className="break-all underline underline-offset-4"
                          href={contact.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {contact.sourceLabel ?? contact.sourceUrl}
                        </a>
                        {contact.checkedAt ? ` · Checked: ${contact.checkedAt}` : ""}
                      </p>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs leading-5 text-slate-500">
              Contact details come from the cited public sources. They have not
              been confirmed with the organisation and may be out of date.
            </p>
          </>
        )}
      </section>
    </>
  );
}
