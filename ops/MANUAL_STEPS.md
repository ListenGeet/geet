# Manual follow-up

No remote settings, production resources, DNS, secrets, or cloud data were changed.

## Review the existing checkout before branch operations

The current `feature/w1-retire-dev` checkout is stacked on `feature/w0-recon` and still has uncommitted W1 edits. W0 draft PR #21 is open. Review the W1 diff before staging or committing:

```powershell
git -C C:\Users\DEV\Downloads\Geet\geet-consolidation status --short --branch
git -C C:\Users\DEV\Downloads\Geet\geet-consolidation diff --stat
git -C C:\Users\DEV\Downloads\Geet\geet-consolidation diff --cached --stat
```

The local `dev/main` ref exists. Its current tree differs from `geet/main` only by removal of Vercel Analytics files/entries; no cherry-pick is recommended based on that comparison.

## Apply the separate status-repository patch

The patch is prepared but not applied. In the clean status checkout, verify then apply:

```powershell
git -C C:\Users\DEV\Downloads\Geet\status apply --check C:\Users\DEV\Downloads\Geet\geet-consolidation\ops\status-patch\status.patch
git -C C:\Users\DEV\Downloads\Geet\status apply C:\Users\DEV\Downloads\Geet\geet-consolidation\ops\status-patch\status.patch
git -C C:\Users\DEV\Downloads\Geet\status diff --check
```

The `--check` command succeeded against the current status checkout. Review its diff before committing it there.

## Resolve the current check blockers

The previously failing baseline issues were addressed narrowly: the six Prettier-reported files were formatted, and the service-worker test now expects the implementation's `geet-data-v2` cache. The full gate passed for W0 and W1, including SQL tests against a temporary loopback-only PostgreSQL cluster. That temporary database was stopped and removed.

For future SQL tests, use a local-only Supabase/PostgreSQL instance (never a remote project), set `PGHOST`, `PGPORT`, `PGUSER`, and `PGPASSWORD` in the current PowerShell session to that local instance, then run:

```powershell
Set-Location C:\Users\DEV\Downloads\Geet\geet-consolidation
npx supabase start
npm run test:sql
```

After review/fixes, rerun the complete pre-PR gate from the same directory:

```powershell
npm run typecheck
npm run lint
npm run format:check
npm test
npm run test:sql
```

Do not open a PR unless every required check passes. If continuing the requested stack, complete W0 on `feature/w0-recon`, then rebase/stack W1 and subsequent branches in order; do not carry the existing dirty worktree across branch changes without first reviewing and preserving it.

## Deferred manual configuration (only after the corresponding code PRs)

- After W6 is reviewed and merged, update the two Vercel project Root Directory settings in the Vercel dashboard to `apps/web` and `apps/api`. Preview-test both projects before considering production; do not change production settings as part of this handoff.
- After W8's provider behavior is tested, configure the B2 bucket CORS policy for the exact production and preview origins in use. Required methods are `GET`, `HEAD`, and `PUT`; allow the needed request headers; expose `ETag`, `Content-Length`, `Content-Range`, and `Accept-Ranges`; use a 3600-second max age. Verify Range requests and browser playback before applying it to a live bucket.
- Run Gitleaks in report-only/redacted mode once it is installed in an approved local environment. Review the report locally; do not commit a report containing secret material. Gitleaks was not installed in this session.
- Apply `ops/github/` configuration only after those non-executing files are created and reviewed. No GitHub settings were changed.
- Never run a backfill or bulk transcode against real data without a reviewed dry-run count/storage estimate, rights review, and explicit owner-run procedure.
