# Roadmap

One task per session, in order. A phase's gate must hold before the next phase. "CI" means push and read the GitHub Actions result.

## Phase 0: verify and measure (owner, mostly no code)

- **0.1** Record in `PROGRESS.md`: hosting plans in use, `STORAGE_PROVIDER`, `EGRESS_CAP_GB`, whether the media Worker is deployed, how R2 gets files, current MAU, database size.
- **0.2** (F2, F3) Trace web and mobile playback to the final audio host. Write the answer in `PROGRESS.md`. No code changes.

Gate: the real media path is known.

## Phase 1: stop the early failures

- **1.1** (F1) Count egress only for delivery that costs money. R2/Worker plays must not consume the B2 cap. Accept: unit tests for both providers; cap still protects direct B2.
- **1.2** (F2) If no B2 to R2 copy exists, design the smallest one (in the transcode flow) and get approval before coding. Accept: a new upload plays through the Worker; backfill has a dry run.
- **1.3** (F3) Serve full tracks through the Worker pass where clients support it, keeping the response shape for old apps.
- **1.4** (F4) Precompute popularity in a summary table refreshed on a schedule; `popular_tracks` reads it with the same signature. Accept: SQL test for order and language filter.

Gate: playback does not depend on B2 egress; home no longer scans history.

## Phase 2: take load off the API and database

- **2.1** (F5) Add `Cache-Control: public, s-maxage=..., stale-while-revalidate=...` to anonymous catalogue reads only. Split public data from per-user data where needed; check CORS with `Vary`. Accept: tests prove signed-in responses stay `private`/`no-store`.
- **2.2** Cache media at the Worker edge (verify the pass before serving cached audio). Accept: worker tests cover expired and missing passes on a cache hit.
- **2.3** (F6) Move coarse per-IP limits on public reads to the platform/CDN edge; keep database limits for writes, auth and AI.
- **2.4** (F12) Remove the extra search queries with one join.
- **2.5** (F11) Replace seen polling with the existing realtime channel; pause heartbeats in the background.

Gate: cached public reads mostly avoid the database.

## Phase 3: database growth

- **3.1** (F9) Roll plays into daily aggregates, then shorten raw history. Needs owner approval (deletes data) and a tested restore.
- **3.2** (F7) Batch or append-then-aggregate the play and egress counters.
- **3.3** (F8) Process daily mixes in bounded, resumable batches, or generate on first request of the day. Accept: test with more users than one batch.
- **3.4** (F10) Replace `order by random()` with indexed random-key sampling.

Gate: database growth per 1,000 MAU is measured and projected.

## Phase 4: measure and plan capacity

- **4.1** Log per-route counts and latency; set usage alerts at 70% of each free limit.
- **4.2** Small load test against a non-production environment from GitHub Actions, never from the local machine and never against production. Keep it within provider terms and quotas.
- **4.3** Recompute the capacity table in `SCALING_AUDIT.md` from real numbers and decide paid upgrades.

## Testing by change type

| Change                 | Required                                                                  |
| ---------------------- | ------------------------------------------------------------------------- |
| API route or lib       | Vitest beside the file; OpenAPI check                                     |
| SQL                    | New migration, `supabase/tests` case, `migrations:check`                  |
| Media Worker           | `apps/worker/media.test.mjs`                                              |
| Web or mobile playback | Unit test, plus a manual play / seek / background checklist for the owner |

## Not now

Microservices, Kubernetes, Redis, a new database, or sharding. Add none without measurements showing the need and owner approval.

## Session prompt

> Read AGENTS.md and PROGRESS.md. Do task X.Y from ROADMAP.md only. Do not install or build locally. Push to fix/scale-X.Y and report CI.
