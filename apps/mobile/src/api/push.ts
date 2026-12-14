import type { PushPrefs } from '@/push/logic';
import type { Api } from './client';

/**
 * Push registration for this Android device (FCM token).
 *
 * `GET` and `DELETE` work today. `POST` with `kind: 'fcm'` is a PROPOSED small extension of the
 * existing `/api/push/subscribe` (docs/BACKEND_CHANGES.md #5): the `push_tokens` table already
 * allows `kind = 'fcm'` with `keys` null, but the handler still demands web-push keys. The app only
 * calls it when the build sets EXPO_PUBLIC_PUSH_ENABLED=true.
 */
export const pushApi = (api: Api) => ({
  status: () =>
    api<{ subscribed: boolean; prefs: Partial<PushPrefs> | null }>('/api/push/subscribe'),
  register: (token: string, prefs: PushPrefs) =>
    api<{ ok: boolean; subscribed: boolean }>('/api/push/subscribe', {
      method: 'POST',
      body: { kind: 'fcm', endpoint: token, prefs },
    }),
  unregister: (token: string) =>
    api<{ ok: boolean; unsubscribed: boolean }>('/api/push/subscribe', {
      method: 'DELETE',
      body: { endpoint: token },
    }),
});
