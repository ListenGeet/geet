# Geet Asset Checklist

This is a from-zero inventory: assume no usable brand, media, SEO, or deployment assets have been supplied. It covers both files to create/source and external resources that must be provisioned. Items marked **Required** are needed for the corresponding feature or production setup; **Recommended** improves quality, resilience, or discovery.

## Generated Image Assets

The supplied source images are preserved in `current-assets/`. Run `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/prepare-assets.ps1` to regenerate the derived image exports.

- `public/brand/geet-wordmark-black.png` — tightly cropped transparent black wordmark.
- `public/brand/geet-wordmark-white.png` — tightly cropped transparent white wordmark for dark surfaces.
- `public/brand/geet-wordmark-black-on-white.png` — cropped black wordmark on white.
- `public/favicon.svg` and `public/favicon.ico` — scalable favicon plus 16, 32, and 48 px ICO frames.
- `public/icons/icon-192.png` and `public/icons/icon-512.png` — standard PWA icons from the supplied square logo.
- `public/icons/icon-maskable-512.png` — separate safe-area icon with clean waveform geometry.
- `public/icons/apple-touch-icon.png` — 180 px Apple home-screen icon.
- `public/og/geet-default.jpg` — 1200 x 630 social preview, cropped from the supplied OG artwork.

## Brand And App Identity

- [x] **Required: raster logo/wordmark** — cropped black and white transparent PNG variants and a black-on-white version are in `public/brand/`. A proper vector wordmark master is still needed; the supplied wordmark source is raster.
- [x] **Required: app icon mark** — scalable waveform mark in `public/favicon.svg`, with the supplied square logo preserved in `current-assets/logo.png`.
- [x] **Required: browser favicon** — `public/favicon.ico` has 16, 32, and 48 px frames; `public/favicon.svg` is also available.
- [x] **Required: PWA icons** — PNG exports at 192 x 192 and 512 x 512 pixels.
- [x] **Required: maskable PWA icon** — separate 512 x 512 PNG designed for Android's mask-safe area.
- [x] **Recommended: Apple touch icon** — PNG at 180 x 180 pixels.
- [x] **Recommended: monochrome/PWA shortcut icon set** — 96 x 96 PNG icons for Search, Library, and Offline shortcuts are in `public/icons/` and referenced by the manifest.
- [ ] **Recommended: brand color and typography specification** — approved color values, font names, weights, and fallback fonts. Check font licensing and self-host web font files if build/runtime must not depend on Google Fonts availability.

Suggested public paths: `public/favicon.ico`, `public/favicon.svg`, `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/icon-maskable-512.png`, and `public/icons/apple-touch-icon.png`.

## Search And Social Sharing

- [x] **Required for useful link previews: Open Graph image** — `public/og/geet-default.jpg`, 1200 x 630, generated from the supplied OG artwork. The original source remains in `current-assets/og-image.png`.
- [x] **Required for social cards: global Open Graph and Twitter image metadata** — configured in `src/app/layout.tsx` to use the generated image. Per-page metadata and an explicit canonical URL policy still need review.
- [ ] **Required: robots rules** — `public/robots.txt` or a Next.js metadata route. Allow public pages, disallow private/admin/account/API surfaces as appropriate, and link to the production sitemap.
- [ ] **Required: sitemap** — `src/app/sitemap.ts` or a generated XML sitemap listing only canonical, public, indexable URLs. Add public artist and shared-playlist URLs only when they are genuinely public and stable.
- [ ] **Required: canonical URL policy** — use the production domain consistently; prevent duplicate URLs from query parameters, alternate hostnames, and trailing-slash variants.
- [ ] **Recommended: page-specific SEO copy** — unique title and description for home, search, artist, and public playlist pages. Do not put private or user-specific pages into search results.
- [ ] **Recommended: structured data** — truthful JSON-LD such as `WebSite` and `SoftwareApplication`; add music/artist data only where the public page contains matching visible information.
- [ ] **Recommended: search verification files/tokens** — Google Search Console and Bing Webmaster Tools verification, using DNS TXT records where possible or the provider's requested verification method.
- [ ] **Recommended: analytics/privacy assets** — analytics property and consent/privacy copy if analytics or advertising are enabled; verify applicable privacy and consent requirements before launch.

Suggested public paths: `public/og/geet-default.jpg` (or `.png`) and `public/robots.txt`; generate the sitemap through the framework rather than hand-maintaining a static list when public content is dynamic.

## PWA And Offline Experience

- [x] **Required: web app manifest** — standard and separate maskable icon references are configured in `public/manifest.webmanifest`.
- [ ] **Required: offline fallback screen** — branded, readable offline page with a way back to cached app content where possible.
- [ ] **Required: service worker** — cache policy for the app shell and static assets, with versioning and update behavior that avoids serving stale application code indefinitely.
- [ ] **Recommended: install screenshots** — 2-4 authentic app screenshots in manifest-compatible dimensions and supported form factors; capture the actual product UI.
- [x] **Recommended: offline/empty/error artwork** — illustrations in `public/illustrations/` are wired to cover fallbacks, search no-results/errors, no-downloads, and the offline fallback page, and are cached by the service worker.

## Product Media And Content

