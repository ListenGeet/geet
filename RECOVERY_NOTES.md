# Geet recommendation-engine recovery

Recovered from the exported Claude conversation and the original `geet.zip` supplied by the user.

## What was restored

The original project was extracted unchanged first, then Claude's recorded file creations and code-edit commands were replayed into this working copy.

### Recommendation engine
- `supabase/migrations/003_recommendations.sql`: adds play outcome/listened-time fields, track language metadata, daily-mix playlist metadata, and PostgreSQL recommendation/scoring functions (`recommend_for_user` and `similar_tracks`).
- `src/lib/recommend.ts`: server-side scoring calls, similar-song lookup, daily-mix creation/rebuild, home recommendation bundle, reason labels, India-day helper, and pure `playOutcome` logic.
- API routes:
  - `src/app/api/recommendations/home/route.ts`
  - `src/app/api/recommendations/similar/route.ts`
  - `src/app/api/recommendations/feedback/route.ts`
  - `src/app/api/admin/languages/route.ts`
- `src/lib/language.ts`: language tagging using script detection, stored lyrics, and AI artist classification. Unknown/romanised titles are not guessed from script alone.

### UI and playback
- `src/lib/recs.ts` and `src/lib/types.ts`: client fetching/cache and recommendation types.
- `src/lib/player.tsx`: skip/completion feedback, autoplay queue management and autoplay preference.
- `src/components/PlayerBar.tsx`: Queue / Similar / Sound tabs and signed-in-only autoplay control.
- `src/app/page.tsx`: Made for you, Because you played, and Daily Mix shelves.
- `src/app/api/ai/chat/route.ts`: `get_recommendations` assistant tool.
- `src/app/admin/page.tsx`: language statistics and manual detection action.
- `src/app/api/admin/tracks/[id]/route.ts`: TypeScript query-builder correction.
- `src/app/api/cron/keepalive/route.ts`: daily language-tagging housekeeping.

## What Claude actually tested (according to the exported transcript)

- Existing migrations `001_schema.sql` and `002_features.sql` applied to a local PostgreSQL test database with Supabase-specific objects stubbed.
- Migration `003_recommendations.sql` was applied to that local database.
- Synthetic users, tracks, plays, favourites, friendship and language examples were seeded.
- Recommendation ranking, reason selection, time-of-day influence, skip/completion behavior and similar-track results were exercised with SQL.
- A PostgREST smoke test successfully queried tracks and called `recommend_for_user`.
- Claude reported a clean TypeScript check after fixing three type errors (the shell command piped output through `head`, so its exit status was not a strong independent verification).
- The final broader TypeScript integration test suite did **not** run: `tsx` stopped on 51 transform errors because the test file used top-level `await` while being emitted as CommonJS. This was a test-harness configuration failure, not a reported assertion failure.

## Important deployment notes

1. This recovery does **not** apply migration 003 to your hosted Supabase project. Review it and apply it in Supabase SQL Editor only after confirming migrations 001 and 002 are already applied there.
2. Keep your own `.env.local` / production environment variables out of shared archives. This archive contains no `.env` secrets.
3. Language detection is not implemented as live web search. Claude implemented a layered approach: script -> stored lyrics -> AI classification by artist. Romanised song names remain unknown unless another source resolves them.
4. Before deploying, install dependencies (`npm ci`), run `npx tsc --noEmit`, then `npm run build`, and test against a staging Supabase project with a backup.
5. The local test database and temporary PostgREST server Claude used lived in its session environment and are not included in this project archive.

## Recovery integrity

- The supplied original project is retained under this archive's `geet/` directory.
- Claude-created source files and recorded patches have been restored into that copy.
- No production database, external account, or hosted service was modified by this recovery.


## Second Claude session: recommendation audit and follow-up restoration

The second exported conversation was also replayed into this project. It requested an audit of the restored recommendation engine and a restart/refinement of its logic. The following completed edits from that session are now included:

