/*
 * Update 39: "My fitness check". Turns a person's own numbers into a simple
 * one-page report: each result with a colour, plain words and who could help.
 *
 * Rules:
 * - Screening and self-tracking only. Never a diagnosis.
 * - Colours only where a published cut-off exists (the source is named).
 *   Fitness test scores have no colour: people compare with their own
 *   earlier results instead.
 * - Suggestions point to kinds of professionals in the directory, never to
 *   a paid product.
 * Shared by the page (server) and the form (browser), so no React here.
 */

export type WellnessInput = {
  age?: number;
  sex?: "m" | "f";
  weight?: number; // kg
  height?: number; // cm
  waist?: number; // cm
  restingHr?: number; // beats per minute
  activityMinutes?: number; // moderate-to-vigorous minutes per week
  strengthDays?: number; // muscle-strengthening days per week
  sleepHours?: number; // average per night
  cooperMetres?: number;
  walkMinutes?: number; // Rockport 1-mile walk time, decimal minutes
  walkHr?: number; // heart rate at the end of the walk
  jumpCm?: number;
  redFlag?: boolean; // chest pain, fainting or severe breathlessness in exercise
  painLimits?: boolean; // pain or injury that limits training
};

export type Rating = "green" | "amber" | "red" | "info";

export type HelperKey = "doctor" | "dietitian" | "physio" | "coach" | "gym" | "sleep";

export type WellnessResult = {
  key: MetricKey;
  label: string;
  value: number;
  display: string;
  rating: Rating;
  meaning: string;
  helpers: HelperKey[];
};

export type MetricKey =
  | "bmi"
  | "whtr"
  | "restingHr"
  | "activity"
  | "strength"
  | "sleep"
  | "vo2Cooper"
  | "vo2Walk"
  | "jumpPower";

/** Which direction counts as "better" when comparing with an earlier check. */
export const betterWhen: Record<MetricKey, "up" | "down" | "range" | "none"> = {
  bmi: "none",
  whtr: "down",
  restingHr: "down",
  activity: "up",
  strength: "up",
  sleep: "range",
  vo2Cooper: "up",
  vo2Walk: "up",
  jumpPower: "up",
};

export const metricUnits: Record<MetricKey, string> = {
  bmi: "kg/m²",
  whtr: "",
  restingHr: "bpm",
  activity: "min/week",
  strength: "days/week",
  sleep: "hours",
  vo2Cooper: "ml/kg/min",
  vo2Walk: "ml/kg/min",
  jumpPower: "W",
};

export const helpers: Record<HelperKey, { label: string; href: string }> = {
  doctor: { label: "Doctor or sports medicine", href: "/directory?q=medicine" },
  dietitian: { label: "Dietitian or nutrition professional", href: "/directory?q=nutrition" },
  physio: { label: "Physiotherapist", href: "/categories/health-performance/health-performance-physiotherapy" },
  coach: { label: "Coach or personal trainer", href: "/categories/people-professionals/people-professionals-sports-coaches" },
  gym: { label: "Gym or fitness centre", href: "/categories/places-facilities/places-facilities-gyms" },
  sleep: { label: "Guide: recovery and sleep", href: "/articles/recovery-after-training-what-works" },
};

export const wellnessSources = [
  "BMI (Asian cut-offs): WHO Expert Consultation. Lancet 2004;363:157-163.",
  "Waist-to-height ratio: Ashwell M, Gunn P, Gibson S. Obes Rev 2012;13:275-286.",
  "Physical activity: WHO guidelines on physical activity and sedentary behaviour, 2020.",
  "Sleep: Watson NF et al. Recommended amount of sleep for a healthy adult (AASM and SRS consensus). Sleep 2015;38:843-844.",
  "Resting heart rate: American Heart Association, normal adult range 60 to 100 bpm.",
  "Cooper test: Cooper KH. JAMA 1968;203:201-204.",
  "Rockport walk test: Kline GM et al. Med Sci Sports Exerc 1987;19:253-259.",
  "Jump power: Sayers SP et al. Med Sci Sports Exerc 1999;31:572-577.",
];

const one = (n: number) => (Math.round(n * 10) / 10).toFixed(1);

function ok(n: number | undefined, min: number, max: number): n is number {
  return typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
}

