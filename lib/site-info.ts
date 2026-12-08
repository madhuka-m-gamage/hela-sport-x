// Site details shown on the legal and contact pages.
// Change them here and every page updates.
export const siteInfo = {
  name: "HELASPORTX",
  // The public web address (Update 66d, 5 December 2026: own domain).
  // The old address https://sports-hub-f7la.vercel.app still works.
  url: "https://www.helasportx.lk",
  // No public email address for now: people use the contact form.
  // When a HELASPORTX email exists, it can be added here again.
  email: "",
  legalPagesUpdated: "4 December 2026",
};

/** Topic for the contact form, worked out from the subject line. */
export function topicForSubject(subject: string) {
  const s = subject.toLowerCase();
  if (s.startsWith("report a mistake")) return "MISTAKE";
  if (s.startsWith("removal") || s.includes("remove")) return "REMOVAL";
  if (s.startsWith("claim")) return "CLAIM";
  if (s.includes("privacy") || s.includes("delete my account")) return "PRIVACY";
  if (s.startsWith("translation")) return "TRANSLATION";
  return "GENERAL";
}

/**
 * A link to the contact form with the subject (and message) filled in.
 * (Kept under its old name: pages used to open an email instead.)
 */
export function mailtoLink(subject: string, body?: string) {
  const params = new URLSearchParams({ subject });
  if (body) params.set("message", body);
  return `/contact?${params.toString()}`;
}
