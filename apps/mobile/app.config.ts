import fs from 'node:fs';
import path from 'node:path';
import type { ExpoConfig } from 'expo/config';

/**
 * Release version. Bump both with `npm run version:bump -- patch` (never by hand) and then tag
 * `v<VERSION>`; the release workflow refuses a tag that does not match. VERSION_CODE is Android's
 * integer: it must go up on every release and can never be reused.
 */
const VERSION = '0.1.0';
const VERSION_CODE = 1;

/**
 * Firebase config for push (FCM, free). Never committed: CI decodes the GOOGLE_SERVICES_JSON_BASE64
 * secret to this path before `expo prebuild`. Without the file the app builds fine, but push is off.
 */
const GOOGLE_SERVICES = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';
const hasGoogleServices = fs.existsSync(path.join(__dirname, GOOGLE_SERVICES));

/**
 * Set by the release workflow. Release builds drop two permissions nothing in Geet uses:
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
  name: 'Geet',
  slug: 'geet',
  scheme: 'geet',
  version: VERSION,
  runtimeVersion: { policy: 'appVersion' },
  updates: { url: 'https://u.expo.dev/d8024a49-ad44-44a2-92b1-bcfe1433bc72' },
  orientation: 'portrait',
  userInterfaceStyle: 'dark',
  backgroundColor: '#000000',
  icon: './assets/icons/icon.png',
  platforms: ['android'],
  android: {
    package: 'com.listengeet.app',
    versionCode: VERSION_CODE,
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
    // Signs the release build with our keystore instead of the template's debug key.
    './plugins/with-release-signing',
  ],
  experiments: { typedRoutes: false },
  extra: {
    eas: {
      projectId: 'd8024a49-ad44-44a2-92b1-bcfe1433bc72',
    },
  },
};

export default config;
