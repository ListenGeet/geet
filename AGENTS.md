# AGENTS.md

Instructions for coding agents working on Geet. Read this file, then `PROGRESS.md`, then **only the current task** in `ROADMAP.md`. Open `SCALING_AUDIT.md` only for the finding a task cites.

## Project

Geet is an AGPL-3.0 music streaming app (Punjabi, Hindi, English) with friends, chat, jams and an AI assistant. Goal: an architecture that can reach 1M users, on free tiers for as long as possible.

npm workspaces, TypeScript, Node >= 22.12.

| Path                                         | Role                                                                                      |
| -------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `apps/api`                                   | Next.js API on Vercel (region `icn1`). Routes in `src/app/api`, logic in `src/lib`        |
| `apps/web`                                   | Next.js PWA                                                                               |
| `apps/mobile`                                | Expo / React Native Android app                                                           |
| `apps/admin`, `docs`, `developers`, `status` | Other Next.js apps                                                                        |
| `apps/worker`                                | `transcode.mjs` (ffmpeg in GitHub Actions), `media.mjs` (Cloudflare media Worker over R2) |
| `packages/shared`                            | Types and helpers used by API, web and mobile                                             |
| `supabase/migrations`, `tests`               | Postgres schema, RLS, SQL functions                                                       |

Services: Supabase (Postgres, Realtime), Clerk (auth), Vercel, Cloudflare (Worker, R2), Backblaze B2, Resend, GitHub Actions.

## Limits on you

The machine is low-spec and overheats, and agent quota is small.

- Do not run `npm ci`, `npm install`, builds, the full test suite, Docker, Expo or Gradle locally.
- CI is the test machine. Push to a `fix/**` or `feature/**` branch (other names do not trigger CI).
- If dependencies are already installed, one targeted test file is fine.
- Do one roadmap task per session. Search with `rg`; do not read whole directories.
- Skip `package-lock.json`, `apps/*/src/styles/**`, `THIRD_PARTY_LICENSES.md`, `openapi.json` (generated).

## Rules

1. Never edit an applied migration. Add the next number (check the folder; last audited: `0027`). Keep it safe to re-run, like the existing ones.
2. New SQL functions: set `search_path`, revoke from `public, anon, authenticated`, grant only what is needed. Keep RLS on every table. Add a test in `supabase/tests`.
3. Old Android builds stay installed: API changes must be additive. Never remove or rename a response field.
4. Route changes must keep the OpenAPI check passing. If you cannot generate the spec, say so.
5. New dependencies need a reason; CI checks licences and `npm audit`.
6. No secrets in code, logs or `NEXT_PUBLIC_*`.
7. No paid service, plan change, data deletion, production migration or deployment without the owner's approval.
8. In-memory state (such as `read-cache.ts`) is per serverless instance. Never rely on it for correctness, limits or per-user data in shared caches.
9. Never cache an authenticated response publicly.
10. Check provider limits in current official docs before designing around them.

## Definition of done

- The task's acceptance checks pass; a test covers the changed behaviour.
- CI `all-checks` is green. If you could not verify something, say so; never claim an unrun test passed.
- `PROGRESS.md` updated (3 lines at most).

## End of session

Report: what changed, what CI showed, what the owner must do by hand, next task. If quota is running low, commit working state and write the next step in `PROGRESS.md`.
