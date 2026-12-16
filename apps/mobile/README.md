# Geet for Android (`@geet/mobile`)

The native Android client for Geet, built with Expo SDK 58 and Expo Router. It is an npm workspace
in the root monorepo; the root `package-lock.json` is the only lockfile.

## Local development

From the repository root:

```bash
npm ci
cp apps/mobile/.env.example apps/mobile/.env
```

Set the required `EXPO_PUBLIC_*` values in `apps/mobile/.env`. Without
`EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`, the app runs as a guest. For an Android emulator that reaches
the local API, set `EXPO_PUBLIC_API_URL=http://10.0.2.2:3001`.

Use an Expo development build and start Metro from this folder:

```bash
cd apps/mobile
npx expo start --dev-client
```

The development app is not Expo Go. See [docs/RELEASE.md](docs/RELEASE.md) for native builds,
credentials, OTA updates, and the stable APK download.

## Workspace scripts

Run these at the repository root to include mobile in the monorepo checks:

```bash
npm run typecheck
npm run lint
npm test
npm run format:check
```

From `apps/mobile`, `npm run update` publishes an EAS OTA update and `npm run build:apk` starts a
release APK build. Bump `VERSION` with `npm run version:bump -- patch` only when native changes
require a new runtime; OTA-only changes keep the current version.

## Layout

`app/` contains routes; `src/api` the typed client; `src/auth` session handling; `src/player` playback;
`src/offline` downloads; `src/components` UI; `src/i18n` translations; and `src/jam`, `src/realtime`,
and `src/social` the listening-together features. `src/shared` is synchronized from
`packages/shared` with `npm run sync:shared`.

The app supports Android only. [Download Geet for Android](https://listengeet.com/download).
Current gaps are recorded in [docs/GAP_LIST.md](docs/GAP_LIST.md).
