import { Linking } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { kv } from '@/lib/kv';
import { CHANNEL_IMPORTANCE, PUSH_CATEGORIES, type PushCategory } from './logic';

export type PermissionState = 'granted' | 'denied' | 'undetermined';
const TOKEN_KEY = 'geet-push-token';

/** Show notifications that arrive while the app is open (banner and list, no sound or badge). */
export function configureForeground(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** One Android channel per category. The channel id equals the category so the server can target it. */
export async function ensureChannels(name: (c: PushCategory) => string): Promise<void> {
  await Promise.all(
    PUSH_CATEGORIES.map((c) =>
      Notifications.setNotificationChannelAsync(c, {
        name: name(c),
        importance:
          CHANNEL_IMPORTANCE[c] === 'high' ? AndroidImportance.HIGH : AndroidImportance.DEFAULT,
        lightColor: '#FFDC00',
      }),
    ),
  );
}

export async function permissionState(): Promise<{ state: PermissionState; canAskAgain: boolean }> {
  const p = await Notifications.getPermissionsAsync();
  return {
    state: p.granted
      ? 'granted'
      : p.canAskAgain && p.status === 'undetermined'
        ? 'undetermined'
        : 'denied',
    canAskAgain: p.canAskAgain,
  };
}

/** Android 13+ shows the system prompt once; after two refusals only system settings can enable it. */
export async function requestPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) {
    await Linking.openSettings();
    return false;
  }
  return (await Notifications.requestPermissionsAsync()).granted;
}

/** The FCM registration token, or null when Firebase is not configured in this build. */
export async function getFcmToken(): Promise<string | null> {
  try {
    const t = await Notifications.getDevicePushTokenAsync();
    return typeof t.data === 'string' ? t.data : null;
  } catch {
    return null;
  }
}

export const savedToken = (): Promise<string | null> => kv.get(TOKEN_KEY);
export const saveToken = (token: string): Promise<void> => kv.set(TOKEN_KEY, token);
export const forgetToken = (): Promise<void> => kv.remove(TOKEN_KEY);
