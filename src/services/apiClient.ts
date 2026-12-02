export class ServiceError extends Error {
  statusCode: number;
  retryable: boolean;

  constructor(message: string, statusCode = 500, retryable = true) {
    super(message);
    this.name = "ServiceError";
    this.statusCode = statusCode;
    this.retryable = retryable;
  }
}

const DEFAULT_LATENCY_MS = 180;

export async function simulateRequest<T>(
  resolver: () => T,
  options?: { delayMs?: number; failRate?: number; errorMessage?: string }
): Promise<T> {
  const delayMs = options?.delayMs ?? DEFAULT_LATENCY_MS;
  await new Promise((resolve) => setTimeout(resolve, delayMs));

  if (options?.failRate && Math.random() < options.failRate) {
    throw new ServiceError(
      options.errorMessage ?? "Unable to reach Hyd Organic services. Please try again.",
      503,
      true
    );
  }

  return resolver();
}

export function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