/** Keeps only sensible numbers, so a typo cannot produce a scary result. */
export function cleanInput(raw: WellnessInput): WellnessInput {
  const c: WellnessInput = {};
  if (ok(raw.age, 10, 100)) c.age = Math.round(raw.age);
  if (raw.sex === "m" || raw.sex === "f") c.sex = raw.sex;
  if (ok(raw.weight, 25, 300)) c.weight = raw.weight;
  if (ok(raw.height, 100, 230)) c.height = raw.height;
  if (ok(raw.waist, 40, 200)) c.waist = raw.waist;
  if (ok(raw.restingHr, 25, 200)) c.restingHr = Math.round(raw.restingHr);
  if (ok(raw.activityMinutes, 0, 3000)) c.activityMinutes = Math.round(raw.activityMinutes);
  if (ok(raw.strengthDays, 0, 7)) c.strengthDays = Math.round(raw.strengthDays);
  if (ok(raw.sleepHours, 2, 16)) c.sleepHours = raw.sleepHours;
  if (ok(raw.cooperMetres, 500, 5000)) c.cooperMetres = Math.round(raw.cooperMetres);
  if (ok(raw.walkMinutes, 7, 40)) c.walkMinutes = raw.walkMinutes;
  if (ok(raw.walkHr, 60, 220)) c.walkHr = Math.round(raw.walkHr);
  if (ok(raw.jumpCm, 5, 120)) c.jumpCm = raw.jumpCm;
  if (raw.redFlag === true) c.redFlag = true;
  if (raw.painLimits === true) c.painLimits = true;
  return c;
}

