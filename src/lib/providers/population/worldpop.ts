import { getEnv, userAgent } from "@/config/env";
import { cached } from "@/lib/cache/memory";
import { fetchJson, sleep } from "@/lib/http";
import type { ProviderResult } from "@/types/provider";

export type PopulationEstimate = {
  estimatedResidents: number;
  providerDensityPerSqKm: number | null;
  year: number | null;
  version: string | null;
  resolution: string | null;
  providerAreaSqKm: number | null;
  sourceLabel: string;
};

const LIMITATIONS = [
  "Population estimates are modeled grid counts, not an official census of this circle.",
  "Residential population is not daytime population, footfall, or customer demand.",
  "About 100 m cells do not describe individual buildings.",
];

function readPopulation(payload: unknown): PopulationEstimate | null {
  if (!payload || typeof payload !== "object") return null;
  const row = payload as Record<string, unknown>;
  const residents = row.total_population;
  if (typeof residents !== "number" || !Number.isFinite(residents)) return null;
  const source = typeof row.data_source === "string" ? row.data_source : "WorldPop Global2";
  return {
    estimatedResidents: residents,
    providerDensityPerSqKm: typeof row.population_density === "number" ? row.population_density : null,
    year: typeof row.data_year === "number" ? row.data_year : null,
    version: source,
    resolution: "about 100 m",
    providerAreaSqKm: typeof row.area_km2 === "number" ? row.area_km2 : null,
    sourceLabel: source,
  };
}

async function pollTask(taskId: string, headers: HeadersInit): Promise<unknown> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    await sleep(1500);
    const payload = await fetchJson(`https://api.worldpop.org/v3/tasks/${encodeURIComponent(taskId)}`, {
      headers,
      timeoutMs: 10000,
      retries: 0,
    });
    if (readPopulation(payload)) return payload;
  }
  return null;
}

export async function fetchPopulation(
  polygon: { type: "Polygon"; coordinates: number[][][] },
  year: number,
): Promise<ProviderResult<PopulationEstimate>> {
  const env = getEnv();
  const sourceUrl = "https://api.worldpop.org/v3/documentation";
  const key = `worldpop:${year}:${JSON.stringify(polygon.coordinates[0]?.slice(0, 4))}:${polygon.coordinates[0]?.length}`;
  try {
    const estimate = await cached(key, 7 * 24 * 60 * 60 * 1000, async () => {
      const headers = {
        Accept: "application/json",
        "Content-Type": "application/json",
        "User-Agent": userAgent(env),
      };
      const payload = await fetchJson("https://api.worldpop.org/v3/population", {
        method: "POST",
        headers,
        body: JSON.stringify({ geojson: polygon, year }),
        timeoutMs: 20000,
        retries: 0,
      });
      const direct = readPopulation(payload);
      if (direct) return direct;
      const taskId = payload && typeof payload === "object" ? (payload as { task_id?: unknown }).task_id : null;
      if (typeof taskId === "string" && taskId) {
        const polled = await pollTask(taskId, headers);
        const fromTask = readPopulation(polled);
        if (fromTask) return fromTask;
      }
      throw new Error("population unavailable");
    });
    return {
      status: "success",
      data: estimate,
      source: "WorldPop",
      sourceUrl,
      fetchedAt: new Date().toISOString(),
      datasetDate: estimate.year ? String(estimate.year) : undefined,
      datasetVersion: estimate.version ?? undefined,
      limitations: LIMITATIONS,
    };
  } catch {
    return {
      status: "unavailable",
      data: null,
      source: "WorldPop",
      sourceUrl,
      fetchedAt: new Date().toISOString(),
      limitations: LIMITATIONS,
      message: "Population information is currently unavailable.",
    };
  }
}
