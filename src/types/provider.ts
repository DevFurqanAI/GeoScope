export type ProviderStatus = "success" | "partial" | "unavailable" | "error";

export type ProviderResult<T> = {
  status: ProviderStatus;
  data: T | null;
  source: string;
  sourceUrl: string;
  fetchedAt: string;
  datasetDate?: string;
  datasetVersion?: string;
  limitations: string[];
  message?: string;
};
