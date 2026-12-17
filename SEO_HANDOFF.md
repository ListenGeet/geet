# SEO handoff

## Done

- Phase 1: added additive catalogue migration `0026_site_wide_seo_catalogue.sql`, including 12-character song and album IDs, normalized album grouping by title and first-credited artist, `tracks.album_id`, album population, and legacy route aliases.
- Added shared `slugify` and `slugWithId` helpers with focused tests.
- Added read-only album and duplicate candidate reports: `npm run seo:report:albums` and `npm run seo:report:duplicates`. Both require `--dry-run` and an explicit non-production confirmation.
- Committed phase 1 on `seo/site-wide`.

## Next

- Phase 2: API ID resolution, related songs, hub lists, artist albums, SEO catalogue, and `openapi.json`.

## Decisions

- Song and album IDs use the existing 12-character lowercase-alphanumeric ID generator; existing UUID track IDs remain unchanged.
- Album identity uses the NFKC-normalized, trimmed, lowercased title plus the first `main_artist` credit.
- Legacy artist and album route aliases are retained in `legacy_slugs`; no records are deleted.
- Reports only select catalogue rows. They refuse to run without `--dry-run` and `SEO_REPORT_NON_PRODUCTION=true`.

## Open issues

- The album and duplicate reports have not been run against a non-production catalogue; no production database was accessed.
- Workspace `npm run typecheck` is blocked by stale generated `apps/web/.next/types` references to the missing `src/app/admin/page.ts`. The changed shared package typechecks independently.
- SQL tests ran against localhost PostgreSQL; no deployment or production migration was run.

## Phase 1 validation

- `npm test` — passed (1,582 tests).
- `npm run typecheck` — failed on stale generated `.next/types` references noted above.
- `npm run typecheck --workspace=@geet/shared` — passed.
- `npm run lint` — passed.
- `npm run test:sql` — passed (26 migrations applied twice; 158 SQL assertions).
- `npx prettier --check package.json packages/shared/src/index.ts packages/shared/src/slug.ts packages/shared/src/slug.test.ts scripts/seo-catalogue-report.mjs` — passed.