- `supabase/migrations/003_recommendations.sql`: changed the reason-label precedence so specific signals (artist, co-listening, friends, album, time) are considered before broad language and popularity. This addresses the cold-start example where nearly every result was labelled `language`.
- `src/lib/recommend.ts`: extracted the play-classification rules into the pure `playOutcome()` helper and exported its `PlayOutcome` type.
- `src/app/api/recommendations/feedback/route.ts`: now calls the shared helper rather than duplicating the classification logic.
- `src/lib/app.tsx`: calls `forgetRecs()` on sign-out so in-memory recommendation data is cleared as well as local storage.
- `scripts/check-setup.mjs`: checks migration 003's columns and `recommend_for_user` RPC.
- `README.md`: documents migration 003 and the recommendation signals/limits.
- `.github/workflows/keepalive.yml`: daily GitHub Actions keep-alive, requiring `APP_URL` and `CRON_SECRET`.
- `.github/workflows/backup.yml`: weekly catalogue backup artifact, requiring `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Use a private GitHub repository.

### Evidence and unfinished checks from the second session

- Claude's transcript reports `npm ci` completed and `npx tsc --noEmit` exited 0 in its own session.
- The normal production build failed because the sandbox could not reach Google Fonts. A scratch copy with the remote font imports stubbed compiled successfully; this does not prove the unmodified production build completes in a network-enabled environment.
- The transcript reports migrations 001, 002 and 003 applied locally, with 003 applied a second time to check re-runnability. Synthetic data was seeded and ranking / similar-track SQL was exercised.
- The first cold-start ranking query exposed the reason-label weakness. The precedence fix was applied afterward, but the exported conversation ends before a rerun of the SQL assertions or final build.
- The transcript's final README edit mentioned `npm test` and `npm run test:sql`, but no such scripts or committed test harness existed in the project. Those unsupported commands were deliberately not retained in the restored README.
- I attempted a fresh `npm ci` while restoring this second session, but it timed out in this environment before dependencies were installed. Therefore I could not independently rerun TypeScript or the production build here.

No hosted Supabase database or production service was changed. Review the SQL migration and configure the GitHub repository secrets before enabling the workflows.


## Third session: audit results (2026-11-03)

Reviewed scoring, reason labels, `playOutcome`, feedback route/player wiring, and similar/cold-start/returning flows. No Supabase (hosted) access was used; nothing production was modified.

### Fix made
- `003_recommendations.sql` `similar_tracks`: the seed track now must be `status = 'ready'`. Previously a removed/non-ready seed still returned results (found by the new SQL tests).

### Tests added (`tests/`)
- `npm test` — 12 unit tests (node:test via `tsx`): `playOutcome` (completed/skipped/partial/hide, 90% and 30s/half-length thresholds, default duration, clamping) and `istDay` boundary. **12/12 pass.**
- `npm run test:sql` — 29 assertions on a throwaway local PostgreSQL (Supabase stubs in `tests/sql-stubs.sql`; needs PG* env vars). Runs 001→003, re-runs 003 (idempotent), then covers cold start (label mix, popular top, onboarding language/artist), returning user (artist lead, recent-play and skip penalties, mix mode), co-listening, friends label, `similar_tracks` (album/artist labels, exclude, max-per-artist, removed seed, skip penalty, sequence), outcome CHECK constraint, and function grants (anon denied, service_role allowed). **29/29 pass; migration re-run clean.**
- New devDependency: `tsx`.

### Checks
- `npx tsc --noEmit`: exit 0 (run directly, no pipe) after `npm ci`.
- `npm run build`: unmodified build fails here only because Google Fonts (Manrope, Instrument Serif) is unreachable from the sandbox. A scratch copy with font imports stubbed built successfully (all routes compiled). Re-run `npm run build` on a networked machine/Vercel to confirm.

### Not verified
- API routes against a live PostgREST/Clerk (no HTTP-level tests); browser playback feedback; `recommend.ts` DB-calling functions (`ensureDailyMix`, etc.) — only the pure helpers and SQL are covered.
- Hosted Supabase: migration 003 still **not applied**; awaiting your approval.
