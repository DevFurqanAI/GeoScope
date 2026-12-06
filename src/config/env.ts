export type AppEnv = {
  supabaseUrl: string;
  supabaseAnonKey: string;
  geminiApiKey: string;
  geminiModel: string;
  openRouteServiceApiKey: string;
  nominatimBaseUrl: string;
  nominatimContactEmail: string;
  overpassApiUrl: string;
  openMeteoApiKey: string;
  mapTileUrl: string;
  mapAttribution: string;
};

const DEFAULT_TILES = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const DEFAULT_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

export function getEnv(): AppEnv {
  return {
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "",
    supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "",
    geminiApiKey: process.env.GEMINI_API_KEY?.trim() ?? "",
    geminiModel: process.env.GEMINI_MODEL?.trim() || "gemini-3.8-flash",
    openRouteServiceApiKey: process.env.OPENROUTESERVICE_API_KEY?.trim() ?? "",
    nominatimBaseUrl:
      process.env.NOMINATIM_BASE_URL?.trim() ||
      "https://nominatim.openstreetmap.org",
    nominatimContactEmail: process.env.NOMINATIM_CONTACT_EMAIL?.trim() ?? "",
    overpassApiUrl:
      process.env.OVERPASS_API_URL?.trim() ||
      "https://overpass.openstreetmap.fr/api/interpreter",
    openMeteoApiKey: process.env.OPEN_METEO_API_KEY?.trim() ?? "",
    mapTileUrl: process.env.MAP_TILE_URL?.trim() || DEFAULT_TILES,
    mapAttribution: process.env.MAP_TILE_ATTRIBUTION?.trim() || DEFAULT_ATTRIBUTION,
  };
}

export function supabaseConfigured(env: AppEnv = getEnv()): boolean {
  return Boolean(env.supabaseUrl && env.supabaseAnonKey);
}

export function userAgent(env: AppEnv = getEnv()): string {
  const contact = env.nominatimContactEmail || "set NOMINATIM_CONTACT_EMAIL";
  return `GeoScope/1.0 (location intelligence prototype; ${contact})`;
}

export function mapConfig() {
  const env = getEnv();
  return { tileUrl: env.mapTileUrl, attribution: env.mapAttribution };
}
