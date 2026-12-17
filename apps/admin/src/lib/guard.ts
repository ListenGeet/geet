import { ADMIN_ROBOTS_TAG } from '@geet/shared';

/**
 * Paths reachable without a session. `/api/*` is the local-development rewrite to the API,
 * which authenticates every request itself.
 */
export function isPublicPath(pathname: string): boolean {
  return (
    pathname === '/robots.txt' ||
    pathname === '/sign-in' ||
    pathname.startsWith('/sign-in/') ||
    pathname.startsWith('/api/') ||
    pathname.startsWith('/__clerk/')
  );
}

export function noindex<T extends Response>(response: T): T {
  response.headers.set('X-Robots-Tag', ADMIN_ROBOTS_TAG);
  return response;
}
