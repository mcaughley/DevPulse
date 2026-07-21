export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

async function doFetch(
  url: string,
  init: RequestInit = {},
  timeoutMs = 12_000,
): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new HttpError(
        res.status,
        `${res.status} ${res.statusText}${body ? `: ${body.slice(0, 200)}` : ""}`,
      );
    }
    return res;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchJson<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs = 12_000,
): Promise<T> {
  const res = await doFetch(url, init, timeoutMs);
  return (await res.json()) as T;
}

export async function fetchJsonWithHeaders<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs = 12_000,
): Promise<{ data: T; headers: Headers }> {
  const res = await doFetch(url, init, timeoutMs);
  return { data: (await res.json()) as T, headers: res.headers };
}

export async function fetchText(
  url: string,
  init: RequestInit = {},
  timeoutMs = 12_000,
): Promise<string> {
  const res = await doFetch(url, init, timeoutMs);
  return res.text();
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

export function isRateLimit(err: unknown): boolean {
  return err instanceof HttpError && (err.status === 403 || err.status === 429);
}
