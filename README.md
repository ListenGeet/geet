<div align="center">
  <img src="https://cdn.listengeet.com/og/geet-default.jpg" alt="Geet — Music sounds better together" width="720" />

  <h1>Geet</h1>

**Music sounds better together.**

A free, mobile-first music app built around sharing songs and listening with friends.

[Listen at listengeet.com](https://listengeet.com) · [Explore the architecture](docs/12-architecture-hosting-dns.md) · [Contribute](CONTRIBUTING.md)
</div>

---

## About

Geet is an independent music project for sharing songs with the people you care about. The product is designed for a Punjabi, Hindi and English catalogue, with a phone-first interface and an installable web app.

The build phase is complete. Hosted verification and owner-only follow-up remain separate operational work. See [`docs/00-product-brief.md`](docs/00-product-brief.md) for product scope.

## Product direction

- **Listen together:** synchronized listening sessions, shared queues and song sharing.
- **Make it yours:** favourites, playlists, listening history and daily mixes.
- **Keep music close:** an installable PWA designed for mobile, with offline listening in the product plan.
- **Built for its catalogue:** Punjabi, Hindi and English are the initial focus.

Archived phase briefs describe historical implementation scope. Current public documentation is listed below.

## Project structure

| Path                                           | Purpose                                             |
| ---------------------------------------------- | --------------------------------------------------- |
| [`apps/web/`](apps/web/)                       | Next.js progressive web app                         |
| [`apps/mobile/`](apps/mobile/)                 | Expo Android app                                    |
| [`apps/api/`](apps/api/)                       | Next.js API service                                 |
| [`apps/worker/`](apps/worker/)                 | Audio transcoding worker                            |
| [`packages/shared/`](packages/shared/)         | Shared types and server helpers                     |
| [`packages/config/`](packages/config/)         | Shared TypeScript, ESLint, and design-token config  |
| [`supabase/`](supabase/)                       | Database migrations and SQL tests                   |
| [`docs/`](docs/)                               | Product, design, architecture and API documentation |
| [`docs/archive/phases/`](docs/archive/phases/) | Archived build plan and phase notes                 |

## Run locally

**Requirements:** Node.js `22.12` or newer and npm. The repository pins the Node major in [`.nvmrc`](.nvmrc).

```sh
nvm use
npm ci
cp .env.example apps/web/.env.local
cp .env.example apps/api/.env.local
```

Review [`.env.example`](.env.example) and the [hosting and environment guide](docs/12-architecture-hosting-dns.md) before starting the services. `apps/web/.env.local` should contain only browser-safe `NEXT_PUBLIC_*` settings (including the Supabase anon key); keep service-role, Clerk, Resend, B2, cron, worker, and unsubscribe secrets in `apps/api/.env.local`. Set `REQUIRE_ENV=1` to make missing required variables fail the build. The checked-in example contains placeholders, not working credentials.

In separate terminals:

```sh
npm run dev --workspace=@geet/web   # http://localhost:3000
npm run dev --workspace=@geet/api   # http://localhost:3001/api/health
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

- [Product brief](docs/00-product-brief.md)
- [Brand and design system](docs/01-brand-and-design-system.md)
- [Architecture and hosting](docs/12-architecture-hosting-dns.md)
- [Data model and row-level security](docs/13-data-model-rls.md)
- [API reference](docs/15-api-reference.md)
- [CI and open-source setup](docs/16-ci-and-open-source.md)
- [Build order](docs/17-build-order-for-claude-code.md)
- [Accessibility, performance and SEO](docs/18-accessibility-performance-seo.md)
- [Spec and implementation changes](docs/CHANGES.md)
- [Free-tier limit runbook](docs/free-tier-limits.md)
- [Third-party license list](THIRD_PARTY_LICENSES.md)

## Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. For security concerns, use the private reporting instructions in [SECURITY.md](SECURITY.md).

## License and brand

The source code is licensed under [AGPL-3.0-only](LICENSE). The Geet name, logo, wordmark and specified media assets are reserved and are not covered by that license; see [TRADEMARKS.md](TRADEMARKS.md) before redistributing or deploying a fork.

---

<div align="center">
  <a href="https://listengeet.com">listengeet.com</a>
</div>