export function buildReport(raw: WellnessInput): WellnessResult[] {
  const i = cleanInput(raw);
  const out: WellnessResult[] = [];

  if (i.weight && i.height) {
    const bmi = i.weight / (i.height / 100) ** 2;
    let rating: Rating = "green";
    let meaning = "In the healthy range on the WHO Asian scale (18.5 to 22.9).";
    let help: HelperKey[] = [];
    if (bmi < 18.5) {
      rating = "amber";
      meaning = "Below 18.5, which is underweight. A doctor or dietitian can check that you are eating enough for your training.";
      help = ["doctor", "dietitian"];
    } else if (bmi >= 27.5) {
      rating = "red";
      meaning = "27.5 or above: higher health risk on the WHO Asian scale. Muscle also raises BMI, so check your waist too, and consider a doctor or dietitian.";
      help = ["doctor", "dietitian", "coach"];
    } else if (bmi >= 23) {
      rating = "amber";
      meaning = "23 to 27.4: increased risk on the WHO Asian scale. Many athletes are here because of muscle; your waist-to-height ratio tells you more.";
      help = ["dietitian", "coach"];
    }
    out.push({ key: "bmi", label: "Body mass index (BMI)", value: Math.round(bmi * 10) / 10, display: one(bmi), rating, meaning, helpers: help });
  }

  if (i.waist && i.height) {
    const r = i.waist / i.height;
    let rating: Rating = "green";
    let meaning = "Waist less than half your height: the healthy range (0.40 to 0.49).";
    let help: HelperKey[] = [];
    if (r >= 0.6) {
      rating = "red";
      meaning = "0.60 or above: high risk linked to fat around the middle. A doctor can check blood pressure, sugar and cholesterol.";
      help = ["doctor", "dietitian", "coach"];
    } else if (r >= 0.5) {
      rating = "amber";
      meaning = "0.50 to 0.59: increased risk. Regular activity and food changes usually bring this down.";
      help = ["dietitian", "coach"];
    } else if (r < 0.4) {
      rating = "amber";
      meaning = "Below 0.40 is very slim. If you lost weight without trying, talk to a doctor.";
      help = ["doctor"];
    }
    out.push({ key: "whtr", label: "Waist-to-height ratio", value: Math.round(r * 100) / 100, display: r.toFixed(2), rating, meaning, helpers: help });
  }

  if (i.restingHr) {
    const hr = i.restingHr;
    let rating: Rating = "green";
    let meaning = "Within the normal adult range. Fit people are often between 40 and 60.";
    let help: HelperKey[] = [];
    if (hr > 100) {
      rating = "red";
      meaning = "Above 100 at rest is higher than normal. Measure again after 5 quiet minutes; if it stays high, see a doctor.";
      help = ["doctor"];
    } else if (hr < 40) {
      rating = "amber";
      meaning = "Below 40 can be normal in endurance athletes, but see a doctor if you feel dizzy, faint or tired.";
      help = ["doctor"];
    }
    out.push({ key: "restingHr", label: "Resting heart rate", value: hr, display: `${hr}`, rating, meaning, helpers: help });
  }

  if (typeof i.activityMinutes === "number") {
    const m = i.activityMinutes;
    let rating: Rating = "green";
    let meaning = "You meet the WHO guideline of at least 150 minutes of moderate activity a week. Well done.";
    let help: HelperKey[] = [];
    if (m < 60) {
      rating = "red";
      meaning = "Well below the WHO guideline (150 minutes a week). Start small: a 10-minute walk counts.";
      help = ["coach", "gym"];
    } else if (m < 150) {
      rating = "amber";
      meaning = "Some activity, but below the WHO guideline of 150 minutes a week.";
      help = ["coach", "gym"];
    }
    out.push({ key: "activity", label: "Weekly activity", value: m, display: `${m}`, rating, meaning, helpers: help });
  }

  if (typeof i.strengthDays === "number") {
    const d = i.strengthDays;
    const good = d >= 2;
    out.push({
      key: "strength",
      label: "Strength training",
      value: d,
      display: `${d}`,
      rating: good ? "green" : "amber",
      meaning: good
        ? "You meet the WHO advice of muscle-strengthening on 2 or more days a week."
        : "WHO advises muscle-strengthening on at least 2 days a week. A coach can show you safe basics.",
      helpers: good ? [] : ["coach", "gym"],
    });
  }

  if (i.sleepHours) {
    const s = i.sleepHours;
    let rating: Rating = "green";
    let meaning = "7 to 9 hours: the amount recommended for adults.";
    let help: HelperKey[] = [];
    if (s < 6) {
      rating = "red";
      meaning = "Less than 6 hours a night affects health, mood and training. If you cannot sleep more, talk to a doctor.";
      help = ["doctor", "sleep"];
    } else if (s < 7 || s > 9) {
      rating = "amber";
      meaning = s < 7 ? "A little under the recommended 7 hours for adults." : "More than 9 hours regularly. If you still feel tired, talk to a doctor.";
      help = s < 7 ? ["sleep"] : ["doctor"];
    }
    out.push({ key: "sleep", label: "Sleep per night", value: s, display: one(s), rating, meaning, helpers: help });
  }

  if (i.cooperMetres) {
    const vo2 = (i.cooperMetres - 504.9) / 44.73;
    if (vo2 > 5) {
      out.push({
        key: "vo2Cooper",
        label: "Aerobic fitness (Cooper test VO2max)",
        value: Math.round(vo2 * 10) / 10,
        display: one(vo2),
        rating: "info",
        meaning: `From ${i.cooperMetres} m in 12 minutes. A field estimate: retest in 6 to 8 weeks under the same conditions and compare.`,
        helpers: ["coach"],
      });
    }
  }

  if (i.walkMinutes && i.walkHr && i.weight && i.age && i.sex) {
    const lb = i.weight * 2.20462;
    const vo2 = 132.853 - 0.0769 * lb - 0.3877 * i.age + 6.315 * (i.sex === "m" ? 1 : 0) - 3.2649 * i.walkMinutes - 0.1565 * i.walkHr;
    if (vo2 > 5) {
      out.push({
        key: "vo2Walk",
        label: "Aerobic fitness (1-mile walk VO2max)",
        value: Math.round(vo2 * 10) / 10,
        display: one(vo2),
        rating: "info",
        meaning:
          i.age < 30 || i.age > 69
            ? "The walk test was made for adults about 30 to 69, so treat this as a rough guide. Compare with your own retests."
            : "A field estimate. Retest in 6 to 8 weeks on the same route and compare.",
        helpers: [],
      });
    }
  }

  if (i.jumpCm && i.weight) {
    const w = 60.7 * i.jumpCm + 45.3 * i.weight - 2055;
    if (w > 0) {
      out.push({
        key: "jumpPower",
        label: "Leg power (vertical jump)",
        value: Math.round(w),
        display: `${Math.round(w)}`,
        rating: "info",
        meaning: `From a ${i.jumpCm} cm jump. Compare with your own earlier results; an S&C coach can help you improve it safely.`,
        helpers: ["coach"],
      });
    }
  }

  if (i.painLimits) {
    for (const r of out) if (!r.helpers.includes("physio") && (r.key === "activity" || r.key === "strength")) r.helpers.push("physio");
  }

  return out;
}

/** Overall "who could help" list, most important first, without repeats. */
export function overallHelpers(raw: WellnessInput, results: WellnessResult[]): HelperKey[] {
  const i = cleanInput(raw);
  const list: HelperKey[] = [];
  const add = (k: HelperKey) => {
    if (!list.includes(k)) list.push(k);
  };
  if (i.redFlag) add("doctor");
  if (i.painLimits) add("physio");
  for (const r of results.filter((x) => x.rating === "red")) r.helpers.forEach(add);
  for (const r of results.filter((x) => x.rating === "amber")) r.helpers.forEach(add);
  for (const r of results) r.helpers.forEach(add);
  return list.filter((k) => k !== "sleep").slice(0, 4);
}

/** The numbers that are stored for tracking: inputs (cleaned) plus results. */
export type SavedCheck = {
  id?: string;
  date: string; // YYYY-MM-DD
  input: WellnessInput;
  values: Partial<Record<MetricKey, number>>;
};

export function toSaved(raw: WellnessInput, date: string): SavedCheck {
  const input = cleanInput(raw);
  const values: Partial<Record<MetricKey, number>> = {};
  for (const r of buildReport(input)) values[r.key] = r.value;
  return { date, input, values };
}
