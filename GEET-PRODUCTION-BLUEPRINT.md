# Geet: Production Blueprint

Audited: `60550fd0-geet-20261106` (Next.js 15.5, React 19, Supabase, Clerk, B2, 89 TS/TSX files, ~7.5k lines).
Date: 2026-11-06. Written for Manpinder, solo owner.

How to read this: every section ends with **one** recommendation, not a menu. Priorities: **P0** = do before public launch, **P1** = first month, **P2** = when you grow.

---

## 0. Verdict

The architecture is sound: signed URLs, audio never through Vercel, RLS on all 16 tables, job queue, rate limits, client cache. The product is feature-complete. It is **not production-ready** for four reasons:

| #   | Problem                             | Evidence in the zip                                                                                                                                                                                                                                                      | Priority |
| --- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- |
| 1   | Dependencies are old and vulnerable | `npm audit --omit=dev`: 34 issues, **2 critical** (`@clerk/nextjs 6.9.6`, `fast-xml-parser` via AWS SDK), 6 high (`music-metadata`, `openai`, `zod`, `postcss`, `js-cookie`, `@clerk/shared`)                                                                            | P0       |
| 2   | Install is broken                   | `npm ci` fails: lockfile out of sync (`react 19.0.0` pinned, Clerk needs `~19.0.3+`). Works only with `--legacy-peer-deps`. A clean Vercel build can fail.                                                                                                               | P0       |
| 3   | Missing launch plumbing             | No `error.tsx`, `loading.tsx`, `not-found.tsx`, `robots`, `sitemap`, privacy/terms/DMCA pages, CSP/HSTS headers, error monitoring, health endpoint. No `vercel.json` and no `.github/` even though README and RUNBOOK rely on cron + GitHub Actions (keepalive, backup). | P0       |
| 4   | Code is hard to maintain            | Lines are extremely long (Shell: 19 lines over 180 chars; `PlayerBar` 17 KB and `player.tsx` 24 KB in single files). 49 `any`, 33 `eslint-disable`, no ESLint or Prettier config (`npm run lint` is only `tsc`). 81 direct `sb.from()` DB calls inside 22 UI files.      | P1       |

Baseline I measured: `tsc --noEmit` clean, 36/36 unit tests pass (with `--legacy-peer-deps`). No `next build` was run (needs your keys).

**One recommendation:** do Section 2 (dependencies) and Section 3 (launch plumbing) first, one weekend. Everything else can follow in order.

---

## 1. Decisions to lock in (my single picks)

| Question         | Pick                                                                                                                       | Why                                                                                                   |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Hosting          | **Vercel Pro ($20/mo) or Cloudflare + Fly worker** once you run ads, paid promos or exceed hobby. Until then Vercel Hobby. | Hobby is non-commercial only. Any ad/promo revenue breaks the terms.                                  |
| Audio storage    | **Backblaze B2 + Cloudflare in front (Bandwidth Alliance, free egress)**                                                   | Free egress B2 → Cloudflare. Biggest cost saver at scale. Needs a custom domain `cdn.listengeet.com`. |
| Database         | **Supabase Pro ($25/mo) as soon as >100 daily users**                                                                      | Free tier pauses, 200 realtime connections, 500 MB DB.                                                |
| Auth             | **Keep Clerk (web) + Firebase (Android) + `identity` linking**                                                             | Already built (migration 006). Do not unify now.                                                      |
| Transcoding      | **Move to a worker (Fly.io / Railway, one small container) when uploads exceed ~40 MB or >50/day**                         | Vercel function limit is 300 s; queue contract stays the same (`jobs.ts`).                            |
| AI assistant     | **Switch provider before launch** to a paid OpenAI-compatible API (OpenAI, Groq, or Together)                              | NVIDIA free build API is for development, per your own brief.                                         |
| Monorepo         | **Not yet.** Single Next.js repo; add `apps/android` only when the native app starts.                                      | Avoid tooling overhead for one maintainer.                                                            |
| Language/regions | UI i18n (en, pa, hi) via **`next-intl`**                                                                                   | Matches your mobile plan; web needs it too.                                                           |

---

## 2. Dependencies and build (P0)

