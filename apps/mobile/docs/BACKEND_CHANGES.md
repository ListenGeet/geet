# Backend changes needed (report only, nothing here is implemented)

Final list after Phase 6. Items 1 to 3 fix gaps the code review found; 5 and 7 are needed for Android push and verified links. The app works without them (push stays off, links open the browser).

| # | Change | Why | Where |
|---|---|---|---|
| 1 | `POST /api/presence` accepts an optional `kind` (`web` or `android`) and stores it on `devices` | The handler hardcodes `kind='web'`; the table already allows `android` | `apps/api/.../presence/route.ts`, `updatePresence()` in `social-repo.ts` |
| 2 | Add `public.conversation_reads` to the `supabase_realtime` publication (RLS limited to the conversation's two members) | "Seen" can then update live; today the app polls every 20 s while a thread is open | new migration after `0016` |
| 3 | `removeJamQueueItem()` must check that the caller is a current member and either a controller or the person who added the item | It deletes any `jam_queue` row by id with no authorization check (**security**) | `social-repo.ts` ~line 1167 and `DELETE /api/jams/{id}/queue/{itemId}` |
| 4 | Optional: answer a stale jam `expectedVersion` with 409 `conflict` instead of 429 `rate_limited` | Clearer for clients; the app handles both | `POST /api/jams/{id}/state` |
| 5 | **Android push.** `POST /api/push/subscribe` accepts `{ kind: 'fcm', endpoint: <FCM token>, prefs }` without `keys`; `sendPush()` sends `kind='fcm'` rows through FCM HTTP v1 | See below. Switch the app on with `PUSH_ENABLED=true` once deployed | `apps/api/.../push/subscribe/route.ts`, `lib/push.ts`, `savePushSubscription()` |
| 6 | Optional: `savePushSubscription()` updates `prefs` only `where kind = 'webpush'` for the other rows | Per-category switches then also apply to a person's other Android tokens. The token being registered always gets its own prefs through the upsert | `social-repo.ts` ~line 1553 |
| 7 | **Web repo:** replace `apps/web/public/.well-known/assetlinks.json` (now `[]`) with the statement in `apps/mobile/docs/release/assetlinks.json` and your release certificate's SHA-256; add the download link | Verified App Links; download URL is documented in `RELEASE.md` | `apps/web` |
| 8 | Account deletion: a web URL and an in-app option | Required by Google Play for apps with accounts. Not needed for the GitHub download | web `/privacy`, new API route |

## Details for item 5

The schema already allows it: `push_tokens.kind in ('webpush','fcm')`, `keys` is nullable, unique on `(kind, endpoint)`.

* **Subscribe:** if `kind === 'fcm'`, require only a non-empty `endpoint` (<= 4096 characters) and store `keys = null`. Keep today's validation for web push. `GET` (status and prefs) and `DELETE {endpoint}` already work for any kind.
* **Send:** for `kind = 'fcm'` rows call `POST https://fcm.googleapis.com/v1/projects/<id>/messages:send` with
  `{ message: { token, notification: { title, body }, data: { url }, android: { notification: { channel_id: <category>, tag } } } }`.
  The channel ids the app creates equal the push categories: `messages`, `friend_requests`, `jams`, `suggestions`.
  Respect `prefs[category] === false` exactly as for web push. On `UNREGISTERED` or 404, delete the row.
* **Credentials:** a Firebase service account, as a server-only secret (for example `FCM_SERVICE_ACCOUNT_JSON`). Free. Never in the app or in `EXPO_PUBLIC_*`.
* **Payload url:** the existing web paths are followed as they are: `/chat/ID`, `/j/CODE`, `/friends`, `/friends?tab=requests`, `/notifications`.

## Checked and needs no change

* **CORS:** `corsFor()` only adds response headers for allowed origins and `preflight()` handles `OPTIONS`; no handler rejects a request for lacking an `Origin`. Native requests send none and never preflight, so they are not blocked.
* **Signed audio URLs and downloads:** `GET /api/tracks/{id}/play` and `/api/downloads/{id}` have worked with native `fetch` and `expo-file-system` downloads since Phase 3 against the live API.
* **Realtime:** the Supabase third-party auth with the Clerk session token works from `@supabase/supabase-js` in React Native (bundle verified; not exercised on a device).
