import area from "@turf/area";
import circle from "@turf/circle";
import distance from "@turf/distance";
import { point } from "@turf/helpers";
import { FACILITY_LABELS, type FacilityCategory } from "@/config/categories";
import type { RawFeature } from "@/lib/providers/infrastructure/overpass";
import type { CategoryCount, Facility } from "@/types/analysis";

export type AnalysisPolygon = {
  type: "Polygon";
  coordinates: number[][][];
};

export function analysisPolygon(latitude: number, longitude: number, radiusMeters: number): AnalysisPolygon {
  const feature = circle([longitude, latitude], radiusMeters / 1000, { steps: 64, units: "kilometers" });
  return feature.geometry;
}

export function areaSqKm(polygon: AnalysisPolygon): number {
  return area(polygon) / 1_000_000;
}

export function straightLineMeters(
  from: { latitude: number; longitude: number },
  to: { latitude: number; longitude: number },
): number {
  return distance(point([from.longitude, from.latitude]), point([to.longitude, to.latitude]), { units: "meters" });
}

export function populationDensity(residents: number | null, sqKm: number): number | null {
  if (residents == null || !Number.isFinite(sqKm) || sqKm <= 0) return null;
  return residents / sqKm;
}

export function competitorDensity(count: number | null, sqKm: number): number | null {
  if (count == null || !Number.isFinite(sqKm) || sqKm <= 0) return null;
  return count / sqKm;
}

export function residentsPerCompetitor(residents: number | null, competitors: number | null): number | null {
  if (residents == null || competitors == null || competitors <= 0) return null;
  return residents / competitors;
}

export function dedupeFeatures(features: RawFeature[]): RawFeature[] {
  const sorted = [...features].sort((a, b) => {
    const nameScore = Number(Boolean(b.name)) - Number(Boolean(a.name));
    if (nameScore) return nameScore;
    if (a.geometryType === b.geometryType) return 0;
    return a.geometryType === "node" ? -1 : 1;
  });
  const kept: RawFeature[] = [];
  for (const feature of sorted) {
    const duplicate = kept.some((existing) => {
      if (existing.category !== feature.category) return false;
      const meters = straightLineMeters(existing, feature);
      const left = existing.name?.trim().toLowerCase() ?? "";
      const right = feature.name?.trim().toLowerCase() ?? "";
      if (left && right && left === right && meters < 40) return true;
      if (!left && !right && meters < 12) return true;
      return false;
    });
    if (!duplicate) kept.push(feature);
  }
  return kept;
}

export function toFacilities(
  features: RawFeature[],
  origin: { latitude: number; longitude: number },
  radiusMeters: number,
  roles: { competitors: FacilityCategory[]; complements: FacilityCategory[] },
): Facility[] {
  return dedupeFeatures(features)
    .map((feature) => {
      const distanceMeters = straightLineMeters(origin, feature);
      const role: Facility["role"] = roles.competitors.includes(feature.category)
        ? "competitor"
        : roles.complements.includes(feature.category)
          ? "complement"
          : "general";
      return {
        id: feature.id,
        name: feature.name,
        category: feature.category,
        categoryLabel: FACILITY_LABELS[feature.category],
        latitude: feature.latitude,
        longitude: feature.longitude,
        distanceMeters,
        source: "OpenStreetMap" as const,
        sourceId: feature.sourceId,
        geometryType: feature.geometryType,
        osmUrl: `https://www.openstreetmap.org/${feature.geometryType}/${feature.sourceId.split("/")[1]}`,
        role,
      };
    })
    .filter((feature) => feature.distanceMeters <= radiusMeters + 1)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}

export function countCategories(facilities: Facility[]): CategoryCount[] {
  const groups = new Map<FacilityCategory, Facility[]>();
  for (const facility of facilities) {
    const list = groups.get(facility.category) ?? [];
    list.push(facility);
    groups.set(facility.category, list);
  }
  return [...groups.entries()]
    .map(([category, list]) => {
      const nearest = list[0];
      return {
        category,
        label: FACILITY_LABELS[category],
        count: list.length,
        nearestMeters: nearest ? nearest.distanceMeters : null,
        nearestName: nearest?.name ?? null,
      };
    })
    .sort((a, b) => b.count - a.count);
}

export function distanceBands(facilities: Facility[], radiusMeters: number): { label: string; count: number }[] {
  const edges = [250, 500, 1000, 2000, 3000, 5000].filter((edge) => edge <= radiusMeters);
  if (edges[edges.length - 1] !== radiusMeters) edges.push(radiusMeters);
  let start = 0;
  return edges.map((edge) => {
    const count = facilities.filter((facility) => facility.distanceMeters >= start && facility.distanceMeters < edge + (edge === radiusMeters ? 1 : 0)).length;
    const label = start === 0 ? `Under ${edge >= 1000 ? `${edge / 1000} km` : `${edge} m`}` : `${start >= 1000 ? `${start / 1000} km` : `${start} m`} to ${edge >= 1000 ? `${edge / 1000} km` : `${edge} m`}`;
    start = edge;
    return { label, count };
  });
}

export function formatDistance(meters: number | null): string {
  if (meters == null || !Number.isFinite(meters)) return "Not mapped";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatPeople(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "Unavailable";
  return Math.round(value).toLocaleString("en-US");
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
