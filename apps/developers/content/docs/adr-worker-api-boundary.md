---
title: "ADR: worker and API boundary"
description: Why the transcoding worker talks to the API over HTTP only.
---

- Status: accepted
- Date: 2026-12-08

## Context

The worker performs background audio processing and the API owns application routes and data access. They currently communicate over HTTP using `API_URL` and `WORKER_SECRET`, through `api/src/app/api/worker/[action]`. Importing API implementation code into the worker would couple independent runtimes and bypass that authenticated request boundary.

## Decision

Keep worker-to-API communication over the existing authenticated HTTP routes. The worker must not import API code. ESLint enforces this restriction, along with the broader rule that web, API, and worker implementations do not import one another. Shared browser-safe contracts and utilities remain available through `@geet/shared`; server-only environment, CORS, and response-header helpers are exposed through `@geet/shared/server`.

## Alternatives considered

- Import API modules directly into the worker: rejected because it couples runtimes and makes API internals an implicit worker contract.
- Move worker and API communication to direct database/storage access: rejected because the existing API HTTP integration is intentional and already provides the application boundary.

## Consequences

- API changes consumed by the worker must preserve or deliberately version the HTTP contract.
- The worker remains independently deployable and testable.
- Shared contracts that cross the boundary must remain safe to import in browser code; server helpers use the explicit server entry point.
