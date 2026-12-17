import fs from 'node:fs';
import path from 'node:path';
import type { ExpoConfig } from 'expo/config';

/** Bump only for native changes; this is also the OTA runtime version. */
const VERSION = '0.1.0';

/**
 * Firebase config for push (FCM, free). Never committed. Without the file the app builds fine,
 * but push is off.
 */
const GOOGLE_SERVICES = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';
const hasGoogleServices = fs.existsSync(path.join(__dirname, GOOGLE_SERVICES));

/**
 * Set by EAS release builds. Release builds drop two permissions nothing in Geet uses:
 *  - SYSTEM_ALERT_WINDOW ("draw over other apps"): only React Native's dev overlay needs it;
 *  - RECEIVE_BOOT_COMPLETED: expo-notifications adds it to re-arm *scheduled local* notifications
 *    after a reboot. Geet only shows server pushes, which FCM delivers without it.
 * Local and debug builds keep them so the dev menu works.
 */
const RELEASE_BUILD = process.env.GEET_RELEASE === 'true';

/**
 * Android only. The package id can never change after users install, so choose it once.
 */
const config: ExpoConfig = {
  name: 'ListenGeet',
  slug: 'geet',
  owner: 'listengeet',
  scheme: 'geet',
  version: VERSION,
  runtimeVersion: { policy: 'appVersion' },
  updates: {
    url: 'https://u.expo.dev/d8024a49-ad44-44a2-92b1-bcfe1433bc72',
    requestHeaders: { 'expo-channel-name': 'production' },
    checkAutomatically: 'ON_LOAD',
    fallbackToCacheTimeout: 0,
  },
  orientation: 'portrait',
  userInterfaceStyle: 'dark',
  backgroundColor: '#000000',
  icon: './assets/icons/icon.png',
  platforms: ['android'],
  android: {
    package: 'com.listengeet.app',
    ...(RELEASE_BUILD
      ? {
          blockedPermissions: [
            'android.permission.SYSTEM_ALERT_WINDOW',
            'android.permission.RECEIVE_BOOT_COMPLETED',
          ],
        }
      : {}),
    permissions: ['POST_NOTIFICATIONS'],
    adaptiveIcon: {
      foregroundImage: './assets/icons/adaptive-icon.png',
      backgroundColor: '#000000',
    },
    ...(hasGoogleServices ? { googleServicesFile: GOOGLE_SERVICES } : {}),
    // Android App Links. Verified against https://listengeet.com/.well-known/assetlinks.json,
    // see docs/RELEASE.md. Until that file lists our signing key, links open in the browser.
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        category: ['BROWSABLE', 'DEFAULT'],
        data: ['/t/', '/j/', '/u/', '/playlist/', '/artist/', '/album/'].map((pathPrefix) => ({
          scheme: 'https',
          host: 'listengeet.com',
          pathPrefix,
        })),
      },
    ],
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-font',
    [
      'expo-splash-screen',
      { backgroundColor: '#000000', image: './assets/icons/icon.png', imageWidth: 160 },
    ],
    // Notification icon is the white five-bar glyph (Android draws only its alpha), tinted Geet yellow.
    ['expo-notifications', { icon: './assets/icons/notification-icon.png', color: '#FFDC00' }],
  ],
  experiments: { typedRoutes: false },
  extra: {
    eas: {
      projectId: 'd8024a49-ad44-44a2-92b1-bcfe1433bc72',
    },
  },
};

export default config;