| Item                     | Now                                               | Do                                                                                                                           |
| ------------------------ | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `@clerk/nextjs`          | 6.9.6 (critical advisory)                         | Upgrade to latest 6.x/7.x; read changelog for `auth()` API changes                                                           |
| `react` / `react-dom`    | 19.0.0 exact                                      | Bump to latest 19.x that satisfies Clerk peer (`~19.0.3`+ or newer); regenerate lockfile with `npm install` (no legacy flag) |
| `music-metadata`         | 7.14.0 (high)                                     | Upgrade to current major (ESM-only; keep in `serverExternalPackages`, test upload pipeline)                                  |
| `openai`                 | 4.77.0 (high via zod)                             | Upgrade to 5.x/6.x                                                                                                           |
| `zod`                    | 3.24.1 (high, memory exhaustion)                  | Upgrade to 4.x (breaking: error formatting; small surface: only API routes)                                                  |
| `@aws-sdk/*`             | 3.717.0 pinned (pulls `fast-xml-parser` critical) | Upgrade to latest 3.x, all packages together                                                                                 |
| `postcss`, `tailwindcss` | 8.4.49 / 3.4.17                                   | Bump postcss; leave Tailwind 3 until after launch (v4 migration is P2)                                                       |
| `next`                   | `^15.5.28`                                        | Pin exact after upgrade                                                                                                      |
| `tsx`                    | `^4.23.15`                                        | Pin exact                                                                                                                    |
| Node                     | `>=20`                                            | Pin to 22 LTS in `engines` and `.nvmrc`                                                                                      |
| Scripts                  | `lint` = `tsc`                                    | Real `lint` (ESLint), `typecheck` (tsc), `format` (Prettier), `test`, `build`                                                |

Add in this order: **ESLint flat config** (`eslint-config-next`, `@typescript-eslint/no-explicit-any` as warn, `react-hooks/exhaustive-deps` as error), **Prettier** (`printWidth 110`), **Husky + lint-staged** (format and typecheck on commit), **Dependabot** (weekly, grouped).

Also fix: delete `tsconfig.tsbuildinfo` from the zip (it is gitignored but shipped, 272 KB).

**CI (`.github/workflows/ci.yml`, P0):** `npm ci` → `typecheck` → `lint` → `test` → `test:sql` (Postgres service container) → `next build` (dummy env). Block merges on red. Add `npm audit --omit=dev --audit-level=high` as a non-blocking report.

---

## 3. Launch plumbing (P0)

### 3.1 Files to add

