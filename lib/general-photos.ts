import type { Profile } from "../types/profile";

/*
 * Update 37: a GENERAL photo for a listing card, until the owner adds
 * their own photo. Cards always label it "General photo", so it is never
 * presented as a photo of the real venue.
 *
 * These files are in public/images. If you add new general photos there,
 * add them to this list too.
 */

const rules: [RegExp, string][] = [
  [/cricket/i, "/images/sport-cricket.jpg"],
  [/athlet|running|marathon|track/i, "/images/sport-athletics.jpg"],
  [/badminton/i, "/images/sport-badminton.jpg"],
  [/basketball/i, "/images/sport-basketball.jpg"],
  [/box|martial|karate|taekwondo|judo|kick|combat|wrestl|mma/i, "/images/sport-boxing.jpg"],
  [/cycl|bike|bicycle/i, "/images/sport-cycling.jpg"],
  [/gymnast/i, "/images/sport-gymnastics.jpg"],
  [/hockey/i, "/images/sport-hockey.jpg"],
  [/rugby/i, "/images/sport-rugby.jpg"],
  [/volleyball/i, "/images/sport-volleyball.jpg"],
  [/football|soccer/i, "/images/sport-football.jpg"],
  [/swim|pool|aquatic|water polo|diving|surf/i, "/images/tile-pools.jpg"],
  [/gym|fitness|weight|crossfit|bodybuild|strength|power|aerobic|zumba|yoga|pilates/i, "/images/tile-gyms.jpg"],
  [/physio|rehab|medicine|medical|massage|health|nutrition|diet|psycholog|clinic/i, "/images/tile-physio.jpg"],
  [/shop|goods|equipment|store|supplement|retail|apparel/i, "/images/tile-shops.jpg"],
  [/tennis|squash|padel|pickleball|futsal|court|ground|stadium|volleyball|netball|football|rugby|arena|indoor/i, "/images/tile-courts.jpg"],
  [/academy|school|college|university|education|course|institute/i, "/images/tile-academies.jpg"],
  [/club|association|federation|league|society/i, "/images/tile-clubs.jpg"],
  [/coach|trainer|instructor/i, "/images/tile-coaches.jpg"],
];

const byRecordType: Record<string, string> = {
  facility: "/images/category-places-facilities.jpg",
  club: "/images/tile-clubs.jpg",
  organization: "/images/category-organisations-academies.jpg",
  professional: "/images/tile-coaches.jpg",
  service: "/images/category-health-performance.jpg",
};

type PhotoInput = Pick<Profile, "name" | "record_type" | "sport_or_service" | "subcategory" | "category">;

/** A general photo that fits the listing's sport or type. */
export function generalPhotoFor(profile: PhotoInput) {
  const text = [profile.sport_or_service, profile.subcategory, profile.name, profile.category].filter(Boolean).join(" ");
  for (const [pattern, file] of rules) {
    if (pattern.test(text)) return file;
  }
  return byRecordType[profile.record_type] ?? "/images/category-sports-activities.jpg";
}

/** The owner's photo if there is one, otherwise a labelled general photo. */
export function cardPhoto(profile: PhotoInput & Pick<Profile, "cover_url">) {
  if (profile.cover_url) return { src: profile.cover_url, general: false };
  return { src: generalPhotoFor(profile), general: true };
}
