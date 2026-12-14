# Manual test plan: Phase 6 (release, links, push)

Use the signed APK from a tag build (or a local release build), installed on a real phone. Nothing here can be checked by unit tests.

## Signing and install
1. `apksigner verify --print-certs geet-vX.Y.Z.apk`: the certificate is **yours**, not "CN=Android Debug".
2. Install over the previous release: it updates in place (same key, higher versionCode). Sign-in, downloads and library survive.
3. Settings > Apps > Geet > Permissions: no "Display over other apps". Notifications permission shows only after you turn push on. `apkanalyzer manifest permissions` lists neither `SYSTEM_ALERT_WINDOW` nor `RECEIVE_BOOT_COMPLETED`.
4. Run the workflow with a deliberately missing secret (fork or test tag): it fails with the plain "Missing GitHub secrets" error, and no release is created.
5. Tag `v9.9.9` while `VERSION` is `0.1.0`: the job fails at the tag check.

## Deep links (after assetlinks.json is deployed)
6. `adb shell pm get-app-links com.listengeet.app` shows `listengeet.com: verified`.
7. Tap `https://listengeet.com/t/<id>` in Messages or a chat: Geet opens the track screen. Play works; as a guest it stops at the 40 s preview.
8. Same for `/j/<code>` (join screen, one tap to join), `/u/<name>` (profile), `/playlist/<id>`, `/artist/<key>`, `/album/<slug>`.
9. `adb shell am start -a android.intent.action.VIEW -d "geet://t/<id>"` opens the track. A link with a bad id shows "We couldn't find that song".
10. Cold start: force-stop Geet, tap a link: it opens straight to the target, not Home.
11. Share a song and a profile from the app: the shared text contains the https links above.

## Push (only with `PUSH_ENABLED=true`, Firebase secret, and the API change deployed)
12. Account sheet > "Notify me on this phone": Android 13+ asks permission. Refuse twice: the next tap opens system settings.
13. Allow it: the four category switches appear. Turn "Messages" off, send yourself a message from a second account: no notification. Turn it on: notification arrives with the Geet icon (white bars, yellow tint).
14. Tap a message notification with the app closed: opens that chat. Friend request: opens Friends > Requests. Jam invite: opens the join screen. Suggestion: opens Friends with the bell sheet.
15. App open in the foreground: a banner shows, no sound.
16. Sign out: no more notifications for that account on this phone (the token was removed first). Sign in as someone else on the same phone: their notifications arrive.
17. Airplane mode, then back online after a day: still receives (token refresh path).
