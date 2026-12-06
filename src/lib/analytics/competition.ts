import type { FacilityCategory } from "@/config/categories";
import { competitorDensity, distanceBands, residentsPerCompetitor } from "@/lib/analytics/spatial";
import type { CompetitionSnapshot, Facility } from "@/types/analysis";

export function buildCompetition(
  facilities: Facility[],
  areaSqKm: number,
  radiusMeters: number,
  residents: number | null,
  competitors: readonly FacilityCategory[],
): CompetitionSnapshot {
  const competitorFacilities = facilities.filter((facility) => competitors.includes(facility.category));
  const count = competitorFacilities.length;
  return {
    competitorCount: count,
    densityPerSqKm: competitorDensity(count, areaSqKm),
    residentsPerCompetitor: residentsPerCompetitor(residents, count),
    complementCount: facilities.filter((facility) => facility.role === "complement").length,
    nearest: competitorFacilities.slice(0, 5),
    bands: distanceBands(competitorFacilities, radiusMeters),
    note: count === 0 ? "No competitors mapped — field verification required." : null,
  };
}
