/** Shared Sentry settings (server, edge and browser). Pure and dependency-free so it can be unit-tested. */

type Scrubbable = {
  user?: unknown;
  server_name?: string;
  request?: {
    url?: string;
    cookies?: unknown;
    headers?: unknown;
    data?: unknown;
    query_string?: unknown;
    env?: unknown;
  };
};

/** Removes personal data from an event before it leaves the process: user, IP-bearing fields, cookies, headers, bodies, query strings. */
export function scrubEvent<E extends Scrubbable>(event: E): E {
  delete event.user;
  delete event.server_name;
  const r = event.request;
  if (r) {
    delete r.cookies;
    delete r.headers;
    delete r.data;
    delete r.query_string;
    delete r.env;
    if (typeof r.url === 'string') r.url = r.url.split(/[?#]/)[0];
  }
  return event;
}

/** Noise that is never actionable. */
export const SENTRY_IGNORE = [
  'ResizeObserver loop limit exceeded',
  'ResizeObserver loop completed with undelivered notifications.',
];

/** Options common to every runtime. With no DSN the SDK stays off, so local dev and CI send nothing. */
export function sentryCommon() {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() || undefined;
  return {
    dsn,
    enabled: Boolean(dsn),
    environment: process.env.NEXT_PUBLIC_APP_ENV || process.env.NODE_ENV || 'development',
    release: process.env.NEXT_PUBLIC_RELEASE || undefined, // Vercel commit SHA, injected by next.config.mjs
    sendDefaultPii: false,
    tracesSampleRate: 0, // errors only; keeps the free quota for errors
    ignoreErrors: SENTRY_IGNORE,
  };
}
