# Geet for Android

Native Android client for the Geet backend (`api.listengeet.com`). Expo (SDK 58) + Expo Router, TypeScript strict, dev build only (not Expo Go). AGPL-3.0.

## Run

```bash
cp .env.example .env            # fill the four EXPO_PUBLIC_* values
npm ci                          # use `npm install` the first time to create the lockfile
npx expo prebuild --platform android
npx expo run:android            # emulator or USB device, builds a dev client
npm run typecheck && npm run lint && npm test
```

If dependency versions drift, run `npx expo install --fix`. Pins here come from `expo@58.1.2`'s `bundledNativeModules.json`.
Without `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` the app runs as a guest only.
Shared wordmarks and illustrations load from `https://cdn.listengeet.com`; use `EXPO_PUBLIC_CDN_BASE_URL` to preview another asset deployment. App icon and splash image files remain in `assets/icons/` as native build inputs and are also published under the CDN.

Local backend: `EXPO_PUBLIC_API_URL=http://10.0.2.2:3001` (emulator to host). Cleartext HTTP may need
`expo-build-properties` `usesCleartextTraffic` for local work; production is HTTPS.

## Layout

`app/` routes (tabs, sign-in modal, artist) · `src/api` typed client (`callApi`, `ApiError`) · `src/auth` Clerk session and guest gate ·
`src/components` UI · `src/theme` tokens and type · `src/i18n` en/pa/hi · `src/shared` copied from `packages/shared` (`npm run sync:shared`) ·
`docs/GAP_LIST.md`.

## Phase 1 status

Works (type-checked, bundled, unit tested): tab shell, theme and fonts, API client, Clerk email code and Google sign-in screen,
guest gate sheet, Home, Search, artist page, account sheet (language, sign out), offline strip, deep link mapping.
Placeholders: tapping a song shows "Playback arrives in the next build" (Phase 2). Bell, profile, upload rows come later.

Not verified (no device or live API here): on-device rendering, Clerk sign-in and Google redirect (`geet://sso-callback` must be allowed in Clerk),
fonts on a real device, App Links verification, live API responses.
