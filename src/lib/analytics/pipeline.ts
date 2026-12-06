import {
  BUSINESS_CATEGORIES,
  METHODOLOGY_VERSION,
  PURPOSE_LABELS,
  type BusinessCategory,
  type FacilityCategory,
  type LivingPriority,
  type Purpose,
} from "@/config/categories";
import { explainWithGemini } from "@/lib/ai/explain";
import { deterministicNarrative } from "@/lib/analytics/findings";
import { buildCompetition } from "@/lib/analytics/competition";
import {
  analysisPolygon,
  areaSqKm,
  countCategories,
  populationDensity,
  toFacilities,
} from "@/lib/analytics/spatial";
import { assessLocation } from "@/lib/analytics/suitability";
import { fetchElevation } from "@/lib/providers/elevation/open-meteo";
import { fetchAirQuality, fetchWeather } from "@/lib/providers/environment/open-meteo";
import { fetchInfrastructure } from "@/lib/providers/infrastructure/overpass";
import { fetchPopulation } from "@/lib/providers/population/worldpop";
import { fetchDrivingMatrix } from "@/lib/providers/routing/ors";
import type { AnalysisResult, Facility, ProviderSummary } from "@/types/analysis";
import type { ProviderResult } from "@/types/provider";

const FLOOD_NOTE = "Location-specific flood hazard assessment is not currently available.";

function summaryOf<T>(id: string, label: string, result: ProviderResult<T>): ProviderSummary {
  return {
    id,
    label,
    status: result.status,
    source: result.source,
    sourceUrl: result.sourceUrl,
    fetchedAt: result.fetchedAt,
    datasetDate: result.datasetDate,
    datasetVersion: result.datasetVersion,
    limitations: result.limitations,
    message: result.message,
  };
}

function pickDestinations(facilities: Facility[]) {
  const wanted: FacilityCategory[] = ["hospital", "pharmacy", "supermarket", "bus_stop"];
  const picks = [];
  for (const category of wanted) {
    const match = facilities.find((facility) => facility.category === category);
    if (!match) continue;
    picks.push({
      name: match.name ?? match.categoryLabel,
      category: match.categoryLabel,
      latitude: match.latitude,
      longitude: match.longitude,
      straightLineMeters: match.distanceMeters,
    });
  }
  return picks.slice(0, 4);
}

