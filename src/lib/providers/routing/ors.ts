import { getEnv, userAgent } from "@/config/env";
import { fetchJson } from "@/lib/http";
import type { ProviderResult } from "@/types/provider";
import type { RouteEstimate } from "@/types/analysis";

type Destination = { name: string; category: string; latitude: number; longitude: number; straightLineMeters: number };

export async function fetchDrivingMatrix(
  origin: { latitude: number; longitude: number },
  destinations: Destination[],
): Promise<ProviderResult<RouteEstimate[]>> {
  const env = getEnv();
  const sourceUrl = "https://openrouteservice.org/dev/#/api-docs/v2/matrix";
  if (!env.openRouteServiceApiKey) {
    return {
      status: "unavailable",
      data: null,
      source: "OpenRouteService",
      sourceUrl,
      fetchedAt: new Date().toISOString(),
      limitations: ["Driving distance is unavailable until an OpenRouteService API key is configured. Distances shown elsewhere are straight-line."],
      message: "Route estimates are not configured.",
    };
  }
  const selected = destinations.slice(0, 4);
  if (!selected.length) {
    return {
      status: "unavailable",
      data: null,
      source: "OpenRouteService",
      sourceUrl,
      fetchedAt: new Date().toISOString(),
      limitations: ["No destination was available for a route estimate."],
      message: "No route destinations were selected.",
    };
  }
  try {
    const locations = [
      [origin.longitude, origin.latitude],
      ...selected.map((item) => [item.longitude, item.latitude]),
    ];
    const payload = await fetchJson("https://api.openrouteservice.org/v2/matrix/driving-car", {
      method: "POST",
      headers: {
        Authorization: env.openRouteServiceApiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
        "User-Agent": userAgent(env),
      },
      body: JSON.stringify({
        locations,
        metrics: ["distance", "duration"],
        sources: [0],
        destinations: selected.map((_, index) => index + 1),
      }),
      timeoutMs: 12000,
      retries: 0,
    }) as { distances?: number[][]; durations?: number[][] };
    const distances = payload.distances?.[0] ?? [];
    const durations = payload.durations?.[0] ?? [];
    const estimates = selected.map((item, index) => ({
      name: item.name,
      category: item.category,
      straightLineMeters: item.straightLineMeters,
      drivingDistanceMeters: typeof distances[index] === "number" ? distances[index] : null,
      drivingDurationSeconds: typeof durations[index] === "number" ? durations[index] : null,
    }));
    return {
      status: "success",
      data: estimates,
      source: "OpenRouteService driving-car matrix",
      sourceUrl,
      fetchedAt: new Date().toISOString(),
      limitations: [
        "Driving figures are model estimates for a few selected destinations, not a survey of every facility.",
        "They are not walking times.",
      ],
    };
  } catch {
    return {
      status: "error",
      data: null,
      source: "OpenRouteService driving-car matrix",
      sourceUrl,
      fetchedAt: new Date().toISOString(),
      limitations: ["Routing failed. Straight-line distances remain available and are labeled as such."],
      message: "Route estimates are temporarily unavailable.",
    };
  }
}
