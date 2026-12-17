---
title: Android release
description: How OTA updates and APK builds are published.
---

The mobile app is an npm workspace. GitHub Actions uses EAS for OTA updates and native APK builds.

## One-time EAS setup

1. Link the app to the existing Expo project configured in `app.config.ts` (`d8024a49-ad44-44a2-92b1-bcfe1433bc72`). Keep `app.config.ts` as the single source of Expo project configuration.
2. Install and authenticate the EAS CLI locally, then run `eas credentials --platform android`.
3. Upload the existing Android release keystore for the `release` profile. Do not generate a replacement key: Android will only accept updates signed with the same key as an installed app. Keep a secure backup of the keystore and its passwords.
4. Create the production channel once and select the `production` branch when prompted:

   ```bash
   eas channel:create production
   ```

   If the channel already exists, link it with `eas channel:edit production --branch production`.

5. In GitHub repository settings, add these Actions secrets:

   | Secret | Purpose |
   |---|---|
   | `EXPO_TOKEN` | Authenticate GitHub Actions with EAS |
   | `EXPO_PUBLIC_API_URL` | Public ListenGeet API URL |
   | `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | Public Clerk publishable key |
   | `EXPO_PUBLIC_SUPABASE_URL` | Public Supabase URL |
   | `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase anon key |

   Set the `PUSH_ENABLED` Actions variable to `true` only when Firebase and server-side push
   delivery are configured. When enabled, also add `GOOGLE_SERVICES_JSON_BASE64` as a secret for
   the manual APK workflow. Do not put credentials, keystores, or secret keys in the repository.

## OTA updates

`.github/workflows/mobile-update.yml` runs for matching changes to `apps/mobile/**`,
`packages/shared/**`, or the root lockfile pushed to `main`, and can also be started manually. It
installs the root workspaces, typechecks, lints, tests, and publishes to the EAS `production`
branch. The workflow supplies the public app configuration from the Actions secrets above.

OTA updates apply JavaScript and other compatible bundled changes without a new APK. Updates are
checked when the app loads. Reopen the app twice after a release: the first launch can download an
update, and the next launch applies it. A new APK is needed only when release notes say a native
change requires one.

## Android App Links

The Android intent filter includes legacy `/t/` links and canonical `/song/` links, which the app
maps to its track screen. Keep both paths so links shared by older clients continue to resolve.
Verified links also require `apps/web/public/.well-known/assetlinks.json` to associate
`com.listengeet.app` with the SHA-256 fingerprint of the production release certificate. Confirm
that association before expecting Android to open these HTTPS links directly in the app. Do not use
a debug certificate fingerprint or commit signing credentials.

## Native APK releases

Use `.github/workflows/mobile-apk.yml` manually for native changes. It builds the `release` profile
with EAS and replaces the APK and checksum on the stable `android-latest` GitHub Release:

<https://listengeet.com/geet.apk>

Before a native release, bump the app version because it is also the OTA runtime version:

```bash
cd apps/mobile
npm run version:bump -- patch
```

Choose `minor`, `major`, or an explicit higher `x.y.z` when appropriate. Do not bump for OTA-only
changes. EAS manages Android `versionCode` remotely.

## Troubleshooting

| Problem | Check |
|---|---|
| EAS action cannot authenticate | Confirm `EXPO_TOKEN` is configured and belongs to the Expo account that owns this project. |
| EAS build cannot sign the APK | Use `eas credentials --platform android` and confirm the existing release keystore is uploaded for the `release` profile. |
| Existing install refuses the APK | Verify the same release keystore is used; do not replace the signing key. |
| OTA update is not visible | Confirm the `production` channel maps to the `production` branch, the runtime version is unchanged, and reopen the app twice. |
| App config or API calls are missing values | Check the public Actions secrets and `PUSH_ENABLED` variable; no values should be committed to the repo. |
| Native change is missing after OTA | OTA cannot change native code. Bump `VERSION` and run the manual APK workflow. |

The website's `/download` page shows the current app version, APK size, publication date, and
SHA-256 when GitHub's release API is available. The `/geet.apk` route redirects to the stable APK.
Every native build updates the same `android-latest` release and keeps its title as "ListenGeet for
Android".
