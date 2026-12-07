<div align="center">
  <img src="web/public/og/geet-default.jpg" alt="Geet — Music sounds better together" width="720" />

  <h1>Geet</h1>

**Music sounds better together.**

A free, mobile-first music app built around sharing songs and listening with friends.

[Listen at listengeet.com](https://listengeet.com) · [API reference](docs/15-api-reference.md) · [Contribute](CONTRIBUTING.md)
</div>

---

## About

Geet is an independent music project for sharing songs with the people you care about. The product is designed for a Punjabi, Hindi and English catalogue, with a phone-first interface and an installable web app.

Historical build-phase notes are archived in [`docs/archive/phases/`](docs/archive/phases/). Current product direction and local development checks are summarized in this README.

## Product direction

- **Listen together:** synchronized listening sessions, shared queues and song sharing.
- **Make it yours:** favourites, playlists, listening history and daily mixes.
- **Keep music close:** an installable PWA designed for mobile, with offline listening in the product plan.
- **Built for its catalogue:** Punjabi, Hindi and English are the initial focus.

The archived phase briefs are historical implementation notes, not current release status.

## Project structure

| Path                                           | Purpose                                                   |
| ---------------------------------------------- | --------------------------------------------------------- |
| [`web/`](web/)                                 | Next.js progressive web app                               |
| [`api/`](api/)                                 | Next.js API service                                       |
| [`worker/`](worker/)                           | Audio transcoding worker                                  |
| [`packages/shared/`](packages/shared/)         | Shared types and server helpers                           |
| [`supabase/`](supabase/)                       | Database migrations and SQL tests                         |
| [`docs/`](docs/)                               | Public product, design, API and contributor documentation |
| [`docs/archive/phases/`](docs/archive/phases/) | Historical build plan and phase notes                     |

## Run locally

**Requirements:** Node.js `22.12` or newer and npm. The repository pins the Node major in [`.nvmrc`](.nvmrc).

```sh
nvm use
npm ci
cp .env.example web/.env.local
cp .env.example api/.env.local
```

Review [`.env.example`](.env.example) and the [open-source and local development guide](docs/16-ci-and-open-source.md) before starting the services. `web/.env.local` should contain only browser-safe `NEXT_PUBLIC_*` settings (including the Supabase anon key); keep service-role, Clerk, Resend, B2, cron, worker, and unsubscribe secrets in `api/.env.local`. Set `REQUIRE_ENV=1` to make missing required variables fail the build. The checked-in example contains placeholders, not working credentials.

In separate terminals:

```sh
npm run dev -w web   # http://localhost:3000
npm run dev -w api   # http://localhost:3001/api/health
```

## Development commands

```sh
npm run typecheck
npm run lint
npm run format:check
npm test
npm run test:sql
npm run build
```

SQL integration checks require a local PostgreSQL service. Historical build and acceptance notes are in [`docs/archive/phases/`](docs/archive/phases/).

## Documentation

- [Brand and design system](docs/01-brand-and-design-system.md)
- [API reference](docs/15-api-reference.md)
- [CI and open-source setup](docs/16-ci-and-open-source.md)
- [Accessibility, performance and SEO](docs/18-accessibility-performance-seo.md)
- [Third-party license list](THIRD_PARTY_LICENSES.md)

## Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. For security concerns, use the private reporting instructions in [SECURITY.md](SECURITY.md).

## License and brand

The source code is licensed under [AGPL-3.0-only](LICENSE). The Geet name, logo, wordmark and specified media assets are reserved and are not covered by that license; see [TRADEMARKS.md](TRADEMARKS.md) before redistributing or deploying a fork.

---

<div align="center">
  <a href="https://listengeet.com">listengeet.com</a>
</div>
