/*
 * Update 31: the free fitness and health tools. Every tool runs in the
 * browser and saves nothing. Each one names the formula and its source.
 */
export type ToolInfo = {
  slug: string;
  title: string;
  short: string;
  group: "Body" | "Energy" | "Training" | "Fitness tests";
  explain: string[];
  sources: string[];
  findHelp?: { label: string; href: string };
};

export const tools: ToolInfo[] = [
  {
    slug: "bmi",
    title: "BMI calculator (with Asian cut-offs)",
    short: "Body mass index with the WHO international and the WHO Asian cut-off points.",
    group: "Body",
    explain: [
      "BMI is weight (kg) divided by height (m) squared. It is a quick screening number, not a diagnosis: it does not separate muscle from fat, so many athletes have a high BMI without extra body fat.",
      "A WHO expert consultation found that many Asian populations have higher health risks at lower BMI values, and suggested extra action points at 23 and 27.5 kg/m2. We show both scales.",
    ],
    sources: [
      "WHO Expert Consultation. Appropriate body-mass index for Asian populations and its implications for policy and intervention strategies. Lancet 2004;363:157-163.",
    ],
    findHelp: { label: "Find a dietitian or nutrition professional", href: "/directory?q=nutrition" },
  },
  {
    slug: "waist-to-height",
    title: "Waist-to-height ratio",
    short: "A simple body-shape check: keep your waist less than half your height.",
    group: "Body",
    explain: [
      "Measure your waist midway between the lowest rib and the top of the hip bone, after breathing out normally. Divide by your height (same units).",
      "A ratio of 0.5 or more is often used as a simple sign of higher health risk linked to fat around the middle.",
    ],
    sources: [
      "Ashwell M, Gunn P, Gibson S. Waist-to-height ratio is a better screening tool than waist circumference and BMI for adult cardiometabolic risk factors: systematic review and meta-analysis. Obes Rev 2012;13:275-286.",
    ],
  },
  {
    slug: "energy-needs",
    title: "Daily energy needs (BMR and TDEE)",
    short: "Estimate the calories your body uses at rest and on a normal day.",
    group: "Energy",
    explain: [
      "BMR (basal metabolic rate) is estimated with the Mifflin-St Jeor equation. TDEE (total daily energy expenditure) multiplies BMR by an activity factor.",
      "This is an estimate for healthy adults. Real needs can differ by 10 percent or more. Athletes, pregnant women, people with medical conditions and anyone under 18 should get advice from a qualified professional.",
      "We show the energy needed to keep your weight steady. We do not give weight-loss targets.",
    ],
    sources: [
      "Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO. A new predictive equation for resting energy expenditure in healthy individuals. Am J Clin Nutr 1990;51:241-247.",
    ],
    findHelp: { label: "Find a dietitian or nutrition professional", href: "/directory?q=nutrition" },
  },
  {
    slug: "heart-rate-zones",
    title: "Heart rate training zones",
    short: "Five training zones from your maximum heart rate (tested or estimated).",
    group: "Training",
    explain: [
      "If you know your real maximum heart rate from a test, use it. Otherwise it is estimated with the Tanaka formula: 208 - 0.7 x age. Estimates can be wrong by 10 beats or more.",
      "Zones are shown as a percentage of maximum heart rate. Zone 2 is easy, conversational training; zone 5 is very hard, short efforts.",
    ],
    sources: [
      "Tanaka H, Monahan KD, Seals DR. Age-predicted maximal heart rate revisited. J Am Coll Cardiol 2001;37:153-156.",
    ],
  },
  {
    slug: "running-pace",
    title: "Running pace and race time predictor",
    short: "Pace per km from a race, and predicted times for other distances.",
    group: "Training",
    explain: [
      "Enter a recent race or time trial. The predictor uses Riegel's formula: T2 = T1 x (D2 / D1)^1.06.",
      "Predictions are best for distances close to the one you ran, and assume you trained for the new distance. Heat and humidity in Sri Lanka can make real times slower.",
    ],
    sources: ["Riegel PS. Athletic records and human endurance. American Scientist 1981;69:285-290."],
    findHelp: { label: "Find running clubs and coaches", href: "/directory?q=running" },
  },
  {
    slug: "one-rep-max",
    title: "One-rep max (1RM) estimate",
    short: "Estimate your strongest single lift from a set of repetitions.",
    group: "Training",
    explain: [
      "Lift a weight with good technique for as many repetitions as you can (best between 2 and 10). The result is the average of two well-known research formulas (Epley and Brzycki), both worked out for you.",
      "The training table shows about how many repetitions most people can do at each percentage, based on the NSCA %1RM table. It is a guide, not an exact rule.",
      "Estimates are less accurate above 10 repetitions. Do not test maximum lifts without warm-up, a spotter and good technique.",
    ],
    sources: [
      "Epley B. Poundage chart. Boyd Epley Workout. Lincoln, NE, 1985.",
      "Brzycki M. Strength testing: predicting a one-rep max from reps-to-fatigue. JOPERD 1993;64:88-90.",
      "Haff GG, Triplett NT (eds). Essentials of Strength Training and Conditioning (NSCA), 4th ed. Human Kinetics, 2016: table of %1RM and repetitions.",
    ],
    findHelp: { label: "Find gyms and strength coaches", href: "/directory?q=gym" },
  },
  {
    slug: "sweat-rate",
    title: "Sweat rate and fluid needs",
    short: "How much fluid you lose per hour of training in the heat.",
    group: "Training",
    explain: [
      "Weigh yourself with minimal clothing before and after a training session of about one hour (dry yourself first). Note how much you drank and, if possible, any urine passed.",
      "Sweat loss (litres) = weight before - weight after + fluid drunk - urine. Divide by hours to get your sweat rate. A loss of more than 2 percent of body weight can reduce performance.",
      "Do not try to drink more than you sweat. Get medical help for dizziness, confusion or stopping sweating in the heat.",
    ],
    sources: [
      "American College of Sports Medicine; Sawka MN, Burke LM, Eichner ER, Maughan RJ, Montain SJ, Stachenfeld NS. Exercise and fluid replacement. Med Sci Sports Exerc 2007;39:377-390.",
    ],
  },
  {
    slug: "cooper-test",
    title: "Cooper 12-minute run test",
    short: "Estimate VO2max from the distance you run in 12 minutes.",
    group: "Fitness tests",
    explain: [
      "Warm up, then run (or run and walk) as far as you can in exactly 12 minutes on a flat track. Measure the distance in metres.",
      "VO2max (ml/kg/min) is estimated as (distance - 504.9) / 44.73. It is a field estimate, not a laboratory test.",
      "Only for people who are used to running hard. Stop if you feel chest pain, faintness or unusual breathlessness.",
    ],
    sources: [
      "Cooper KH. A means of assessing maximal oxygen intake: correlation between field and treadmill testing. JAMA 1968;203:201-204.",
    ],
  },
  {
    slug: "walk-test",
    title: "Rockport 1-mile walk test",
    short: "Estimate VO2max from a brisk 1-mile (1.6 km) walk: good for beginners.",
    group: "Fitness tests",
    explain: [
      "Walk 1 mile (1.609 km) as fast as you can without running, on a flat route. Note the time and your heart rate at the end.",
      "The Rockport equation uses weight, age, sex, time and heart rate to estimate VO2max. It was developed for adults about 30 to 69 years old.",
    ],
    sources: [
      "Kline GM, Porcari JP, Hintermeister R, et al. Estimation of VO2max from a one-mile track walk, gender, age, and body weight. Med Sci Sports Exerc 1987;19:253-259.",
    ],
  },
  {
    slug: "vertical-jump",
    title: "Vertical jump power",
    short: "Estimate leg power (watts) from your jump height and body weight.",
    group: "Fitness tests",
    explain: [
      "Measure your best countermovement jump height in centimetres (for example with a wall mark or a jump app).",
      "Peak power (W) is estimated with the Sayers equation: 60.7 x jump height (cm) + 45.3 x body mass (kg) - 2055.",
    ],
    sources: [
      "Sayers SP, Harackiewicz DV, Harman EA, Frykman PN, Rosenstein MT. Cross-validation of three jump power equations. Med Sci Sports Exerc 1999;31:572-577.",
    ],
  },
];

export function findTool(slug: string) {
  return tools.find((tool) => tool.slug === slug) ?? null;
}
