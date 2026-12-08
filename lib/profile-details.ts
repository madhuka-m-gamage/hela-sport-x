/*
 * Update 26: profile sections (migration 027).
 * The database cleans everything again, so these lists only help the form
 * and the profile page. Keep them the same as clean_profile_details().
 */

export type Qualification = { name: string; issuer?: string; year?: number; link?: string; hidden?: boolean };

export type ProfileDetails = {
  audience?: string[];
  facilities?: string[];
  courts?: string;
  prices?: string;
  booking_url?: string;
  house_rules?: string;
  levels?: string[];
  languages?: string[];
  experience?: string;
  coaching_areas?: string;
  online?: boolean;
  qualifications?: Qualification[];
  // Update 26b
  works_with_children?: boolean;
  woman_coach?: boolean;
  name_si?: string;
  name_ta?: string;
  about_si?: string;
  about_ta?: string;
  tiktok_url?: string;
  youtube_url?: string;
  strava_url?: string;
  // Update 29: academies, clubs, health services
  programmes?: Programme[];
  trial_available?: boolean;
  enrolment?: string;
  schedule?: TrainingTime[];
  teams?: string;
  membership?: string;
  founded?: number;
  affiliations?: string;
  open_to_members?: boolean;
  services?: ServiceItem[];
  service_kind?: "CLINICAL" | "WELLNESS";
  appointment_only?: boolean;
  home_visits?: boolean;
  specialties?: string;
  // Update 30: athletes (adults only, added by the athlete)
  athlete_sports?: string;
  athlete_event?: string;
  athlete_level?: AthleteLevel;
  athlete_team?: string;
  achievements?: Achievement[];
  personal_bests?: PersonalBest[];
  open_to_sponsors?: boolean;
  open_to_coaching?: boolean;
  athlete_self_confirmed?: boolean;
};

export type AthleteLevel = "SCHOOL" | "CLUB" | "DISTRICT" | "PROVINCIAL" | "NATIONAL" | "INTERNATIONAL";
export type Achievement = { competition: string; result?: string; year?: number; link?: string };
export type PersonalBest = { event: string; result: string; year?: number };

export const athleteLevelOptions: { value: AthleteLevel; label: string }[] = [
  { value: "SCHOOL", label: "School level (adult past pupil)" },
  { value: "CLUB", label: "Club level" },
  { value: "DISTRICT", label: "District level" },
  { value: "PROVINCIAL", label: "Provincial level" },
  { value: "NATIONAL", label: "National level" },
  { value: "INTERNATIONAL", label: "International level" },
];
export const ACHIEVEMENT_ROWS = 6;
export const BEST_ROWS = 4;

export type Programme = { name: string; ages?: string; schedule?: string; fee?: string };
export type TrainingTime = { day: string; times?: string; group?: string };
export type ServiceItem = { name: string; duration?: string; price?: string };

export const PROGRAMME_ROWS = 6;
export const SCHEDULE_ROWS = 7;
export const SERVICE_ROWS = 8;

export const audienceOptions = [
  { value: "KIDS", label: "Kids" },
  { value: "TEENS", label: "Teens" },
  { value: "ADULTS", label: "Adults" },
  { value: "SENIORS", label: "Seniors" },
  { value: "WOMEN_ONLY", label: "Women-only times" },
  { value: "BEGINNERS", label: "Beginners welcome" },
  { value: "DISABILITY_FRIENDLY", label: "Disability friendly" },
] as const;

export const facilityOptions = [
  { value: "PARKING", label: "Parking" },
  { value: "CHANGING_ROOMS", label: "Changing rooms" },
  { value: "SHOWERS", label: "Showers" },
  { value: "LOCKERS", label: "Lockers" },
  { value: "FLOODLIGHTS", label: "Floodlights" },
  { value: "AIR_CONDITIONING", label: "Air conditioning" },
  { value: "WHEELCHAIR_ACCESS", label: "Wheelchair access" },
  { value: "EQUIPMENT_HIRE", label: "Equipment hire" },
  { value: "DRINKING_WATER", label: "Drinking water" },
  { value: "FIRST_AID", label: "First aid" },
  { value: "CANTEEN", label: "Canteen or café" },
] as const;

