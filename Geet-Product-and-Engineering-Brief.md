# Vaja – Product & Engineering Brief

## Overview

Vaja is a free, Punjabi-first music web app that combines Spotify-style playback, Instagram-style friends and chat, and an AI assistant, built to run for 12+ months on free tiers.

- **Name and domain:** Vaja, at vaja.in.
- **Audience:** Punjabi and non-Punjabi listeners in India; under 50 users in the first year.
- **Platform:** installable web app (PWA) first; Android app later by wrapping the PWA with Capacitor.
- **What sets it apart:** chat that works only between accepted friends, shared jams, playing songs on a friend's device, and an AI assistant that builds playlists.
- **Revenue:** none. Promo banners are edited by the owner; there is no ad network.
- **Owner after handoff:** one person runs and maintains everything, so simplicity is a requirement.

**The build is done when** a visitor can hear a preview as a guest, sign up, upload a track, build a playlist, add a friend, and start a synced jam with them.

## Principles and constraints

Every decision in this brief follows from five constraints.

1. **Free tiers only, no credit card.** The owner has no card, so every service must work without one.
2. **Source-agnostic.** The app plays only files that users or admins upload. The codebase contains no scraping, ripping or pulling of third-party streams.
3. **Swappable parts.** Storage, the AI provider and the domain each sit behind one small module or environment variable, so a provider change or suspension is a configuration change.
4. **Mobile first.** Most listeners are on 4G phones, so previews start fast, the next track preloads, and reconnect logic is built in.
5. **Solo owner after handoff.** Prefer boring, widely used libraries with pinned versions over clever abstractions.

## Features

Guests get a taste, signed-in users get the full app, and the social layer is the reason to stay.

| Area                  | What it does                                                                                                                                          | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Guest mode            | Hear a \~40 second preview of each song, then see a sign-in prompt with a short audio clip the owner records                                          | Previews are enforced on the server: a separate preview file is made at upload and only that is served to guests. Guests get no playlists, chat or jams, and limited search.                                                                                                                                                                                                                                                                                                                                                                   |
| Player                | Play, pause, seek, next, previous, shuffle, repeat, queue, lock-screen controls (Media Session API), EQ and sound profile (Web Audio API), thumbnails | Preload the next track; use range requests so songs start before the full file arrives.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Library and upload    | Users and admins upload audio; title, artist, album and cover art are read with music-metadata and editable                                           | Every upload is transcoded to about 128 kbps AAC or 96 kbps Opus, plus a preview clip. Uploaders accept a short terms checkbox.                                                                                                                                                                                                                                                                                                                                                                                                                |
| Playlists             | Create, edit, reorder, set cover art, share by link                                                                                                   | Signed-in only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Offline listening     | Save songs to the device and play them without an internet connection                                                                                 | Signed-in users only, never guests. Saves are the transcoded copies, kept by a service worker with persistent browser storage on the web and in app storage on Android. Recommended defaults, to be confirmed by the owner: 30 saved songs per user, a removed track is deleted from devices the next time the app connects, and saves expire after 30 days without a connection. Browsers can clear stored data under storage pressure, so the app shows what is still saved. Chat, jams and remote play need a connection. Built in phase 5. |
| Friends and chat      | Send, accept, decline and block friend requests; messages as text, shared track or jam invite                                                         | Messaging works only between accepted friends, enforced by database row-level security, not only in the UI.                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Suggestions           | Send a track to a friend                                                                                                                              | Appears in the friend's inbox.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Jams                  | Synced listening: everyone hears the same moment of a song, with a shared queue                                                                       | The jam row stores track, playing state and position with a server timestamp. Devices compute position as stored position plus elapsed time. Late joiners read the row and sync.                                                                                                                                                                                                                                                                                                                                                               |
| Remote play           | Play songs on a friend's device after they accept an invite                                                                                           | Each signed-in device registers and shows online through presence. The target device must have the app open, because phone browsers pause background tabs; the Android app fixes this later.                                                                                                                                                                                                                                                                                                                                                   |
| AI assistant          | Searches the library, builds playlists, recommends tracks                                                                                             | Uses NVIDIA's hosted API with tool calling. It only sees songs in the catalog.                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Promo banners         | A banner area for featured artists or announcements                                                                                                   | A small table (image, link, active dates) the owner edits.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Reports and takedowns | A Report button on every track, an admin page to review reports and remove a track                                                                    | Removing a track deletes its file from storage and hides it from playlists. Built in phase 1.                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

## Architecture and stack

The app talks to four hosted services plus NVIDIA's API, and audio never passes through Vercel.

&#91;embedded content: architecture · 4 hosted services + NVIDIA API\]

