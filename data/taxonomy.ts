import type {
  CategoryDefinition,
  CategoryId,
  CategorySubcategory,
} from "../types/taxonomy";

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function createSubcategories(
  parentCategoryId: CategoryId,
  names: readonly string[],
): readonly CategorySubcategory[] {
  return names.map((name) => {
    const slug = `${parentCategoryId}-${slugify(name)}`;

    return {
      id: slug,
      slug,
      parentCategoryId,
      name,
    };
  });
}

export const categories: readonly CategoryDefinition[] = [
  {
    id: "people-professionals",
    slug: "people-professionals",
    name: "People and Professionals",
    shortDescription:
      "Athletes, coaches, officials, practitioners and other sports professionals.",
    description:
      "Discover people and professional roles across sport, fitness and wellness as source-supported profiles become available.",
    icon: "👤",
    listingMode: "NO_SUPPORTED_LISTINGS",
    subcategories: createSubcategories("people-professionals", [
      "Athletes",
      "Sports coaches",
      "Personal trainers",
      "Fitness instructors",
      "Strength and conditioning coaches",
      "Sports doctors",
      "Sports medicine specialists",
      "Physiotherapists",
      "Sports massage therapists",
      "Sports nutritionists and dietitians",
      "Sports psychologists",
      "Sports scientists",
      "Biomechanics specialists",
      "Performance analysts",
      "Referees and officials",
      "Sports administrators",
      "Sports agents and athlete managers",
      "Scouts and talent identification professionals",
      "Physical education teachers",
      "Sports photographers and media professionals",
    ]),
  },
  {
    id: "sports-activities",
    slug: "sports-activities",
    name: "Sports and Activities",
    shortDescription:
      "Sports, disciplines, fitness, movement and recreational activities.",
    description:
      "Explore sports and activities. Current connections are limited to sports named in source-linked organisation records; these do not confirm classes, providers or participation opportunities.",
    icon: "🏅",
    listingMode: "RELATED_SPORT_ORGANISATIONS",
    subcategories: createSubcategories("sports-activities", [
      "Cricket",
      "Football",
      "Rugby",
      "Netball",
      "Volleyball",
      "Basketball",
      "Hockey",
      "Athletics",
      "Swimming and aquatic sports",
      "Badminton",
      "Tennis",
      "Table tennis",
      "Martial arts and combat sports",
      "Cycling",
      "Motorsports",
      "Gymnastics",
      "Weightlifting and powerlifting",
      "Bodybuilding",
      "Golf",
      "Rowing and canoeing",
      "Chess",
      "Esports",
      "Yoga and Pilates",
      "Recreational and traditional sports",
      "Para sports and adaptive sports",
      "Softball and baseball",
      "Squash",
      "Padel and pickleball",
      "Futsal",
      "Surfing and water sports",
      "Aerobics, Zumba and dance fitness",
      "CrossFit",
      "Hiking and adventure",
      "Archery and shooting",
    ]),
  },
  {
    id: "places-facilities",
    slug: "places-facilities",
    name: "Places and Facilities",
    shortDescription:
      "Sports venues, grounds, courts, pools and other places to be active.",
    description:
      "Browse facilities present in the existing source-linked directory. A listed venue is not proof of public access, bookable inventory or current availability.",
    icon: "🏟️",
    listingMode: "DIRECT_FACILITIES",
    subcategories: createSubcategories("places-facilities", [
      "Sports grounds",
      "Cricket grounds",
      "Football grounds",
      "Rugby grounds",
      "Athletics tracks",
      "Stadiums",
      "Indoor sports complexes",
      "Gyms",
      "Fitness centres",
      "Swimming pools",
      "Tennis courts",
      "Badminton courts",
      "Basketball courts",
      "Volleyball courts",
      "Sports medicine clinics",
      "Rehabilitation centres",
      "Strength and conditioning centres",
      "Sports science laboratories",
      "Recreation and community facilities",
      "Yoga and Pilates studios",
      "Aerobics and dance studios",
      "Martial arts dojos",
      "Futsal and indoor cricket arenas",
      "Padel and pickleball courts",
      "Golf courses",
      "Squash courts",
      "Adventure and water sports centres",
    ]),
  },
  {
    id: "organisations-academies",
    slug: "organisations-academies",
    name: "Organisations and Academies",
    shortDescription:
      "Sports organisations, clubs, associations, academies and institutions.",
    description:
      "Browse organisations already listed from institutional sources. A source listing does not establish recognition, current activity, a partnership or an academy service.",
    icon: "🏛️",
    listingMode: "DIRECT_ORGANISATIONS",
    subcategories: createSubcategories("organisations-academies", [
      "National sports federations",
      "Provincial and district sports associations",
      "Sports clubs",
      "Cricket clubs",
      "Football clubs",
      "Rugby clubs",
      "Sports academies",
      "Youth development academies",
      "Swimming schools",
      "Martial arts academies",
      "Schools",
      "Universities",
      "Sports education institutes",
      "Professional sports organisations",
      "Community sports organisations",
    ]),
  },
  {
    id: "health-performance",
    slug: "health-performance",
    name: "Health and Performance Services",
    shortDescription:
      "Sports medicine, rehabilitation, performance and wellbeing services.",
    description:
      "This category is ready for source-supported health, rehabilitation and performance-service listings. No such records are currently in the directory.",
    icon: "🩺",
    listingMode: "NO_SUPPORTED_LISTINGS",
    subcategories: createSubcategories("health-performance", [
      "Sports medicine",
      "Sports injury assessment",
      "Physiotherapy",
      "Rehabilitation",
      "Injury prevention",
      "Sports nutrition",
      "Sports psychology",
      "Sports massage",
      "Fitness assessment",
      "Exercise prescription",
      "Strength and conditioning",
      "Performance testing",
      "VO2max testing",
      "Biomechanical assessment",
      "Movement analysis",
      "Recovery and wellness services",
    ]),
  },
  {
    id: "events-opportunities",
    slug: "events-opportunities",
    name: "Events and Opportunities",
    shortDescription:
      "Competitions, programmes, camps, workshops and participation opportunities.",
    description:
      "This category is ready for supported events and opportunities. No event records are currently in the directory.",
    icon: "📅",
    listingMode: "NO_SUPPORTED_LISTINGS",
    subcategories: createSubcategories("events-opportunities", [
      "Tournaments",
      "Leagues",
      "Competitions",
      "Matches",
      "Marathons",
      "Sports camps",
      "Coaching workshops",
      "Training courses",
      "Coaching qualifications",
      "Talent identification trials",
      "Scholarships",
      "Sports jobs",
      "Volunteering opportunities",
      "Conferences and seminars",
    ]),
  },
  {
    id: "business-commerce",
    slug: "business-commerce",
    name: "Businesses and Commerce",
    shortDescription:
      "Sports retailers, equipment, sponsors and other sports businesses.",
    description:
      "This category is ready for source-supported sports businesses and commerce listings. No business records are currently in the directory.",
    icon: "🛍️",
    listingMode: "NO_SUPPORTED_LISTINGS",
    subcategories: createSubcategories("business-commerce", [
      "Sports equipment shops",
      "Sports equipment suppliers",
      "Sportswear retailers",
      "Sports brands",
      "Sports nutrition businesses",
      "Sports technology providers",
      "Event management companies",
      "Sports marketing agencies",
      "Sports sponsorship services",
      "Sports agents",
      "Sports tourism providers",
      "Corporate wellness providers",
    ]),
  },
  {
    id: "media-technology-community",
    slug: "media-technology-community",
    name: "Media, Technology and Community",
    shortDescription:
      "Sports media, technology, digital platforms and community groups.",
    description:
      "This category is ready for source-supported media, technology and community listings. No such records are currently in the directory.",
    icon: "📡",
    listingMode: "NO_SUPPORTED_LISTINGS",
    subcategories: createSubcategories("media-technology-community", [
      "Sports news and media",
      "Sports photographers",
      "Sports videographers",
      "Sports broadcasting",
      "Sports analytics services",
      "Video analysis providers",
      "Performance technology",
      "Wearable technology",
      "Sports research resources",
      "Community sports programmes",
      "Inclusive sports programmes",
      "Para-sport organisations",
      "Safe sport and athlete welfare resources",
    ]),
  },
];

export function getCategoryBySlug(slug: string) {
  return categories.find((category) => category.slug === slug);
}

export function getSubcategoryBySlug(
  categorySlug: string,
  subcategorySlug: string,
) {
  const category = getCategoryBySlug(categorySlug);

  if (!category) {
    return undefined;
  }

  return category.subcategories.find(
    (subcategory) => subcategory.slug === subcategorySlug,
  );
}
