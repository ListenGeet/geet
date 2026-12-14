# Releasing the Android app

Everything here is free: GitHub Actions on a public repo, GitHub Releases, Firebase Cloud Messaging.
Google Play ($25 once) is optional and last.

Layout assumed: this app lives at `apps/mobile` in the Geet monorepo and the workflows sit in the repo's root `.github/workflows/`.
In a standalone repo set `APP_DIR: .` in both workflows and change the install step to `npm ci`.

## 1. One-time setup

### 1.1 Create the signing keystore (once, ever)

```bash
keytool -genkeypair -v -storetype PKCS12 \
  -keystore geet.keystore -alias geet \
  -keyalg RSA -keysize 2048 -validity 10000
```

It asks for a keystore password, a key password (just press Enter to reuse the keystore password) and a name and organisation. Remember the alias (`geet`) and both passwords.

> **Back up `geet.keystore` and its passwords now** (password manager plus an offline copy, in two places).
> Android only installs an update when it is signed with the same key as the installed app. **If the keystore is lost,
> every installed user must uninstall and reinstall to get any update, and they lose their downloads.**
> Never commit it (`*.keystore` is already in `.gitignore`).

### 1.2 Put it into GitHub

```bash
base64 -w0 geet.keystore > geet.keystore.b64     # macOS: base64 -i geet.keystore -o geet.keystore.b64
```

Repo > Settings > Secrets and variables > Actions > **Secrets**:

| Secret | Value |
|---|---|
| `KEYSTORE_BASE64` | contents of `geet.keystore.b64` |
| `KEYSTORE_PASSWORD` | keystore password |
| `KEY_ALIAS` | `geet` |
| `KEY_PASSWORD` | key password |
| `EXPO_PUBLIC_API_URL` | `https://api.listengeet.com` |
| `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` | `pk_live_...` (publishable, public) |
| `EXPO_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | the **anon** key (public). Never the service-role key |
| `GOOGLE_SERVICES_JSON_BASE64` | optional, push only (section 4) |

Repository **Variables** (same page, Variables tab), all optional:

| Variable | Meaning |
|---|---|
| `PUSH_ENABLED` | `true` turns push on in the build (needs `GOOGLE_SERVICES_JSON_BASE64` and the API change in `BACKEND_CHANGES.md` #5) |
| `BUILD_AAB` | `true` also builds the Play Store bundle (kept as a workflow artifact for 30 days) |

Then delete `geet.keystore.b64` from your machine.

## 2. Releasing

```bash
cd apps/mobile
npm run version:bump -- patch        # or minor, major, or an explicit 1.4.0
git commit -am "Release 0.1.1"
git tag v0.1.1
git push --follow-tags
```

`version:bump` edits `VERSION` and `VERSION_CODE` in `app.config.ts`: the version people see, and Android's integer
(+1 every release, never reused, never lowered, or phones refuse the update). By hand, change both lines and nothing else.

The `Android release` workflow then, in order:

1. fails unless the tag equals `v` + `VERSION` (a wrong tag cannot ship a mislabelled build);
2. fails if any signing secret is missing;
3. runs typecheck, lint and the unit tests;
4. runs `expo prebuild`, decodes the keystore to `android/app/geet.keystore`, and runs `./gradlew assembleRelease`
   (arm64-v8a and armeabi-v7a; `plugins/with-release-signing.ts` signs it with your key);
5. runs `apksigner verify` and **fails if the APK is signed with the debug key**;
6. publishes a GitHub Release with `geet-vX.Y.Z.apk`, a `.sha256` file, and a stable `geet-android.apk`.

The job summary prints the **signing certificate SHA-256**. You need it in section 3.

Without the plugin the template signs `release` with the public debug key. The plugin replaces that, and the Gradle
guard it adds aborts any release task when the keystore or passwords are missing (also on your own machine).

Local release build (needs the Android SDK): put `geet.keystore` in `android/app/`, then
`GEET_KEYSTORE_PASSWORD=... GEET_KEY_ALIAS=geet GEET_KEY_PASSWORD=... GEET_RELEASE=true npx expo prebuild --platform android --no-install && cd android && ./gradlew assembleRelease`.

Pre-release (`v0.2.0-rc1`) tags are marked as pre-release automatically. To retract a release: delete the GitHub Release and the tag; never reuse its `VERSION_CODE`.

### Download link on listengeet.com (web change, not done here)

`https://github.com/OWNER/REPO/releases/latest/download/geet-android.apk` always points at the newest stable APK.
Add a "Get the Android app" link with that URL, plus the SHA-256 from the release page for people who verify.
Android shows an "install unknown apps" prompt for downloads outside Play; say so next to the button.

