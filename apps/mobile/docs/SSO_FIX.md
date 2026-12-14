# Google sign-in fix (Android), JS-only

**Symptom:** Chrome returns to `geet://sso-callback?...`, the app comes back, nothing happens, no error.

**Cause:** on Android, `WebBrowser.openAuthSessionAsync` races "the browser closed" against "the redirect
arrived". The browser closing wins, it returns `dismiss`, and Clerk's `useSSO` then returns
`createdSessionId: null` without throwing. The return link still reaches the app, as a route.

**Fix (no native change, so it ships over the air):**
- `app/sso-callback.tsx` finishes the sign-in itself with `src/auth/sso.ts`: reload the sign-in with
  `rotating_token_nonce`, turn a first-time Google account into a sign-up (`transferable`), activate the session.
  It shows a message and a way back for every failure.
- `app/+native-intent.ts` maps `geet://sso-callback?...` to `/sso-callback?...`.
- `app/sign-in.tsx` no longer treats a dismissed browser as an error straight away: it waits up to 6 s for
  the callback route, closes itself as soon as the user is signed in, and shows a message otherwise.
- Android Custom Tabs are warmed up on the sign-in screen; `maybeCompleteAuthSession()` runs at app start.

**Publish:** `eas update --channel production --message "Fix Google sign-in"` from this folder (keep `.env`
here, `EXPO_PUBLIC_*` values are read at publish time). Version stays `0.1.0`, so builds with the same runtime
version receive it.

**Still required in Clerk:** `geet://sso-callback` in the native redirect allowlist, and Google enabled as a
social connection for the instance. If Clerk requires extra sign-up fields (phone, username) for new Google
users the app shows "needs more details", and the email code remains available.

**If it still fails:** `adb logcat -s ReactNativeJS | grep "\[sso\]"` on a debug build prints the result type and the callback outcome.
