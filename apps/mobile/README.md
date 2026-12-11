# Geet for Android

Native Android client for the Geet backend (`api.listengeet.com`). Expo (SDK 58) + Expo Router, TypeScript strict, dev build only (not Expo Go). AGPL-3.0.

## Run

```bash
# From the repository root:
npm install --workspace=apps/mobile --include-workspace-root=false
cd apps/mobile
cp .env.example .env            # fill the four EXPO_PUBLIC_* values
npx expo prebuild --platform android
npx expo run:android            # emulator or USB device, builds a dev client
npm run typecheck && npm run lint && npm test
```

If dependency versions drift, run `npx expo install --fix`. Pins here come from `expo@58.1.2`'s `bundledNativeModules.json`.
Without `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` the app runs as a guest only.
Local backend: `EXPO_PUBLIC_API_URL=http://10.0.2.2:3001` (emulator to host). Cleartext HTTP may need
`expo-build-properties` `usesCleartextTraffic` for local work; production is HTTPS.

## Android debug APK on GitHub Actions

Changes to `apps/mobile`, `packages/shared`, or the root lockfile on `main` trigger the Android APK workflow.
You can also run it from the Actions tab with **Android APK → Run workflow**. It builds an arm64 debug APK
with Gradle on a GitHub-hosted runner and uploads a `geet-android-debug-apk` artifact for 14 days; no EAS
token or Android signing credentials are needed. Download the artifact from the completed workflow run.

This debug APK is a development client and does not bundle the JavaScript app. To launch the app, start
Metro locally with `npx expo start --dev-client` from `apps/mobile`, then open Geet on the connected device.

## Layout

`app/` routes (tabs, sign-in modal, artist) · `src/api` typed client (`callApi`, `ApiError`) · `src/auth` Clerk session and guest gate ·
`src/components` UI · `src/theme` tokens and type · `src/i18n` en/pa/hi · `src/shared` copied from `packages/shared` (`npm run sync:shared`) ·
`docs/GAP_LIST.md`.

## Status

**Phase 1:** shell, theme, API client, Clerk sign-in, guest gate, Home, Search, artist page.

**Phase 2 (player):** `react-native-track-player` engine (`src/player/engine.ts`): background playback, media notification and
lock-screen controls, headphone buttons, next-track preload at 20 s remaining, signed-URL refresh within 5 min of expiry, one retry then
skip with a toast, 40 s guest preview (pulse and "Preview ends" at 0:35, stop at 0:40, gate sheet, `signin-prompt.mp3` once per session),
play-history logging with an offline queue, sleep timer, queue persisted across launches (never auto-resumes). UI: mini player (swipe,
heart, progress line), full player modal (waveform scrubber with 64 bars, transport, shuffle, repeat off/all/one, lyrics synced with
tap-to-seek and plain, queue sheet with drag-reorder and swipe-remove, Play next, Add to queue, sleep timer, share, copy link).

Pure logic with unit tests: queue operations, preview limits, history rules, URL refresh, sleep timer, lyric index, waveform bars.

Not verified (no device or live API here): audio playback, notification and lock-screen behaviour, gapless preload, drag and swipe feel,
`react-native-track-player` 4.1.2 on React Native 0.88 (New Architecture), Android 13 notification permission flow, live `/play` and `/lyrics` responses.

**Phase 3 (library, offline, upload):** Library tabs Playlists, Favourites, Downloads, History (sort, pull to refresh, offline-only view with
"Needs a connection"). Playlists: create, rename, reorder (drag), delete, add and remove songs, Daily Mixes read-only. Favourites list with
Play and Shuffle. History grouped by day with Clear. Downloads: signed-in only, progress ring, saved state, failed row with Retry, storage
meter with Remove all, at most 2 at once, lyrics cached, saved songs play from the device (also gapless preload), takedown purge via
`/api/downloads/check`, files wiped on sign-out or account switch. Upload: pick audio, details, signed PUT, complete, status polling,
uploads list with retry and delete (follows `UPLOAD_MODE` through `canUpload`).

Not verified (no device or live API here): audio playback, notification and lock-screen behaviour, gapless preload, drag and swipe feel,
`react-native-track-player` 4.1.2 on React Native 0.88 (New Architecture), Android 13 notification permission flow, live responses,
real downloads and uploads (progress callbacks, large files), `expo-file-system/legacy` behaviour on SDK 58.

Limitations: Android has no free background download in Expo, so a download interrupted by the OS shows Retry. No tag reading, no SHA-256
duplicate check and one file at a time in Upload.

Not done yet: Suggest / Jam / Report menu items (Phases 4 and 5), grid view toggle in Library, marquee for long titles,
repeat-one play logging (native loop does not fire a track change), tap-active-tab scroll to top.