| Layer                 | Choice                                                                                     | Why                                                                                                                              |
| --------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| App                   | Next.js (React), Tailwind, installable PWA                                                 | Web first; wrapped for Android later                                                                                             |
| Hosting               | Vercel Hobby                                                                               | Free, no card                                                                                                                    |
| Auth                  | Clerk, connected to Supabase through third-party auth                                      | The database knows who is asking                                                                                                 |
| Database and realtime | Supabase Postgres and Realtime, Mumbai region (ap-south-1)                                 | Chat via Postgres Changes, jams via Broadcast, online status via Presence                                                        |
| Audio storage         | Supabase Storage for the prototype; Backblaze B2 after the prototype gate (no card needed) | Behind one module; direct signed uploads                                                                                         |
| Audio processing      | ffmpeg for transcoding and the \~40 second preview; music-metadata for tags                | Runs in a Vercel function after each upload; the first 500 to 1,000 songs go through a one-time script on a developer's computer |
| AI assistant          | NVIDIA hosted API (OpenAI-compatible) with tool calling                                    | Swappable provider                                                                                                               |
| Android               | Capacitor wrapper around the PWA                                                           | Phase 5                                                                                                                          |
| Offline playback      | Service worker with persistent browser storage; app storage on Android                     | Phase 5                                                                                                                          |

## Free-tier limits and what they change

Audio storage and download bandwidth are the bottleneck: Supabase's free plan holds about 300 songs and about 1,500 full plays a month at roughly 3 MB per song, so audio goes to Backblaze B2 instead. The Clerk, Vercel, Supabase and Backblaze figures below were checked against their official pages on 2026-10-31; NVIDIA's numbers and Supabase's pause rule come from forum posts and secondary sources.

