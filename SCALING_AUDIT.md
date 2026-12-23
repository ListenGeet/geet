# Scaling audit

Audited 22 Dec 2026 from commit `b36a64e` (static reading; nothing was run or load tested; dashboards and production settings were not visible).

## Request flow

Web/mobile -> Vercel API -> Supabase (service role). Audio and covers: Cloudflare Worker -> R2, with an HMAC media pass from `/api/media-token`. Uploads go to B2; GitHub Actions transcodes to 128 kbps AAC plus a 40 s preview. Chat and jams use Supabase Realtime.

## Already good

- Media bytes can bypass the API (Worker with range requests).
- Trigram search index, most hot-path indexes, parallel queries, `after()` for counters.
- Rate limits, RLS, SQL tests, CI matrix, weekly backup, status probe.

## Findings

P0 = breaks first. P1 = breaks with growth. P2 = later.

| ID  | P   | Finding                                                                                                                                                                                                                | Where                                    |
| --- | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| F1  | P0  | Monthly egress cap defaults to 30 GB with B2 (5 GB otherwise) and counts every full play. That is roughly 9,000 plays, after which signed-in users get previews only. It counts bytes even if audio is served from R2. | `lib/egress.ts`, `tracks/[id]/play`      |
| F2  | P0  | Uploads and transcodes use B2, but `media.mjs` reads R2. No sync is evident in the audited code. Confirm how files reach R2.                                                                                           | `lib/storage.ts`, `worker/media.mjs`     |
| F3  | P0  | `GET play` returns a direct B2 presigned URL for full tracks, bypassing the CDN. Find which clients still use it.                                                                                                      | `tracks/[id]/play`                       |
| F4  | P0  | `popular_tracks` aggregates 7 days of `play_history` for all users on demand; the cache is only 5 s per instance.                                                                                                      | `0006_functions.sql`, `lib/catalogue.ts` |
| F5  | P0  | Public reads (home, search, catalogue) are `force-dynamic`; no shared CDN caching was seen on home or search.                                                                                                          | `apps/api/src/app/api`                   |
| F6  | P1  | Rate limiting is a database write on nearly every request. It fails open if the RPC errors.                                                                                                                            | `lib/repo.ts` `rateLimitHit`             |
| F7  | P1  | Each play updates hot rows: `tracks.plays` and one `egress_daily` row per day and provider.                                                                                                                            | `0006`, `0012`                           |
| F8  | P1  | Daily-mix cron loops over users one by one inside one function call. It will time out, and the candidate list may be capped by the API row limit (often 1,000).                                                        | `cron/daily-mix`                         |
| F9  | P1  | `play_history` is kept 12 months. At scale this is the largest table by far.                                                                                                                                           | `0014`                                   |
| F10 | P1  | `random_tracks` uses `order by random()`, a full sort of ready tracks.                                                                                                                                                 | `0020`                                   |
| F11 | P1  | Polling: chat seen state every 20 s, presence every 60 s (mobile). Realtime connections are capped by plan.                                                                                                            | `ChatThread.tsx`, `presence.tsx`         |
| F12 | P2  | Home runs several uncached queries per signed-in user; search does two extra artist queries per request.                                                                                                               | `home`, `search` routes                  |
| F13 | P2  | `social-repo.ts` (about 1,600 lines) is costly for an agent to read. Search it; do not refactor for its own sake.                                                                                                      | `lib`                                    |

## Capacity: what "1M users on free tier" means

It is not possible to serve 1M active users on free tiers. Illustration, assuming 100 plays per monthly user and about 3.4 MB per play:

| At 1M monthly active users | Need per month     | Free allowance                                               |
| -------------------------- | ------------------ | ------------------------------------------------------------ |
| Plays / media requests     | 100M+              | Workers: about 100k requests per day                         |
| Audio delivered            | about 340 TB       | R2 has no egress fee, but read operations are metered        |
| API calls                  | 100M+              | Vercel Hobby: 1M invocations, 100 GB transfer                |
| Database                   | many GB of history | Supabase Free: 500 MB, 5 GB egress, 200 realtime connections |
| Auth                       | 1M MAU             | Clerk free tier: tens of thousands (verify)                  |

Realistic free-tier ceiling: a few thousand monthly users, to be measured rather than trusted. 1M **registered** users with few active is a different and much cheaper case, though the 500 MB database still limits it.

Catalogue: at about 4 MB per song (full plus preview, without sources), 10 GB of free object storage holds about 2,500 songs.

Also:

- Vercel Hobby is for non-commercial use only; asking for donations counts as commercial.
- Supabase Free pauses after a week idle and has no automatic backups.
- Music needs distribution rights at any scale. This audit does not cover licensing.

## Likely paid order, when metrics demand it

1. Cloudflare Workers Paid (media requests).
2. Supabase Pro (database size, egress, connections).
3. Vercel Pro, or move the API elsewhere.
4. Auth overage.

## Dependencies

Current majors: Next 16, React 19.3, Expo 58, React Native 0.88, supabase-js 2, Clerk. CI runs `npm audit --audit-level=high` and licence checks. A `postinstall` script patches the track player; keep it in mind on upgrades. No upgrade is needed for scaling.
