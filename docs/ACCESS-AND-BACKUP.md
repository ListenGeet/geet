# Access, recovery and backups

## Accounts (all organization-controlled, never personal)

Vercel, Supabase, Clerk, Backblaze, NVIDIA, GitHub, domain registrar.

- At least **two named maintainers** per service, each with their own MFA-protected admin account (Clerk Hobby has no MFA for end-users; protect the _Clerk dashboard_ accounts with MFA).
- Least privilege: day-to-day work uses member roles; admin/owner only where needed. Review access every quarter and record the review.
- Never share a personal login. Privileged actions (deploys, key rotation, takedowns) go through accounts that keep audit logs.
- Development keys in `.env.local` are for local use only. **Rotate all keys before production** and store production secrets and recovery instructions in the team's approved password vault, never in git.

## Recovery

Lost maintainer or device: another maintainer adds a replacement under their own identity, then removes the old access. Recovery contact for each service is an organization-controlled mailbox, recorded in the vault.

## What is backed up

`npm run backup` (and weekly GitHub Action `backup`, kept as a private artifact 30 days) exports: profiles (no emails), tracks, track_files, playlists, playlist_tracks, promos, reports (JSON).
Not exported: chat messages, credentials, emails. Audio files live in the storage bucket; keep a second copy of the bucket (B2 sync or periodic download) by a second maintainer.
Use a **private** repository for the workflow.

## Restore

Test quarterly on an empty staging Supabase project: run the migration, point `.env.local` at staging, `node scripts/restore.mjs backups/<date>`, confirm the catalog loads, record date, person and result in the vault log.

## Scheduled jobs

Keep-alive: Vercel cron (`vercel.json`, daily) + GitHub Action `keepalive` (daily). Both send `Authorization: Bearer $CRON_SECRET`; the query-string form is no longer accepted. GitHub pauses scheduled workflows after 60 days of repository inactivity: re-enable or run them manually if that happens. Failure alerts: enable GitHub Actions failure e-mail to the team mailbox and Vercel cron alerts. Backup maintainer for jobs: second named maintainer.
