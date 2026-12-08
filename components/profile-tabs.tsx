import { countPublicPhotos } from "./listing-gallery";
import { countPublicPosts } from "./profile-social";
import { countEventsAndJobs } from "./profile-events-jobs";
import { hasAthlete, hasClub, hasCoach, hasPrices, hasProgrammes, hasServices } from "./profile-sections";
import type { ProfileDetails } from "../lib/profile-details";

/* Update 26b: the row of tabs under the top of a profile. A tab only
   appears when its part has something in it. On a phone it scrolls
   sideways. */
export default async function ProfileTabs({
  listingId,
  details,
}: {
  listingId: string | null;
  details?: ProfileDetails | null;
}) {
  const [photos, posts, eventsAndJobs] = await Promise.all([
    countPublicPhotos(listingId),
    countPublicPosts(listingId),
    countEventsAndJobs(listingId),
  ]);
  const tabs: [string, string][] = [["#overview", "Overview"]];
  if (posts > 0) tabs.push(["#posts", `Posts (${posts})`]);
  if (photos > 0) tabs.push(["#photos", `Photos (${photos})`]);
  if (eventsAndJobs > 0) tabs.push(["#events", "Events & jobs"]);
  if (hasProgrammes(details)) tabs.push(["#programmes", "Programmes"]);
  if (hasClub(details)) tabs.push(["#club", "Training & membership"]);
  if (hasServices(details)) tabs.push(["#services", "Services"]);
  if (hasAthlete(details)) tabs.push(["#athlete", "Achievements"]);
  if (hasPrices(details)) tabs.push(["#prices", "Prices & booking"]);
  if (hasCoach(details)) tabs.push(["#coach", "Coaching & qualifications"]);
  tabs.push(["#contact", "Contact & location"]);

  return (
    <nav aria-label="Parts of this profile" className="border-t border-slate-100 px-3 py-3 sm:px-6">
      {/* Update 49: app-style pill tabs */}
      <ul className="flex gap-1 overflow-x-auto rounded-2xl bg-[#EEF2F6] p-1">
        {tabs.map(([href, label], i) => (
          <li key={href} className="shrink-0">
            <a
              href={href}
              className={`block whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                i === 0
                  ? "bg-white text-[#101B2D] shadow-sm"
                  : "text-slate-600 hover:bg-white/70 hover:text-slate-900"
              }`}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function ProfileTabsFallback() {
  return (
    <nav aria-label="Parts of this profile" className="border-t border-slate-100 px-3 py-3 sm:px-6">
      <ul className="flex gap-1 rounded-2xl bg-[#EEF2F6] p-1">
        <li>
          <a href="#overview" className="block rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-[#101B2D] shadow-sm">
            Overview
          </a>
        </li>
        <li>
          <a href="#contact" className="block rounded-xl px-4 py-2.5 text-sm font-bold text-slate-600">
            Contact & location
          </a>
        </li>
      </ul>
    </nav>
  );
}
