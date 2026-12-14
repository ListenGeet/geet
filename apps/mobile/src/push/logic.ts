/** Pure push rules (no React Native imports, unit tested). */
import { routeForWebPath } from '@/lib/links';

/** Same four categories the API uses (apps/api/src/lib/push.ts `PushCategory`) and stores in `prefs`. */
export const PUSH_CATEGORIES = ['friend_requests', 'messages', 'jams', 'suggestions'] as const;
export type PushCategory = (typeof PUSH_CATEGORIES)[number];
export type PushPrefs = Record<PushCategory, boolean>;

export const DEFAULT_PREFS: PushPrefs = {
  friend_requests: true,
  messages: true,
  jams: true,
  suggestions: true,
};

/** Push is opt-in per build: it needs google-services.json and the API change in docs/BACKEND_CHANGES.md. */
export const pushEnabledFlag = (value: string | undefined): boolean =>
  value === 'true' || value === '1';

/** The API treats a missing key as on, so only an explicit `false` turns a category off. */
export function normalizePrefs(raw: unknown): PushPrefs {
  const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const out = { ...DEFAULT_PREFS };
  for (const k of PUSH_CATEGORIES) if (src[k] === false) out[k] = false;
  return out;
}

/** Android channel importance per category: messages and jams interrupt, the rest are quiet. */
export const CHANNEL_IMPORTANCE: Record<PushCategory, 'high' | 'default'> = {
  messages: 'high',
  jams: 'high',
  friend_requests: 'default',
  suggestions: 'default',
};

/**
 * Where a tapped notification goes. The API sends `data.url` as a web path (`/chat/<id>`,
 * `/j/<code>`, `/friends?tab=requests`, `/notifications`); only paths the app owns are followed.
 */
export function routeFromPushData(data: unknown): string | null {
  const url = data && typeof data === 'object' ? (data as { url?: unknown }).url : null;
  if (typeof url !== 'string' || url.length === 0 || url.length > 500) return null;
  if (!url.startsWith('/') && !/^https:\/\/listengeet\.com\//i.test(url)) return null;
  return routeForWebPath(url);
}
