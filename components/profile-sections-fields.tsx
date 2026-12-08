import {
  ACHIEVEMENT_ROWS,
  athleteLevelOptions,
  audienceOptions,
  BEST_ROWS,
  facilityOptions,
  languageOptions,
  levelOptions,
  PROGRAMME_ROWS,
  QUALIFICATION_ROWS,
  SCHEDULE_ROWS,
  SERVICE_ROWS,
  type ProfileDetails,
} from "../lib/profile-details";

/*
 * Update 26b: the profile section boxes. Used in the full profile form
 * and on the "Quick edit" page. Field names are read by detailsFromForm().
 */

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100";
const labelClass = "block text-sm font-bold text-slate-800";
const hintClass = "mt-1 text-xs leading-5 text-slate-500";

function CheckboxGroup({
  name,
  options,
  selected,
}: {
  name: string;
  options: readonly { value: string; label: string }[];
  selected: string[] | undefined;
}) {
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {options.map((option) => (
        <label
          key={option.value}
          className="flex cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50"
        >
          <input
            type="checkbox"
            name={name}
            value={option.value}
            defaultChecked={selected?.includes(option.value)}
            className="accent-emerald-700"
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

function YesNo({ name, checked, label }: { name: string; checked?: boolean; label: string }) {
  return (
    <label className="mt-3 flex items-center gap-2 text-sm text-slate-800">
      <input type="checkbox" name={name} value="true" defaultChecked={Boolean(checked)} className="accent-emerald-700" />
      {label}
    </label>
  );
}

export default function ProfileSectionsFields({
  details,
  sections,
}: {
  details: ProfileDetails;
  sections: { place: boolean; coach: boolean; academy?: boolean; club?: boolean; health?: boolean; athlete?: boolean };
}) {
  const box = "rounded-2xl border border-slate-200 bg-white p-4";
  const title = "cursor-pointer font-bold text-slate-900";
  return (
    <>
      <details open className={box}>
        <summary className={title}>Who is it for?</summary>
        <CheckboxGroup name="audience" options={audienceOptions} selected={details.audience} />
        <YesNo name="works_with_children" checked={details.works_with_children} label="We coach or work with children (under 18)" />
        <YesNo name="woman_coach" checked={details.woman_coach} label="A woman coach or trainer is available" />
        <p className={hintClass}>
          If you work with children, parents will see a short safety note on
          your profile. This is for everyone&apos;s protection.
        </p>
      </details>

      <details open={sections.place} className={box}>
        <summary className={title}>For places and venues (gym, court, pool, ground)</summary>
        <p className={`${labelClass} mt-4`}>Facilities</p>
        <CheckboxGroup name="facilities" options={facilityOptions} selected={details.facilities} />
        <label className="mt-4 block">
          <span className={labelClass}>Courts, pitches or spaces</span>
          <input name="courts" maxLength={200} defaultValue={details.courts ?? ""} placeholder="For example: 3 badminton courts, 1 futsal pitch, 25 m pool" className={inputClass} />
        </label>
        <label className="mt-4 block">
          <span className={labelClass}>House rules</span>
          <textarea name="house_rules" maxLength={300} rows={2} defaultValue={details.house_rules ?? ""} placeholder="For example: non-marking shoes only, swimming caps required" className={inputClass} />
        </label>
      </details>

      <details open={sections.coach} className={box}>
        <summary className={title}>For coaches, trainers and services</summary>
        <p className={`${labelClass} mt-4`}>Levels you teach</p>
        <CheckboxGroup name="levels" options={levelOptions} selected={details.levels} />
        <p className={`${labelClass} mt-4`}>Languages you coach in</p>
        <CheckboxGroup name="languages" options={languageOptions} selected={details.languages} />
        <label className="mt-4 block">
          <span className={labelClass}>Experience</span>
          <textarea name="experience" maxLength={300} rows={2} defaultValue={details.experience ?? ""} placeholder="For example: 8 years coaching school teams, former district player" className={inputClass} />
        </label>
        <label className="mt-4 block">
          <span className={labelClass}>Where you coach</span>
          <input name="coaching_areas" maxLength={150} defaultValue={details.coaching_areas ?? ""} placeholder="For example: Matale and Kandy, home visits possible" className={inputClass} />
        </label>
        <YesNo name="online" checked={details.online} label="I also coach online" />

        <p className={`${labelClass} mt-5`}>Qualifications and certificates</p>
        <p className={hintClass}>
          Anyone can see these on your profile, marked &quot;Added by the
          owner&quot;. Tick &quot;Hide&quot; to keep one saved but not shown. Add a
          public link if one exists. Never show ID numbers, your home address
          or date of birth.
        </p>
        <div className="mt-2 space-y-3">
          {Array.from({ length: QUALIFICATION_ROWS }, (_, i) => {
            const q = details.qualifications?.[i];
            return (
              <div key={i} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-[2fr_2fr_1fr]">
                <input name={`qual_name_${i}`} maxLength={120} defaultValue={q?.name ?? ""} placeholder="Qualification, e.g. Level 1 coaching certificate" aria-label={`Qualification ${i + 1}`} className={inputClass} />
                <input name={`qual_issuer_${i}`} maxLength={120} defaultValue={q?.issuer ?? ""} placeholder="Given by" aria-label={`Qualification ${i + 1} given by`} className={inputClass} />
                <input name={`qual_year_${i}`} inputMode="numeric" maxLength={4} defaultValue={q?.year ?? ""} placeholder="Year" aria-label={`Qualification ${i + 1} year`} className={inputClass} />
                <input name={`qual_link_${i}`} type="url" maxLength={300} defaultValue={q?.link ?? ""} placeholder="Public link (optional), https://" aria-label={`Qualification ${i + 1} link`} className={`${inputClass} sm:col-span-2`} />
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" name={`qual_hidden_${i}`} value="true" defaultChecked={Boolean(q?.hidden)} className="accent-emerald-700" />
                  Hide
                </label>
              </div>
            );
          })}
        </div>
      </details>

      <details open={Boolean(sections.academy || details.programmes?.length)} className={box}>
        <summary className={title}>For academies and training programmes</summary>
        <p className={hintClass}>Your programmes or classes, for example &quot;Junior cricket, ages 8 to 12, Sat and Sun 7 to 10 am, LKR 3,000 a month&quot;.</p>
        <div className="mt-3 space-y-2">
          {Array.from({ length: PROGRAMME_ROWS }, (_, i) => {
            const row = details.programmes?.[i];
            return (
              <div key={i} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-4">
                <input name={`prog_name_${i}`} maxLength={80} defaultValue={row?.name ?? ""} placeholder="Programme name" aria-label={`Programme ${i + 1} name`} className={inputClass} />
                <input name={`prog_ages_${i}`} maxLength={40} defaultValue={row?.ages ?? ""} placeholder="Ages" aria-label={`Programme ${i + 1} ages`} className={inputClass} />
                <input name={`prog_schedule_${i}`} maxLength={80} defaultValue={row?.schedule ?? ""} placeholder="Days and times" aria-label={`Programme ${i + 1} days and times`} className={inputClass} />
                <input name={`prog_fee_${i}`} maxLength={60} defaultValue={row?.fee ?? ""} placeholder="Fee" aria-label={`Programme ${i + 1} fee`} className={inputClass} />
              </div>
            );
          })}
        </div>
        <YesNo name="trial_available" checked={details.trial_available} label="A free or paid trial session is available" />
        <label className="mt-4 block">
          <span className={labelClass}>How to join</span>
          <textarea name="enrolment" maxLength={300} rows={2} defaultValue={details.enrolment ?? ""} placeholder="For example: come to a trial session, then register at the office" className={inputClass} />
        </label>
      </details>

      <details open={Boolean(sections.club || details.schedule?.length)} className={box}>
        <summary className={title}>For clubs and organisations</summary>
        <p className={`${labelClass} mt-4`}>Training times</p>
        <div className="mt-2 space-y-2">
          {Array.from({ length: SCHEDULE_ROWS }, (_, i) => {
            const row = details.schedule?.[i];
            return (
              <div key={i} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-3">
                <input name={`sched_day_${i}`} maxLength={20} defaultValue={row?.day ?? ""} placeholder="Day, e.g. Monday" aria-label={`Training ${i + 1} day`} className={inputClass} />
                <input name={`sched_times_${i}`} maxLength={60} defaultValue={row?.times ?? ""} placeholder="Time, e.g. 5 to 7 pm" aria-label={`Training ${i + 1} time`} className={inputClass} />
                <input name={`sched_group_${i}`} maxLength={60} defaultValue={row?.group ?? ""} placeholder="Group, e.g. Under 15" aria-label={`Training ${i + 1} group`} className={inputClass} />
              </div>
            );
          })}
        </div>
        <label className="mt-4 block">
          <span className={labelClass}>Teams or divisions</span>
          <input name="teams" maxLength={300} defaultValue={details.teams ?? ""} placeholder="For example: Under 15, Under 17, Seniors, Women's team" className={inputClass} />
        </label>
        <label className="mt-4 block">
          <span className={labelClass}>Membership</span>
          <textarea name="membership" maxLength={300} rows={2} defaultValue={details.membership ?? ""} placeholder="For example: yearly membership LKR 5,000, students LKR 2,500" className={inputClass} />
        </label>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Founded (year)</span>
            <input name="founded" inputMode="numeric" maxLength={4} defaultValue={details.founded ?? ""} className={inputClass} />
          </label>
          <label className="block">
            <span className={labelClass}>Member of (federation or league)</span>
            <input name="affiliations" maxLength={200} defaultValue={details.affiliations ?? ""} className={inputClass} />
          </label>
        </div>
        <p className={hintClass}>Only write memberships you really have. Profiles show them as &quot;Self-reported&quot;.</p>
        <YesNo name="open_to_members" checked={details.open_to_members} label="We welcome new members" />
      </details>

      <details open={Boolean(sections.health || details.services?.length)} className={box}>
        <summary className={title}>For health and recovery services</summary>
        <fieldset className="mt-3">
          <legend className={labelClass}>Kind of service</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {[
              ["CLINICAL", "Clinical (physiotherapy, sports medicine, rehabilitation)"],
              ["WELLNESS", "Wellness (massage, yoga, recovery, nutrition coaching)"],
            ].map(([value, text]) => (
              <label key={value} className="flex cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50">
                <input type="radio" name="service_kind" value={value} defaultChecked={details.service_kind === value} className="accent-emerald-700" />
                {text}
              </label>
            ))}
          </div>
        </fieldset>
        <p className={`${labelClass} mt-4`}>Services</p>
        <div className="mt-2 space-y-2">
          {Array.from({ length: SERVICE_ROWS }, (_, i) => {
            const row = details.services?.[i];
            return (
              <div key={i} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-[2fr_1fr_1fr]">
                <input name={`serv_name_${i}`} maxLength={80} defaultValue={row?.name ?? ""} placeholder="Service, e.g. Sports massage" aria-label={`Service ${i + 1}`} className={inputClass} />
                <input name={`serv_duration_${i}`} maxLength={30} defaultValue={row?.duration ?? ""} placeholder="Time, e.g. 60 min" aria-label={`Service ${i + 1} time`} className={inputClass} />
                <input name={`serv_price_${i}`} maxLength={60} defaultValue={row?.price ?? ""} placeholder="Price" aria-label={`Service ${i + 1} price`} className={inputClass} />
              </div>
            );
          })}
        </div>
        <label className="mt-4 block">
          <span className={labelClass}>Specialties</span>
          <input name="specialties" maxLength={300} defaultValue={details.specialties ?? ""} placeholder="For example: knee and ankle injuries, back pain, recovery after matches" className={inputClass} />
        </label>
        <YesNo name="appointment_only" checked={details.appointment_only} label="By appointment only" />
        <YesNo name="home_visits" checked={details.home_visits} label="Home visits possible" />
      </details>

      <details open={Boolean(details.athlete_sports || details.athlete_level || details.achievements?.length)} className={box}>
        <summary className={title}>For athletes (adults only)</summary>
        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-950">
          Athlete profiles are only for athletes aged 18 or older, filled in by
          the athlete themselves. We do not list children. Parents or coaches
          must not create a profile for an athlete.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Sport(s)</span>
            <input name="athlete_sports" maxLength={100} defaultValue={details.athlete_sports ?? ""} placeholder="For example: Athletics" className={inputClass} />
          </label>
          <label className="block">
            <span className={labelClass}>Event or position</span>
            <input name="athlete_event" maxLength={100} defaultValue={details.athlete_event ?? ""} placeholder="For example: 400 m, or fast bowler" className={inputClass} />
          </label>
          <label className="block">
            <span className={labelClass}>Highest level</span>
            <select name="athlete_level" defaultValue={details.athlete_level ?? ""} className={inputClass}>
              <option value="">Choose</option>
              {athleteLevelOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>Current team or club</span>
            <input name="athlete_team" maxLength={120} defaultValue={details.athlete_team ?? ""} className={inputClass} />
          </label>
        </div>

        <p className={`${labelClass} mt-5`}>Achievements</p>
        <p className={hintClass}>Add a public link (news, results page) when you have one. It helps people trust it.</p>
        <div className="mt-2 space-y-2">
          {Array.from({ length: ACHIEVEMENT_ROWS }, (_, i) => {
            const row = details.achievements?.[i];
            return (
              <div key={i} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-[80px_2fr_1fr]">
                <input name={`ach_year_${i}`} inputMode="numeric" maxLength={4} defaultValue={row?.year ?? ""} placeholder="Year" aria-label={`Achievement ${i + 1} year`} className={inputClass} />
                <input name={`ach_competition_${i}`} maxLength={100} defaultValue={row?.competition ?? ""} placeholder="Competition" aria-label={`Achievement ${i + 1} competition`} className={inputClass} />
                <input name={`ach_result_${i}`} maxLength={80} defaultValue={row?.result ?? ""} placeholder="Result, e.g. Gold" aria-label={`Achievement ${i + 1} result`} className={inputClass} />
                <input name={`ach_link_${i}`} type="url" maxLength={300} defaultValue={row?.link ?? ""} placeholder="Public link (optional), https://" aria-label={`Achievement ${i + 1} link`} className={`${inputClass} sm:col-span-3`} />
              </div>
            );
          })}
        </div>

        <p className={`${labelClass} mt-5`}>Personal bests</p>
        <div className="mt-2 space-y-2">
          {Array.from({ length: BEST_ROWS }, (_, i) => {
            const row = details.personal_bests?.[i];
            return (
              <div key={i} className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-[2fr_1fr_80px]">
                <input name={`pb_event_${i}`} maxLength={60} defaultValue={row?.event ?? ""} placeholder="Event, e.g. 400 m" aria-label={`Personal best ${i + 1} event`} className={inputClass} />
                <input name={`pb_result_${i}`} maxLength={40} defaultValue={row?.result ?? ""} placeholder="Result, e.g. 47.10" aria-label={`Personal best ${i + 1} result`} className={inputClass} />
                <input name={`pb_year_${i}`} inputMode="numeric" maxLength={4} defaultValue={row?.year ?? ""} placeholder="Year" aria-label={`Personal best ${i + 1} year`} className={inputClass} />
              </div>
            );
          })}
        </div>
        <p className={hintClass}>Certificates and coaching qualifications go in the coaching box above (you can hide each one).</p>

        <YesNo name="open_to_sponsors" checked={details.open_to_sponsors} label="I am open to sponsors" />
        <YesNo name="open_to_coaching" checked={details.open_to_coaching} label="I also coach or give sessions" />
        <label className="mt-4 flex items-start gap-2 rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-800">
          <input type="checkbox" name="athlete_self_confirmed" value="true" defaultChecked={Boolean(details.athlete_self_confirmed)} className="mt-1 accent-emerald-700" />
          <span>
            I am the athlete in this profile, I am 18 or older, and I agree to
            show this athlete information publicly. I can change or remove it
            at any time.
          </span>
        </label>
      </details>

      <details open className={box}>
        <summary className={title}>Prices and booking</summary>
        <label className="mt-4 block">
          <span className={labelClass}>Prices</span>
          <input name="prices" maxLength={120} defaultValue={details.prices ?? ""} placeholder="For example: from LKR 1,500 per hour, monthly LKR 6,000" className={inputClass} />
        </label>
        <label className="mt-4 block">
          <span className={labelClass}>Online booking link</span>
          <input name="booking_url" type="url" maxLength={300} defaultValue={details.booking_url ?? ""} placeholder="https://" className={inputClass} />
          <p className={hintClass}>Adds a &quot;Book online&quot; button that opens your own booking page.</p>
        </label>
      </details>

      <details open={Boolean(details.name_si || details.name_ta || details.about_si || details.about_ta)} className={box}>
        <summary className={title}>සිංහල / தமிழ் (Sinhala and Tamil)</summary>
        <p className={hintClass}>People can also find you when they search in Sinhala or Tamil.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Name in Sinhala</span>
            <input name="name_si" lang="si" maxLength={120} defaultValue={details.name_si ?? ""} className={inputClass} />
          </label>
          <label className="block">
            <span className={labelClass}>Name in Tamil</span>
            <input name="name_ta" lang="ta" maxLength={120} defaultValue={details.name_ta ?? ""} className={inputClass} />
          </label>
        </div>
        <label className="mt-4 block">
          <span className={labelClass}>Description in Sinhala</span>
          <textarea name="about_si" lang="si" maxLength={1500} rows={3} defaultValue={details.about_si ?? ""} className={inputClass} />
        </label>
        <label className="mt-4 block">
          <span className={labelClass}>Description in Tamil</span>
          <textarea name="about_ta" lang="ta" maxLength={1500} rows={3} defaultValue={details.about_ta ?? ""} className={inputClass} />
        </label>
      </details>

      <details open={Boolean(details.tiktok_url || details.youtube_url || details.strava_url)} className={box}>
        <summary className={title}>More social links</summary>
        <p className={hintClass}>Facebook, Instagram and WhatsApp go in the contact details part.</p>
        <label className="mt-3 block">
          <span className={labelClass}>TikTok</span>
          <input name="tiktok_url" type="url" maxLength={300} defaultValue={details.tiktok_url ?? ""} placeholder="https://www.tiktok.com/@yourname" className={inputClass} />
        </label>
        <label className="mt-3 block">
          <span className={labelClass}>YouTube</span>
          <input name="youtube_url" type="url" maxLength={300} defaultValue={details.youtube_url ?? ""} placeholder="https://www.youtube.com/@yourchannel" className={inputClass} />
        </label>
        <label className="mt-3 block">
          <span className={labelClass}>Strava club</span>
          <input name="strava_url" type="url" maxLength={300} defaultValue={details.strava_url ?? ""} placeholder="https://www.strava.com/clubs/yourclub" className={inputClass} />
        </label>
      </details>
    </>
  );
}
