export class ProviderRequestError extends Error {
  readonly status: number | null;
  readonly retryable: boolean;

  constructor(message: string, status: number | null, retryable: boolean) {
    super(message);
    this.name = "ProviderRequestError";
    this.status = status;
    this.retryable = retryable;
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function backoffMs(attempt: number): number {
  const base = 350 * 2 ** attempt;
  return base + Math.round(Math.random() * 200);
}

export async function fetchJson(
  url: string,
  init: RequestInit & { timeoutMs?: number; retries?: number } = {},
): Promise<unknown> {
  const { timeoutMs = 12000, retries = 0, ...requestInit } = init;
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, {
        ...requestInit,
        signal: controller.signal,
        cache: "no-store",
      });
      if (response.status === 429) {
        throw new ProviderRequestError("The data provider is busy.", 429, false);
      }
      if (!response.ok) {
        const retryable = response.status >= 500 || response.status === 408;
        throw new ProviderRequestError(
          `The data provider returned status ${response.status}.`,
          response.status,
          retryable,
        );
      }
      return await response.json();
    } catch (error) {
      lastError = error;
      const retryable =
        error instanceof ProviderRequestError
          ? error.retryable
          : error instanceof Error && error.name === "AbortError"
            ? true
            : true;
      if (error instanceof ProviderRequestError && error.status === 429) throw error;
      if (!retryable || attempt === retries) break;
      await sleep(backoffMs(attempt));
    } finally {
      clearTimeout(timer);
    }
  }

  if (lastError instanceof ProviderRequestError) throw lastError;
  if (lastError instanceof Error && lastError.name === "AbortError") {
    throw new ProviderRequestError("The data provider timed out.", null, false);
  }
  throw new ProviderRequestError("The data provider could not be reached.", null, false);
}
