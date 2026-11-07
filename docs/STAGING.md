# Staging environment

Staging is a full copy of production with **separate** accounts and keys, so tests never touch real users or the real catalogue.

| Piece    | Production                            | Staging                                                                |
| -------- | ------------------------------------- | ---------------------------------------------------------------------- |
| Vercel   | Production deployment of `main`       | A second Vercel project (or the `staging` branch's stable preview URL) |
| Domain   | `listengeet.com`                      | `staging.listengeet.com`                                               |
| Clerk    | Production instance                   | **Development** instance (its own keys)                                |
| Supabase | Production project                    | A separate project, migrations 001 to 007 applied first                |
| Storage  | `audio` bucket / production B2 bucket | Own bucket (Supabase `audio` or a separate B2 bucket)                  |
| Sentry   | `environment=production`              | `environment=staging` (same project, filter by environment)            |

## Set up once

1. Create the Supabase staging project (Mumbai) and run every file in `supabase/migrations/` in order.
2. Create a Clerk development instance and activate its Supabase integration.
3. Create the storage bucket (private).
4. In the staging Vercel project set every variable from `.env.example` with **staging** values, plus:
   - `APP_ENV=staging` (adds `X-Robots-Tag: noindex`, robots disallows everything, Sentry label)
   - `REQUIRE_ENV=1` (a missing variable fails the build, as in production)
   - a different `CRON_SECRET`
   - `ADMIN_EMAILS` with your two admin addresses
5. Add `staging.listengeet.com` to the staging project and the DNS record Vercel shows.
6. Add the staging domain in the Clerk development instance.
7. Add the uptime monitors from `docs/MONITORING.md`.

Vercel preview deployments of other branches are noindex automatically (`VERCEL_ENV=preview`).

## Release flow

1. Open a pull request. CI must pass (typecheck, lint, format, tests, SQL tests, build).
2. Merge to the staging branch / deploy the PR preview. Apply any new migration to the **staging** database first.
3. Check `/api/health`, sign in, play a song, upload a test track, run `/api/sentry-test` once after a Sentry change.
4. Merge to `main`; Vercel deploys production. Apply the migration to production **before** the deploy if the code needs it.
5. If production misbehaves: Vercel > Deployments > promote the last good deployment, then fix forward.

Destructive migrations need a rollback script committed next to them.
