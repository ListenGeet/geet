# Geet runbook: "if X breaks"

Any maintainer can follow this. First action for every incident: tell the other maintainers in the team channel.

| Symptom                                                            | Likely cause                                                                             | Fix                                                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Site loads but data/auth calls fail with 5xx or "project paused"   | Supabase free project paused after 7 idle days                                           | Supabase Dashboard > Restore project. Then check the keep-alive: GitHub > Actions > `keepalive` must be green, and Vercel > Cron Jobs shows `/api/cron/keepalive` running. Fix `CRON_SECRET`/`APP_URL` secrets if it is failing.                                        |
| Uploads fail "limit"/"storage full"; admin usage counter near 100% | Storage ceiling (Supabase 1 GB / B2 10 GB)                                               | Admin page shows usage. Remove reported/unused tracks, or switch `STORAGE_PROVIDER` to `b2` (see below).                                                                                                                                                                |
| Sign-in broken, redirect loops, "invalid token" in Supabase        | Clerk keys wrong, or domain verification failed, or Supabase third-party auth not linked | Compare `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`/`CLERK_SECRET_KEY` in Vercel to Clerk dashboard. Re-check Clerk DNS records for the production domain. Re-add Clerk under Supabase > Authentication > Third-party auth. Use Clerk development keys as a temporary fallback. |
| Assistant says credits exhausted / rate-limited                    | NVIDIA free credits used up                                                              | Search and playlists still work. Wait, or change `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` to another OpenAI-compatible provider and redeploy. No code change.                                                                                                            |
| Vercel build fails                                                 | Dependency/TypeScript error, missing env var                                             | Open the build log; run `npm run lint` and `npm run check` locally; redeploy the last good commit from Vercel > Deployments > Promote.                                                                                                                                  |
| Audio won't play / 404 "Audio file is missing"                     | File removed or storage misconfigured                                                    | `npm run check`; confirm `STORAGE_PROVIDER`, bucket name (B2 needs the bucket **name**), key permissions.                                                                                                                                                               |
| Jams out of sync / remote play offline                             | Realtime limits, device tab backgrounded                                                 | Open `/dev/realtime` (signed in) to test two simulated devices. Check Supabase Realtime usage (200 peak connections, 2M messages/month).                                                                                                                                |
| Locked out of an account                                           | Lost MFA/device                                                                          | See `docs/ACCESS-AND-BACKUP.md` > Recovery. A second maintainer with admin access restores access.                                                                                                                                                                      |
| Uptime alert on `/api/health` (503)                                | Database or storage unreachable, Supabase paused, or a bad deploy                        | Open `/api/health` (it reports `database`/`storage`). Restore the Supabase project if paused; otherwise promote the last good Vercel deployment.                                                                                                                        |
| New issue or spike in Sentry                                       | A code error, or a provider outage                                                       | Open the issue, check release (commit SHA) and environment. If it began with the latest deploy, promote the previous deployment, then fix forward. Resolve the issue once fixed. See `docs/MONITORING.md`.                                                              |
| Rights holder asks for removal                                     | Copyright complaint to `copyright@`                                                      | Admin page > Remove the track within 24 hours (it deletes the audio objects), reply to the complainant, and log the action. See `docs/MODERATION.md`.                                                                                                                   |

## Switching audio storage to Backblaze B2

1. Create a private bucket in the **organization** Backblaze account; create an application key limited to that bucket.
2. Set `B2_KEY_ID`, `B2_APPLICATION_KEY`, `B2_ENDPOINT`, and `B2_BUCKET` (the **name**). Run `npm run check`.
3. Copy existing files across (same object keys), then set `STORAGE_PROVIDER=b2` and redeploy.
4. Keep the Supabase bucket for 7 days as a rollback, then delete it.

## Replacing a service provider

Storage: implement the `Storage` interface. AI: change the three `AI_*` variables. Domain: change DNS and `NEXT_PUBLIC_APP_URL`.
Auth/DB replacement is larger; export with `npm run backup` first.

## An upload is stuck on "processing", or many have failed

Uploads are queued jobs (`upload_jobs`). The open Upload page restarts a stalled job on its own, and a daily cron (`/api/jobs/run`) sweeps the rest. A job is retried 3 times (30 s, 60 s apart) before the song is marked failed.

1. Admin page > Storage shows the queue: processing, waiting, failed.
2. Run the sweeper now: `curl -H "Authorization: Bearer $CRON_SECRET" https://<your domain>/api/jobs/run` (header only; the secret is no longer accepted in the URL).
3. Still failing? Supabase > SQL: `select track_id, attempts, last_error from upload_jobs where status = 'failed';`. The error says why (usually an unreadable file or a full bucket). Fix it, then re-upload the song.

## "Too many requests" (429) for listeners

Burst limits live in `src/lib/ratelimit.ts` (`policies`). The reply carries `Retry-After`. If real listeners hit a limit, raise `max` for that policy and redeploy. The limiter fails open: if the database is down, requests are allowed.

## Bandwidth (egress) is near the free limit

Admin page > Storage shows an estimate of this month's downloads. To slow it down: lower `DAILY_FULL_PLAYS`, move audio to B2 (see above), or lower `OFFLINE_MAX_SONGS`. Covers and the config endpoint are served from Vercel's CDN, so they cost no storage egress after the first hit.
