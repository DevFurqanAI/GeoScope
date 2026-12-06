import type { ProviderSummary } from "@/types/analysis";

const ORDER = [
  ["infrastructure", "Infrastructure"],
  ["population", "Population"],
  ["environment", "Environment"],
  ["routing", "Routing"],
  ["terrain", "Terrain"],
] as const;

export function coverageRows(providers: ProviderSummary[]) {
  return ORDER.map(([id, label]) => {
    const match = providers.find((provider) => provider.id === id || (id === "environment" && provider.id === "air"));
    const weather = providers.find((provider) => provider.id === "environment");
    const air = providers.find((provider) => provider.id === "air");
    if (id === "environment") {
      const parts = [weather, air].filter(Boolean);
      if (!parts.length) return { id, label, status: "unavailable" as const, detail: "Not retrieved" };
      const failed = parts.every((part) => part && (part.status === "error" || part.status === "unavailable"));
      const mixed = parts.some((part) => part && part.status !== "success");
      return {
        id,
        label,
        status: failed ? "unavailable" as const : mixed ? "partial" as const : "success" as const,
        detail: failed ? "Unavailable" : mixed ? "Partially available" : "Available",
      };
    }
    if (!match) return { id, label, status: "unavailable" as const, detail: "Unavailable" };
    const detail = match.status === "success" ? "Available" : match.status === "partial" ? "Partially available" : "Unavailable";
    return { id, label, status: match.status === "success" ? "success" as const : match.status === "partial" ? "partial" as const : "unavailable" as const, detail };
  });
}
