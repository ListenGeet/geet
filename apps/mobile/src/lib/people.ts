import type { UserSummary } from '@/shared/social';

type Named = Pick<UserSummary, 'username' | 'displayName'>;

/** Display name, else @username, else the caller's fallback ("Someone"). */
export const personName = (u: Named | null | undefined, fallback: string): string =>
  u?.displayName?.trim() || (u?.username ? `@${u.username}` : fallback);

export const profileUrl = (username: string): string => `https://listengeet.com/u/${username}`;
export const jamUrl = (code: string): string => `https://listengeet.com/j/${code}`;
export const trackUrl = (id: string): string => `https://listengeet.com/t/${id}`;

/** "listening since" in whole minutes for the Friends list ("Listening now" rows). */
export function listeningAgo(sinceIso: string, now = Date.now()): number {
  return Math.max(0, Math.floor((now - new Date(sinceIso).getTime()) / 60_000));
}

/** Relative time for notifications and requests: a number plus a unit key the caller translates. */
export function relativeTime(
  iso: string,
  now = Date.now(),
): { unit: 'now' | 'min' | 'hour' | 'day'; n: number } {
  const mins = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
  if (mins < 1) return { unit: 'now', n: 0 };
  if (mins < 60) return { unit: 'min', n: mins };
  if (mins < 60 * 24) return { unit: 'hour', n: Math.floor(mins / 60) };
  return { unit: 'day', n: Math.floor(mins / (60 * 24)) };
}
