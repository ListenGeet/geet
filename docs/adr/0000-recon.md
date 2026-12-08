# ADR 0000: Fresh-clone reconnaissance

Date: 2026-12-08  
Scope: W0 read-only inventory of the fresh `listengeet/geet` clone at `main`.

## Repository inventory

| Area | Verified state |
| --- | --- |
| Git | Clean clone of `listengeet/geet`, branch `main`; no tracked `.env*` files other than `.env.example` (which is not named as an env file by this check); no tracked secret files detected by filename check. |
| Workspaces | npm workspaces: `web`, `api`, `worker`, `packages/shared`; top-level `docs/`, `phases/`, `supabase/`, `emails/`, and `scripts/`. Node engine `>=22.12`. |
| Packages | Root scripts include typecheck, lint, format, tests, SQL tests, builds, license check; shared exports env, CORS, tokens, headers, profile, storage key helpers, transliteration, and social helpers. |
| GitHub | `.github/workflows/ci.yml`, `backup.yml`, `keepalive.yml`, `transcode.yml`; issue templates, PR template, and npm/actions Dependabot config exist. CI currently runs one broad verify job, SQL/Postgres and build. |
| Vercel | Only `api/vercel.json` was found. It sets `icn1` and three cron routes. Web has no checked-in `vercel.json`. |
| Database | Latest migration is `0018_artist_credits_and_images.sql`. `track_files.kind` permits `full`, `preview`, and `cover`. |

## Architecture and product inventory

| Concern | Verified state |
| --- | --- |
| Worker/API | Worker calls API HTTP actions using `API_URL` and `WORKER_SECRET`; API routes `claim`, `heartbeat`, `complete`, `fail`. The API signs source/download and upload URLs and persists completion. Worker must remain independent of API imports. |
| Audio | `worker/transcode.mjs` emits AAC 128 kbps M4A full and 40-second preview, cover JPEG, duration, and a 64-bin waveform. |
| Storage | `api/src/lib/storage.ts` has B2 and Supabase providers behind `Storage`; playback signs a provider URL. Existing keys are `tracks/{id}/{kind}.m4a`, cover keys are separate. |
| Search | Search endpoint and SQL-backed catalogue search exist; shared transliteration module and tests exist. |
| Player/queue | Web player and persistent local queue exist; shuffle and Jam queue functionality are present. Jam APIs support create/join, host state/control, invitations, and queue mutations. |
| Offline | Service worker and client offline/download routes exist; durable offline rights and persistence are not established by code inventory. |

## Environment names

The checked-in `.env.example` declares: `NEXT_PUBLIC_APP_URL`, `REQUIRE_ENV`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_GA_ID`, `CORS_ORIGINS`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `EMAIL_FROM_SECURITY`, `EMAIL_FROM_HELLO`, `EMAIL_FROM_MARKETING`, `EMAIL_FROM_COPYRIGHT`, `EMAIL_FROM_ALERTS`, `EMAIL_REPLY_TO_SUPPORT`, `ADMIN_EMAILS`, `MARKETING_POSTAL_ADDRESS`, `MARKETING_DAILY_CAP`, `COPYRIGHT_RESPONSE_DAYS`, `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL`, `AI_MODEL_FALLBACK`, `AI_DAILY_LIMIT`, `AI_GLOBAL_RPM`, `EMAIL_DEV_ALLOWLIST`, `STORAGE_PROVIDER`, `STORAGE_BUCKET`, `B2_KEY_ID`, `B2_APPLICATION_KEY`, `B2_BUCKET`, `B2_ENDPOINT`, `WORKER_SECRET`, `UPLOAD_MODE`, `MAX_TRACK_MB`, `MAX_UPLOADS_PER_DAY`, `GH_DISPATCH_TOKEN`, `GH_REPO`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `CRON_SECRET`, `UNSUBSCRIBE_SECRET`, `RESEND_WEBHOOK_SECRET`, and `EGRESS_CAP_GB`.

No environment values were recorded.

## Development-host references

The retired custom development-host references occurred in lyrics User-Agent strings, production safeguards, web proxy host handling, shared/web/API tests, product/architecture/storage/email/build docs, SEO implementation notes, and `phases/*`. W1 removes stale references across the repository, including tests and historical planning text.

## Source and limitations

The source of truth is the fresh `main` clone. The separate status app is a Next.js app with a default development-site monitor and hard-coded three-monitor validation; W1 will patch it locally. No secrets, `.env*` values, ignored runtime directories, or zip files were opened. No production service or setting was contacted.
