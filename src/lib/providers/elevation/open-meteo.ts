import { getEnv, userAgent } from "@/config/env";
import { cached } from "@/lib/cache/memory";
import { fetchJson } from "@/lib/http";
import type { ProviderResult } from "@/types/provider";

export async function fetchElevation(latitude: number, longitude: number): Promise<ProviderResult<number>> {
  const env = getEnv();
  const sourceUrl = "https://open-meteo.com/en/docs/elevation-api";
  try {
    const elevation = await cached(`elevation:${latitude.toFixed(4)}:${longitude.toFixed(4)}`, 30 * 24 * 60 * 60 * 1000, async () => {
      const host = env.openMeteoApiKey ? "https://customer-api.open-meteo.com" : "https://api.open-meteo.com";
      const url = new URL("/v1/elevation", host);
      url.searchParams.set("latitude", String(latitude));
      url.searchParams.set("longitude", String(longitude));
      if (env.openMeteoApiKey) url.searchParams.set("apikey", env.openMeteoApiKey);
      const payload = await fetchJson(url.toString(), {
        headers: { Accept: "application/json", "User-Agent": userAgent(env) },
        timeoutMs: 8000,
        retries: 1,
      }) as { elevation?: unknown };
      const value = Array.isArray(payload.elevation) ? payload.elevation[0] : null;
      if (typeof value !== "number" || !Number.isFinite(value)) {
        throw new Error("missing elevation");
      }
      return value;
    });
    return {
      status: "success",
      data: elevation,
      source: "Open-Meteo elevation dataset",
      sourceUrl,
      fetchedAt: new Date().toISOString(),
      limitations: [
        "Elevation is dataset-derived, not a site survey.",
        "Elevation alone does not show construction suitability, soil strength, drainage, or flood safety.",
      ],
    };
  } catch {
    return {
      status: "unavailable",
      data: null,
      source: "Open-Meteo elevation dataset",
      sourceUrl,
      fetchedAt: new Date().toISOString(),
      limitations: ["Elevation could not be retrieved for this point."],
      message: "Elevation is currently unavailable.",
    };
  }
}
