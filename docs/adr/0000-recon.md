# ADR 0000: Repository reconnaissance

- Status: Accepted as a record of the 2026-12-07 checkout
- Scope: Read-only inventory of the current `geet` worktree

## Context

The requested consolidation needs to preserve the app and avoid remote configuration changes. This checkout already contained uncommitted work when inspected; it was treated as existing work and preserved. This record distinguishes observed facts from items that could not be verified locally.

## Inventory

| Area | Verified observation |
| --- | --- |
| Checkout | `geet` at `afb4fba` (`feat: add GA4`); current branch `feature/w1-retire-dev`. Existing worktree edits are present and were not reverted. |
| Workspaces | Root npm workspaces: `web`, `api`, `worker`, and `packages/shared`. Root package is private, AGPL-3.0-only, and declares Node `>=22.12`. |
| Runtime used for checks | Node 24.16.0 and npm 11.13.0. |
| Vercel configuration | Only tracked `vercel.json` is `api/vercel.json`; it configures `icn1` and daily-mix, cleanup, and keepalive crons. Vercel project root settings are UNVERIFIED. |
| Existing workflows | `.github/workflows/ci.yml`, `backup.yml`, `keepalive.yml`, and `transcode.yml`. CI runs npm checks, SQL tests, build, and dependency audit; backup and keepalive remain guarded by `RUN_SCHEDULED`. |
| Environment variable names | Names in `.env.example` only (no values recorded): `NEXT_PUBLIC_APP_URL`, `REQUIRE_ENV`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_GA_ID`, `CORS_ORIGINS`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `EMAIL_FROM_SECURITY`, `EMAIL_FROM_HELLO`, `EMAIL_FROM_MARKETING`, `EMAIL_FROM_COPYRIGHT`, `EMAIL_FROM_ALERTS`, `EMAIL_REPLY_TO_SUPPORT`, `ADMIN_EMAILS`, `MARKETING_POSTAL_ADDRESS`, `MARKETING_DAILY_CAP`, `COPYRIGHT_RESPONSE_DAYS`, `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`, `AI_MODEL_FALLBACK`, `AI_DAILY_LIMIT`, `AI_GLOBAL_RPM`, `EMAIL_DEV_ALLOWLIST`, `STORAGE_PROVIDER`, `STORAGE_BUCKET`, `B2_KEY_ID`, `B2_APPLICATION_KEY`, `B2_BUCKET`, `B2_ENDPOINT`, `WORKER_SECRET`, `UPLOAD_MODE`, `MAX_TRACK_MB`, `MAX_UPLOADS_PER_DAY`, `GH_DISPATCH_TOKEN`, `GH_REPO`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `CRON_SECRET`, `UNSUBSCRIBE_SECRET`, `RESEND_WEBHOOK_SECRET`, and `EGRESS_CAP_GB`. Runtime code may use additional environment variables; a complete runtime-name inventory is UNVERIFIED. |
| Shared package exports | `packages/shared/src/index.ts` re-exports env, CORS, tokens, headers, profile, storage-key helpers, transliteration, and social helpers. It is not split into browser-safe and server-only entry points. |
| Worker/API communication | Worker calls API HTTP endpoints `/api/worker/{claim,heartbeat,complete,fail}` using `API_URL` and `WORKER_SECRET`. It fetches and uploads file bytes via signed storage URLs. Therefore communication is not limited to database rows and storage. |
| Current transcodes | `worker/transcode.mjs` outputs full and 40-second preview AAC/M4A at 128 kbps, a JPEG cover where available, and a 64-bin waveform. |
| Storage and signing | `api/src/lib/storage.ts` has Supabase and Backblaze B2 adapters selected by `STORAGE_PROVIDER`; both implement signed upload/download URLs. Playback returns a signed provider URL (currently 7,200 seconds). B2 HTTP Range and live CORS behavior are UNVERIFIED. |
| Search | Migration `0003` enables `pg_trgm`, derives normalized `search_text`, and indexes it. `search_tracks` uses trigram similarity and substring matching. Shared transliteration helpers exist. `unaccent`, cross-script search quality, and seed-data latency were not verified or benchmarked. |
| Player and offline | The web app has a PWA service worker with cached offline audio and HTTP Range handling, plus a Cache Storage save flow. The HTML audio player prefetches one upcoming track. Shuffle uses Fisher-Yates for the remaining queue and avoids placing the current track in that shuffled suffix. Queue/order/index/time are stored in localStorage; shuffle mode itself is not included in that saved state. Durable, non-expiring download semantics and full remove/reorder queue controls are UNVERIFIED. |
| Jams | Jam API routes, database tables/functions, queue, and web pages exist. Anonymous guest-join behavior was not verified. |
| SEO/public pages | Sitemap/robots and an SEO catalogue endpoint exist; artist, track-share, and playlist routes exist. An album public route and all requested SEO/preview coverage were not verified. |
| Retirement references | The current application and product-doc search found no `geet-dev` or `dev.listengeet.com` references; remaining occurrences are in the status handoff patch, this ADR, and the operational report. No Capacitor integration or reference was found in the pre-existing source/docs. |
| Development comparison | The local `dev/main` ref is available. `git log main..dev/main` contains divergent history, while `git diff main dev/main` shows only three files changed: removals of Vercel Analytics references/dependency. No unique worthwhile change was selected for cherry-picking. |

## Decisions

- Kept the existing worktree intact rather than switching branches, staging, committing, or resetting while pre-existing edits were present.
- Did not cherry-pick from `dev/main`: its only current tree differences remove the Vercel Analytics integration and package-lock entries already present in `geet/main`.
- Kept worker-to-API HTTP communication as an explicit W5 finding; changing the job protocol would require a separately designed and tested authorization/lease path.
- Did not infer cloud project settings, provider CORS behavior, live data sizes, or device/browser compatibility from source code.

## Consequences

This ADR captures the observed starting point, not completion of the requested workstreams. Existing local changes remain uncommitted. No hosting, DNS, repository, or cloud settings were changed.
