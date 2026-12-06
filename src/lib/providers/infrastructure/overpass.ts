import { FACILITY_LABELS, type FacilityCategory } from "@/config/categories";
import { getEnv, userAgent } from "@/config/env";
import { cached } from "@/lib/cache/memory";
import { fetchJson, ProviderRequestError } from "@/lib/http";
import type { ProviderResult } from "@/types/provider";

export type RawFeature = {
  id: string;
  name: string | null;
  category: FacilityCategory;
  latitude: number;
  longitude: number;
  sourceId: string;
  geometryType: "node" | "way" | "relation";
};

const OSM_LIMITATIONS = [
  "OpenStreetMap completeness varies by region. A mapped point is not proof that a place is open.",
  "Counts describe mapped facilities, not verified totals.",
  "Zero mapped results does not prove that no facility exists.",
];

function classify(tags: Record<string, string>): FacilityCategory | null {
  const amenity = tags.amenity;
  const shop = tags.shop;
  const leisure = tags.leisure;
  const railway = tags.railway;
  if (amenity === "hospital") return "hospital";
  if (amenity === "clinic") return "clinic";
  if (amenity === "doctors") return "doctors";
  if (amenity === "pharmacy" || shop === "chemist") return "pharmacy";
  if (amenity === "school") return "school";
  if (amenity === "college") return "college";
  if (amenity === "university") return "university";
  if (shop === "supermarket") return "supermarket";
  if (shop === "convenience" || shop === "general" || shop === "greengrocer") return "convenience";
  if (amenity === "restaurant") return "restaurant";
  if (amenity === "cafe") return "cafe";
  if (amenity === "fast_food") return "fast_food";
  if (amenity === "bank") return "bank";
  if (amenity === "atm") return "atm";
  if (amenity === "bus_stop" || tags.highway === "bus_stop") return "bus_stop";
  if (railway === "station" || railway === "halt" || tags.public_transport === "station") return "station";
  if (leisure === "park" || leisure === "garden") return "park";
  if (amenity === "place_of_worship") return "worship";
  if (amenity === "fuel") return "fuel";
  if (shop === "clothes") return "clothes";
  if (leisure === "fitness_centre" || leisure === "sports_centre") return "fitness";
  if (tags.landuse === "commercial" || tags.landuse === "retail") return "commercial";
  return null;
}

function query(lat: number, lon: number, radius: number): string {
  const around = `around:${Math.round(radius)},${lat},${lon}`;
  return `[out:json][timeout:25];
(
  nwr["amenity"~"^(hospital|clinic|doctors|pharmacy|school|college|university|restaurant|cafe|fast_food|bank|atm|bus_stop|fuel|place_of_worship)$"](${around});
  nwr["shop"~"^(supermarket|convenience|general|greengrocer|chemist|clothes)$"](${around});
  nwr["leisure"~"^(park|garden|fitness_centre|sports_centre)$"](${around});
  nwr["railway"~"^(station|halt)$"](${around});
  nwr["public_transport"="station"](${around});
  nwr["highway"="bus_stop"](${around});
  nwr["landuse"~"^(commercial|retail)$"](${around});
);
out center 700;`;
}

function parseElements(payload: unknown): { features: RawFeature[]; capped: boolean } {
  if (!payload || typeof payload !== "object" || !Array.isArray((payload as { elements?: unknown }).elements)) {
    throw new ProviderRequestError("The infrastructure response was not usable.", null, false);
  }
  const elements = (payload as { elements: unknown[] }).elements;
  const features: RawFeature[] = [];
  for (const element of elements) {
    if (!element || typeof element !== "object") continue;
    const row = element as Record<string, unknown>;
    const type = row.type;
    if (type !== "node" && type !== "way" && type !== "relation") continue;
    const id = Number(row.id);
    if (!Number.isFinite(id)) continue;
    const tags = row.tags && typeof row.tags === "object" ? row.tags as Record<string, unknown> : {};
    const stringTags: Record<string, string> = {};
    for (const [key, value] of Object.entries(tags)) {
      if (typeof value === "string") stringTags[key] = value;
    }
    const category = classify(stringTags);
    if (!category || !(category in FACILITY_LABELS)) continue;
    const center = row.center && typeof row.center === "object" ? row.center as { lat?: unknown; lon?: unknown } : null;
    const latitude = Number(row.lat ?? center?.lat);
    const longitude = Number(row.lon ?? center?.lon);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue;
    if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) continue;
    const name = stringTags.name || stringTags["name:en"] || stringTags["name:ur"] || null;
    features.push({
      id: `${type}/${id}`,
      name,
      category,
      latitude,
      longitude,
      sourceId: `${type}/${id}`,
      geometryType: type,
    });
  }
  return { features, capped: elements.length >= 700 };
}

export async function fetchInfrastructure(
  latitude: number,
  longitude: number,
  radiusMeters: number,
): Promise<ProviderResult<RawFeature[]>> {
  const env = getEnv();
  const source = "OpenStreetMap via Overpass";
  const sourceUrl = "https://wiki.openstreetmap.org/wiki/Overpass_API";
  const key = `overpass:${latitude.toFixed(5)}:${longitude.toFixed(5)}:${radiusMeters}`;
  try {
    const parsed = await cached(key, 6 * 60 * 60 * 1000, async () => {
      const body = new URLSearchParams({ data: query(latitude, longitude, radiusMeters) });
      const endpoints = [...new Set([
        env.overpassApiUrl,
        "https://overpass.openstreetmap.fr/api/interpreter",
        "https://overpass-api.de/api/interpreter",
      ])];
      let lastError: unknown;
      for (const endpoint of endpoints) {
        try {
          const payload = await fetchJson(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
              Accept: "application/json",
              "User-Agent": userAgent(env),
            },
            body,
            timeoutMs: 22000,
            retries: 0,
          });
          return parseElements(payload);
        } catch (error) {
          lastError = error;
          if (error instanceof ProviderRequestError && error.status === 429) throw error;
        }
      }
      throw lastError;
    });
    return {
      status: parsed.capped ? "partial" : "success",
      data: parsed.features,
      source,
      sourceUrl,
      fetchedAt: new Date().toISOString(),
      limitations: parsed.capped
        ? [...OSM_LIMITATIONS, "The infrastructure request was capped. Some mapped places in a busy area may be omitted."]
        : OSM_LIMITATIONS,
      message: parsed.capped ? "Mapped results were capped for this area." : undefined,
    };
  } catch (error) {
    const busy = error instanceof ProviderRequestError && (error.status === 429 || error.status === 504);
    return {
      status: "error",
      data: null,
      source,
      sourceUrl,
      fetchedAt: new Date().toISOString(),
      limitations: OSM_LIMITATIONS,
      message: busy
        ? "The infrastructure provider is temporarily busy."
        : "Mapped facilities could not be retrieved.",
    };
  }
}