## 3. Deep links (Android App Links)

The app claims `https://listengeet.com` paths `/t/`, `/j/`, `/u/`, `/playlist/`, `/artist/`, `/album/` (`autoVerify`)
and the `geet://` scheme (`geet://t/ID`, `geet://j/CODE`, ...). `apps/web/public/.well-known/assetlinks.json` currently contains `[]`,
so Android treats the links as unverified (they open in the browser). Replace it with `docs/release/assetlinks.json` using your fingerprint:

```bash
keytool -list -v -keystore geet.keystore -alias geet | grep "SHA256:"
```

(or copy it from the release job summary). It is served by the web app at
`https://listengeet.com/.well-known/assetlinks.json` with no redirect. If you later publish on Play with Play App Signing,
**add Play's app-signing certificate fingerprint to the same array** (Play Console > App integrity); users who install from Play get that key, not yours.

Check on a phone with the signed APK installed:

```bash
curl -s "https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://listengeet.com&relation=delegate_permission/common.handle_all_urls"
adb shell pm verify-app-links --re-verify com.listengeet.app
adb shell pm get-app-links com.listengeet.app          # expect: listengeet.com: verified
adb shell am start -a android.intent.action.VIEW -d "https://listengeet.com/t/<track id>" com.listengeet.app
adb shell am start -a android.intent.action.VIEW -d "geet://j/K7M2QX"
```

If verification stays `none`: the fingerprint does not match the key that signed the installed APK (a debug build and the release build have different keys), or the file is redirected or not `application/json`.
People can also turn it on by hand: Settings > Apps > Geet > Open by default > Add links.

Links the app understands: `/t/{id}` track, `/j/{code}` jam join, `/u/{username}` profile, `/playlist/{id}`, `/artist/{key}`, `/album/{slug}`, `/search`, `/library`, `/friends`, `/assistant`, plus push-only `/chat/{id}` and `/notifications`.
Share sheets produce the same web URLs, so a link works for people without the app too.

### Clerk (sign-in) with the release key

In the Clerk dashboard (the same instance as the web app) check: Native applications are enabled, the Android app is registered with package `com.listengeet.app`
and the **SHA-256 of the release certificate** (and of your debug key for development builds), and `geet://sso-callback` is in the allowed redirect URLs.
This is dashboard configuration; I could not verify it from the repository.

## 4. Push notifications (FCM, free)

The app side is finished and switched off by default. It needs three things:

1. **Firebase**: create a free project, add an Android app with package `com.listengeet.app`, download `google-services.json`.
   `base64 -w0 google-services.json` into the secret `GOOGLE_SERVICES_JSON_BASE64`. For local builds put the file at `apps/mobile/google-services.json` (git-ignored).
2. **The API change** in `BACKEND_CHANGES.md` #5 (accept an FCM token on `POST /api/push/subscribe` and send through FCM). Until it is deployed, leave `PUSH_ENABLED` unset.
3. Set the repository variable `PUSH_ENABLED=true` (locally: `EXPO_PUBLIC_PUSH_ENABLED=true` in `.env`).

What the app does when on: creates four notification channels (`messages`, `friend_requests`, `jams`, `suggestions`: the same names the API uses as push categories), shows foreground notifications,
registers the FCM token only after the person flips "Notify me on this phone" in the account sheet (Android 13 permission prompt), re-registers if the token rotates,
removes the token before sign-out, and opens the screen named by `data.url` when a notification is tapped, also from a cold start.
The server should set the FCM `android.notification.channel_id` to the category and put the web path in `data.url` (`/chat/ID`, `/j/CODE`, `/friends?tab=requests`, `/notifications`).

