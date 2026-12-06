import { getEnv, userAgent } from "@/config/env";
import { cached } from "@/lib/cache/memory";
import { fetchJson } from "@/lib/http";
import type { ProviderResult } from "@/types/provider";

export type WeatherReading = {
  temperatureC: number | null;
  humidityPercent: number | null;
  precipitationMm: number | null;
  windSpeedKmh: number | null;
  observedAt: string | null;
  elevationMeters: number | null;
};

export type AirReading = {
  pm25: number | null;
  pm10: number | null;
  usAqi: number | null;
  observedAt: string | null;
};

const WEATHER_NOTE = [
  "Values are model estimates or short-range forecasts, not a permanent description of the site.",
  "One observation does not establish climate suitability.",
  "Air quality from this model is not a ground-level sensor reading at the property.",
];

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function weatherHost(key: string): string {
  return key ? "https://customer-api.open-meteo.com" : "https://api.open-meteo.com";
}

function withKey(url: URL, key: string) {
  if (key) url.searchParams.set("apikey", key);
}

export async function fetchWeather(latitude: number, longitude: number): Promise<ProviderResult<WeatherReading>> {
  const env = getEnv();
  const sourceUrl = "https://open-meteo.com/en/docs";
  try {
    const data = await cached(`weather:${latitude.toFixed(3)}:${longitude.toFixed(3)}`, 30 * 60 * 1000, async () => {
      const url = new URL("/v1/forecast", weatherHost(env.openMeteoApiKey));
      url.searchParams.set("latitude", String(latitude));
      url.searchParams.set("longitude", String(longitude));
      url.searchParams.set("current", "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m");
      url.searchParams.set("timezone", "auto");
      withKey(url, env.openMeteoApiKey);
      const payload = await fetchJson(url.toString(), {
        headers: { Accept: "application/json", "User-Agent": userAgent(env) },
        timeoutMs: 9000,
        retries: 1,
      }) as { current?: Record<string, unknown>; elevation?: unknown };
      const current = payload.current ?? {};
      return {
        temperatureC: numberOrNull(current.temperature_2m),
        humidityPercent: numberOrNull(current.relative_humidity_2m),
        precipitationMm: numberOrNull(current.precipitation),
        windSpeedKmh: numberOrNull(current.wind_speed_10m),
        observedAt: typeof current.time === "string" ? current.time : null,
        elevationMeters: numberOrNull(payload.elevation),
      } satisfies WeatherReading;
    });
    return {
      status: "success",
      data,
      source: "Open-Meteo forecast models",
      sourceUrl,
      fetchedAt: new Date().toISOString(),
      datasetDate: data.observedAt ?? undefined,
      limitations: WEATHER_NOTE,
    };
  } catch {
    return {
      status: "error",
      data: null,
      source: "Open-Meteo forecast models",
      sourceUrl,
      fetchedAt: new Date().toISOString(),
      limitations: WEATHER_NOTE,
      message: "Current weather estimates are unavailable.",
    };
  }
}

export async function fetchAirQuality(latitude: number, longitude: number): Promise<ProviderResult<AirReading>> {
  const env = getEnv();
  const sourceUrl = "https://open-meteo.com/en/docs/air-quality-api";
  try {
    const data = await cached(`air:${latitude.toFixed(3)}:${longitude.toFixed(3)}`, 30 * 60 * 1000, async () => {
      const host = env.openMeteoApiKey ? "https://customer-air-quality-api.open-meteo.com" : "https://air-quality-api.open-meteo.com";
      const url = new URL("/v1/air-quality", host);
      url.searchParams.set("latitude", String(latitude));
      url.searchParams.set("longitude", String(longitude));
      url.searchParams.set("current", "pm2_5,pm10,us_aqi");
      url.searchParams.set("timezone", "auto");
      withKey(url, env.openMeteoApiKey);
      const payload = await fetchJson(url.toString(), {
        headers: { Accept: "application/json", "User-Agent": userAgent(env) },
        timeoutMs: 9000,
        retries: 1,
      }) as { current?: Record<string, unknown> };
      const current = payload.current ?? {};
      return {
        pm25: numberOrNull(current.pm2_5),
        pm10: numberOrNull(current.pm10),
        usAqi: numberOrNull(current.us_aqi),
        observedAt: typeof current.time === "string" ? current.time : null,
      } satisfies AirReading;
    });
    const anyValue = data.pm25 != null || data.pm10 != null || data.usAqi != null;
    return {
      status: anyValue ? "success" : "unavailable",
      data: anyValue ? data : null,
      source: "Open-Meteo air quality models",
      sourceUrl,
      fetchedAt: new Date().toISOString(),
      datasetDate: data.observedAt ?? undefined,
      limitations: WEATHER_NOTE,
      message: anyValue ? undefined : "Air quality estimates are unavailable for this location.",
    };
  } catch {
    return {
      status: "error",
      data: null,
      source: "Open-Meteo air quality models",
      sourceUrl,
      fetchedAt: new Date().toISOString(),
      limitations: WEATHER_NOTE,
      message: "Air quality estimates are unavailable.",
    };
  }
}
