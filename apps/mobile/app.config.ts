import type { ExpoConfig } from 'expo/config';

/**
 * Android only. Bump `version` and `versionCode` before tagging a release (see README, Phase 6).
 * The package id is a placeholder you can change before the first signed release; it can never
 * change after users install, so choose it once.
 */
const config: ExpoConfig = {
  name: 'Geet',
  slug: 'geet',
  scheme: 'geet',
  version: '0.1.0',
  runtimeVersion: { policy: 'appVersion' },
  updates: { url: 'https://u.expo.dev/d8024a49-ad44-44a2-92b1-bcfe1433bc72' },
  orientation: 'portrait',
  userInterfaceStyle: 'dark',
  backgroundColor: '#000000',
  icon: './assets/icons/icon.png',
  platforms: ['android'],
  android: {
    package: 'com.listengeet.app',
    versionCode: 1,
    permissions: ['POST_NOTIFICATIONS'],
    adaptiveIcon: {
      foregroundImage: './assets/icons/adaptive-icon.png',
      backgroundColor: '#000000',
    },
    // Android App Links; needs https://listengeet.com/.well-known/assetlinks.json (Phase 6).
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        category: ['BROWSABLE', 'DEFAULT'],
        data: ['/t/', '/j/', '/u/', '/playlist/', '/artist/'].map((pathPrefix) => ({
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
  ],
  experiments: { typedRoutes: false },
  extra: {
    eas: {
      projectId: 'd8024a49-ad44-44a2-92b1-bcfe1433bc72',
    },
  },
};

export default config;
