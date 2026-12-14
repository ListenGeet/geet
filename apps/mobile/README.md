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

**Phase 4 (social):** Friends tab (list, "Listening now", requests, add by username, QR and link), friend sheet (message, start a jam, suggest a song,
remove, block), Messages (`/chat`, `/chat/[id]`: grouped bubbles, day separators, track and jam cards, typing indicator, read receipts, delete,
send a song), notification bell, public profiles (`/user/[username]`), suggest and report sheets, presence.

**Phase 5 (jams and Ask Geet):** jam hub, join landing, room (`/jam/[id]`) with queue drag-reorder, members, invite, host controls; the sync engine is a
port of `jam-sync.ts` (`src/jam/sync.ts`) and a jam strip above the mini player. Ask Geet (`/assistant`): cards, confirmations, local history.

Where things live: `src/jam/` (sync, state rules, control planner, `JamBridge` that owns the channel, clock and player hooks),
`src/realtime/` (Supabase client with the Clerk token, `useChannel`, row mapping), `src/social/` (queries, presence),
`src/api/{social,jams,ai,aiStream}.ts`, `src/screens/`. The engine gained `setJamHooks`, `playJamTrack`, `setPlaybackRate` and `*Local`
transport functions (`src/player/engine.ts`): public `play/pause/next/previous/seek` are routed to the jam while one is active.

Realtime budget: one channel per open screen (`chat-list`, `chat:<id>`, `jam:<id>`), closed on unmount and on background (a jam channel
stays open while audio plays). No Realtime channel is open for the Friends badge or the bell: they poll every 60 s in the foreground.

**Phase 6 (release):** signed release builds, deep links, FCM push client, CI.
`plugins/with-release-signing.ts` (signs `release` with our keystore, refuses to build without it), `scripts/bump-version.mjs` (`npm run version:bump -- patch`),
`app/track/[id].tsx` (opens `listengeet.com/t/{id}`), `src/push/` (channels, token registration, tap routing; off unless `EXPO_PUBLIC_PUSH_ENABLED=true`).
Workflows (copy to the repo root `.github/workflows/`): `android-release.yml` on `v*` tags builds the signed APK and publishes a GitHub Release, `android-ci.yml` checks pull requests.
Read `docs/RELEASE.md` first: keystore (**back it up**), secrets, tagging, `assetlinks.json`, push setup, optional Google Play checklist with data-safety answers.
Final backend list: `docs/BACKEND_CHANGES.md`. Manual checks: `docs/TEST_PLAN_PHASE6.md`.

Tests: `npm test` (Vitest, pure logic: jam drift and clock math, control planner, room state, row mapping, chat grouping, SSE parser, history).
Manual checks for what tests cannot cover: `docs/TEST_PLAN_PHASE4_5.md`.

Not verified (no device or live API here): audio playback, notification and lock-screen behaviour, gapless preload, drag and swipe feel,
`react-native-track-player` 4.1.2 on React Native 0.88 (New Architecture), Android 13 notification permission flow, live API responses,
real downloads and uploads, `expo-file-system/legacy` on SDK 58.

Limitations: Android has no free background download in Expo, so a download interrupted by the OS shows Retry. Upload has no tag reading and no
SHA-256 duplicate check, one file at a time. No grid view in Library.