export const levelOptions = [
  { value: "CHILDREN", label: "Children" },
  { value: "BEGINNERS", label: "Beginners" },
  { value: "INTERMEDIATE", label: "Intermediate" },
  { value: "COMPETITIVE", label: "Competitive" },
  { value: "ELITE", label: "Elite / national level" },
] as const;

export const languageOptions = [
  { value: "SINHALA", label: "Sinhala" },
  { value: "TAMIL", label: "Tamil" },
  { value: "ENGLISH", label: "English" },
] as const;

export const QUALIFICATION_ROWS = 4;

type Option = { readonly value: string; readonly label: string };

export function labelsFor(options: readonly Option[], values: string[] | undefined) {
  return (values ?? [])
    .map((value) => options.find((option) => option.value === value)?.label)
    .filter((label): label is string => Boolean(label));
}

/** Read the sections from the profile form. */
export function detailsFromForm(formData: FormData): ProfileDetails {
  const text = (key: string) => String(formData.get(key) ?? "").trim();
  const list = (key: string) => formData.getAll(key).map(String);
  const rows = <T extends Record<string, string | undefined>>(prefix: string, count: number, fields: string[], required: string) => {
    const out: T[] = [];
    for (let i = 0; i < count; i += 1) {
      const row: Record<string, string | undefined> = {};
      for (const field of fields) row[field] = text(`${prefix}_${field}_${i}`) || undefined;
      if (row[required]) out.push(row as T);
    }
    return out;
  };

  const qualifications: Qualification[] = [];
  for (let i = 0; i < QUALIFICATION_ROWS; i += 1) {
    const name = text(`qual_name_${i}`);
    if (!name) continue;
    const year = Number(text(`qual_year_${i}`));
    qualifications.push({
      name,
      issuer: text(`qual_issuer_${i}`) || undefined,
      year: Number.isInteger(year) && year > 1900 ? year : undefined,
      link: text(`qual_link_${i}`) || undefined,
      hidden: formData.get(`qual_hidden_${i}`) === "true" || undefined,
    });
  }

  return {
    audience: list("audience"),
    facilities: list("facilities"),
    courts: text("courts"),
    prices: text("prices"),
    booking_url: text("booking_url"),
    house_rules: text("house_rules"),
    levels: list("levels"),
    languages: list("languages"),
    experience: text("experience"),
    coaching_areas: text("coaching_areas"),
    online: formData.get("online") === "true",
    qualifications,
    works_with_children: formData.get("works_with_children") === "true",
    woman_coach: formData.get("woman_coach") === "true",
    name_si: text("name_si"),
    name_ta: text("name_ta"),
    about_si: String(formData.get("about_si") ?? "").trim(),
    about_ta: String(formData.get("about_ta") ?? "").trim(),
    tiktok_url: text("tiktok_url"),
    youtube_url: text("youtube_url"),
    strava_url: text("strava_url"),
    programmes: rows<Programme>("prog", PROGRAMME_ROWS, ["name", "ages", "schedule", "fee"], "name"),
    trial_available: formData.get("trial_available") === "true",
    enrolment: text("enrolment"),
    schedule: rows<TrainingTime>("sched", SCHEDULE_ROWS, ["day", "times", "group"], "day"),
    teams: text("teams"),
    membership: text("membership"),
    founded: Number(text("founded")) || undefined,
    affiliations: text("affiliations"),
    open_to_members: formData.get("open_to_members") === "true",
    services: rows<ServiceItem>("serv", SERVICE_ROWS, ["name", "duration", "price"], "name"),
    service_kind: (["CLINICAL", "WELLNESS"].includes(text("service_kind")) ? text("service_kind") : undefined) as ProfileDetails["service_kind"],
    appointment_only: formData.get("appointment_only") === "true",
    home_visits: formData.get("home_visits") === "true",
    specialties: text("specialties"),
    athlete_sports: text("athlete_sports"),
    athlete_event: text("athlete_event"),
    athlete_level: (athleteLevelOptions.some((o) => o.value === text("athlete_level")) ? text("athlete_level") : undefined) as AthleteLevel | undefined,
    athlete_team: text("athlete_team"),
    achievements: Array.from({ length: ACHIEVEMENT_ROWS }, (_, i) => ({
      competition: text(`ach_competition_${i}`),
      result: text(`ach_result_${i}`) || undefined,
      year: Number(text(`ach_year_${i}`)) || undefined,
      link: text(`ach_link_${i}`) || undefined,
    })).filter((a) => a.competition),
    personal_bests: Array.from({ length: BEST_ROWS }, (_, i) => ({
      event: text(`pb_event_${i}`),
      result: text(`pb_result_${i}`),
      year: Number(text(`pb_year_${i}`)) || undefined,
    })).filter((b) => b.event && b.result),
    open_to_sponsors: formData.get("open_to_sponsors") === "true",
    open_to_coaching: formData.get("open_to_coaching") === "true",
    athlete_self_confirmed: formData.get("athlete_self_confirmed") === "true",
  };
}

