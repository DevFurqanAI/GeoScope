import type { BusinessCategory, FacilityCategory, Purpose } from "@/config/categories";
import type { ProviderStatus } from "@/types/provider";

export type Facility = {
  id: string;
  name: string | null;
  category: FacilityCategory;
  categoryLabel: string;
  latitude: number;
  longitude: number;
  distanceMeters: number;
  source: "OpenStreetMap";
  sourceId: string;
  geometryType: "node" | "way" | "relation";
  osmUrl: string;
  role: "general" | "competitor" | "complement";
};

export type CategoryCount = {
  category: FacilityCategory;
  label: string;
  count: number;
  nearestMeters: number | null;
  nearestName: string | null;
};

export type IndicatorStatus = "available" | "partial" | "unavailable";

export type Indicator = {
  id: string;
  name: string;
  value: number | null;
  displayValue: string;
  unit: string;
  method: string;
  weight: number;
  effectiveWeight: number | null;
  source: string;
  status: IndicatorStatus;
  explanation: string;
  contribution: number | null;
};

export type AssessmentBand = "favorable" | "mixed" | "limited" | "insufficient";

export type Assessment = {
  score: number | null;
  partial: boolean;
  band: AssessmentBand;
  bandLabel: string;
  excluded: string[];
  indicators: Indicator[];
  disclaimer: string;
};

export type Narrative = {
  summary: string;
  strengths: string[];
  limitations: string[];
  recommendations: string[];
  questionsToVerify: string[];
  source: "deterministic" | "gemini";
};

export type ProviderSummary = {
  id: string;
  label: string;
  status: ProviderStatus;
  source: string;
  sourceUrl: string;
  fetchedAt: string | null;
  datasetDate?: string;
  datasetVersion?: string;
  limitations: string[];
  message?: string;
};

export type PopulationSnapshot = {
  estimatedResidents: number;
  providerDensityPerSqKm: number | null;
  densityPerSqKm: number | null;
  year: number | null;
  version: string | null;
  resolution: string | null;
  providerAreaSqKm: number | null;
};

export type EnvironmentSnapshot = {
  temperatureC: number | null;
  humidityPercent: number | null;
  precipitationMm: number | null;
  windSpeedKmh: number | null;
  observedAt: string | null;
  pm25: number | null;
  pm10: number | null;
  usAqi: number | null;
  airObservedAt: string | null;
  note: string;
};

export type RouteEstimate = {
  name: string;
  category: string;
  straightLineMeters: number;
  drivingDistanceMeters: number | null;
  drivingDurationSeconds: number | null;
};

export type CompetitionSnapshot = {
  competitorCount: number;
  densityPerSqKm: number | null;
  residentsPerCompetitor: number | null;
  complementCount: number;
  nearest: Facility[];
  bands: { label: string; count: number }[];
  note: string | null;
};

export type AnalysisResult = {
  id: string;
  location: { name: string; latitude: number; longitude: number };
  purpose: Purpose;
  purposeLabel: string;
  businessCategory: BusinessCategory | null;
  businessCategoryLabel: string | null;
  radiusMeters: number;
  areaSqKm: number;
  analyzedAt: string;
  methodologyVersion: string;
  distanceBasis: "straight-line";
  facilities: Facility[];
  counts: CategoryCount[];
  population: PopulationSnapshot | null;
  environment: EnvironmentSnapshot | null;
  elevationMeters: number | null;
  routes: RouteEstimate[];
  competition: CompetitionSnapshot | null;
  assessment: Assessment;
  narrative: Narrative;
  providers: ProviderSummary[];
  floodNote: string;
  priorities: string[];
  customerEvidence?: CustomerEvidence | null;
};

export type CustomerEvidence = {
  status: "unavailable" | "insufficient" | "available";
  reviewCount: number | null;
  demandCount: number | null;
  registeredBusinesses: number | null;
  complaints: { theme: string; count: number }[];
  requestedServices: { theme: string; count: number }[];
  period: string | null;
  areaLabel: string;
  note: string;
  summary: string | null;
};
