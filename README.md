# Geet

Free, Punjabi-first music web app (PWA): guest previews, full player, playlists, offline saves, friends + chat,
synced jams, remote play, an AI playlist assistant, promo banners and a report/takedown tool.
Built for free tiers only (Vercel Hobby, Clerk Hobby, Supabase Free, Backblaze B2, NVIDIA hosted API).

## 1. Local setup

Requires Node 20+ (22 recommended).

```bash
npm install                 # versions are pinned in package.json; commit the generated package-lock.json
cp .env.example .env.local  # or use the .env.local shipped in this zip (development keys)
# 1) Supabase Dashboard > SQL Editor > run every file in supabase/migrations/ in numeric order (001 to 007), each once (002 onwards are safe to re-run). Or: supabase link && supabase db push
# 2) Supabase Dashboard > Storage > create a PRIVATE bucket named "audio"
# 3) Clerk Dashboard > Supabase integration: activate it and copy the Clerk domain
# 4) Supabase Dashboard > Authentication > Sign In / Providers > Third-Party Auth > Clerk: add that Clerk domain
npm run check               # verifies every env var and pings each service (changes nothing)
npm run dev                 # http://localhost:3000
```

The app sends Clerk's default session token to Supabase. Do not configure a legacy Clerk JWT template for this native integration. If Supabase returns `PGRST301` (`No suitable key or wrong key type`), confirm the Clerk provider is enabled for the same Clerk instance as the app's `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, then sign out and back in to refresh the session token.

Make yourself an admin: put your email in `ADMIN_EMAILS` (comma-separated, **at least two maintainers**), then sign in. **Only admins can upload songs** (Library > Uploads); everyone else browses, plays, favourites and saves offline.

## 2. Environment variables

| Variable                                                    | What it does                                                                                                                                           |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NEXT_PUBLIC_APP_URL`                                       | Public base URL (never hardcoded). `http://localhost:3000` in dev, `https://listengeet.com` in prod.                                                   |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`     | Clerk keys. Development keys until the domain is verified. Read automatically by the Clerk SDK.                                                        |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Browser Supabase client (RLS applies).                                                                                                                 |
| `SUPABASE_SERVICE_ROLE_KEY`                                 | Server-only, bypasses RLS. Never expose to the browser.                                                                                                |
| `STORAGE_PROVIDER`                                          | `supabase` (prototype) or `b2` (after the gate).                                                                                                       |
| `STORAGE_BUCKET`                                            | Supabase bucket name (default `audio`).                                                                                                                |
| `B2_KEY_ID`, `B2_APPLICATION_KEY`, `B2_ENDPOINT`            | Backblaze S3 credentials/endpoint.                                                                                                                     |
| `B2_BUCKET`                                                 | Backblaze bucket **name** (not the 24-char bucket ID).                                                                                                 |
| `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`                     | OpenAI-compatible provider (NVIDIA by default). Swap provider = change these three.                                                                    |
| `AI_MODEL_FALLBACK`                                         | Tried when the primary model is rejected as unsupported.                                                                                               |
| `AI_DAILY_REQUESTS`                                         | Assistant requests per user per day (default 30).                                                                                                      |
| `DAILY_FULL_PLAYS`, `DAILY_UPLOADS`                         | Per-user daily limits (reset at midnight IST).                                                                                                         |
| `OFFLINE_MAX_SONGS`, `OFFLINE_EXPIRY_DAYS`                  | Offline defaults: 30 songs, 30 days without connecting.                                                                                                |
| `MAX_UPLOAD_MB`                                             | Upload size cap.                                                                                                                                       |
| `ADMIN_EMAILS`                                              | Emails promoted to admin on first sign-in.                                                                                                             |
| `CRON_SECRET`                                               | Shared secret for `/api/cron/keepalive` (Vercel cron + GitHub Action).                                                                                 |
| `FFMPEG_PATH`                                               | Optional: use a system ffmpeg instead of `ffmpeg-static`.                                                                                              |
| `LYRICS_LRCLIB`                                             | `1` = also look up lyrics on LRCLIB when a song has none stored (cached in the database). `0` = only lyrics embedded in the file or typed by an admin. |
| `CDN_ORIGIN`, `CSP_ENFORCE`                                 | Optional CDN origin for audio/images; `1` switches the CSP from Report-Only to enforcing.                                                              |
| `NEXT_PUBLIC_SENTRY_DSN`                                    | Sentry project DSN. Empty = error reporting off. See `docs/MONITORING.md`.                                                                             |
| `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`         | Build-time only (Vercel): upload source maps so stack traces are readable.                                                                             |
| `APP_ENV`                                                   | `staging` on the staging deploy (noindex, labelled in Sentry). Empty in production. See `docs/STAGING.md`.                                             |
| `GRIEVANCE_OFFICER_NAME`, `GRIEVANCE_OFFICER_ADDRESS`       | Shown on `/copyright` (IT Rules 2021). Read at build time.                                                                                             |

## 3. Deploy (Vercel Hobby)

1. Import the **organization-owned** GitHub repo into an organization-owned Vercel account.
2. Add every variable above in Vercel > Settings > Environment Variables (production values, not dev keys).
3. Domain: add `listengeet.com` in Vercel and create the DNS records it shows; add Clerk's and Supabase's DNS/TXT records.
4. GitHub repo secrets for the workflows (`keepalive`, `backup`): `APP_URL`, `CRON_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`. Vercel crons are defined in `vercel.json` (daily on Hobby; every 5 minutes for `/api/jobs/run` is possible on Pro). Staging: `docs/STAGING.md`. Monitoring: `docs/MONITORING.md`.
5. Vercel Hobby is non-commercial only; an ad network or paid promotion requires Vercel Pro or another host.

## 4. What is where

- `src/app/*` pages: home, search, artist, library (playlists, favourites, history, downloads, admin uploads), onboarding, playlists, `/p/[code]` shared playlist, friends, chat, inbox, jam, assistant, offline, admin.
- `src/app/api/*`: stream (server-side preview vs full), upload init/complete (transcode + preview + tags), cover, AI chat (tool calling), offline validate, admin takedown/usage, keep-alive.
- `src/lib/storage.ts`: the only module that knows where audio lives.
- `src/lib/realtime.ts` + `/dev/realtime`: jams, remote play, presence in one commented module with a two-device test page.
- `supabase/migrations/001_schema.sql`: 16 tables, RLS, friends-only messaging policy, realtime publication.
- `supabase/migrations/004_scale.sql` + `src/lib/{ratelimit,cache,jobs}.ts` + `src/server/mediaCache.ts`: rate limiting, caching, egress accounting, upload job queue, jam revisions. Design and limits: `docs/ARCHITECTURE.md`.
- `supabase/migrations/003_recommendations.sql` + `src/server/recommend.ts`: scoring for Made for you, Daily Mix, Because you played and Similar songs / autoplay.
- `scripts/`: `check` (setup check), `seed` (bulk import), `backup`, `restore`.

## 5. Add a new storage provider

Implement the `Storage` interface in `src/lib/storage.ts` (`signedUpload`, `put`, `get`, `remove`, `signedRead`),
return it from `getStorage()`, and add the new value to `STORAGE_PROVIDER`. Nothing else changes.

## 6. Add a new song source

The app plays only files uploaded by users/admins. A new _source of files you have rights to_ (e.g. a label's delivery folder)
goes through `scripts/bulk-import.mjs` or the upload API, which run the same pipeline (~128 kbps AAC, 40 s preview, tags, cover).
There is intentionally no code that scrapes or pulls third-party streams.

## 7. Bulk import (first 500 to 1,000 songs)

```bash
node scripts/bulk-import.mjs ./music --uploader <Clerk user id of an admin>   # needs ffmpeg on PATH
```

## 8. Known limits

- Remote play needs the target device's app open (phone browsers pause background tabs); Android wrapper later (Capacitor).
- `public/audio/signin-prompt.mp3` is a **placeholder tone**. Replace it with the short clip recorded by the project team.
- NVIDIA free credits are for development; read their current terms before launch and be ready to swap `AI_*`.
- See `docs/RUNBOOK.md`, `docs/ACCESS-AND-BACKUP.md`, `docs/MODERATION.md`.

## 8. Good to know

- **Playback in the background.** The player keeps going when the screen locks or you switch apps, and shows lock-screen controls. No website can keep playing after the browser app is fully closed or swiped away; install Geet to the home screen (Share > Add to Home Screen, or the browser's Install option) for the most reliable background playback, and use Save for offline for songs you want without a connection.
- **Offline.** Pages you have opened, covers and lyrics of saved songs, favourites and history are kept on the device, so the same screens open without a connection. Only saved songs can be played offline.
- **First sign-in.** New accounts see a short setup (language, favourite artists). Existing accounts are marked as done by migration 002.

## 9. Recommendations

Scoring runs in Postgres (`recommend_for_user`, `similar_tracks`; service-role only). `src/server/recommend.ts` turns the returned ids into tracks and builds the Daily Mix playlist. The Daily Mix is refreshed lazily on the first Home visit of each India-local day.

Signals include recent plays (completed / partial / skipped, with a 21-day half-life), favourites, playlist adds, onboarding language and artists, co-listening patterns, accepted friends' listening, time of day (IST), popularity and newness. `/api/recommendations/feedback` records play outcomes. The reason label favours specific signals (artist, similar listeners, friends, album, time) before broad language and popularity.

Song language is detected daily by the keep-alive job: title script, stored lyrics, known artist, then AI classification per artist. Admins can override language on `/admin`. Romanised titles are not guessed from title text alone; they remain unknown until other evidence is available.

Apply migrations 001 to 007 in order (004 must be applied BEFORE deploying this version: the stream, upload and cron routes call its functions). Run `npm test` and `npm run test:sql`. Run `npm run lint` and `npm run build` before deployment. The SQL ranking checks described in the recovery conversation were run against a temporary local Postgres database; `npm run test:sql` now runs those checks plus the 004 checks against a throwaway local Postgres.