## 5. Google Play (optional, last)

Not required for the GitHub download. When you want it:

1. Developer account ($25 once). Create the app, set `BUILD_AAB=true`, release, download the `.aab` artifact. Enrol in **Play App Signing**; your keystore becomes the *upload* key.
2. Store listing: name Geet, short and full description, 512 px icon (`assets/icons/icon.png`), a 1024x500 feature graphic, 2 to 8 phone screenshots, privacy policy URL `https://listengeet.com/privacy`.
3. Content rating questionnaire (music streaming, user-to-user chat: answer yes to user-generated content and interaction). Not for children under 13 (the privacy page already says so).
4. **Account deletion** (Play requires it for apps with accounts): a web URL where people can request deletion, and the same inside the app.
   The privacy page only says "contact Geet", and the app has no delete-account screen yet. This is the main blocker for Play, not for GitHub.
5. Declarations: no ads; **foreground service of type media playback** (used by `react-native-track-player` for background audio; Play asks for a short video of the notification controls); notifications permission.
   The merged release manifest has: `INTERNET`, `POST_NOTIFICATIONS`, `VIBRATE`, `WAKE_LOCK`, `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`,
   `MODIFY_AUDIO_SETTINGS`, and the legacy `READ/WRITE_EXTERNAL_STORAGE` capped at Android 12 (`maxSdkVersion=32`, for downloads and the file picker).
   Release builds remove `SYSTEM_ALERT_WINDOW` and `RECEIVE_BOOT_COMPLETED` (nothing uses them). Check the final list yourself with
   `apkanalyzer manifest permissions geet-vX.Y.Z.apk` (Android SDK cmdline-tools) before submitting.
6. Reviewer access: give a test account (email and how to get its sign-in code) in "App access", since most features need sign-in.
7. Music policy: the catalogue is uploaded by users and artists; have the copyright report path (`/copyright`) ready to show.

### Data safety answers (from the privacy page and the code)

| Question | Answer |
|---|---|
| Collects data? | Yes |
| Personal info | Name or display name, email (sign-in), username, user ID: collected, **not** shared, required for the account, used for app functionality and account management |
| Photos | Profile picture: collected, optional |
| Audio files | Songs people upload: collected, optional |
| Messages | In-app messages (chat, song and jam invites): collected, required for chat |
| App activity | Play history (kept up to 12 months), favourites, playlists, search history, in-app queries to the assistant: collected, used for functionality and personalisation |
| App info and performance, financial, health, contacts, calendar, web browsing | No |
| Location | Approximate only: city and country from the request's IP for the signed-in devices list (no precise location, no GPS permission) |
| Device or other IDs | Push token (only if notifications are on) and a device fingerprint for the devices list |
| Shared with third parties? | Service providers acting for Geet (Clerk, Supabase, Backblaze, Vercel, Cloudflare, and NVIDIA for assistant questions). Declare as service providers, not "sharing for advertising" |
| Encrypted in transit | Yes (HTTPS and WSS only) |
| Deletion request | Yes by contact today; a web URL and an in-app option are needed (step 4) |

## 6. Troubleshooting

| Symptom | Cause |
|---|---|
| Release job: `Tag vX does not match app.config.ts VERSION` | You tagged before bumping, or tagged a different commit. Delete the tag, bump, tag again |
| `Release signing is not configured. Missing: ...` | A secret or `geet.keystore` is missing in the build environment |
| `with-release-signing: ... not found in build.gradle` | The Expo template changed; update `plugins/with-release-signing.ts` (its test uses a real template in `plugins/__fixtures__`) |
| "App not installed" over an older install | Different signing key (debug or a different keystore) or a lower `versionCode`. Uninstall once, or fix the key |
| Links open the browser | Section 3: fingerprint mismatch or empty `assetlinks.json` |
| Account sheet shows no notification switch | Build has no `EXPO_PUBLIC_PUSH_ENABLED=true` |
| "Notifications aren't set up in this version" | The build has no `google-services.json` |
