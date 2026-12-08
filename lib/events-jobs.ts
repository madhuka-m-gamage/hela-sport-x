import { connection } from "next/server";
import { createAuthServerClient } from "./supabase/auth-server";
import { createPublicServerClient } from "./supabase/server";

/* Update 28: events calendar and jobs. */

export const eventTypeLabels: Record<string, string> = {
  COMPETITION: "Competition",
  TOURNAMENT: "Tournament",
  RACE: "Race or run",
  COURSE: "Course",
  WORKSHOP: "Workshop",
  TRIAL: "Trials or selection",
  CAMP: "Camp",
  SEMINAR: "Seminar or conference",
  OTHER: "Other",
};

export const jobTypeLabels: Record<string, string> = {
  COACH: "Coach",
  TRAINER: "Trainer or instructor",
  LIFEGUARD: "Lifeguard",
  PHYSIO_THERAPIST: "Physio or therapist",
  ADMIN: "Office or admin",
  INTERNSHIP: "Internship",
  VOLUNTEER: "Volunteer",
  SCHOLARSHIP: "Scholarship",
  TRIALS: "Trials or selection",
  OTHER: "Other",
};

export const employmentLabels: Record<string, string> = {
  FULL_TIME: "Full time",
  PART_TIME: "Part time",
  CONTRACT: "Contract",
  VOLUNTEER: "Volunteer",
  NOT_APPLICABLE: "Not a job (scholarship or trials)",
};

type Organiser = { name: string; slug: string } | null;

export type SportsEvent = {
  id: string;
  slug: string;
  listing_id: string;
  title: string;
  description: string | null;
  event_type: string;
  sport: string | null;
  starts_at: string;
  ends_at: string | null;
  venue_name: string;
  district: string;
  city: string | null;
  price_text: string | null;
  registration_url: string | null;
  for_kids: boolean;
  status: string;
  review_message: string | null;
  created_at: string;
  organiser?: Organiser;
};

export type Job = {
  id: string;
  slug: string;
  listing_id: string;
  title: string;
  job_type: string;
  employment: string;
  district: string;
  city: string | null;
  description: string;
  requirements: string | null;
  pay_text: string | null;
  apply_url: string | null;
  apply_email: string | null;
  apply_whatsapp: string | null;
  closes_on: string;
  works_with_children: boolean;
  status: string;
  review_message: string | null;
  created_at: string;
  organiser?: Organiser;
};

const EVENT_COLUMNS =
  "id, slug, listing_id, title, description, event_type, sport, starts_at, ends_at, venue_name, district, city, price_text, registration_url, for_kids, status, review_message, created_at, organiser:directory_listings!events_listing_id_fkey(name, slug)";
const JOB_COLUMNS =
  "id, slug, listing_id, title, job_type, employment, district, city, description, requirements, pay_text, apply_url, apply_email, apply_whatsapp, closes_on, works_with_children, status, review_message, created_at, organiser:directory_listings!jobs_listing_id_fkey(name, slug)";

export function sriLankaDate(iso: string, withTime = true) {
  return new Date(iso).toLocaleString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime && { hour: "2-digit", minute: "2-digit" }),
    timeZone: "Asia/Colombo",
  });
}

export async function getUpcomingEvents(filters: { district?: string; type?: string; q?: string; limit?: number } = {}) {
  await connection(); // uses the current time, so it is worked out for each visit
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  let query = supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .gte("starts_at", new Date(Date.now() - 12 * 3600 * 1000).toISOString())
    .order("starts_at", { ascending: true })
    .limit(filters.limit ?? 200);
  if (filters.district) query = query.eq("district", filters.district);
  if (filters.type) query = query.eq("event_type", filters.type);
  const { data } = await query;
  let rows = (data ?? []) as unknown as SportsEvent[];
  if (filters.q) {
    const q = filters.q.toLowerCase();
    rows = rows.filter((e) => [e.title, e.sport, e.venue_name, e.city, e.organiser?.name].join(" ").toLowerCase().includes(q));
  }
  return rows;
}

export async function getEventBySlug(slug: string) {
  const supabase = createPublicServerClient();
  if (!supabase) return null;
  const { data } = await supabase.from("events").select(EVENT_COLUMNS).eq("slug", slug).maybeSingle();
  return (data ?? null) as unknown as SportsEvent | null;
}

export async function getOpenJobs(filters: { district?: string; type?: string; q?: string } = {}) {
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  let query = supabase.from("jobs").select(JOB_COLUMNS).order("created_at", { ascending: false }).limit(200);
  if (filters.district) query = query.eq("district", filters.district);
  if (filters.type) query = query.eq("job_type", filters.type);
  const { data } = await query;
  let rows = (data ?? []) as unknown as Job[];
  if (filters.q) {
    const q = filters.q.toLowerCase();
    rows = rows.filter((j) => [j.title, j.description, j.city, j.organiser?.name].join(" ").toLowerCase().includes(q));
  }
  return rows;
}

export async function getJobBySlug(slug: string) {
  const supabase = createPublicServerClient();
  if (!supabase) return null;
  const { data } = await supabase.from("jobs").select(JOB_COLUMNS).eq("slug", slug).maybeSingle();
  return (data ?? null) as unknown as Job | null;
}

/** Public: events and jobs of one profile. */
export async function getListingEventsAndJobs(listingId: string | null) {
  if (!listingId) return { events: [] as SportsEvent[], jobs: [] as Job[] };
  await connection();
  const supabase = createPublicServerClient();
  if (!supabase) return { events: [], jobs: [] };
  const [{ data: events }, { data: jobs }] = await Promise.all([
    supabase
      .from("events")
      .select(EVENT_COLUMNS)
      .eq("listing_id", listingId)
      .gte("starts_at", new Date(Date.now() - 12 * 3600 * 1000).toISOString())
      .order("starts_at")
      .limit(10),
    supabase.from("jobs").select(JOB_COLUMNS).eq("listing_id", listingId).order("created_at", { ascending: false }).limit(10),
  ]);
  return { events: (events ?? []) as unknown as SportsEvent[], jobs: (jobs ?? []) as unknown as Job[] };
}

/** Owner: all events and jobs of a profile, any status. */
export async function getManagerEventsAndJobs(listingId: string) {
  const supabase = await createAuthServerClient();
  const [{ data: events }, { data: jobs }] = await Promise.all([
    supabase.from("events").select(EVENT_COLUMNS).eq("listing_id", listingId).order("starts_at", { ascending: false }).limit(50),
    supabase.from("jobs").select(JOB_COLUMNS).eq("listing_id", listingId).order("created_at", { ascending: false }).limit(50),
  ]);
  return { events: (events ?? []) as unknown as SportsEvent[], jobs: (jobs ?? []) as unknown as Job[] };
}

/** Administrator: everything waiting for review. */
export async function getPendingEventsAndJobs() {
  const supabase = await createAuthServerClient();
  const [{ data: events }, { data: jobs }] = await Promise.all([
    supabase.from("events").select(EVENT_COLUMNS).eq("status", "PENDING").order("created_at"),
    supabase.from("jobs").select(JOB_COLUMNS).eq("status", "PENDING").order("created_at"),
  ]);
  return { events: (events ?? []) as unknown as SportsEvent[], jobs: (jobs ?? []) as unknown as Job[] };
}
