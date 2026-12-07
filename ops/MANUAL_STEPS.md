# Manual follow-up

No remote settings, production resources, DNS, secrets, or cloud data were changed.

## Current branch and private-document handoff

W0 draft PR #21 targets `main`; W1 draft PR #22 targets `feature/w0-recon`. The current W2 branch is stacked on `feature/w1-retire-dev`. Do not merge either PR as part of this work.

Private documents are staged locally under `ops/internal-repo/docs/`. The parent repository ignores `ops/internal-repo/` so those contents cannot be added to the public `geet` PR. After creating the private repository, seed it from this checkout:

```powershell
$internal = 'C:\Users\DEV\Downloads\Geet\geet-consolidation\ops\internal-repo'
git -C $internal init
git -C $internal add --all
git -C $internal commit -m "docs: seed internal repository"
git -C $internal branch -M main
git -C $internal remote add origin <PRIVATE_INTERNAL_REPO_URL>
git -C $internal push -u origin main
```

Replace `<PRIVATE_INTERNAL_REPO_URL>` with the URL of the private repository you create. Review its staged files before pushing; do not copy private documents back into `geet`.

## Apply the separate status-repository patch

The patch is prepared but not applied. In the clean status checkout, verify then apply:

```powershell
git -C C:\Users\DEV\Downloads\Geet\status apply --check C:\Users\DEV\Downloads\Geet\geet-consolidation\ops\status-patch\status.patch
git -C C:\Users\DEV\Downloads\Geet\status apply C:\Users\DEV\Downloads\Geet\geet-consolidation\ops\status-patch\status.patch
git -C C:\Users\DEV\Downloads\Geet\status diff --check
```

The `--check` command succeeded against the current status checkout. Review its diff before committing it there.

## Local validation

The full required gate passed for W0 and W1, including SQL tests against a temporary loopback-only PostgreSQL cluster. That temporary database was stopped and removed.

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
- Gitleaks 8.30.1 was run in redacted, report-only mode for W2. It flagged 27 historical matches and 10 current-tree matches; validity is unverified. If you rerun it, keep reports outside the repository and review them locally:

  ```powershell
  gitleaks git . --redact --report-format json --report-path "$env:TEMP\geet-gitleaks-history.json" --exit-code 0
  gitleaks dir . --redact --report-format json --report-path "$env:TEMP\geet-gitleaks-working-tree.json" --exit-code 0
  ```

- Apply `ops/github/` configuration only after those non-executing files are created and reviewed. No GitHub settings were changed.
- Never run a backfill or bulk transcode against real data without a reviewed dry-run count/storage estimate, rights review, and explicit owner-run procedure.
