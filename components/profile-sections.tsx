import {
  athleteLevelOptions,
  audienceOptions,
  facilityOptions,
  labelsFor,
  languageOptions,
  levelOptions,
  visibleQualifications,
  type ProfileDetails,
} from "../lib/profile-details";

/*
 * Update 26 / 26b: the profile sections on a public profile, in parts so
 * the profile page can put each part under its own tab. Everything here
 * is written by the owner, so it is marked "Self-reported". A part with
 * nothing filled in shows nothing.
 */

const card = "scroll-mt-28 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6";

function Chips({ title, items, colour }: { title: string; items: string[]; colour: string }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="text-sm font-bold text-slate-800">{title}</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {items.map((item) => (
          <li key={item} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${colour}`}>
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function TextRows({ rows }: { rows: [string, string | undefined][] }) {
  const filled = rows.filter(([, value]) => value) as [string, string][];
  if (filled.length === 0) return null;
  return (
    <dl className="mt-5 space-y-3 text-sm">
      {filled.map(([label, value]) => (
        <div key={label}>
          <dt className="font-bold text-slate-800">{label}</dt>
          <dd className="mt-0.5 whitespace-pre-line leading-6 text-slate-700">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function SelfReported() {
  return <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">Self-reported</span>;
}

/* ---------- What they offer (Overview tab) ---------- */
export function hasOffer(d?: ProfileDetails | null) {
  return Boolean(d && (d.audience?.length || d.facilities?.length || d.courts || d.house_rules || d.works_with_children || d.woman_coach));
}

export function OfferSection({ details }: { details?: ProfileDetails | null }) {
  const d = details ?? {};
  if (!hasOffer(d)) return null;
  const audience = labelsFor(audienceOptions, d.audience);
  if (d.woman_coach) audience.push("Woman coach available");
  if (d.works_with_children) audience.push("Works with children");
  return (
    <section id="offer" className={card} aria-labelledby="offer-heading">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="offer-heading" className="text-lg font-extrabold text-slate-900">What they offer</h2>
        <SelfReported />
      </div>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <Chips title="Who it is for" items={audience} colour="bg-sky-50 text-sky-900" />
        <Chips title="Facilities" items={labelsFor(facilityOptions, d.facilities)} colour="bg-emerald-50 text-emerald-900" />
      </div>
      <TextRows rows={[["Courts and spaces", d.courts], ["House rules", d.house_rules]]} />
    </section>
  );
}

/* ---------- Prices and booking ---------- */
export function hasPrices(d?: ProfileDetails | null) {
  return Boolean(d && (d.prices || d.booking_url));
}

export function PricesSection({ details }: { details?: ProfileDetails | null }) {
  const d = details ?? {};
  if (!hasPrices(d)) return null;
  return (
    <section id="prices" className={card} aria-labelledby="prices-heading">
      <h2 id="prices-heading" className="text-lg font-extrabold text-slate-900">Prices and booking</h2>
      {d.prices && <p className="mt-3 text-base leading-7 text-slate-800">{d.prices}</p>}
      {d.booking_url && (
        <a
          href={d.booking_url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="mt-4 flex min-h-12 items-center justify-center rounded-2xl bg-emerald-700 px-5 text-sm font-bold text-white transition hover:bg-emerald-800"
        >
          Book online
        </a>
      )}
      <p className="mt-3 text-xs text-slate-500">
        Prices are given by the owner and may change. {d.booking_url ? "Booking opens their own website." : ""}
      </p>
    </section>
  );
}

/* ---------- Coach info and qualifications ---------- */
export function hasCoach(d?: ProfileDetails | null) {
  return Boolean(
    d && (d.levels?.length || d.languages?.length || d.experience || d.coaching_areas || d.online || visibleQualifications(d).length),
  );
}

export function CoachSection({ details }: { details?: ProfileDetails | null }) {
  const d = details ?? {};
  if (!hasCoach(d)) return null;
  const qualifications = visibleQualifications(d);
  return (
    <section id="coach" className={card} aria-labelledby="coach-heading">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="coach-heading" className="text-lg font-extrabold text-slate-900">Coaching and qualifications</h2>
        <SelfReported />
      </div>
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <Chips title="Levels taught" items={labelsFor(levelOptions, d.levels)} colour="bg-amber-50 text-amber-900" />
        <Chips title="Languages" items={labelsFor(languageOptions, d.languages)} colour="bg-violet-50 text-violet-900" />
      </div>
      <TextRows
        rows={[
          ["Experience", d.experience],
          ["Where they coach", [d.coaching_areas, d.online ? "Online sessions too" : ""].filter(Boolean).join(". ") || undefined],
        ]}
      />
      {qualifications.length > 0 && (
        <div className="mt-5">
          <h3 className="text-sm font-bold text-slate-800">Qualifications</h3>
          <ul className="mt-2 grid gap-3 sm:grid-cols-2">
            {qualifications.map((q, i) => (
              <li key={`${q.name}-${i}`} className="rounded-2xl border border-slate-200 p-4">
                <p className="font-extrabold text-slate-900">{q.name}</p>
                {(q.issuer || q.year) && (
                  <p className="mt-1 text-sm text-slate-600">{[q.issuer, q.year].filter(Boolean).join(" · ")}</p>
                )}
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">Added by the owner</span>
                  {q.link && (
                    <a href={q.link} target="_blank" rel="noopener noreferrer nofollow" className="text-sm font-bold text-emerald-800 underline">
                      See certificate
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">HELASPORTX has not checked these qualifications.</p>
        </div>
      )}
    </section>
  );
}

/* ---------- Update 29: academies, clubs, health services ---------- */

function Table({ head, rows }: { head: string[]; rows: (string | undefined)[][] }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            {head.map((h) => <th key={h} scope="col" className="py-2 pr-3 font-bold">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b border-slate-100 align-top">
              {row.map((cell, j) => (
                <td key={j} className={`py-2.5 pr-3 ${j === 0 ? "font-semibold text-slate-900" : "text-slate-700"}`}>{cell ?? ""}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function hasProgrammes(d?: ProfileDetails | null) {
  return Boolean(d && (d.programmes?.length || d.enrolment || d.trial_available));
}

export function ProgrammesSection({ details }: { details?: ProfileDetails | null }) {
  const d = details ?? {};
  if (!hasProgrammes(d)) return null;
  return (
    <section id="programmes" className={card} aria-labelledby="programmes-heading">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="programmes-heading" className="text-lg font-extrabold text-slate-900">Programmes and classes</h2>
        <SelfReported />
        {d.trial_available && (
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">Trial session available</span>
        )}
      </div>
      {d.programmes?.length ? (
        <Table head={["Programme", "Ages", "Days and times", "Fee"]} rows={d.programmes.map((p) => [p.name, p.ages, p.schedule, p.fee])} />
      ) : null}
      <TextRows rows={[["How to join", d.enrolment]]} />
    </section>
  );
}

export function hasClub(d?: ProfileDetails | null) {
  return Boolean(d && (d.schedule?.length || d.teams || d.membership || d.founded || d.affiliations || d.open_to_members));
}

export function ClubSection({ details }: { details?: ProfileDetails | null }) {
  const d = details ?? {};
  if (!hasClub(d)) return null;
  return (
    <section id="club" className={card} aria-labelledby="club-heading">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="club-heading" className="text-lg font-extrabold text-slate-900">Training and membership</h2>
        <SelfReported />
        {d.open_to_members && (
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">Welcomes new members</span>
        )}
      </div>
      {d.schedule?.length ? (
        <Table head={["Day", "Time", "Group"]} rows={d.schedule.map((t) => [t.day, t.times, t.group])} />
      ) : null}
      <TextRows
        rows={[
          ["Teams", d.teams],
          ["Membership", d.membership],
          ["Founded", d.founded ? String(d.founded) : undefined],
          ["Member of", d.affiliations],
        ]}
      />
    </section>
  );
}

export function hasServices(d?: ProfileDetails | null) {
  return Boolean(d && (d.services?.length || d.specialties || d.service_kind || d.appointment_only || d.home_visits));
}

export function ServicesSection({ details }: { details?: ProfileDetails | null }) {
  const d = details ?? {};
  if (!hasServices(d)) return null;
  return (
    <section id="services" className={card} aria-labelledby="services-heading">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="services-heading" className="text-lg font-extrabold text-slate-900">Services</h2>
        <SelfReported />
        {d.service_kind && (
          <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-900">
            {d.service_kind === "CLINICAL" ? "Clinical service" : "Wellness service"}
          </span>
        )}
        {d.appointment_only && <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">By appointment</span>}
        {d.home_visits && <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">Home visits</span>}
      </div>
      {d.services?.length ? (
        <Table head={["Service", "Time", "Price"]} rows={d.services.map((x) => [x.name, x.duration, x.price])} />
      ) : null}
      <TextRows rows={[["Specialties", d.specialties]]} />
      {d.service_kind === "CLINICAL" && (
        <p className="mt-4 rounded-xl bg-sky-50 p-3 text-xs leading-5 text-sky-950">
          For treatment of injuries or medical problems, ask to see the
          practitioner&apos;s professional registration before your first visit.
          HELASPORTX has not checked registrations unless the profile says
          &quot;Verified&quot;.
        </p>
      )}
    </section>
  );
}

/* ---------- Update 30: athletes ---------- */
export function hasAthlete(d?: ProfileDetails | null) {
  return Boolean(d && d.athlete_self_confirmed && (d.athlete_sports || d.athlete_level || d.achievements?.length || d.personal_bests?.length));
}

export function AthleteSection({ details }: { details?: ProfileDetails | null }) {
  const d = details ?? {};
  if (!hasAthlete(d)) return null;
  const level = athleteLevelOptions.find((o) => o.value === d.athlete_level)?.label;
  return (
    <section id="athlete" className={card} aria-labelledby="athlete-heading">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="athlete-heading" className="text-lg font-extrabold text-slate-900">Athlete</h2>
        <SelfReported />
        {d.open_to_sponsors && <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-orange-900">Open to sponsors</span>}
        {d.open_to_coaching && <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">Also coaches</span>}
      </div>
      <TextRows
        rows={[
          ["Sport", [d.athlete_sports, d.athlete_event].filter(Boolean).join(" · ") || undefined],
          ["Highest level", level],
          ["Team or club", d.athlete_team],
        ]}
      />
      {d.achievements?.length ? (
        <div className="mt-5">
          <h3 className="text-sm font-bold text-slate-800">Achievements</h3>
          <ul className="mt-2 space-y-2">
            {d.achievements.map((a, i) => (
              <li key={i} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-2xl border border-slate-200 p-3 text-sm">
                {a.year && <span className="font-display text-base font-bold text-emerald-800">{a.year}</span>}
                <span className="font-semibold text-slate-900">{a.competition}</span>
                {a.result && <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900">{a.result}</span>}
                {a.link ? (
                  <a href={a.link} target="_blank" rel="noopener noreferrer nofollow" className="ml-auto text-xs font-bold text-emerald-800 underline">
                    See source
                  </a>
                ) : (
                  <span className="ml-auto text-xs text-slate-500">No source link</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {d.personal_bests?.length ? (
        <Table head={["Personal best", "Result", "Year"]} rows={d.personal_bests.map((b) => [b.event, b.result, b.year ? String(b.year) : undefined])} />
      ) : null}
      <p className="mt-3 text-xs text-slate-500">
        Added by the athlete. HELASPORTX has not checked these results unless
        the profile says &quot;Verified&quot;.
      </p>
    </section>
  );
}

/* ---------- Sinhala and Tamil description ---------- */
export function OtherLanguages({ details }: { details?: ProfileDetails | null }) {
  const d = details ?? {};
  if (!d.about_si && !d.about_ta) return null;
  return (
    <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
      {d.about_si && (
        <p lang="si" className="whitespace-pre-line text-base leading-7 text-slate-700">{d.about_si}</p>
      )}
      {d.about_ta && (
        <p lang="ta" className="whitespace-pre-line text-base leading-7 text-slate-700">{d.about_ta}</p>
      )}
    </div>
  );
}

/* All parts together (used for the preview before sending). */
export default function ProfileSections({ details }: { details?: ProfileDetails | null }) {
  return (
    <div className="mt-6 space-y-4">
      <OfferSection details={details} />
      <ProgrammesSection details={details} />
      <ClubSection details={details} />
      <ServicesSection details={details} />
      <AthleteSection details={details} />
      <PricesSection details={details} />
      <CoachSection details={details} />
    </div>
  );
}
