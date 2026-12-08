import { getPhoneConfirmed } from "../lib/listing-extras";

/* Update 26b: "Phone confirmed" badge when the owner confirmed their
   number with a WhatsApp code. This is not the same as "Verified". */
export default async function PhoneBadge({ listingId }: { listingId: string | null }) {
  if (!(await getPhoneConfirmed(listingId))) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-indigo-800">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
        <rect x="7" y="2" width="10" height="20" rx="2" />
      </svg>
      Phone confirmed
    </span>
  );
}
