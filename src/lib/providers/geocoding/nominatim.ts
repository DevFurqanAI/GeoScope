import { getEnv, userAgent } from "@/config/env";
import { cached } from "@/lib/cache/memory";
import { fetchJson, sleep } from "@/lib/http";
import type { ProviderResult } from "@/types/provider";

export type GeocodeHit = {
  name: string;
  latitude: number;
  longitude: number;
  type: string | null;
};

const HOUR = 60 * 60 * 1000;
let lastNominatim = 0;
let chain: Promise<void> = Promise.resolve();

function schedule<T>(task: () => Promise<T>): Promise<T> {
  const run = chain.then(async () => {
    const wait = Math.max(0, 1100 - (Date.now() - lastNominatim));
    if (wait) await sleep(wait);
    lastNominatim = Date.now();
    return task();
  });
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export async function searchPlaces(query: string): Promise<ProviderResult<GeocodeHit[]>> {
  const env = getEnv();
  const key = `nominatim:${query.trim().toLowerCase()}`;
  try {
    const hits = await cached(key, 24 * HOUR, () =>
      schedule(async () => {
        const url = new URL("/search", env.nominatimBaseUrl.endsWith("/") ? env.nominatimBaseUrl : `${env.nominatimBaseUrl}/`);
        url.searchParams.set("q", query);
        url.searchParams.set("format", "jsonv2");
        url.searchParams.set("addressdetails", "1");
        url.searchParams.set("limit", "5");
        const payload = await fetchJson(url.toString(), {
          headers: {
            Accept: "application/json",
            "User-Agent": userAgent(env),
          },
          timeoutMs: 10000,
          retries: 0,
        });
        if (!Array.isArray(payload)) return [];
        return payload.flatMap((item) => {
          if (!item || typeof item !== "object") return [];
          const row = item as Record<string, unknown>;
          const latitude = Number(row.lat);
          const longitude = Number(row.lon);
          const name = typeof row.display_name === "string" ? row.display_name : "";
          if (!name || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
          if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return [];
          return [{
            name,
            latitude,
            longitude,
            type: typeof row.type === "string" ? row.type : null,
          }];
        });
      }),
    );
    return {
      status: "success",
      data: hits,
      source: "Nominatim / OpenStreetMap",
      sourceUrl: "https://nominatim.org/release-docs/latest/api/Search/",
      fetchedAt: new Date().toISOString(),
      limitations: [
        "Public Nominatim is a shared community service with a strict request rate.",
        "Search runs only after you submit a place name. Results can be incomplete or ambiguous.",
      ],
    };
  } catch {
    return {
      status: "error",
      data: null,
      source: "Nominatim / OpenStreetMap",
      sourceUrl: "https://nominatim.org/release-docs/latest/api/Search/",
      fetchedAt: new Date().toISOString(),
      limitations: ["Place search is temporarily unavailable. Select the location on the map instead."],
      message: "Place search is temporarily unavailable. Select the location on the map instead.",
    };
  }
}
