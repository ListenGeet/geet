import { routeForWebPath } from '@/lib/links';

/**
 * Rewrites incoming links before Expo Router matches them, so https://listengeet.com/t/{id},
 * /j/{code}, /u/{username}, /playlist/{id}, /artist/{name} and geet://... open the in-app screens.
 * Unknown paths fall through unchanged.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  return routeForWebPath(path) ?? path;
}
