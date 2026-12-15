/**
 * Typed client for the Geet API (docs/15). Mirrors apps/web/src/lib/api.ts `callApi`:
 * Bearer Clerk JWT, the API's own plain-words error message, ApiError(status, code, message).
 * Pure TypeScript (no React Native imports) so it can be unit tested.
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const NETWORK_MESSAGE = "Can't reach Geet. Check your connection.";
export const GENERIC_MESSAGE = 'Something went wrong. Try again.';
export const RATE_LIMIT_MESSAGE = 'Slow down a little, then try again.';

export function apiBase(): string {
  return (process.env.EXPO_PUBLIC_API_URL ?? 'https://api.listengeet.com').replace(/\/$/, '');
}

export interface CallOptions {
  method?: 'GET' | 'PATCH' | 'PUT' | 'POST' | 'DELETE';
  body?: unknown;
  /** Resolves a Clerk session token, or null for a guest call. */
  token?: () => Promise<string | null>;
  signal?: AbortSignal;
}

export type Api = <T>(path: string, options?: Omit<CallOptions, 'token'>) => Promise<T>;

function isAbort(err: unknown): boolean {
  return (
    typeof err === 'object' && err !== null && (err as { name?: string }).name === 'AbortError'
  );
}

export async function callApi<T>(
  path: string,
  { method = 'GET', body, token, signal }: CallOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const jwt = token ? await token().catch(() => null) : null;
  if (jwt) headers.Authorization = `Bearer ${jwt}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(`${apiBase()}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (isAbort(err)) throw err;
    throw new ApiError(0, 'network', NETWORK_MESSAGE);
  }
  const data = (await res.json().catch(() => null)) as {
    error?: { code?: string; message?: string };
  } | null;
  if (!res.ok) {
    const code = data?.error?.code ?? (res.status === 429 ? 'rate_limited' : 'server_error');
    const message =
      data?.error?.message ?? (res.status === 429 ? RATE_LIMIT_MESSAGE : GENERIC_MESSAGE);
    throw new ApiError(res.status, code, message);
  }
  return data as T;
}

/** Plain words for any thrown value, for toasts and inline errors. Never shows codes (doc 10). */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.status === 429 ? RATE_LIMIT_MESSAGE : err.message;
  return GENERIC_MESSAGE;
}

export const isUnauthorized = (err: unknown): boolean =>
  err instanceof ApiError && err.status === 401;
export const isNetworkError = (err: unknown): boolean =>
  err instanceof ApiError && err.code === 'network';

/**
 * Turns an API-relative asset path into a loadable URL.
 * The API returns absolute media URLs for covers and `/illustrations/...` paths are web-only assets,
 * so they map to null and the caller draws the duotone fallback cover.
 */
export function assetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  // The API's cover fallback is a CDN illustration (SVG); draw the duotone fallback instead.
  if (path.endsWith('/illustrations/cover-fallback.svg')) return null;
  if (/^(https?|file):\/\//i.test(path)) return path;
  if (path.startsWith('/api/')) return `${apiBase()}${path}`;
  return null;
}