/** Which kinds of profile get which sections. */
export function sectionsFor(profileKind: string | null) {
  const place = profileKind === "FACILITY" || profileKind === "CLUB" || profileKind === "ACADEMY";
  const coach =
    profileKind === "PROFESSIONAL" ||
    profileKind === "HEALTH_PERFORMANCE_SERVICE" ||
    profileKind === "ACADEMY" ||
    profileKind === "TRAINING_PROGRAMME";
  // Update 29
  const academy = profileKind === "ACADEMY" || profileKind === "TRAINING_PROGRAMME";
  const club = profileKind === "CLUB" || profileKind === "ORGANIZATION";
  const health = profileKind === "HEALTH_PERFORMANCE_SERVICE";
  const athlete = profileKind === "PROFESSIONAL";
  return { place, coach, academy, club, health, athlete };
}

type CompletenessInput = {
  profile_kind: string | null;
  description: string | null;
  district: string | null;
  city: string | null;
  public_phone: string | null;
  whatsapp_number: string | null;
  opening_hours: string | null;
  facebook_url?: string | null;
  instagram_url?: string | null;
  website_url?: string | null;
  details?: ProfileDetails | null;
};

/** "Complete your profile": how many useful parts are filled in. */
export function profileCompleteness(input: CompletenessInput) {
  const d = input.details ?? {};
  const { place, coach } = sectionsFor(input.profile_kind);
  const items: { label: string; done: boolean }[] = [
    { label: "A description", done: Boolean(input.description && input.description.length >= 40) },
    { label: "Town or city", done: Boolean(input.city || input.district) },
    { label: "Phone or WhatsApp", done: Boolean(input.public_phone || input.whatsapp_number) },
    { label: "Opening hours", done: Boolean(input.opening_hours) },
    { label: "Website or social page", done: Boolean(input.website_url || input.facebook_url || input.instagram_url) },
    { label: "Who it is for", done: Boolean(d.audience?.length) },
  ];
  if (place) {
    items.push({ label: "Facilities", done: Boolean(d.facilities?.length) });
    items.push({ label: "Courts or spaces", done: Boolean(d.courts) });
  }
  if (place || coach) items.push({ label: "Prices", done: Boolean(d.prices) });
  const { academy, club, health } = sectionsFor(input.profile_kind);
  if (academy) items.push({ label: "Programmes", done: Boolean(d.programmes?.length) });
  if (club) items.push({ label: "Training times", done: Boolean(d.schedule?.length) });
  if (health) items.push({ label: "Services", done: Boolean(d.services?.length) });
  if (d.athlete_sports || d.athlete_level) items.push({ label: "Achievements", done: Boolean(d.achievements?.length) });
  if (coach) {
    items.push({ label: "Levels taught", done: Boolean(d.levels?.length) });
    items.push({ label: "Languages", done: Boolean(d.languages?.length) });
    items.push({ label: "Qualifications", done: Boolean(d.qualifications?.length) });
  }
  const done = items.filter((item) => item.done).length;
  return {
    percent: Math.round((done / items.length) * 100),
    missing: items.filter((item) => !item.done).map((item) => item.label),
  };
}

export function hasAnyDetails(d: ProfileDetails | null | undefined) {
  return Boolean(d && Object.keys(d).length > 0);
}