export async function runAnalysis(input: {
  latitude: number;
  longitude: number;
  name: string;
  radiusMeters: number;
  purpose: Purpose;
  businessCategory: BusinessCategory | null;
  priorities: LivingPriority[];
  explain: boolean;
}): Promise<AnalysisResult> {
  const polygon = analysisPolygon(input.latitude, input.longitude, input.radiusMeters);
  const sqKm = areaSqKm(polygon);
  const year = Math.min(2030, Math.max(2015, new Date().getUTCFullYear()));

  const [infrastructure, population, weather, air, elevation] = await Promise.allSettled([
    fetchInfrastructure(input.latitude, input.longitude, input.radiusMeters),
    fetchPopulation(polygon, year),
    fetchWeather(input.latitude, input.longitude),
    fetchAirQuality(input.latitude, input.longitude),
    fetchElevation(input.latitude, input.longitude),
  ]);

  const infrastructureResult = infrastructure.status === "fulfilled"
    ? infrastructure.value
    : {
        status: "error" as const,
        data: null,
        source: "OpenStreetMap via Overpass",
        sourceUrl: "https://wiki.openstreetmap.org/wiki/Overpass_API",
        fetchedAt: new Date().toISOString(),
        limitations: ["Mapped facilities could not be retrieved."],
        message: "Mapped facilities could not be retrieved.",
      };
  const populationResult = population.status === "fulfilled" ? population.value : null;
  const weatherResult = weather.status === "fulfilled" ? weather.value : null;
  const airResult = air.status === "fulfilled" ? air.value : null;
  const elevationResult = elevation.status === "fulfilled" ? elevation.value : null;

  const config = input.businessCategory ? BUSINESS_CATEGORIES[input.businessCategory] : null;
  const roles = {
    competitors: (config?.competitors ?? []) as FacilityCategory[],
    complements: (config?.complements ?? []) as FacilityCategory[],
  };
  const facilities = toFacilities(infrastructureResult.data ?? [], input, input.radiusMeters, roles);
  const counts = countCategories(facilities);
  const nearest = new Map(counts.map((item) => [item.category, item.nearestMeters]));
  const countMap = new Map(counts.map((item) => [item.category, item.count]));
  const residents = populationResult?.data?.estimatedResidents ?? null;

  const competition = input.purpose === "business"
    ? buildCompetition(facilities, sqKm, input.radiusMeters, residents, roles.competitors)
    : null;

  const assessment = assessLocation({
    purpose: input.purpose,
    businessCategory: input.businessCategory,
    infrastructureOk: infrastructureResult.status === "success" || infrastructureResult.status === "partial",
    areaSqKm: sqKm,
    nearest,
    counts: countMap,
    residents,
    priorities: input.priorities,
  });

  const environment = weatherResult?.data || airResult?.data
    ? {
        temperatureC: weatherResult?.data?.temperatureC ?? null,
        humidityPercent: weatherResult?.data?.humidityPercent ?? null,
        precipitationMm: weatherResult?.data?.precipitationMm ?? null,
        windSpeedKmh: weatherResult?.data?.windSpeedKmh ?? null,
        observedAt: weatherResult?.data?.observedAt ?? null,
        pm25: airResult?.data?.pm25 ?? null,
        pm10: airResult?.data?.pm10 ?? null,
        usAqi: airResult?.data?.usAqi ?? null,
        airObservedAt: airResult?.data?.observedAt ?? null,
        note: "Weather and air quality are model-based estimates for the current period. They are not a climate study and not a sensor at the property.",
      }
    : null;

  const routesResult = await fetchDrivingMatrix(input, pickDestinations(facilities));

  const providers: ProviderSummary[] = [
    summaryOf("infrastructure", "Infrastructure", infrastructureResult),
  ];
  if (populationResult) providers.push(summaryOf("population", "Population", populationResult));
  if (weatherResult) providers.push(summaryOf("environment", "Weather", weatherResult));
  if (airResult) providers.push(summaryOf("air", "Air quality", airResult));
  if (elevationResult) providers.push(summaryOf("terrain", "Terrain", elevationResult));
  providers.push(summaryOf("routing", "Routing", routesResult));

  const result: AnalysisResult = {
    id: crypto.randomUUID(),
    location: { name: input.name, latitude: input.latitude, longitude: input.longitude },
    purpose: input.purpose,
    purposeLabel: PURPOSE_LABELS[input.purpose],
    businessCategory: input.businessCategory,
    businessCategoryLabel: config?.label ?? null,
    radiusMeters: input.radiusMeters,
    areaSqKm: sqKm,
    analyzedAt: new Date().toISOString(),
    methodologyVersion: METHODOLOGY_VERSION,
    distanceBasis: "straight-line",
    facilities,
    counts,
    population: populationResult?.data
      ? {
          estimatedResidents: populationResult.data.estimatedResidents,
          providerDensityPerSqKm: populationResult.data.providerDensityPerSqKm,
          densityPerSqKm: populationDensity(populationResult.data.estimatedResidents, sqKm),
          year: populationResult.data.year,
          version: populationResult.data.version,
          resolution: populationResult.data.resolution,
          providerAreaSqKm: populationResult.data.providerAreaSqKm,
        }
      : null,
    environment,
    elevationMeters: elevationResult?.data ?? weatherResult?.data?.elevationMeters ?? null,
    routes: routesResult.data ?? [],
    competition,
    assessment,
    narrative: deterministicNarrative({
      location: { name: input.name, latitude: input.latitude, longitude: input.longitude },
      purpose: input.purpose,
      purposeLabel: PURPOSE_LABELS[input.purpose],
      businessCategory: input.businessCategory,
      businessCategoryLabel: config?.label ?? null,
      radiusMeters: input.radiusMeters,
      areaSqKm: sqKm,
      facilities,
      counts,
      population: null,
      environment,
      elevationMeters: elevationResult?.data ?? null,
      competition,
      assessment,
      providers,
    } as AnalysisResult),
    providers,
    floodNote: FLOOD_NOTE,
    priorities: input.priorities,
  };

  if (result.population) {
    result.narrative = deterministicNarrative(result);
  }

  if (input.explain) {
    try {
      const explained = await explainWithGemini(result);
      if (explained) result.narrative = explained;
    } catch {
      result.narrative = deterministicNarrative(result);
    }
  }

  return result;
}
