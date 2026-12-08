import { getPublicLogo } from "../lib/listing-photos";

/* Update 26 / 26b: the owner's approved logo or profile picture, in a
   circle that overlaps the cover. The first letter of the name shows when
   there is no logo. */
const ring =
  "h-24 w-24 shrink-0 rounded-full border-4 border-white bg-white shadow-sm sm:h-32 sm:w-32";

export default async function ListingLogo({
  listingId,
  name,
}: {
  listingId: string | null;
  name: string;
}) {
  const logo = await getPublicLogo(listingId);
  if (logo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logo} alt={`${name} logo`} width={128} height={128} className={`${ring} object-cover`} />
    );
  }
  return <LetterTile name={name} />;
}

export function LetterTile({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className={`${ring} flex items-center justify-center bg-emerald-50 font-display text-4xl font-bold text-emerald-800 sm:text-5xl`}
    >
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