/** One line of text for the admin before / after table. */
export function detailsSummary(d: ProfileDetails | null | undefined): string | null {
  if (!d) return null;
  const parts = [
    labelsFor(audienceOptions, d.audience).join(", ") && `For: ${labelsFor(audienceOptions, d.audience).join(", ")}`,
    labelsFor(facilityOptions, d.facilities).join(", ") && `Facilities: ${labelsFor(facilityOptions, d.facilities).join(", ")}`,
    d.courts && `Courts: ${d.courts}`,
    d.prices && `Prices: ${d.prices}`,
    d.booking_url && `Booking: ${d.booking_url}`,
    d.house_rules && `Rules: ${d.house_rules}`,
    labelsFor(levelOptions, d.levels).join(", ") && `Levels: ${labelsFor(levelOptions, d.levels).join(", ")}`,
    labelsFor(languageOptions, d.languages).join(", ") && `Languages: ${labelsFor(languageOptions, d.languages).join(", ")}`,
    d.experience && `Experience: ${d.experience}`,
    (d.coaching_areas || d.online) && `Coaches: ${[d.coaching_areas, d.online ? "online too" : ""].filter(Boolean).join(", ")}`,
    d.works_with_children && "Works with children",
    d.woman_coach && "Woman coach available",
    d.name_si && `Sinhala name: ${d.name_si}`,
    d.name_ta && `Tamil name: ${d.name_ta}`,
    d.about_si && `Sinhala description: ${d.about_si}`,
    d.about_ta && `Tamil description: ${d.about_ta}`,
    d.programmes?.length &&
      `Programmes: ${d.programmes.map((p) => [p.name, p.ages, p.schedule, p.fee].filter(Boolean).join(" / ")).join("; ")}`,
    d.trial_available && "Trial session available",
    d.enrolment && `How to join: ${d.enrolment}`,
    d.schedule?.length && `Training: ${d.schedule.map((t) => [t.day, t.times, t.group].filter(Boolean).join(" ")).join("; ")}`,
    d.teams && `Teams: ${d.teams}`,
    d.membership && `Membership: ${d.membership}`,
    d.founded && `Founded: ${d.founded}`,
    d.affiliations && `Member of: ${d.affiliations}`,
    d.open_to_members && "Open to new members",
    d.services?.length && `Services: ${d.services.map((x) => [x.name, x.duration, x.price].filter(Boolean).join(" / ")).join("; ")}`,
    d.service_kind && `Kind: ${d.service_kind === "CLINICAL" ? "Clinical" : "Wellness"}`,
    d.appointment_only && "Appointment only",
    d.home_visits && "Home visits",
    d.specialties && `Specialties: ${d.specialties}`,
    (d.athlete_sports || d.athlete_level) &&
      `Athlete: ${[d.athlete_sports, d.athlete_event, d.athlete_level, d.athlete_team].filter(Boolean).join(" / ")}`,
    d.achievements?.length &&
      `Achievements: ${d.achievements.map((a) => [a.year, a.competition, a.result, a.link].filter(Boolean).join(" / ")).join("; ")}`,
    d.personal_bests?.length && `Personal bests: ${d.personal_bests.map((b) => [b.event, b.result, b.year].filter(Boolean).join(" ")).join("; ")}`,
    d.open_to_sponsors && "Open to sponsors",
    d.open_to_coaching && "Open to coaching others",
    [d.tiktok_url, d.youtube_url, d.strava_url].filter(Boolean).join(", ") &&
      `Links: ${[d.tiktok_url, d.youtube_url, d.strava_url].filter(Boolean).join(", ")}`,
    d.qualifications?.length &&
      `Qualifications: ${d.qualifications.map((q) => [q.name, q.issuer, q.year, q.link, q.hidden ? "(hidden)" : ""].filter(Boolean).join(" / ")).join("; ")}`,
  ].filter(Boolean);
  return parts.length ? parts.join("\n") : null;
}

/** Qualifications the owner chose to show. */
export function visibleQualifications(d: ProfileDetails | null | undefined) {
  return (d?.qualifications ?? []).filter((q) => !q.hidden);
}
