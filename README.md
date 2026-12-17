<div align="center">

<img src="https://cdn.listengeet.com/og/geet-default-v2.jpg" alt="Geet, a free social music app for Punjabi, Hindi and English songs" width="720" />

# Geet: free music to share with friends

**Music sounds better together.**

An open-source, mobile-first music app for Punjabi (ਪੰਜਾਬੀ), Hindi (हिन्दी) and English songs.<br />
Discover music, share songs, build playlists and listen together.

[![License: AGPL-3.0](https://img.shields.io/badge/license-AGPL--3.0--only-blue)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22.12-339933)](.nvmrc)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)](CONTRIBUTING.md)

**[Listen at listengeet.com](https://listengeet.com)** · [Download Android app](https://listengeet.com/download) · [User docs](https://docs.listengeet.com) · [Run locally](#run-locally) · [Documentation](#documentation) · [Contribute](#contributing)

</div>

---

## What is Geet?

Geet is an independent, open-source music streaming project built around sharing. It runs in the browser as an installable progressive web app (PWA), and this repository also holds its Expo Android app, API and audio transcoding worker. [Download Geet for Android](https://listengeet.com/download).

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
| Database         | Supabase (PostgreSQL) with row-level security |
| Authentication   | Clerk                                         |
| Email            | Resend                                        |
| Media storage    | Backblaze B2                                  |

## Project structure

| Path                                           | Purpose                                             |
| ---------------------------------------------- | --------------------------------------------------- |
| [`apps/web/`](apps/web/)                       | Next.js progressive web app                         |
| [`apps/admin/`](apps/admin/)                   | Admin app (admin.listengeet.com)                    |
| [`apps/mobile/`](apps/mobile/)                 | Expo Android app                                    |
| [`apps/api/`](apps/api/)                       | Next.js API service                                 |
| [`apps/worker/`](apps/worker/)                 | Audio transcoding worker                            |
| [`packages/shared/`](packages/shared/)         | Shared types and server helpers                     |
| [`packages/config/`](packages/config/)         | Shared TypeScript, ESLint and design-token config   |
| [`supabase/`](supabase/)                       | Database migrations and SQL tests                   |
| [`docs/`](docs/)                               | Product, design, architecture and API documentation |
| [`docs/archive/phases/`](docs/archive/phases/) | Archived build plan and phase notes                 |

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

Before starting, edit both files using [`.env.example`](.env.example) and the [hosting and environment guide](docs/12-architecture-hosting-dns.md). The example holds placeholders, not working credentials.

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

## Development commands

| Command                | Purpose                                             |
| ---------------------- | --------------------------------------------------- |
| `npm run typecheck`    | Check TypeScript types                              |
| `npm run lint`         | Lint the code                                       |
| `npm run format:check` | Check formatting                                    |
| `npm test`             | Run tests                                           |
| `npm run test:sql`     | Run SQL integration checks (needs local PostgreSQL) |
| `npm run build`        | Build for production                                |

The Android client is the `@geet/mobile` workspace. Root checks include mobile. EAS publishes OTA
updates for matching mobile changes pushed to `main`; native APK builds are started manually from
GitHub Actions. See [the mobile release guide](apps/mobile/docs/RELEASE.md).

## Documentation

| Topic          | Document                                                                       |
| -------------- | ------------------------------------------------------------------------------ |
| User guides    | [Geet user docs](https://docs.listengeet.com)                                  |
| Product scope  | [Product brief](docs/00-product-brief.md)                                      |
| Design         | [Brand and design system](docs/01-brand-and-design-system.md)                  |
| Infrastructure | [Architecture, hosting and DNS](docs/12-architecture-hosting-dns.md)           |
| Database       | [Data model and row-level security](docs/13-data-model-rls.md)                 |
| API            | [API reference](docs/15-api-reference.md)                                      |
| CI             | [CI and open-source setup](docs/16-ci-and-open-source.md)                      |
| Build          | [Build order](docs/17-build-order-for-claude-code.md)                          |
| Quality        | [Accessibility, performance and SEO](docs/18-accessibility-performance-seo.md) |
| History        | [Spec and implementation changes](docs/CHANGES.md)                             |
| Operations     | [Free-tier limit runbook](docs/free-tier-limits.md)                            |
| Licensing      | [Third-party license list](THIRD_PARTY_LICENSES.md)                            |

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
