# Geet backend architecture (scale-up pass)

Same four hosted services as the brief (Vercel, Supabase, Clerk, Backblaze B2 / Supabase Storage). What changed is how load is absorbed. Nothing here needs a paid plan or an always-on server.

## Request path for a play

```
browser ──GET /api/stream/:id──▶ Vercel function
   1. burst limit        (memory window, then Postgres rate_hit)   → 429 + Retry-After
   2. track + file row   (30 s in-process cache, 1 query on miss)
   3. daily quota        (bump_usage, only when count=1)           → 429
   4. signed URL         (cached 1 h; same URL returned on replays)
   5. after(): egress estimate + play counter                      (never delays the response)
browser ──audio bytes──▶ storage / CDN   (audio never passes through Vercel)
```

## What each layer protects

| Concern                     | Mechanism                                                                                                                                                                                                    | Files                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------ |
| Abuse and floods            | Two-layer fixed-window limiter. Memory layer rejects hot clients without touching the database; Postgres layer holds across instances. Fails open. Guests are limited per IP.                                | `lib/ratelimit.ts`, `rate_hit()`     |
| Daily fairness              | Per-user daily quotas (plays, uploads, AI), unchanged. Burst checks run first so a flood cannot burn the daily quota.                                                                                        | `bump_usage()`                       |
| Database reads              | `TtlCache` with in-flight de-duplication, 30 s for track/file rows, 5 min (+1 h stale) for cover paths.                                                                                                      | `lib/cache.ts`, `lib/media-cache.ts` |
| Storage egress              | Stable signed URLs (browser cache hits), covers signed for 3 days and cached on the CDN, estimated egress per day and kind.                                                                                  | `lib/media-cache.ts`, `egress_daily` |
| Function time and lost work | Uploads only enqueue (HTTP 202). Workers claim jobs with `FOR UPDATE SKIP LOCKED` and a lease; crashed workers are recovered; 3 attempts with backoff.                                                       | `lib/jobs.ts`, `upload_jobs`         |
| Realtime messages           | Jam writes are serialised and at least 250 ms apart (rapid taps merge into one update and one broadcast). Position is never broadcast continuously.                                                          | `lib/realtime.ts`                    |
| Realtime correctness        | Each jam row has a server `rev`. Clients drop stale or out-of-order broadcasts, resync after reconnects and when a tab becomes visible, and re-measure the clock offset (best of 4 samples) every 5 minutes. | `lib/realtime.ts`, migration 004     |
| Realtime connections        | Live presence for the first 30 friends; the rest come from device heartbeats polled every 60 s.                                                                                                              | `watchOnline()`                      |

## Upload pipeline

```
admin browser ─▶ /api/upload/init      signed upload target, quota, track row (processing)
              ─▶ storage               file goes straight to storage (never via Vercel)
              ─▶ /api/upload/complete  enqueue job, return 202, after(): start a worker
              ─▶ /api/upload/status    poll; each poll also restarts a stalled worker
cron  daily   ─▶ /api/jobs/run         sweeper for anything left over
```

Job states: `queued → running → done | failed`. A worker that dies leaves `locked_until` in the past; the next claim picks the job up again and counts an attempt. After `max_attempts` the job and its track become `failed` and the incoming file is deleted.

## UI data layer (keeps requests off the backend)

`src/lib/query.ts` is a small client-side query store. Every list a screen shows goes through it.

| Mechanism                | Effect                                                                                                                                                      |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| One cache per tab        | Home, Search and Library share data. `cat:newest`, `cat:popular`, `cat:artists`, `cat:promos` are each loaded once and reused across screens.               |
| Stale-while-revalidate   | Cached data paints at once; a background refresh runs only when older than the key's `staleMs` (2 min catalog, 5 min artists and playlists, 1 min history). |
| In-flight de-duplication | Any number of components asking for one key send one request.                                                                                               |
| Persisted catalog data   | Non-personal keys are mirrored to localStorage, so a reload or app launch paints from the device first. Personal keys are never persisted.                  |
| Targeted invalidation    | Writes call `invalidate('favs:')`, `invalidate('playlists:')` and so on. History is only marked stale while a song plays (no refetch).                      |
| Optimistic edits         | Search history is updated locally: one upsert instead of four queries per saved search.                                                                     |
| Safety                   | Personal keys carry the user id. `clearQueries()` runs on sign-out. Data read offline is stored already-stale.                                              |

Other load removed from the UI: the 8-page offline warm-up runs at most twice a day, when idle, one page at a time, never on Data Saver; `/api/me` is reused for 10 minutes; offline reconciliation runs at most every 10 minutes; the message-notification and friend-badge realtime channels no longer re-subscribe on every navigation; "similar songs" are cached per track for 10 minutes; static images and icons are cacheable for a week.

Rule for new screens: use `useQuery(key, fetcher, { staleMs })`, put the user id in personal keys, and call `invalidate(prefix)` from every write that changes that data.

## Known limits (be honest about these)

- **Caches are per serverless instance.** A takedown clears the local cache at once but other warm instances may serve the old file for up to 30 s (the signed URL itself stays valid up to 2 h; delete from storage removes the file regardless).
- **Fixed windows** allow up to 2x the limit across a window boundary. Fine for abuse control, not for billing.
- **Egress is an estimate** (file size counted when a signed URL is issued), not the provider's meter.
- **Transcoding still runs inside a Vercel function** (300 s, 2 GB). Files of the 40 MB cap are fine; if you later accept long recordings, move `runOne()` in `jobs.ts` to a worker host. The queue contract does not change.
- **Hobby crons run once a day.** Stalled uploads are normally rescued by the open Upload page; the daily sweeper is the backstop.
- Moving beyond free tiers (more than a few hundred listeners) needs Supabase Pro first: realtime connection and message caps are the first wall, then egress.

## Operations

- Apply `supabase/migrations/005_friend_message_summaries.sql` after migrations 001–004 and before deploying. It is safe to re-run.
- New environment variables: none. Limits live in `policies` (`lib/ratelimit.ts`) and the existing `DAILY_*` variables.
- Tests: `npm test` (unit) and `npm run test:sql` (migrations + SQL behaviour, needs local Postgres).
