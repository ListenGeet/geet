<div align="center">

<img src="https://cdn.listengeet.com/og/geet-default-v2.jpg" alt="Geet, a free social music app for Punjabi, Hindi and English songs" width="720" />

# Geet: free music to share with friends

**Music sounds better together.**

An open-source, mobile-first music app for Punjabi (ਪੰਜਾਬੀ), Hindi (हिन्दी) and English songs.<br />
Discover music, share songs, build playlists and listen together.

[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0--only-blue)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22.12-339933)](.nvmrc)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](CONTRIBUTING.md)

**[Listen at listengeet.com](https://listengeet.com)** · [Download Android app](https://listengeet.com/download) · [User docs](https://docs.listengeet.com) · [Developer docs](https://developers.listengeet.com) · [Status](https://status.listengeet.com) · [Run locally](#run-locally) · [Documentation](#documentation) · [Contribute](#contributing)

</div>

---

## What is Geet?

Geet is an independent, open-source music streaming project built around sharing. It runs in the browser as an installable progressive web app (PWA), and this repository also holds its Expo Android app, API, admin app, audio transcoding worker, user and developer documentation sites, and status page. [Download Geet for Android](https://listengeet.com/download).

Browsing is open to everyone. A free account lets you hear full songs, build playlists and listen with friends. There are no ads.

## Features

| Feature                      | What you can do                                                         |
| ---------------------------- | ----------------------------------------------------------------------- |
| **Listen together**          | Join synchronized listening sessions with friends and shared queues     |
| **Share songs**              | Send a link to a song page showing artist, album, language and genre    |
| **Playlists and favourites** | Save songs and collect them around an artist, mood or occasion          |
| **History and daily mixes**  | Return to what you played and get fresh mixes                           |
| **Search and discovery**     | Find songs by title or artist; browse new, popular and artist pages     |
| **Offline listening**        | Save songs to your library and play them without an internet connection |
| **Installable app**          | Add the web app to your phone's home screen, or install the Android app |

## Tech stack

| Layer            | Technology                                    |
| ---------------- | --------------------------------------------- |
| Web app          | Next.js (PWA), TypeScript                     |
| Android app      | Expo (React Native)                           |
| API              | Next.js                                       |
| Audio processing | Transcoding worker                            |
| Documentation    | Next.js with Fumadocs (user and developer)    |
| Status page      | Next.js, uptime history on a Git branch       |
| Database         | Supabase (PostgreSQL) with row-level security |
| Authentication   | Clerk                                         |
| Email            | Resend                                        |
| Media storage    | Backblaze B2                                  |

## Project structure

| Path                                       | Purpose                                                                             |
| ------------------------------------------ | ----------------------------------------------------------------------------------- |
| [`apps/web/`](apps/web/)                   | Next.js progressive web app (listengeet.com)                                        |
| [`apps/admin/`](apps/admin/)               | Admin app (admin.listengeet.com)                                                    |
| [`apps/api/`](apps/api/)                   | Next.js API service and [OpenAPI spec](apps/api/openapi.json)                       |
| [`apps/mobile/`](apps/mobile/)             | Expo Android app                                                                    |
| [`apps/worker/`](apps/worker/)             | Audio transcoding worker                                                            |
| [`apps/docs/`](apps/docs/)                 | User guides (docs.listengeet.com)                                                   |
| [`apps/developers/`](apps/developers/)     | Developer docs: architecture, API, data model, releases (developers.listengeet.com) |
| [`apps/status/`](apps/status/)             | Public status page (status.listengeet.com) and the probe script behind it           |
| [`apps/discord/`](apps/discord/)           | Discord setup, community bot, and signed platform/GitHub notifications               |
| [`apps/cdn-assets/`](apps/cdn-assets/)     | Static brand assets and illustrations served from the CDN                           |
| [`packages/shared/`](packages/shared/)     | Shared types and server helpers                                                     |
| [`packages/config/`](packages/config/)     | Shared TypeScript, ESLint and design-token config                                   |
| [`supabase/`](supabase/)                   | Database migrations and SQL tests                                                   |
| [`emails/`](emails/)                       | Email templates, built by `scripts/build-emails.mjs`                                |
| [`scripts/`](scripts/)                     | Maintenance scripts: backups, backfills, license and env checks                     |
| [`.github/workflows/`](.github/workflows/) | CI, nightly run, status probe, releases, backups                                    |

All `apps/*` and `packages/*` directories except `apps/cdn-assets/` and the standalone `apps/discord/` service are npm workspaces.

## Run locally

**Requirements:** Node.js `22.12` or newer and npm. The Node major is pinned in [`.nvmrc`](.nvmrc).

```sh
git clone https://github.com/listengeet/geet.git
cd geet
nvm use
npm ci
cp .env.example apps/web/.env.local
cp .env.example apps/api/.env.local
cp apps/admin/.env.example apps/admin/.env.local
```

Before starting, edit both files using [`.env.example`](.env.example) and the [architecture guide](apps/developers/content/docs/architecture.md). The example holds placeholders, not working credentials.

| File                  | What belongs in it                                                          |
| --------------------- | --------------------------------------------------------------------------- |
| `apps/web/.env.local` | Only browser-safe `NEXT_PUBLIC_*` settings, including the Supabase anon key |
| `apps/api/.env.local` | Service-role, Clerk, Resend, B2, cron, worker and unsubscribe secrets       |

Set `REQUIRE_ENV=1` to make the build fail when required variables are missing.

Start each service in its own terminal:

```sh
npm run dev --workspace=@geet/web   # http://localhost:3000
npm run dev --workspace=@geet/api   # http://localhost:3001/api/health
npm run dev --workspace=@geet/admin # http://localhost:3002
```

The documentation sites and status page run the same way. `@geet/docs` also defaults to port 3002, so start it
without `@geet/admin`, or pass another port after `--`.

```sh
npm run dev --workspace=@geet/docs       # http://localhost:3002
npm run dev --workspace=@geet/developers # http://localhost:3003
npm run dev --workspace=@geet/status     # http://localhost:3004
```

The status page reads its uptime history from the `status-data` branch. Set `STATUS_HISTORY_URL` to use another
source, and `STATUS_<ID>_URL` (for example `STATUS_API_URL`) to probe a different address. Run one probe round locally with
`npm run probe --workspace=@geet/status`.

## Development commands

| Command                    | Purpose                                                   |
| -------------------------- | --------------------------------------------------------- |
| `npm run typecheck`        | Check TypeScript types in every workspace                 |
| `npm run lint`             | Lint every workspace                                      |
| `npm run format:check`     | Check formatting                                          |
| `npm test`                 | Run every workspace's tests                               |
| `npm run test:sql`         | Run SQL integration checks (needs local PostgreSQL)       |
| `npm run build`            | Build every workspace for production                      |
| `npm run licenses:check`   | Fail if `THIRD_PARTY_LICENSES.md` is out of date          |
| `npm run licenses`         | Regenerate `THIRD_PARTY_LICENSES.md`                      |
| `npm run openapi:check`    | Fail if `apps/api/openapi.json` is out of date            |
| `npm run check:public-env` | Check that no secret is exposed through a public variable |
| `npm run discord:setup`   | Idempotently configure the ListenGeet Discord server   |
| `npm run discord:start`   | Run the standalone Discord bot and webhook receiver    |
| `npm run test:discord`    | Run the focused Discord service tests                  |

Add `--workspace=@geet/<name>` to run a command in one workspace, for example `npm test --workspace=@geet/api`.

The Android client is the `@geet/mobile` workspace. Root checks include mobile, and `npm run build --workspace=@geet/mobile`
bundles the JavaScript for Android. EAS publishes OTA updates for matching mobile changes pushed to `main`; native APK builds
are started manually from GitHub Actions. See [the mobile release guide](apps/developers/content/docs/mobile-release.md).

## Continuous integration

| Workflow                                                 | When                     | What it does                                                                                                     |
| -------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| [`ci.yml`](.github/workflows/ci.yml)                     | Pushes and pull requests | Licenses, env, format and audit checks, then typecheck, lint, tests and build for each workspace, plus SQL tests |
| [`nightly.yml`](.github/workflows/nightly.yml)           | Every night              | The full suite across the whole repo: licenses, typecheck, lint, tests, SQL tests, OpenAPI check and builds      |
| [`status-probe.yml`](.github/workflows/status-probe.yml) | Every 10 minutes         | Probes public services, writes uptime history to the `status-data` branch, opens and closes incident issues      |

Scheduled workflows only run where the repository variable `RUN_SCHEDULED` is `true`, so forks stay quiet.

## Documentation

| Topic          | Where                                                                                                                                      |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| User guides    | [Geet user docs](https://docs.listengeet.com), source in [`apps/docs/`](apps/docs/)                                                        |
| Developer docs | [developers.listengeet.com](https://developers.listengeet.com), source in [`apps/developers/content/docs/`](apps/developers/content/docs/) |
| Architecture   | [Architecture](apps/developers/content/docs/architecture.md)                                                                               |
| Database       | [Data model and row-level security](apps/developers/content/docs/data-model.md)                                                            |
| API            | [API guide](apps/developers/content/docs/api.md) and [OpenAPI spec](apps/api/openapi.json)                                                 |
| Storage        | [Storage and transcoding](apps/developers/content/docs/storage-and-transcoding.md)                                                         |
| CI             | [CI and open-source setup](apps/developers/content/docs/ci-and-open-source.md)                                                             |
| Quality        | [Accessibility, performance and SEO](apps/developers/content/docs/quality.md)                                                              |
| Service health | [status.listengeet.com](https://status.listengeet.com)                                                                                     |
| Discord        | [Community automation and setup](apps/discord/README.md)                                                                                  |
| Licensing      | [Third-party license list](THIRD_PARTY_LICENSES.md)                                                                                        |

## FAQ

For help using Geet, see the [online FAQ](https://docs.listengeet.com/faq).

### Is Geet free?

Yes. Geet is free to use and has no ads.

### Do I need an account?

You can browse without one. Full songs, playlists and listening with friends need a free sign-in.

### Which languages does Geet support?

The catalogue focuses on Punjabi, Hindi and English music.

### Is Geet open source?

Yes. The source code is licensed under AGPL-3.0-only. The Geet name and brand assets are reserved.

### Can artists add their music?

Yes. Sign in, open **Upload a song**, and upload music you made or have permission to share. Uploads are checked before they become playable.

### How do I report a song?

Use the [copyright and takedown page](https://listengeet.com/copyright).

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. For security concerns, use the private reporting instructions in [SECURITY.md](SECURITY.md).

## Community

[Website](https://listengeet.com) · [Reddit](https://www.reddit.com/r/listengeet/) · [Instagram](https://www.instagram.com/listengeet.official) · [YouTube](https://www.youtube.com/@listengeet.official) · [X](https://x.com/listengeet)

## License and brand

The source code is licensed under [AGPL-3.0-only](LICENSE). The Geet name, logo, wordmark and specified media assets are reserved and are not covered by that license. See [TRADEMARKS.md](TRADEMARKS.md) before redistributing or deploying a fork.

---

<div align="center">

**Geet** · Music sounds better together · [listengeet.com](https://listengeet.com)

</div>
