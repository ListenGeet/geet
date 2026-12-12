# Geet for Android (`apps/mobile`)

Native Android client for the Geet backend (`api.listengeet.com`). Expo (SDK 58) + Expo Router, TypeScript strict, development build only (not Expo Go). AGPL-3.0.

This folder is an npm workspace of the Geet monorepo (package name `mobile`).

## Run

```bash
# from the repo root
npm install                      # updates package-lock.json for the new mobile dependencies
npm run licenses                 # regenerates THIRD_PARTY_LICENSES.md (CI runs licenses:check)
cd apps/mobile
cp .env.example .env             # fill the EXPO_PUBLIC_* values
npx expo prebuild --platform android --clean
npx expo run:android             # emulator or USB device, builds a dev client
npm run typecheck && npm run lint && npm test
```

If dependency versions drift, run `npx expo install --fix`. Pins come from `expo@58.1.2`'s `bundledNativeModules.json`.
Without `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` the app runs as a guest only.
Local backend: `EXPO_PUBLIC_API_URL=http://10.0.2.2:3001` (emulator to host).

## Layout

`app/` routes (tabs, sign-in, player, playlist, album, artist, upload) · `src/api` typed client (`callApi`, `ApiError`) · `src/auth` Clerk session and guest gate ·
`src/player` playback engine and pure queue, preview, history and lyric logic · `src/offline` downloads (SQLite + files) · `src/components` UI ·
`src/theme` tokens and type · `src/i18n` en/pa/hi · `src/shared` copied from `packages/shared` (`npm run sync:shared`) and the CDN helper · `docs/GAP_LIST.md`.

## Status

**Phase 1:** shell, theme, API client, Clerk sign-in, guest gate, Home, Search, artist page.

**Phase 2 (player):** `react-native-track-player` engine: background playback, media notification and lock-screen controls, headphone buttons,
next-track preload at 20 s remaining, signed-URL refresh within 5 min of expiry, one retry then skip with a toast, 40 s guest preview
(pulse at 0:35, stop at 0:40, gate sheet, `signin-prompt.mp3` once per session), play-history logging with an offline queue, sleep timer, queue
persisted across launches. Mini player, full player (64-bar waveform scrubber, shuffle, repeat, lyrics synced and plain, queue sheet with
drag-reorder and swipe-remove, Play next, share).

**Phase 3 (library, offline, upload):** Library tabs, playlists (create, rename, reorder, delete, sharing: private, unlisted, public),
favourites, history, downloads with offline playback, upload. Albums and public playlists (read by anyone through the link).

Not verified (no device or live API here): audio playback, notification and lock-screen behaviour, gapless preload, drag and swipe feel,
`react-native-track-player` 4.1.2 on React Native 0.88 (New Architecture), Android 13 notification permission flow, live API responses,
real downloads and uploads, `expo-file-system/legacy` on SDK 58.

Limitations: Android has no free background download in Expo, so a download interrupted by the OS shows Retry. Upload has no tag reading and no
SHA-256 duplicate check, one file at a time. No grid view in Library.
