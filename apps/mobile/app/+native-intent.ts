import { routeForWebPath, ssoCallbackPath } from '@/lib/links';

/**
 * Rewrites incoming links before Expo Router matches them: the Google sign-in return link
 * (geet://sso-callback), https://listengeet.com/t/{id}, /song/{slug-id}, /j/{code}, /u/{username},
 * /playlist/{id}, /artist/{idOrLegacyName}, /album/{slug}. Unknown paths fall through unchanged.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  return ssoCallbackPath(path) ?? routeForWebPath(path) ?? path;
}