- [ ] **Required: rights-cleared audio catalog** — source audio files the app is authorized to stream and transform. Track each recording's title, artist, album, duration, language when known, uploader/rights provenance, and permitted territories/uses.
- [ ] **Required when available: track cover artwork** — embedded or separately supplied square art. Use only artwork licensed for display; keep a consistent fallback for tracks without a cover.
- [ ] **Recommended: artist imagery** — approved artist photos or press images for any artist landing pages that use them, with source, credit, license, and alt text recorded.
- [ ] **Recommended: sample/demo catalog** — a small set of rights-cleared tracks with complete tags, artwork, and lyrics for staging and acceptance testing.
- [ ] **Required for lyrics feature: lyrics content source** — authorized embedded, manually entered, or licensed lyrics. Store source/provenance and synchronized timing where available; do not assume lyrics may be redistributed just because they can be found online.
- [ ] **Required if promotional banners are used: promo artwork and destination URLs** — image, title, optional destination, rights, expiration, and mobile crop. Use HTTPS images and validate links.
- [ ] **Required to replace the current sign-in cue: short audio prompt** — recorded and approved audio in a browser-supported format, normalized to a comfortable level and tested for autoplay restrictions.

## Runtime Services And Configuration

These are not static design assets, but the app cannot provide its normal features without them:

- [ ] **Required: production domain and DNS** — verified domain, TLS certificate, correct hosting records, and a single canonical origin.
- [ ] **Required: hosting account/project** — production deployment target, build settings, environment variables, and deploy permissions.
- [ ] **Required: Clerk project** — production publishable/secret keys, allowed redirect/origin URLs, sign-in/sign-up configuration, and verified production domain.
- [ ] **Required: Supabase project** — project URL, anon key, server-only service-role key, required SQL migrations, authentication integration, row-level security, and backups.
- [ ] **Required: private audio storage** — Supabase `audio` bucket or configured Backblaze B2 bucket, credentials, CORS/upload rules, and lifecycle/backup policy. Never expose storage secret keys in browser code.
- [ ] **Required for uploads: media processing runtime** — compatible Node runtime and FFmpeg binary/package available to the upload processing routes, with deployment tracing and execution limits tested.
- [ ] **Required for admin workflows: maintainer allowlist** — at least two verified maintainer email addresses configured for admin promotion.
- [ ] **Required for scheduled maintenance: cron secret and scheduler** — `CRON_SECRET`, configured deployment cron or GitHub Actions schedule, and least-privilege repository secrets.
- [ ] **Required for AI features: AI provider account** — compatible API base URL, key, supported model and optional fallback, budget/usage alerts, and current terms review.
- [ ] **Optional: lyrics lookup configuration** — enable only if the selected lyrics provider and its terms are acceptable; otherwise rely on authorized stored lyrics.
- [ ] **Required: environment variable set** — production values for `NEXT_PUBLIC_APP_URL`, Clerk, Supabase, storage, AI, and cron. Store secrets in the host's secret manager; keep real `.env.local` files out of Git.
- [ ] **Recommended: operational contacts and account recovery** — service-owner email, two maintainers, billing owner, recovery methods, backup access, and incident/takedown contacts.

## SEO And Legal Content

- [ ] **Required: accurate public product copy** — concise descriptions of what Geet offers, who can use it, and any limits that affect visitors.
- [ ] **Required before public launch: privacy policy** — data collected, cookies/local storage, analytics, account data, recommendations, retention, processors, deletion/contact process, and jurisdiction-specific disclosures.
- [ ] **Required before public launch: terms of service** — account rules, uploads, user conduct, licenses granted, service limitations, and enforcement.
- [ ] **Required for user-submitted music: copyright/takedown policy** — reporting route, required claimant information, response process, repeat-infringer rules, and contact details.
- [ ] **Required for accessibility and trust: contact/support details** — monitored email or support route, maintainer ownership, and clear reporting contacts.
- [ ] **Recommended: public FAQ/help content** — original answers for account setup, playback, offline use, uploads, privacy, and rights. Avoid thin or duplicated SEO pages.

## Validation Before Launch

- [ ] Every referenced icon, image, font, and audio file exists at its configured URL and returns the expected MIME type.
- [ ] Check the app icon, maskable icon, favicon, Apple icon, and manifest with browser/PWA validation tools.
- [ ] Preview the Open Graph image on mobile and desktop share cards; verify absolute image URLs use HTTPS and production metadata uses the production origin.
- [ ] Check `robots.txt`, sitemap URLs, canonical tags, metadata descriptions, and structured data on the deployed site.
- [ ] Confirm private, signed-in, admin, chat, and API routes are not accidentally indexed or listed in the sitemap.
- [ ] Test account creation/sign-in, database access and migrations, track playback, upload/transcode, cover delivery, lyrics, offline save, recommendations, AI, and scheduled jobs in staging.
- [ ] Confirm all music, cover art, photos, fonts, lyrics, and audio cues have recorded rights/provenance and can be used for the intended purpose.
- [ ] Test backups and recovery, not just backup creation; keep production credentials out of build logs, client bundles, screenshots, and Git history.

## Minimum Launch Set

For a basic branded, shareable, installable launch, prepare the logo, favicon, 192/512 PWA icons plus a maskable icon, Apple touch icon, 1200 x 630 social image, manifest, robots rules, public sitemap, page metadata, legal/support content, and the required production domain/service configuration. A public music catalog additionally needs rights-cleared recordings and artwork; the app's account, playback, and upload features require the configured auth, database, storage, and FFmpeg services.