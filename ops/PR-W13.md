# W13 PR notes — documentation and API reference

- Adds an English Fumadocs site with product, player, playlist, social, session, account, API, developer, and contribution guides plus `/help`.
- The API key, `/v1`, and 12-month deprecation statements are labeled proposed future policy.
- Generated `apps/api/openapi.json` from Zod schemas with OpenAPI 3.1; the stale-spec check passes.
- Fumadocs production build passes and includes the docs, help, FAQ, troubleshooting, and search routes. See `ops/PROGRESS.md`.
