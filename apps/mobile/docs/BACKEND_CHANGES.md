# Backend changes needed (report only, nothing here is implemented)

Running list, extended in Phase 6. The mobile app works without items 1 to 3; they fix gaps the code review found.

| # | Change | Why | Where |
|---|---|---|---|
| 1 | `POST /api/presence` accepts an optional `kind` (`web` or `android`) and stores it on `devices` | The handler hardcodes `kind='web'`; the table already allows `android` | `apps/api/.../presence/route.ts`, `updatePresence()` in `social-repo.ts` |
| 2 | Add `public.conversation_reads` to the `supabase_realtime` publication (with an RLS policy limited to the conversation's two members) | "Seen" can then update live; today the app polls every 20 s | new migration after `0016` |
| 3 | `removeJamQueueItem()` must check that the caller is a current member and either a controller or the person who added the item | It deletes any `jam_queue` row by id with no authorization | `social-repo.ts` ~line 1167, `DELETE /api/jams/{id}/queue/{itemId}` |
| 4 | Optional: answer a stale jam `expectedVersion` with 409 `conflict` instead of 429 `rate_limited` | Clearer for clients; the app handles both today | `POST /api/jams/{id}/state` |
| 5 | Push token registration for Android (FCM or Expo push token) next to the VAPID `POST /api/push/subscribe`, and the sender must branch on token type | Phase 6 | `apps/api/.../push/*`, `lib/push.ts` |
| 6 | Confirm native requests (no `Origin` header) pass `CORS_ORIGINS`; add `assetlinks.json` on listengeet.com; Clerk native redirect URLs | Phase 6 | API CORS helper, web `public/.well-known` |