| File                                                              | Purpose                                                                                                                                                                             |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/error.tsx`, `src/app/global-error.tsx`                   | Friendly crash screen with Retry; reports to monitoring                                                                                                                             |
| `src/app/not-found.tsx`                                           | Branded 404 (use `illustrations/no-results.svg`)                                                                                                                                    |
| `src/app/loading.tsx` + per-route `loading.tsx`                   | Skeletons instead of blank `animate-fade`                                                                                                                                           |
| `src/app/robots.ts`, `src/app/sitemap.ts`                         | SEO. Allow `/`, `/search`, `/artist/*`, `/p/*` is protected so disallow.                                                                                                            |
| `src/app/(legal)/privacy`, `/terms`, `/copyright` (DMCA/takedown) | Required for a public music app. Link in footer and sign-up. Have a lawyer review (India: IT Rules 2021 intermediary duties, Copyright Act 1957, DPDP Act 2023). I am not a lawyer. |
| `src/app/api/health/route.ts`                                     | Returns 200 + DB ping + storage ping. Used by uptime monitor.                                                                                                                       |
| `vercel.json`                                                     | `crons`: `/api/cron/keepalive` and `/api/jobs/run` (currently undocumented in code)                                                                                                 |
| `.github/workflows/{ci,keepalive,backup}.yml`                     | Referenced by RUNBOOK and ACCESS-AND-BACKUP but **not present in the zip**                                                                                                          |
| `.nvmrc`, `.editorconfig`, `.prettierrc`, `eslint.config.mjs`     | Tooling                                                                                                                                                                             |
| `public/.well-known/assetlinks.json`                              | Needed later for Android app links                                                                                                                                                  |

### 3.2 Security headers (`next.config.mjs`)

Currently only `X-Frame-Options`, `nosniff`, `COOP`. Add:

| Header                      | Value                                                                                                                                                                                            |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload`                                                                                                                                                   |
| `Referrer-Policy`           | `strict-origin-when-cross-origin`                                                                                                                                                                |
| `Permissions-Policy`        | `camera=(), microphone=(), geolocation=(), payment=()`                                                                                                                                           |
| `Content-Security-Policy`   | Start in **Report-Only** for 1 week, then enforce. Allow: self, Clerk domains, Supabase origin (`https:` + `wss:`), B2/CDN origin for `media-src` and `img-src`, `blob:` and `data:` for images. |

### 3.3 Fix these specific code issues

| File                         | Issue                                                                                                                   | Fix                                                                                                                                                             |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lib/cron-auth.ts`           | Accepts secret via `?key=` query string (lands in logs/history; RUNBOOK tells people to do this). String `===` compare. | Header-only `Authorization: Bearer`, `timingSafeEqual`. Update RUNBOOK to use `curl -H`.                                                                        |
| `middleware.ts`              | `/dev(.*)` is only login-protected, so any signed-in user can create jams from `/dev/realtime`                          | Remove route from production build (`if (process.env.NODE_ENV === 'production') notFound()`), or admin-only                                                     |
| `api/auth/mobile-session`    | Mints a Supabase JWT valid 1 h, **no refresh, no revocation**, HS256 shared secret                                      | Add refresh via Firebase token each time (client calls with fresh ID token), cap to 30 min, log mint events. Plan move to Supabase asymmetric JWT signing keys. |
| `lib/api.ts` `ensureProfile` | Calls Clerk `currentUser()` (network call) on many routes                                                               | Cache per request; call only on `/api/me` and upload                                                                                                            |
| `api/stream/[id]`            | Signed URL valid ~2 h and cached 1 h; a removed track can still play for the signed-URL life                            | Acceptable; document it in MODERATION.md. For takedowns, also rotate by deleting the object (already done).                                                     |
| `lib/env.ts`                 | Env vars read ad hoc; typos fail silently at runtime                                                                    | Validate all env with one `zod` schema at boot (`src/server/env.ts`), fail the build if missing in production                                                   |
| `any` (49 places)            | Hides bugs, especially `catch (e: any)` and Supabase rows                                                               | Generate DB types: `supabase gen types typescript` → `src/types/db.ts`; replace `any` with them. Use `unknown` in `catch`.                                      |
| `console.*` (15)             | Unstructured                                                                                                            | Replace with `logger` (pino-lite wrapper) that adds `route`, `uid`, `requestId`                                                                                 |

### 3.4 Monitoring (P0, all have free tiers)

| Need               | Tool                                                                                                                                                          |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Errors (web + API) | **Sentry** (`@sentry/nextjs`). Strip PII. Release tags from Vercel commit SHA.                                                                                |
| Uptime             | **Better Stack** or UptimeRobot on `/api/health` and `/` (1-min). Alert to WhatsApp/email.                                                                    |
| Product analytics  | **PostHog** (self-hosting optional) or Vercel Analytics. Track: play start, play complete, skip, signup, offline save, jam start. No third-party ad trackers. |
| Logs               | Vercel log drain → Axiom or Better Stack                                                                                                                      |
| DB                 | Supabase advisors weekly (slow queries, missing indexes), `pg_stat_statements`                                                                                |
| Cost               | Admin page already shows egress estimate; add a **daily email** when >70% of any limit                                                                        |

---

## 4. UI / UX

### 4.1 Sidebar controls (`Shell.tsx`)

What exists: collapsible desktop rail (68/260 px, remembered in localStorage), mobile off-canvas drawer, grouped nav (discover / your music / people), Friends badge, Admin item, UserButton, `/` shortcut to search.

| Issue                                                                              | Fix                                                                                                                                                                                             |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Two navs on mobile** (drawer _and_ bottom bar with the same 5 items)             | Keep **bottom bar only** (Home, Search, Library, Friends, Assistant). Move drawer content to a **"More" sheet** (Inbox, Downloads, Settings, Admin, Sign out, language).                        |
| Collapse state read in `useEffect` after mount → layout jump on load               | Store in a **cookie**, read server-side in `layout.tsx`, render correct width on first paint                                                                                                    |
| Drawer has no focus trap, no `Esc`, no swipe-to-close, no `inert` on background    | Use a `Dialog` primitive (Radix `@radix-ui/react-dialog`) for the sheet                                                                                                                         |
| Admin link is rendered separately from the groups (duplicated markup)              | Add Admin to the groups list with `adminOnly: true`                                                                                                                                             |
| `Inbox` is only in header on mobile, easy to miss                                  | Unread dot on avatar/More; Inbox in "More" sheet                                                                                                                                                |
| Library is one page with tabs (playlists, favourites, history, downloads, uploads) | Make sidebar **expandable Library**: Playlists (list of your top 8), Favourites, Downloads, History. Spotify-style "Your Library" panel.                                                        |
| No visible "Downloads" entry; offline users must know `#downloads`                 | Add Downloads item with offline indicator; when offline, auto-open it                                                                                                                           |
| No settings screen                                                                 | Add `/settings`: language (en/pa/hi), audio quality (Data Saver 64 / Normal 128 / High), autoplay, crossfade, equalizer defaults, offline storage manager, delete account, sign out all devices |
| Keyboard                                                                           | Add shortcuts: `Space` play/pause, `←/→` seek 5 s, `Shift+←/→` prev/next, `M` mute, `/` search, `?` shows shortcut help. Today only `/` exists.                                                 |
| Active state is colour only                                                        | Add left bar + `aria-current="page"` (exists) + larger contrast                                                                                                                                 |

### 4.2 Player

| Issue                                                                                   | Fix                                                                                                                           |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Single 397-line `PlayerBar` mixes mini bar, full-screen player, queue, volume, gestures | Split (see Section 7)                                                                                                         |
| No crossfade/gapless                                                                    | Add optional crossfade (2 audio elements already exist: `audio` and `pre`)                                                    |
| Media Session API                                                                       | Verify artwork sizes (96–512), `seekto`, `previoustrack`, `nexttrack`; set `playbackState`                                    |
| Progress bar                                                                            | `role="slider"` with `aria-valuenow`/`aria-valuetext`; 44 px touch target                                                     |
| Sleep timer exists                                                                      | Keep. Add "end of track" option                                                                                               |
| Lyrics exists                                                                           | Add synced (LRC) highlight if LRCLIB returns it                                                                               |
| Errors                                                                                  | "That track couldn't be played" toast is generic. Distinguish: offline, limit reached, removed, network timeout; offer retry. |

### 4.3 Global UX checklist

| Area                       | Do                                                                                                                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Empty/loading/error states | Every list screen has skeleton, empty (with illustration, you have 5 SVGs), error + retry                                                                                                        |
| Mobile                     | Min touch target 44 px (some are `size-11`, fine), safe-area padding (already used `--safe-b`)                                                                                                   |
| Accessibility              | Run Lighthouse + axe in CI; fix contrast on `text-dim`; focus rings visible; reduced motion (`prefers-reduced-motion` disables `animate-fade`)                                                   |
| Performance budget         | LCP < 2.5 s on 4G Android mid-range; JS per route < 170 KB gz; check with `@next/bundle-analyzer`                                                                                                |
| Images                     | Only 1 file uses `next/image`, 6 use raw `<img>`. Covers go through `/api/cover` (CDN-cached), so fine; add `loading="lazy"`, `decoding="async"`, explicit width/height to prevent layout shift. |
| Fonts                      | Inter via `next/font` (good). Add Gurmukhi/Devanagari subsets (Noto Sans Gurmukhi / Devanagari) for Punjabi and Hindi UI; currently only `latin`.                                                |
| Install (PWA)              | Custom "Install Geet" prompt after 2nd visit; iOS instructions                                                                                                                                   |
| Share                      | Web Share API for tracks/playlists; OG image per playlist/artist (`opengraph-image.tsx`)                                                                                                         |
| Onboarding                 | Already exists; add skip, and track completion                                                                                                                                                   |
| Copy                       | Add `src/messages/{en,pa,hi}.json`; no hardcoded user-facing strings                                                                                                                             |

---

## 5. Backend

### 5.1 API design

| Now                                                                                 | Target                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI calls Supabase directly from 22 files (81 `sb.from()` calls), plus 25 API routes | **Rule:** reads that RLS protects well may stay on Supabase **but only inside `features/*/api.ts`** (never in components). Writes with business rules (quotas, moderation, jams) go through route handlers. |
| Handlers hand-roll `zod` parsing and `handle()` wrapper                             | Keep `handle()`; add `parseBody(schema)`, `parseQuery(schema)` helpers; every route exports its zod schema for the Android client                                                                           |
| No API versioning                                                                   | Prefix mobile-facing routes `/api/v1/*` now (cheap). Android app will live for years.                                                                                                                       |
| No OpenAPI                                                                          | Generate OpenAPI from zod (`zod-to-openapi`) → feed Android codegen (Kotlin)                                                                                                                                |
| Errors are `{ error: string }`                                                      | Standardise `{ error: { code, message } }` with codes (`LIMIT_REACHED`, `TRACK_REMOVED`) so apps can localise                                                                                               |
| Cron endpoints in `app/api/cron` and `app/api/jobs`                                 | Group under `app/api/internal/*`, header-only auth, excluded from Clerk middleware                                                                                                                          |

### 5.2 Database

| Item           | Do                                                                                                                                                                                                                                             |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Migrations     | Move to **Supabase CLI** (`supabase db push`, `supabase/migrations/<timestamp>_name.sql`). Current numbered files are manual SQL-editor runs. README only lists up to 004 but 005–007 exist; fix.                                              |
| Types          | `supabase gen types` in CI; fail if stale                                                                                                                                                                                                      |
| Indexes        | Run `EXPLAIN` on: search (`tracks_search` GIN exists), `play_history` by user+time, `messages` by conversation (exists), recommendations queries (003). Add `pg_trgm` for typo-tolerant search (Punjabi transliteration: "tere", "tera" etc.). |
| Search         | Add transliteration table (Gurmukhi ⇄ Latin) so "ਸਿੱਧੂ" and "sidhu" match. This is the single biggest UX win for your audience.                                                                                                                |
| Retention      | `play_history`, `rate_hit`, `egress_daily`, `upload_jobs` need a nightly purge (`pg_cron`): history 12 mo, rate hits 1 d, done jobs 14 d                                                                                                       |
| Soft delete    | `tracks` removal: keep a tombstone row (`status='removed'`, reason, report id) for audit and to block re-upload by hash                                                                                                                        |
| Dedup          | Store SHA-256 of upload; reject duplicates                                                                                                                                                                                                     |
| Backups        | Supabase Pro daily + keep your `npm run backup` JSON. **Add `messages` and `play_history`** (currently not exported) if you promise users chat history. Test restore quarterly (already in ACCESS-AND-BACKUP).                                 |
| RLS tests      | `tests/*.sql` covers 3 areas. Add: friendships (block, re-request), jams (non-member read), devices, reports, profiles role escalation.                                                                                                        |
| Delete account | Required by DPDP/Play Store: cascade delete profile, history, messages (or anonymise), playlists; remove from Clerk/Firebase                                                                                                                   |

### 5.3 Scale

Current design handles hundreds of listeners. Ladder:

| Users (daily) | What breaks first                                                                     | Fix                                                                                                               |
| ------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| < 100         | nothing                                                                               | Free tiers + keepalive                                                                                            |
| 100–1k        | Supabase pause/500 MB, realtime 200 connections, Vercel Hobby terms                   | **Supabase Pro + Vercel Pro** (~$45/mo)                                                                           |
| 1k–10k        | B2 egress, Vercel function time for transcoding, rate-limit memory layer per instance | **Cloudflare in front of B2**, transcode worker, Upstash Redis for rate limits and `TtlCache`                     |
| 10k+          | Realtime messages (jam/presence), `recommend` SQL cost                                | Precompute recs nightly into a table; presence only for open chats/jams; move jams to a dedicated channel service |

Do now (cheap): `Cache-Control` + CDN for `/api/cover` (done), preload next track (done), HLS is **not** needed at 128 kbps AAC; keep progressive MP3/AAC with Range.

### 5.4 Storage

| Topic    | Do                                                                                                                                                                                                              |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Layout   | `audio/{trackId}/full.m4a`, `preview.m4a`, `cover.jpg`. Never serve from `incoming/`; lifecycle rule deletes `incoming/*` after 1 day.                                                                          |
| Formats  | Keep AAC 128 (Safari/iOS safe). Add 64 kbps "Data Saver" variant (matters for Punjab 4G); pick by user setting.                                                                                                 |
| Loudness | Normalise to -14 LUFS with ffmpeg `loudnorm` in the pipeline so songs play at equal volume                                                                                                                      |
| Offline  | `sw.js` `serveOfflineAudio` does `await res.arrayBuffer()` for **every Range request**, loading the whole song into memory each seek. Use `res.blob()` then `blob.slice(start, end+1)` (lazy), or move to OPFS. |
| Quota    | Show storage used/available (`navigator.storage.estimate()`) in Downloads                                                                                                                                       |
| Cleanup  | Orphan check weekly: objects without `track_files` row and rows without object                                                                                                                                  |

---

## 6. Frontend architecture

### 6.1 Target folder structure

```
src/
  app/                      routes only (thin pages, < 60 lines each)
    (marketing)/ (app)/ (legal)/ api/
  features/
    player/    components/ hooks/ engine/ store.ts
    library/   components/ hooks/ api.ts
    social/    friends/ chat/ inbox/ api.ts
    jam/       components/ hooks/ realtime/
    assistant/ components/ api.ts
    offline/   components/ sw/ storage.ts
    admin/     components/ api.ts
    search/    components/ api.ts
  components/ui/            Button, Card, Sheet, Dialog, Toast, Skeleton, Avatar, Tabs (one file each)
  components/layout/        Sidebar, TopBar, BottomNav, MoreSheet, OfflineBanner
  server/                   env.ts, db.ts, auth.ts, storage/, jobs/, ratelimit.ts, cache.ts (all `import 'server-only'`)
  lib/                      client-only helpers: format.ts, query.ts, i18n.ts
  types/                    db.ts (generated), api.ts
```

Rules: a component never calls `sb.from()`; a page never exceeds one screen of JSX; server modules are marked `server-only` so a leaked import fails the build.

### 6.2 State

| Now                                                                        | Target                                                                                                                                                                                                           |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Custom `query.ts` (148 lines) + 3 React contexts (`app`, `player`, `favs`) | **Keep `query.ts`** (it is tested and fits your offline needs) but wrap in `useQuery` hooks per feature. Player state moves to **Zustand** store (selectors prevent whole-tree re-render at every `timeupdate`). |
| `PlayerProvider` re-renders consumers on every position tick               | Keep `position` out of context: separate `usePlayerPosition()` subscription (only progress bar subscribes)                                                                                                       |
| `localStorage` keys scattered (`lg_*`, `geet-*`, 45 usages)                | One `storage.ts` wrapper with namespacing (`geet:v1:*`), try/catch, and a version for migrations                                                                                                                 |

### 6.3 Performance

| Item                              | Do                                                                                                                                                       |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 40 of 89 files are `'use client'` | Convert list pages (Home, Search results, Artist, Playlist) to **server components that fetch and pass props**; keep only interactive pieces client-side |
| Lazy-load                         | `next/dynamic` for: full-screen player, Lyrics, SleepTimer, TrackMenu, Remote, EQ graph (Web Audio built only on first touch already)                    |
| Prefetch                          | `<Link prefetch>` on bottom-nav; hover prefetch on artist cards                                                                                          |
| Virtualise                        | Playlists and history > 100 rows: `@tanstack/react-virtual`                                                                                              |
| Bundle                            | `@next/bundle-analyzer`; target <170 KB gz per route                                                                                                     |

---

## 7. Fewer lines per component: refactor plan

Goal: **no component file over ~120 lines, no line over 110 chars**, one responsibility per file. Prettier will reflow the long lines first (this alone makes diffs readable). Then split:

| Today (lines / size)                                                                           | Split into                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/PlayerBar.tsx` (397 / 17 KB)                                                       | `MiniPlayer`, `FullPlayer`, `PlayerArt`, `SeekBar`, `VolumeControl`, `TransportButtons`, `QueueSheet` (reuse `PlayerQueue`), `usePlayerGestures`, `useMediaSession`                                                                                                                                                         |
| `lib/player.tsx` (385 / 24 KB)                                                                 | `engine/AudioEngine.ts` (plain class: two `<audio>`, preload, URL cache), `engine/eqGraph.ts` (Web Audio, lazy), `hooks/usePlayTracking.ts` (listen time, feedback), `hooks/useAutoQueue.ts` (`extendQueue`), `hooks/useGuestPreview.ts` (40 s limit), `store.ts` (Zustand), `PlayerProvider.tsx` (wiring only, < 60 lines) |
| `components/Shell.tsx` (168)                                                                   | `layout/Sidebar`, `SidebarNav`, `NavItem`, `TopBar`, `BottomNav`, `MoreSheet`, `OfflineBanner`; hooks `useFriendBadge`, `useDocumentTitle`, `useGlobalShortcuts`, `useOnlineStatus`, `useSidebarState`                                                                                                                      |
| `lib/app.tsx` (151)                                                                            | `SessionProvider` (Clerk + profile), `ConfigProvider`, `OfflineSyncEffect`, `PageWarmEffect`, `SwRegister`; each < 40 lines                                                                                                                                                                                                 |
| `lib/realtime.ts` (258)                                                                        | `jam/JamChannel.ts`, `jam/presence.ts`, `jam/clock.ts` (server offset), `remote/RemoteChannel.ts`                                                                                                                                                                                                                           |
| `app/friends/page.tsx` (219), `app/chat/[friendId]/page.tsx` (219), `app/inbox/page.tsx` (151) | `FriendList`, `FriendRequestRow`, `AddFriendForm`, `ChatThread`, `MessageBubble`, `Composer`, `InboxList`; data hooks `useFriends`, `useChat`                                                                                                                                                                               |
| `app/page.tsx` (204), `app/search/page.tsx` (143)                                              | Server page + `HomeShelves`, `Shelf`, `PromoBanner`, `SearchBox`, `SearchResults`, `RecentSearches`                                                                                                                                                                                                                         |
| `components/ui.tsx` (177)                                                                      | One file per primitive under `components/ui/`                                                                                                                                                                                                                                                                               |
| `components/TrackMenu.tsx` (175)                                                               | `TrackMenu` (shell) + `menu-actions/` (AddToPlaylist, Share, Report, SaveOffline, GoToArtist) each as a tiny component                                                                                                                                                                                                      |
| `api/ai/chat/route.ts` (208)                                                                   | `assistant/tools/*.ts` (one tool per file with schema + run) + `assistant/runLoop.ts` + thin route                                                                                                                                                                                                                          |
| `lib/language.ts` (207)                                                                        | Data to JSON (`languages.json`), logic < 60 lines                                                                                                                                                                                                                                                                           |
| `app/admin/page.tsx` (70, dense)                                                               | `AdminTabs`, `ReportsTable`, `UsageCards`, `PromosEditor`, `UploadsQueue`                                                                                                                                                                                                                                                   |

Do **not** split for its own sake: `query.ts`, `ratelimit.ts`, `cache.ts`, `jobs.ts` are cohesive and tested; leave them (reformat only).

Order of work (each step ships on its own, tests stay green): 1) Prettier + ESLint reflow, 2) `ui/` primitives, 3) Shell split, 4) player engine split (highest risk; add engine unit tests first), 5) feature folders for social/library, 6) assistant tools.

---

## 8. Remove / clean

| File / item                                                               | Action                                                                                            | Reason                                                                                                                                    |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `tsconfig.tsbuildinfo`                                                    | Delete                                                                                            | Build cache, 272 KB, gitignored already                                                                                                   |
| `src/components/PlayerSound.tsx`                                          | Delete (or confirm)                                                                               | Not imported anywhere I could find                                                                                                        |
| `public/brand/` 5 of 6 wordmarks                                          | Move to `design/brand/` outside `public/` (keep `geet-wordmark-white.png`)                        | 0 references; ~300 KB shipped to every deploy                                                                                             |
| `Geet-Product-and-Engineering-Brief.md`                                   | Move to `docs/archive/`                                                                           | Still says **"Vaja"/vaja.in**; contradicts README (Geet/listengeet.com)                                                                   |
| `docs/ASSET-CHECKLIST.md` (12 KB), `scripts/prepare-assets.ps1`           | Move to `docs/archive/`                                                                           | One-time branding task                                                                                                                    |
| `src/app/dev/realtime/`                                                   | Remove from prod build                                                                            | Test page; ship only in dev                                                                                                               |
| `lib/recs.ts` vs `lib/recommend.ts`                                       | Rename: `recs.ts` → `features/home/recsCache.ts` (client), `recommend.ts` → `server/recommend.ts` | Confusing near-duplicate names                                                                                                            |
| `lib/media.ts` vs `lib/media-cache.ts`                                    | Rename: `server/transcode.ts`, `server/mediaCache.ts`                                             | Same                                                                                                                                      |
| README migration list                                                     | Update to 001–007 or point to Supabase CLI                                                        | Stale                                                                                                                                     |
| `.devcontainer/`                                                          | Keep only if you use Codespaces                                                                   |                                                                                                                                           |
| `scripts/bulk-import.mjs`, `backup.mjs`, `restore.mjs`, `check-setup.mjs` | Keep, move to TypeScript later (P2)                                                               | Useful ops tools                                                                                                                          |
| `eslint-disable` (33)                                                     | Fix the underlying dependency arrays, keep ≤ 5 with comments                                      | Most are `exhaustive-deps` that hide stale-closure bugs (the player uses refs to work around it; acceptable but isolate in `AudioEngine`) |

---

## 9. Testing

| Layer  | Now                                                 | Target                                                                                                                                                                                                                                                          |
| ------ | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit   | 4 files, 36 tests (query, recommend, scale, artist) | Add: `AudioEngine`, `formatters`, `ratelimit` edge cases, `identity.resolveUser` (account linking is security-sensitive), `signSupabaseJwt`                                                                                                                     |
| SQL    | RLS for recs, scale, friend messages                | Add the RLS list in 5.2                                                                                                                                                                                                                                         |
| API    | none                                                | **Vitest + route handler tests** with mocked Clerk/Supabase for: stream (guest vs user, quota), upload (non-admin 403, size 413), ai (limit), cron (no secret 403)                                                                                              |
| E2E    | none                                                | **Playwright**, 6 flows: guest preview → sign-in prompt; sign-in → play → favourite; create playlist; offline save + play with network off; friend request + chat (2 contexts); jam sync (2 contexts). Run on PR against a Supabase **branch/staging** project. |
| Load   | none                                                | `k6` script: 200 VUs hitting `/api/stream/:id`; verify 429s and p95 < 400 ms                                                                                                                                                                                    |
| Visual | none                                                | Optional Playwright screenshots of Shell and Player                                                                                                                                                                                                             |

Release rule: no deploy if CI red; keep staging (`staging.listengeet.com`, separate Supabase + Clerk dev instance).

---

## 10. Compliance and moderation (India)

| Item              | Do                                                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Rights            | Only upload what you license. Keep **licence records per track** (new `tracks.rights_note`, `source`, `licensor`). This is your main legal risk.             |
| Takedown          | Public `copyright@` address + form page; 24 h SLA already in MODERATION.md; log every action                                                                 |
| Grievance officer | IT Rules require a named Grievance Officer with contact on the site (confirm with a lawyer)                                                                  |
| Privacy           | Privacy policy listing: Clerk, Firebase, Supabase, Vercel, Sentry, PostHog, OpenAI-compatible provider. Consent for notifications. Data deletion and export. |
| Chat safety       | Block/report user, rate-limit messages, report message → admin queue (reports table only covers tracks today)                                                |
| Minors            | Do not store age; add terms 13+ (or 18+ if you decide) and a gate                                                                                            |
| AI                | Disclose assistant sends the user's listening context to a third party; keep per-user daily limit (exists)                                                   |

---

## 11. Android readiness (ties to your native app plan)

| Need         | Where                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stable API   | `/api/v1/*` + OpenAPI (Section 5.1)                                                                                                                 |
| Auth         | Bearer Firebase ID token path exists in `lib/auth.ts`; add **refresh** to `mobile-session` and a revoke endpoint                                    |
| Push         | `/api/push/register` and migration 007 exist; add `lib/push.ts` sender (FCM HTTP v1) triggered by DB webhooks (friend request, message, jam invite) |
| Offline      | Reuse `validate` endpoint; on Android use ExoPlayer cache + Room, not the service worker                                                            |
| Deep links   | `assetlinks.json`, `/p/[code]`, `/jam/[id]`                                                                                                         |
| Localisation | Share `messages/*.json` keys with the app                                                                                                           |

---

## 12. Operations

| Item              | Do                                                                                                                    |
| ----------------- | --------------------------------------------------------------------------------------------------------------------- |
| Environments      | `local` (dev keys), `staging`, `production`; separate Clerk, Supabase, B2 bucket per env                              |
| Secrets           | Rotate **all** keys before launch (ACCESS-AND-BACKUP already says so); store in a vault; Vercel env per environment   |
| Deploy            | Git push → Vercel preview → CI → promote. Keep "promote last good deploy" in RUNBOOK.                                 |
| Migrations        | Apply to staging first; destructive migrations need a rollback script                                                 |
| Backups           | Supabase PITR (Pro) + weekly `npm run backup` + B2 bucket replication to a second bucket/provider                     |
| Runbook additions | Sentry alert triage, CDN purge, key rotation, "removal request in 1 hour" flow, how to ban a user in Clerk + Supabase |
| Cost alarms       | Vercel spend limit, Supabase usage alerts, B2 caps                                                                    |
| Admin             | At least 2 admins (already required in `ADMIN_EMAILS`); audit log table for admin actions (remove track, role change) |

---

## 13. Execution plan

| Week | Work                                                                                                                          | Exit check                                     |
| ---- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| 1    | Section 2 (deps, lockfile, ESLint/Prettier, CI) · Section 3.1–3.3 (error/loading/404, headers, cron auth, env schema, health) | `npm ci` clean, CI green, audit has 0 critical |
| 2    | Legal pages, Sentry, uptime, `vercel.json` + GitHub workflows, staging env, remove files (Section 8)                          | Staging deploy; alert fires on test error      |
| 3    | Sidebar/mobile nav rework (4.1), Settings page, shortcuts, i18n scaffold                                                      | Lighthouse a11y ≥ 95                           |
| 4    | Shell + `ui/` split, then player engine split with new engine tests                                                           | Same behaviour, files < 120 lines              |
| 5    | Feature folders (social, library), DB access out of components, DB types, retention jobs                                      | `grep "sb.from(" src/components` = 0           |
| 6    | Playwright E2E, k6 load test, SW range fix, Data Saver 64 kbps, loudness norm                                                 | All 6 flows green; p95 target met              |
| 7    | AI provider switch, search transliteration, delete-account, push sender                                                       | Launch checklist below                         |

### Launch checklist (all must be ✅)

- [ ] 0 critical / high prod vulnerabilities
- [ ] `npm ci && npm run build` clean on fresh clone
- [ ] CI green, E2E green on staging
- [ ] Sentry, uptime, health, cost alerts live
- [ ] Privacy, Terms, Copyright/Takedown pages published; grievance contact visible
- [ ] Rights note recorded for every track in the catalog
- [ ] All keys rotated; two admins; backup restore tested
- [ ] CSP enforced (not report-only)
- [ ] Production Clerk keys + domain verified; Supabase on Pro; Vercel on Pro if any revenue
- [ ] AI provider is a production-grade paid endpoint
- [ ] `/dev` route absent in production

---

## 14. Questions that change the plan

1. **Revenue:** will Geet ever show ads or paid promos? (If yes, Vercel Pro and licensing paperwork are P0, not P2.)
2. **Catalog source:** are all tracks licensed/owned by you or artists who gave permission? (Decides how strict Section 10 must be.)
3. **Scale target in 6 months:** 100, 1,000 or 10,000 daily users? (Decides whether the worker, Redis and Cloudflare move now.)
4. **Uploads:** admin-only forever, or will artists upload? (Artist uploads need moderation queue, per-artist pages and abuse controls.)
5. **Chat:** keep on Supabase Realtime, or is a dedicated provider acceptable if you pass 1k users?

Reply with answers (or "use your picks") and I will turn Sections 2–3 into a ready patch: lockfile fix, ESLint/Prettier, CI, error pages, headers and cron-auth.
