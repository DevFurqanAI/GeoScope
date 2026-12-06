export const FACILITY_LABELS = {
  hospital: "Hospital",
  clinic: "Clinic",
  doctors: "Doctor's office",
  pharmacy: "Pharmacy",
  school: "School",
  college: "College",
  university: "University",
  supermarket: "Supermarket",
  convenience: "Grocery or convenience store",
  restaurant: "Restaurant",
  cafe: "Cafe",
  fast_food: "Fast food",
  bank: "Bank",
  atm: "ATM",
  bus_stop: "Bus stop",
  station: "Railway or transit station",
  park: "Park",
  worship: "Place of worship",
  fuel: "Fuel station",
  clothes: "Clothing store",
  fitness: "Gym or fitness centre",
  commercial: "Commercial area",
} as const;

export type FacilityCategory = keyof typeof FACILITY_LABELS;

export const BUSINESS_CATEGORIES = {
  pharmacy: {
    label: "Pharmacy",
    competitors: ["pharmacy"],
    complements: ["hospital", "clinic", "doctors"],
    populationTarget: 8000,
    idealCompetitorDensity: 2,
    densitySpread: 3,
  },
  grocery: {
    label: "Grocery store",
    competitors: ["supermarket", "convenience"],
    complements: ["bus_stop", "school", "park"],
    populationTarget: 10000,
    idealCompetitorDensity: 3,
    densitySpread: 4,
  },
  restaurant: {
    label: "Restaurant",
    competitors: ["restaurant", "fast_food"],
    complements: ["commercial", "bus_stop", "university", "college"],
    populationTarget: 12000,
    idealCompetitorDensity: 8,
    densitySpread: 8,
  },
  cafe: {
    label: "Cafe",
    competitors: ["cafe"],
    complements: ["university", "college", "bus_stop", "commercial"],
    populationTarget: 10000,
    idealCompetitorDensity: 4,
    densitySpread: 5,
  },
  gym: {
    label: "Gym",
    competitors: ["fitness"],
    complements: ["park", "university", "college", "bus_stop"],
    populationTarget: 12000,
    idealCompetitorDensity: 1.5,
    densitySpread: 2.5,
  },
  clothing: {
    label: "Clothing store",
    competitors: ["clothes"],
    complements: ["commercial", "bus_stop", "restaurant"],
    populationTarget: 14000,
    idealCompetitorDensity: 3,
    densitySpread: 4,
  },
  school: {
    label: "School or academy",
    competitors: ["school"],
    complements: ["park", "bus_stop", "clinic"],
    populationTarget: 9000,
    idealCompetitorDensity: 2,
    densitySpread: 3,
  },
  clinic: {
    label: "Clinic",
    competitors: ["clinic", "doctors"],
    complements: ["pharmacy", "hospital", "bus_stop"],
    populationTarget: 10000,
    idealCompetitorDensity: 3,
    densitySpread: 4,
  },
} as const;

export type BusinessCategory = keyof typeof BUSINESS_CATEGORIES;

export const PURPOSE_LABELS = {
  living: "Living",
  business: "Business",
  property: "Property",
  community: "Community & research",
} as const;

export type Purpose = keyof typeof PURPOSE_LABELS;

export const LIVING_PRIORITIES = [
  "healthcare",
  "education",
  "shopping",
  "transportation",
  "recreation",
] as const;

export type LivingPriority = (typeof LIVING_PRIORITIES)[number];

export const RADII = [500, 1000, 2000, 3000, 5000] as const;
export type RadiusMeters = (typeof RADII)[number];

export const METHODOLOGY_VERSION = "2026.1";

export const GROUP_CATEGORIES: Record<LivingPriority, FacilityCategory[]> = {
  healthcare: ["hospital", "clinic", "doctors", "pharmacy"],
  education: ["school", "college", "university"],
  shopping: ["supermarket", "convenience"],
  transportation: ["bus_stop", "station"],
  recreation: ["park"],
};
