import { useCallback, useEffect, useMemo, useState } from 'react';
import { pushApi } from '@/api';
import { useSession } from '@/auth';
import {
  forgetToken,
  getFcmToken,
  permissionState,
  requestPermission,
  saveToken,
  savedToken,
  type PermissionState,
} from './notifications';
import { DEFAULT_PREFS, normalizePrefs, pushEnabledFlag, type PushPrefs } from './logic';

export const pushEnabled = (): boolean => pushEnabledFlag(process.env.EXPO_PUBLIC_PUSH_ENABLED);

export type PushResult = 'on' | 'blocked' | 'unavailable' | 'error';

/**
 * Push settings for this device. `enable` asks for permission, fetches the FCM token and registers
 * it; `savePrefs` re-registers with new category switches; `disable` removes the token server side.
 */
export function usePush() {
  const { api, status } = useSession();
  const endpoints = useMemo(() => pushApi(api), [api]);
  const [permission, setPermission] = useState<PermissionState>('undetermined');
  const [registered, setRegistered] = useState(false);
  const [prefs, setPrefs] = useState<PushPrefs>(DEFAULT_PREFS);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    if (!pushEnabled() || status !== 'ready') return;
    setPermission((await permissionState()).state);
    setRegistered(!!(await savedToken()));
    try {
      const s = await endpoints.status();
      setPrefs(normalizePrefs(s.prefs));
    } catch {
      /* offline: keep the defaults */
    }
  }, [endpoints, status]);
  useEffect(() => void refresh(), [refresh]);

  const register = useCallback(
    async (next: PushPrefs): Promise<PushResult> => {
      const token = await getFcmToken();
      if (!token) return 'unavailable';
      try {
        await endpoints.register(token, next);
      } catch {
        return 'error';
      }
      await saveToken(token);
      setRegistered(true);
      setPrefs(next);
      return 'on';
    },
    [endpoints],
  );

  const enable = useCallback(async (): Promise<PushResult> => {
    setBusy(true);
    try {
      const granted = await requestPermission();
      setPermission((await permissionState()).state);
      if (!granted) return 'blocked';
      return await register(prefs);
    } finally {
      setBusy(false);
    }
  }, [prefs, register]);

  const savePrefs = useCallback(
    async (next: PushPrefs): Promise<PushResult> => {
      setPrefs(next);
      return registered ? register(next) : 'on';
    },
    [register, registered],
  );

  const disable = useCallback(async () => {
    setBusy(true);
    try {
      const token = await savedToken();
      if (token) await endpoints.unregister(token).catch(() => undefined);
      await forgetToken();
      setRegistered(false);
    } finally {
      setBusy(false);
    }
  }, [endpoints]);

  return {
    available: pushEnabled(),
    permission,
    registered,
    prefs,
    busy,
    enable,
    disable,
    savePrefs,
    refresh,
  };
}

/** Called before sign-out so this device stops receiving the account's notifications. */
export async function unregisterBeforeSignOut(
  api: ReturnType<typeof useSession>['api'],
): Promise<void> {
  if (!pushEnabled()) return;
  const token = await savedToken();
  if (!token) return;
  await pushApi(api)
    .unregister(token)
    .catch(() => undefined);
  await forgetToken();
}
