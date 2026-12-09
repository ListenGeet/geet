# Workstream progress

## W10 — public SEO and playlists

- [x] Rechecked existing song/artist metadata, sitemap shards, robots, guest previews, and hidden/removed handling.
- [x] Added public album API/page and public playlist visibility migration, owner control, public/unlisted read route, noindex behavior, and sitemap entries.
- [x] Typecheck, lint, format check, and application tests pass; visibility and unavailable-track tests pass.
- [ ] SQL test could not authenticate to the local Postgres server; Docker is unavailable.
- [ ] Lighthouse/CWV not verified.

## W13 — docs and API reference

- [x] Scaffolded English Fumadocs site and initial guide/help content.
- [x] Generated OpenAPI 3.1 for existing public read-only routes; regeneration check passes.
- [x] Docs build passes with `/`, `/docs/*`, `/help`, FAQ, and troubleshooting routes; Fumadocs search route is built.
- [x] CI checks OpenAPI freshness and docs typecheck, lint, and build.
