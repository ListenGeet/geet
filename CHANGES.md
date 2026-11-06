# Production changes

Follows `GEET-PRODUCTION-BLUEPRINT.md`, Section 13. Section 14 had no answers of its own, so the Section 1 picks were used.

## Week 1: dependencies, tooling, launch plumbing

- **Dependencies**: Clerk 6.39.8 (stayed on 6.x: `auth()`/`currentUser()` usage unchanged), Next 15.5.29 pinned, React/ReactDOM 19.2.9, zod 4, openai 7, music-metadata 12 (ESM-only; parse smoke-tested, stays in `serverExternalPackages`), AWS SDK 3.1163.0, postcss 8.5.32, TypeScript 5.9.3 (not 7). `overrides` forces postcss 8.5.32 inside `next` (its bundled 8.4.31 is the last high advisory). Node pinned to 22 (`.nvmrc`, `engines`). `npm ci` works without `--legacy-peer-deps`; `npm audit --omit=dev` reports 0.
- **Tooling**: ESLint 9 flat config (`react-hooks/exhaustive-deps` error, `no-explicit-any` warn), Prettier (110), EditorConfig, Husky + lint-staged, Dependabot, CI (`.github/workflows/ci.yml`). Scripts: `lint`, `typecheck`, `format`, `format:check`. One-time repo-wide format commit (no logic changes). `tsconfig.tsbuildinfo` removed.
- **Env**: one zod schema in `src/server/env.ts`. `prebuild` fails the build in production (Vercel production or `REQUIRE_ENV=1`), and `src/instrumentation.ts` fails server start in production. AI vars stay optional (the assistant answers 503 when unconfigured). New optional vars: `CDN_ORIGIN`, `CSP_ENFORCE`.
- **Headers**: HSTS, Referrer-Policy, Permissions-Policy, CSP. The CSP is Report-Only until `CSP_ENFORCE=1`. It has no report endpoint yet (Sentry in week 2 provides one). `B2_ENDPOINT` is a bare host, handled accordingly.
- **Pages and endpoints**: `error`, `global-error`, `not-found`, root `loading` (nested routes inherit it; no per-route copies), `robots`, `sitemap`, `/api/health` (DB + storage ping, new `Storage.ping()`), empty `public/.well-known/assetlinks.json`.
- **Security fixes**: cron auth is header-only with `timingSafeEqual` (RUNBOOK updated); `/dev/*` returns 404 in production builds; mobile token capped at 30 min and mint events logged; `ensureProfile` only calls Clerk when the profile is missing or on `/api/me` and upload init.
- **Code quality**: structured JSON `logger` with route, uid and requestId (browser error boundaries keep `console.error`); `catch (e: any)` replaced with `unknown` plus `errMsg`/`errStatus`.
- **Skipped / deferred**: DB types and the remaining `any` (week 5); Section 3.1 files that Section 13 assigns to week 2 (legal pages, `vercel.json`, keepalive/backup workflows).
