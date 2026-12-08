/*
 * Articles (guides) shown at /articles.
 *
 * Rules for every article:
 *   - health and training facts must come from a cited, reliable source
 *     (listed in `sources`)
 *   - general information only, not personal medical advice
 *   - `reviewedBy` stays null until a qualified person has actually read
 *     and approved the article; the page only shows "Reviewed by" when it
 *     is filled in
 *
 * To add an article: copy one block below, give it a new unique `slug`,
 * and fill in the fields.
 */

export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "list"; items: string[] }
  | {
      type: "callout";
      tone: "warning" | "info";
      title: string;
      text: string;
    };

export type Article = {
  slug: string;
  title: string;
  summary: string;
  topic: string;
  readMinutes: number;
  publishedOn: string; // YYYY-MM-DD
  author: string;
  /** Name and role of the person who checked the article, or null. */
  reviewedBy: string | null;
  blocks: ArticleBlock[];
  sources: { label: string; url: string }[];
  /** A directory page that helps readers act on the article. */
  related?: { label: string; href: string };
};

export const articles: Article[] = [
  {
    slug: "training-in-the-heat-sri-lanka",
    title: "Training in the heat: staying safe in Sri Lanka's climate",
    summary:
      "How to drink well, plan sessions and spot heat illness early, including what to do in an emergency.",
    topic: "Health and safety",
    readMinutes: 5,
    publishedOn: "2026-11-23",
    author: "HELASPORTX",
    reviewedBy: null,
    blocks: [
      {
        type: "p",
        text: "Sri Lanka is hot and humid for most of the year. Humid air makes it harder for sweat to evaporate, so the body cools itself less well. Athletes, school teams and anyone training outdoors need a simple plan for heat. The good news: most heat illness can be prevented.",
      },
      { type: "h2", text: "Before training: start well hydrated" },
      {
        type: "p",
        text: "Aim to begin every session already well hydrated. Drink normally with your meals, and if you need extra fluid, have it a few hours before training so your body has time to absorb it.",
      },
      { type: "h2", text: "During training: replace what you lose, but do not overdo it" },
      {
        type: "p",
        text: "Sports scientists advise drinking enough during exercise to avoid losing more than about 2% of your body weight through sweat, because larger losses start to harm performance. Sweat rates differ a lot between people, so there is no single amount that suits everyone.",
      },
      {
        type: "list",
        items: [
          "Learn your own sweat loss: weigh yourself before and after a typical session. Every kilogram lost is roughly one litre of fluid.",
          "For long or very sweaty sessions, a drink with some salt and sugar (such as a sports drink), or water together with a salty snack, helps replace what sweat removes.",
          "Do not force down large amounts of plain water. Drinking far more than you sweat can upset the body's salt balance, which can also be dangerous.",
        ],
      },
      { type: "h2", text: "Plan around the heat" },
      {
        type: "list",
        items: [
          "Train in the early morning or evening when possible.",
          "Build up gradually during your first one to two weeks in hot conditions, or after a break.",
          "Schedule regular drink breaks in the shade.",
          "Wear light, loose clothing and take extra care with heavy kit, such as cricket pads or helmets.",
        ],
      },
      { type: "h2", text: "Know the warning signs" },
      {
        type: "p",
        text: "Heat exhaustion often shows as heavy sweating, weakness, dizziness, headache, nausea or muscle cramps. Stop the activity, move to a cool place, loosen clothing, use cool wet cloths and sip water. Get medical help if the person vomits, gets worse, or is not better within an hour.",
      },
      {
        type: "callout",
        tone: "warning",
        title: "Heat stroke is a medical emergency",
        text: "Confusion, strange behaviour, collapse or a very hot body during exercise can mean heat stroke. Call 1990 (Suwa Seriya, free ambulance) at once and start cooling immediately. The most effective method is to put the person's body, from the neck down, into cold water. If that is not possible, keep soaking them with cold water and fanning them. Do not give drinks to someone who is confused or unconscious.",
      },
      { type: "h2", text: "For coaches and schools" },
      {
        type: "p",
        text: "Experts stress that heat illness is best handled by a prepared team: quick recognition, fast cooling and clear communication with medical staff. Before the hot season, agree who checks the conditions, where water and shade are, how to call 1990, and how you would cool an athlete on site.",
      },
    ],
    sources: [
      {
        label: "ACSM Expert Consensus Statement on Exertional Heat Illness (Current Sports Medicine Reports, 2023)",
        url: "https://pubmed.ncbi.nlm.nih.gov/37036463/",
      },
      {
        label: "ACSM Position Stand: Exercise and Fluid Replacement (Medicine & Science in Sports & Exercise, 2007)",
        url: "https://pubmed.ncbi.nlm.nih.gov/17277604/",
      },
      {
        label: "CDC: Heat-related illnesses, warning signs and first aid",
        url: "https://www.cdc.gov/niosh/heat-stress/about/illnesses.html",
      },
      {
        label: "1990 Suwa Seriya Foundation (free emergency ambulance, Sri Lanka)",
        url: "https://www.1990.lk/about-us/",
      },
    ],
    related: { label: "Find sports medicine services", href: "/categories/health-performance" },
  },
  {
    slug: "recovery-after-training-what-works",
    title: "Recovery after training: what actually works",
    summary:
      "Sleep, food and smart rest do most of the work. Here is what the evidence says, with everyday Sri Lankan food examples.",
    topic: "Recovery",
    readMinutes: 5,
    publishedOn: "2026-11-23",
    author: "HELASPORTX",
    reviewedBy: null,
    blocks: [
      {
        type: "p",
        text: "Training gives the signal to improve, but the body actually adapts while it recovers. Expensive gadgets get a lot of attention, yet the basics (sleep, food and sensible rest) make the biggest difference for most athletes.",
      },
      { type: "h2", text: "1. Sleep comes first" },
      {
        type: "p",
        text: "An international expert consensus on athletes and sleep found that many athletes regularly sleep less than 7 hours a night, often with broken sleep. Losing a full night of sleep clearly reduces performance, and in the general population, regularly sleeping under 7 hours is linked to more respiratory infections.",
      },
      {
        type: "list",
        items: [
          "Aim for at least 7 hours, at regular times. Many athletes need more during heavy training.",
          "Keep the bedroom dark, quiet and as cool as possible.",
          "Avoid caffeine late in the day and bright screens just before bed.",
          "A short daytime nap may help some people, although research on napping is still developing.",
        ],
      },
      { type: "h2", text: "2. Eat enough, including protein" },
      {
        type: "p",
        text: "Regular exercisers need more protein than inactive people. The International Society of Sports Nutrition advises about 1.4 to 2.0 grams of protein per kilogram of body weight per day for most exercising people, spread across the day. A useful amount per meal is about 20 to 40 grams.",
      },
      {
        type: "list",
        items: [
          "Protein foods: eggs, fish, chicken, dhal (lentils), chickpeas (kadala), milk, curd and yoghurt.",
          "Energy to refuel: rice, roti, bread, string hoppers, fruit.",
          "Most people can meet their needs from normal meals. Supplements are optional, not essential.",
        ],
      },
      {
        type: "callout",
        tone: "info",
        title: "Competitive athletes and supplements",
        text: "Some supplements can contain substances banned in sport. If you compete, talk to a qualified sports nutritionist or doctor before using any supplement.",
      },
      { type: "h2", text: "3. Rehydrate" },
      {
        type: "p",
        text: "After training, replace the fluid you lost. If you weighed yourself before and after, drink a little more than the weight lost, spread over the next few hours, and include some salt from food or drinks.",
      },
      { type: "h2", text: "4. Plan easy days, not only hard ones" },
      {
        type: "p",
        text: "Mix hard and easy sessions, and plan at least one lighter day each week. Warning signs that you are not recovering include constant tiredness, poor sleep, frequent colds and falling performance despite hard work. If these last more than a week or two, reduce your training and speak to a coach or doctor.",
      },
      { type: "h2", text: "What about ice baths and massage?" },
      {
        type: "p",
        text: "Methods such as cold water, massage or compression clothing can make some people feel less sore. They can be useful extras, but they cannot replace good sleep, enough food and sensible training loads.",
      },
    ],
    sources: [
      {
        label: "Walsh et al. Sleep and the athlete: narrative review and 2021 expert consensus recommendations (British Journal of Sports Medicine)",
        url: "https://researchonline.ljmu.ac.uk/id/eprint/16297/",
      },
      {
        label: "International Society of Sports Nutrition Position Stand: protein and exercise (2017)",
        url: "https://pubmed.ncbi.nlm.nih.gov/28642676/",
      },
      {
        label: "ACSM Position Stand: Exercise and Fluid Replacement (2007)",
        url: "https://pubmed.ncbi.nlm.nih.gov/17277604/",
      },
    ],
    related: { label: "Find recovery and wellness services", href: "/categories/health-performance" },
  },
  {
    slug: "how-to-choose-a-coach-or-trainer",
    title: "How to choose a coach or trainer: questions to ask",
    summary:
      "A good coach is qualified, safe and respectful. Use these questions before you or your child start training.",
    topic: "Coaching",
    readMinutes: 4,
    publishedOn: "2026-11-23",
    author: "HELASPORTX",
    reviewedBy: null,
    blocks: [
      {
        type: "p",
        text: "The right coach can shape years of training, so it is worth asking a few questions first. This applies to adults choosing a personal trainer and, even more, to parents choosing a coach for a child.",
      },
      { type: "h2", text: "Questions to ask" },
      {
        type: "list",
        items: [
          "Qualifications: which coaching or fitness qualifications do you hold, and who issued them? Ask to see them.",
          "Experience: have you worked with people of my age, level and sport?",
          "Safety: do you have first aid training? What happens if someone is injured or falls ill during a session?",
          "Injuries: do you refer people to a physiotherapist or doctor when needed, rather than telling them to train through pain?",
          "Planning: how will you set goals and track progress? Will I get a training plan?",
          "Practical details: where and when are sessions, what does it cost, and what is your cancellation policy?",
        ],
      },
      { type: "h2", text: "Safe sport for children" },
      {
        type: "p",
        text: "The International Olympic Committee states that every athlete has the right to safe sport: an environment that is respectful, fair and free from all forms of harassment and abuse. Its expert consensus warns that child athletes are among those at higher risk, and that psychological abuse, such as constant humiliation, often sits behind other forms of abuse.",
      },
      {
        type: "list",
        items: [
          "Parents should be welcome to watch sessions.",
          "A coach should not be alone with a child behind closed doors, and should keep messages to children open and professional.",
          "Ask whether the club or academy has a child protection policy and a named person to report concerns to.",
        ],
      },
      { type: "h2", text: "Red flags" },
      {
        type: "list",
        items: [
          "Shouting, humiliation or punishment exercises used as discipline.",
          "Pressure to keep secrets, or discouraging parents from being involved.",
          "Ignoring pain or injury, or pushing extreme weight loss.",
          "Promising guaranteed selection, scholarships or results in return for extra payments.",
        ],
      },
      {
        type: "callout",
        tone: "warning",
        title: "If you are worried about a child",
        text: "In Sri Lanka, call the 1929 Child Helpline run by the National Child Protection Authority. In an emergency, call Police on 119.",
      },
      { type: "h2", text: "Try before you commit" },
      {
        type: "p",
        text: "Ask for a trial session, watch how the coach treats every athlete (not only the best ones), and talk to other athletes or parents. A good coach will welcome your questions.",
      },
      {
        type: "callout",
        tone: "info",
        title: "Using HELASPORTX",
        text: "Profiles marked \"Self-reported\" were written by the coach or business and have not been checked by HELASPORTX. Always confirm qualifications directly with the coach.",
      },
    ],
    sources: [
      {
        label: "IOC consensus statement: harassment and abuse (non-accidental violence) in sport (British Journal of Sports Medicine, 2016)",
        url: "https://bjsm.bmj.com/content/50/17/1019",
      },
      {
        label: "IOC: Consensus Statement on Interpersonal Violence and Safeguarding in Sport (2024)",
        url: "https://olympics.com/ioc/news/ioc-publishes-new-consensus-statement-on-safeguarding-and-interpersonal-violence-in-sport",
      },
      {
        label: "National Child Protection Authority, Sri Lanka: 1929 Child Helpline",
        url: "https://childprotection.gov.lk/what-we-do/1929-call-centre-helpline",
      },
    ],
    related: { label: "Browse sports coaches", href: "/categories/people-professionals/people-professionals-sports-coaches" },
  },
];

export function getArticleBySlug(slug: string) {
  return articles.find((article) => article.slug === slug);
}
