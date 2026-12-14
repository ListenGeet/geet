import { useEffect, useMemo, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { pushApi } from '@/api';
import { useSession } from '@/auth';
import { useLocale, type StringKey } from '@/i18n';
import { normalizePrefs, routeFromPushData, type PushCategory } from './logic';
import {
  configureForeground,
  ensureChannels,
  getFcmToken,
  permissionState,
  saveToken,
  savedToken,
} from './notifications';
import { pushEnabled } from './usePush';

const CHANNEL_LABEL: Record<PushCategory, StringKey> = {
  messages: 'push.cat.messages',
  friend_requests: 'push.cat.friend_requests',
  jams: 'push.cat.jams',
  suggestions: 'push.cat.suggestions',
};

/**
 * Mounted once at the root, only does anything in builds with EXPO_PUBLIC_PUSH_ENABLED=true:
 *  - shows notifications that arrive in the foreground and creates the four Android channels;
 *  - keeps the server's copy of the FCM token fresh (the token can rotate);
 *  - routes a tapped notification (also from a cold start) to the screen its `url` names.
 * It never asks for permission by itself: that is a button in the account sheet.
 */
export function PushBridge() {
  const { api, status } = useSession();
  const { t } = useLocale();
  const router = useRouter();
  const endpoints = useMemo(() => pushApi(api), [api]);
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (!pushEnabled()) return;
    configureForeground();
  }, []);
  useEffect(() => {
    if (!pushEnabled()) return;
    void ensureChannels((c) => t(CHANNEL_LABEL[c]));
  }, [t]);

  // Token refresh: re-register the new token with the same category switches.
  useEffect(() => {
    if (!pushEnabled() || status !== 'ready') return;
    let cancelled = false;
    const sync = async (token: string | null) => {
      if (!token || cancelled) return;
      if ((await savedToken()) === token) return;
      if (!(await savedToken())) return; // never registered on this device: nothing to refresh
      const prefs = normalizePrefs((await endpoints.status().catch(() => null))?.prefs);
      await endpoints
        .register(token, prefs)
        .then(() => saveToken(token))
        .catch(() => undefined);
    };
    void (async () => {
      if ((await permissionState()).state === 'granted') await sync(await getFcmToken());
    })();
    const sub = Notifications.addPushTokenListener(
      (token) => void sync(typeof token.data === 'string' ? token.data : null),
    );
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [status, endpoints]);

  // Taps: while the app runs, and the one that launched it.
  useEffect(() => {
    if (!pushEnabled() || status !== 'ready') return;
    const open = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const id = response.notification.request.identifier;
      if (handled.current === id) return;
      handled.current = id;
      const route = routeFromPushData(response.notification.request.content.data);
      if (route) router.push(route as never);
    };
    void Notifications.getLastNotificationResponseAsync().then(open);
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, [status, router]);

  return null;
}