| Service          | Free limit                                                                                                                                                                                                                                                                               | Design consequence                                                                                                                                                                                                                       |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Supabase Free    | 500 MB database; 1 GB file storage; 5 GB egress a month; 200 peak realtime connections; 2 million realtime messages a month; 50,000 monthly active users (confirmed on Supabase's billing page). Projects pause after 7 days of inactivity and only 2 can be active (secondary sources). | Audio cannot live here beyond the prototype. Broadcast events only, never continuous playback position. Add a keep-alive ping.                                                                                                           |
| Clerk Hobby      | Free, no card; 50,000 monthly retained users per app; no MFA, passkeys or SMS codes; Clerk branding stays                                                                                                                                                                                | Plenty of room for under 50 users.                                                                                                                                                                                                       |
| Vercel Hobby     | 100 GB fast data transfer a month; functions run up to 300 seconds with 2 GB memory and 4 CPU-hours a month; request and response bodies are capped at 4.5 MB; non-commercial personal use only (confirmed on Vercel's docs)                                                             | Never route audio through Vercel functions: the 4.5 MB body cap means uploads go straight to storage. Owner-edited promo banners are fine; an ad network or paid promotions count as commercial use and need Vercel Pro or another host. |
| NVIDIA build API | About 1,000 credits and about 40 requests a minute, per forum posts; no official way to raise them on the free tier. One forum reply says free access is for development, not production (unconfirmed).                                                                                  | Read NVIDIA's current terms before launch. The assistant needs per-user rate limits, a clear message when credits run out, and a provider that can be swapped for another free option.                                                   |
| Backblaze B2     | First 10 GB of storage free (secondary source); downloads free up to 3x stored data; the sign-up page says no credit card is required                                                                                                                                                    | Recommended for audio: about 1,000 songs at roughly 3 MB each is about 3 GB, and no card is needed.                                                                                                                                      |

**Design rules that follow:**

- Transcode every upload to about 128 kbps AAC or 96 kbps Opus (about 3 MB per song) and store a \~40 second preview clip.
- Use Supabase Storage for the prototype only, then move audio to Backblaze B2 behind the storage module. Each offline save counts as one full download against B2's free downloads.
- Add per-user daily limits on full plays and uploads, and a storage-usage counter on the admin page.
- Cache thumbnails, metadata and search results to protect database egress.
- Show clear in-app messages when a limit is hit instead of failing silently.

**Sources:** [Supabase limits](https://www.jetadmin.io/blog/supabase-pricing-2026-guide-to-plans-limits-and-real-world-costs/) · [Clerk pricing](https://clerk.com/pricing) · [Vercel limits](https://docs.vercel.com/docs/limits) · [NVIDIA free credits](https://forums.developer.nvidia.com/t/credit-rate-limit-increase-request-1-000-5-000-credits-40-200-rpm/380932) · [Backblaze B2 free tier](https://freetier.co/directory/products/backblaze-b2-cloud-storage)

## Domain and accounts

The app lives at vaja.in, a domain free for one year through Odoo that allows only CNAME and TXT records, so it works as a subdomain and not as a bare domain.

- **Address:** point `www.vaja.in` (or `app.vaja.in`) at Vercel with the CNAME Vercel provides. Confirm whether Odoo can redirect the bare `vaja.in` to `www`.
- **Clerk:** production verification uses CNAME records, which Odoo supports. Use Clerk's development keys until the domain is ready.
- **Other verification:** TXT records cover Supabase and similar checks.
- **Check early:** whether Odoo lets the owner edit DNS freely, what renewal costs after year one, and whether the domain stays valid if the Odoo subscription ends.
- **Config:** keep the domain in an environment variable, never hardcoded.
- **Accounts:** register Vercel, Supabase, Clerk, storage, NVIDIA and GitHub under the owner's email from day one. No service may sit under a developer's personal account.

## Data model

The first pass has fifteen tables in four groups; the developers refine it during phase 1.

| Group               | Tables                                                                                                | Purpose                                                                         |
| ------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| People              | `profiles`, `friendships` (requester, addressee, status)                                              | Who users are and who may message whom; row-level security reads `friendships`. |
| Music               | `tracks`, `track_files` (full and preview), `playlists`, `playlist_tracks`, `suggestions`             | The catalog, its two audio files per track, and user collections.               |
| Social and realtime | `conversations`, `messages` (type: text, track or jam), `jams`, `jam_members`, `jam_queue`, `devices` | Chat, synced listening and remote play.                                         |
| Operations          | `promos`, `reports`                                                                                   | Promo banners and the takedown queue.                                           |

## Build plan

The developers build and measure the guest preview pipeline first, because upload, storage and playback all depend on it, then deliver five phases in order.

&#91;embedded content: build plan · prototype, 1 gate, 5 phases\]

The gate after the prototype is the only hard stop: the developers report real storage and bandwidth numbers, and the owner and developers choose the storage option before phase 1 begins. Phase estimates are an open question for the developers.

## Handoff requirements

The developers build Vaja and leave, so the owner must be able to run, debug and fix it alone. Treat these as acceptance criteria.

- **README:** local setup, every environment variable and what it does, deploy steps, and how to add a new song source or storage provider.
- **Runbook:** a short "if X breaks" page covering a paused Supabase project, full storage, Clerk keys or domain verification failing, exhausted NVIDIA credits, and a failed Vercel build.
- **Accounts:** all services registered under the owner's email, with repository ownership transferred at the end.
- **Scheduled jobs:** none that depend on a developer's machine. Anything scheduled, including the Supabase keep-alive ping, runs on a hosted free tier and is documented.
- **Realtime code:** jams, remote play and presence live in one well-commented module with a small test page that simulates two devices.
- **Libraries:** widely used, with pinned versions.
- **Limits:** a storage-usage counter and clear in-app messages when a limit is hit.

## Risks and compliance

The biggest risks are a provider suspending the project over a rights complaint and the free tiers running out; the design limits both.

| Risk               | Why it matters                                                                                                                                             | Mitigation                                                                                                                                                                                 |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Rights complaints  | Guest previews, open sign-in and a shared catalog make Vaja public distribution, not a private library. A host can suspend an account after one complaint. | Report-and-remove tool from phase 1; uploader terms checkbox; storage behind one module so files can move quickly; the owner decides what goes into the catalog and is responsible for it. |
| Free-tier ceilings | Storage, bandwidth, realtime messages and AI credits are all capped.                                                                                       | Transcoding, per-user limits, event-only realtime, usage counter, clear in-app messages.                                                                                                   |
| Supabase pausing   | Free projects pause after 7 days of inactivity.                                                                                                            | Hosted keep-alive ping, documented in the runbook.                                                                                                                                         |
| Domain             | The free Odoo domain may have renewal cost or DNS limits.                                                                                                  | Test early, keep the domain in an environment variable.                                                                                                                                    |
| Phone browsers     | Background tabs are paused, so remote play needs the app open.                                                                                             | Documented limit; Android wrapper in phase 5.                                                                                                                                              |
| Single owner       | One person maintains everything.                                                                                                                           | Handoff requirements above.                                                                                                                                                                |

## Answers, open items and scope

**Decisions already made:** Supabase for database and realtime (approved); the guest preview pipeline is prototyped first; the owner owns the realtime code after handoff; Backblaze B2 holds the audio after the prototype; offline listening is part of phase 5.

**Out of scope:** a real ad network, payments, public discovery of strangers, and any sourcing of songs from third-party services.
