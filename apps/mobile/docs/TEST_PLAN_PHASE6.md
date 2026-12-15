# Manual test plan: Phase 6 (release, links, push)

Use the APK from the manual EAS build workflow, installed on a real phone. Nothing here can be checked by unit tests.

## Signing, install, and updates
1. In EAS credentials, confirm the `release` profile uses the existing Android release keystore.
2. Install `geet.apk` over the previous release: it should update in place. Sign-in, downloads, and library data should remain.
3. In Android Settings > Apps > Geet > Permissions, confirm the expected notification permission state and that no unrelated permission is requested.
4. Open Geet after an OTA release, close and reopen it once more, and confirm the update is applied.
5. Confirm native changes are released through the manual APK workflow; OTA updates do not change native code.

## Deep links (after assetlinks.json is deployed)
6. `adb shell pm get-app-links com.listengeet.app` shows `listengeet.com: verified`.
7. Tap `https://listengeet.com/t/<id>` in Messages or a chat: Geet opens the track screen. Play works; as a guest it stops at the 40 s preview.
8. Same for `/j/<code>` (join screen, one tap to join), `/u/<name>` (profile), `/playlist/<id>`, `/artist/<key>`, `/album/<slug>`.
9. `adb shell am start -a android.intent.action.VIEW -d "geet://t/<id>"` opens the track. A link with a bad id shows "We couldn't find that song".
10. Cold start: force-stop Geet, tap a link: it opens straight to the target, not Home.
11. Share a song and a profile from the app: the shared text contains the https links above.

## Push (only with `PUSH_ENABLED=true`, Firebase configured in EAS, and the API change deployed)
12. Account sheet > "Notify me on this phone": Android 13+ asks permission. Refuse twice: the next tap opens system settings.
13. Allow it: the four category switches appear. Turn "Messages" off, send yourself a message from a second account: no notification. Turn it on: notification arrives with the Geet icon (white bars, yellow tint).
14. Tap a message notification with the app closed: opens that chat. Friend request: opens Friends > Requests. Jam invite: opens the join screen. Suggestion: opens Friends with the bell sheet.
15. App open in the foreground: a banner shows, no sound.
16. Sign out: no more notifications for that account on this phone (the token was removed first). Sign in as someone else on the same phone: their notifications arrive.
17. Airplane mode, then back online after a day: still receives (token refresh path).
