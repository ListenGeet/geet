# Gap list: docs vs code (the code wins)

Read: docs 00 to 08, 10, 11, 15, CHANGES.md, every `apps/api/.../route.ts` name, and the handlers for
home, search, tracks, play, me, time, browse, artists, search history, ai/confirm, playlists (names only),
plus `apps/web` api, locale, HomeScreen, SearchScreen, AuthShell and `packages/shared`.
Handlers for friends, chat, jams, uploads, downloads, lyrics, history and AI chat are read in the phase that uses them.

| # | Docs say | Code does | Followed |
|---|---|---|---|
| 1 | Home is "sections" | `GET /api/home` returns flat lists: `newTracks, popular, artists, promos, personalized, jumpBack, dailyMixes, artistsYouLike` | Code |
| 2 | Cover URL from `media.listengeet.com` | Absolute media URLs are used for covers; `artistsYouLike` can contain `/illustrations/cover-fallback.svg` (a web-only asset) | Already loadable directly; illustration paths draw the duotone fallback |
| 3 | `GET /api/promos` | No such route. Promos come inside `/api/home` with signed `imageUrl` and a `link` that is `/path` or `https://` | Code |
| 4 | `POST /api/ai/playlist {name, trackIds}` | Route is `POST /api/ai/confirm {action: create or add, name, playlistId, trackIds}` | Code (Phase 5) |
| 5 | `GET/PATCH/DELETE /api/playlists/{id}`, `PUT /{id}/order` | Only `/api/playlists` (GET, POST, PATCH `{id,name}`, DELETE `{id}`) and `/api/playlists/{id}/tracks` (POST, DELETE `{trackId}`). No single-playlist GET or order route in the file list. Web page calls these shapes | Code; re-verified in Phase 3 (may need a backend change for playlist detail and reorder) |
| 6 | Search uses transliteration from `packages/shared` | `romanizeIndic` is only used by the API (uploads). Search is `GET /api/search?q=&type=&language=` and the server matches | Query sent as typed; transliteration file not copied (not needed client-side) |
| 7 | `guest.strip` pa/hi: ਝਲਕ / झलक | `locale.tsx` uses ਪ੍ਰੀਵਿਊ / प्रीव्यू | Code |
| 8 | Language and genre browse | Tiles call `GET /api/tracks?language=&genre=`. `/api/search` takes `language` only, no genre | Code |
| 9 | Recent searches via API | Guests keep them locally (`geet-searches`); signed-in use `/api/search/history`; saved on submit or on playing a result | Code |
| 10 | Onboarding is a web flow (username, languages, artists) | Native onboarding route now covers these preferences | Phase 4 |
| 11 | `/api/ai/chat` is SSE | Read in Phase 5 | n/a yet |
| 12 | Clerk Expo | `@clerk/clerk-expo` 2.20.4 is now marked deprecated in favour of `@clerk/expo` (Core 3) | Kept as you decided; flagged |

## Added in Phase 2 (player)

| # | Docs say | Code does | Followed |
|---|---|---|---|
| 13 | Favourite via `PUT /favourites/{id}` style | `GET/POST/DELETE /api/favorites`, body `{trackId}`; tracks carry no `favourite` flag | Code; heart state is seeded from `GET /api/favorites` after sign-in |
| 14 | History logging can be batched | `POST /api/history` takes one entry `{trackId, listenedMs, outcome}` | Code; offline entries are queued (max 100) and sent one by one |
| 15 | Preview is guest-only | `/api/tracks/{id}/play` can return `preview: true` or `egressLimited: true` for a signed-in user | Both treated as preview; signed-in users get a toast instead of the gate at 40 s |
| 16 | Lyrics preferences | `MeDto.showLyrics`, `keepScreenAwake`, `autoplaySimilar` exist | Honoured: Lyrics button, wake lock on the full player, autoplay at end of queue |
| 17 | Web preload uses a second audio element | Native: the next song is appended to the track-player queue at 20 s remaining (gapless), then the logical queue advances on the track change | Same behaviour, native mechanism |

## Added in Phase 3 (library, offline, upload)

| # | Docs say | Code does | Followed |
|---|---|---|---|
| 18 | `PUT /api/playlists/{id}/order`, `GET/PATCH/DELETE /api/playlists/{id}` | Rename `PATCH /api/playlists {id,name}`; reorder `PATCH /api/playlists {id,trackIds}` (full ordered list, max 500); delete `DELETE /api/playlists {id}`; add and remove song on `/api/playlists/{id}/tracks` with `{trackId}`. `GET /api/playlists` returns every playlist with its tracks inline, and Daily Mixes are `kind: "mix"` with `mix_index` | Code. The playlist page reads the list and finds the playlist by id, like the web page |
| 19 | Playlist share links open for anyone | **Resolved by the new API:** `playlists.visibility` (private, unlisted, public), `PATCH /api/playlists {id, visibility}` and `GET /api/public/playlists/{id}` (unlisted and public only, works for guests) | Code. Owners get a Sharing sheet; non-owners and guests read the public endpoint |
| 20 | Storage meter uses `navigator.storage.estimate()` | Not available natively | Meter = bytes of saved songs against free disk space (250 MB reference if unknown) |
| 21 | Web saves audio in the Cache API | Native: `expo-file-system` for audio and cover, `expo-sqlite` for the index and cached lyrics | Same contract: signed-in only, ring, saved state, lyrics cached, offline-only Library |
| 22 | Upload page reads tags (`music-metadata`) and sends `sourceSha256` for duplicate detection | Both optional in the API | Not ported: title comes from the file name (same cleaning rule), no hash. Single file per upload |

## Added when the repo changed (monorepo move, CDN, albums, playlist sharing)

| # | What changed | What the app does |
|---|---|---|
| 23 | The app now lives in `apps/mobile` (npm workspace, package name `@geet/mobile`, Prettier config at the repo root) | Code is formatted with the repo's Prettier config; `sync:shared` defaults to `../../packages/shared/src` |
| 24 | Brand art and illustrations moved to `apps/cdn-assets` (`https://cdn.listengeet.com`, override with `EXPO_PUBLIC_CDN_BASE_URL`); the committed app loads them through `src/shared/cdn.ts` | Logo, sign-in wordmark and the error, no-results and no-downloads illustrations load from the CDN. **The offline illustration stays bundled**, because it is shown exactly when the CDN cannot be reached |
| 25 | The API's cover fallback is now `https://cdn.listengeet.com/illustrations/cover-fallback.svg` | Treated as "no cover": the duotone fallback is drawn instead of loading an SVG |
| 26 | `GET /api/albums/{slug}`, slug = `album--artist` (NFKC, trimmed, lower case) and a web `/album/{slug}` page | Album screen, "Go to album" in the track menu, `/album/{slug}` deep link and share URL |

The previously open onboarding, profile, device, block, browse and static-page gaps are addressed in
the native app. Profile photos are updated through the Clerk user API rather than `/api/me`.

## Added in Phases 4 and 5 (social, jams, Ask Geet)

| # | Docs say | Code does | Followed |
|---|---|---|---|
| 27 | Chat Realtime delivers message objects | `postgres_changes` sends raw **snake_case** table rows (`sender_id`, `created_at`). The web chat casts them to camelCase, so a live message from the other person has no `senderId` there | Mobile maps rows (`src/realtime/rows.ts`) and refetches page 1 for track and jam cards |
| 28 | Messages shown oldest first | `GET /api/conversations/{id}/messages` returns **newest first**, cursor = oldest `created_at` of the page | Screen keeps oldest-first state and renders an inverted list; older pages prepend |
| 29 | Jam end of song: the first member to reach the end advances (docs/07) | Web advances from the **host only** | Host advances immediately. In "everyone controls" rooms a member waits 1.5 to 2.5 s and advances only if the room version has not moved (the API's `expectedVersion` makes a second attempt fail). **Not tested with real devices** |
| 30 | Version conflict is a 409 | `POST /api/jams/{id}/state` answers a stale `expectedVersion` with **429 `rate_limited`** | `isVersionConflict()` treats 429 + `rate_limited` as a conflict: toast, reload the snapshot |
| 31 | Assistant writes through `PUT /api/ai/playlist` (docs/15) | `POST /api/ai/confirm` with `{action: create or add, name or playlistId, trackIds}` | Code |
| 32 | Assistant streams tokens | SSE (`cards`, `text` chunks of about 48 characters, `done {remaining}`), but the server finishes the model call first and writes the stream afterwards | Incremental parser over `expo/fetch` (streams natively), UTF-8 safe across chunks. No artificial typing delay |
| 33 | "Listening now" shows friends' songs | Web **never calls** `POST /api/presence`, and the API stores the device as `kind='web'` | Mobile sends presence on song change, every 60 s while playing, and `null` when playback stops (server throttles to 20 s and applies the person's privacy setting) |
| 34 | "Seen" updates live | `conversation_reads` is not in the Realtime publication | Thread refetches page 1 every 20 s while open (also returns `otherReadAt`) |
| 35 | Public profile can offer chat and ids | `GET /api/users/{username}` returns only username, displayName, avatarUrl | Add friend by username (`POST /api/friends/requests`). Result `ignored` is shown as "Request sent" so blocks and privacy settings do not leak |
| 36 | Jam invite notification links to the jam | `referenceId` is the jam **code** | Opens `/jam/join/{code}` (a Join button, never auto-join) |
| 37 | Requests have their own endpoint | `GET /api/friends` returns `{friends, requests (incoming), outgoing}` | One query feeds the list, the requests tab and the badge |
| 38 | Close Realtime channels when the app backgrounds | A jam needs live state while the screen is off and music keeps playing | Chat and list channels close in the background. The jam channel stays open **only while audio is playing**; otherwise it closes and re-opens with a snapshot reload on return |
| 39 | Remove queue item: host or the person who added it | `removeJamQueueItem()` has **no authorization check** | UI offers remove to controllers and the adder. Backend fix listed in `docs/BACKEND_CHANGES.md` |
| 40 | Report a song needs sign-in | `POST /api/reports` is public | Guests may report a song; the sheet does not gate it |
| 41 | `/t/{id}` opens a track | The link map routed to `/track/{id}`, which had no screen | **Done in Phase 6:** `app/track/[id].tsx` (cover, title, play, menu; guests get the preview) |
| 42 | Friends page badge | Unread badge = unread messages + incoming requests, polled every 60 s in the foreground | TanStack Query wired to AppState and NetInfo (`src/lib/queryWiring.ts`) |

Remaining gaps: Android remote push delivery still depends on backend FCM support (row 45);
verified Android App Links still need the production certificate fingerprint (row 44); account
deletion remains web-only (row 50).

## Added in Phase 6 (release)

| # | Docs say | Code does | Followed |
|---|---|---|---|
| 43 | Sign the release build (brief, section 4) | EAS Build manages release signing and versionCode remotely | Upload the existing release keystore through `eas credentials` so installed users can install updates |
| 44 | `assetlinks.json` on listengeet.com | `apps/web/public/.well-known/assetlinks.json` exists but is `[]` | Template in `docs/release/assetlinks.json`; fill with the release certificate fingerprint (backend change 7) |
| 45 | Android push token (brief, section 6) | `push_tokens.kind` already allows `'fcm'`, but `/api/push/subscribe` demands web-push keys and `sendPush()` only does web push | Client written and switched off by default; the server change is item 5 |
| 46 | Push URLs | The API sends web paths (`/chat/ID`, `/j/CODE`, `/friends?tab=requests`, `/notifications`); `/chat` and `/notifications` were not in the link map | Added to `routeForWebPath` with tests; `/notifications` opens Friends with the bell sheet |
| 47 | App Links for `/album/` (native-intent comment) | The intent filter listed five paths and not `/album/` | Added |
| 48 | Mobile release workflow | `mobile-update.yml` publishes OTA updates for app/shared changes on `main`; `mobile-apk.yml` is manual for native changes | Both use EAS; CI does not run Gradle or the Android SDK |
| 49 | Release APK permissions | Template adds `SYSTEM_ALERT_WINDOW` (dev overlay) and `expo-notifications` adds `RECEIVE_BOOT_COMPLETED` | Release builds (`GEET_RELEASE=true`) remove both; debug builds are unchanged |
| 50 | Account deletion | The Android app has no in-app deletion control | The Android guide directs people to contact Geet; web account deletion remains available |

## Added profile and discovery parity

| # | Gap | Android implementation |
|---|---|---|
| 51 | Onboarding username, music languages and favourite artists | Native onboarding route, with username rules, language chips and top-artist selection |
| 52 | Full profile and settings | Native profile screen for display name, username, editable avatar, app/music language, privacy, listening preferences and notifications |
| 53 | Devices and blocked users | `/api/devices`, `/api/devices/sign-out-others` and `/api/blocks` are wired into Profile |
| 54 | Top artists, download validation, suggestions and browse | `/api/artists/top`, `/api/downloads/check`, `/api/suggestions` and language/genre browse calls are available in the mobile API layer |
| 55 | Static pages | About, Privacy, Terms and Copyright have native routes that open the corresponding pages in the in-app browser |
| 56 | Notifications list | Dedicated native list uses `/api/notifications`, marks unread items read and is the target of notification deep links |
| 57 | Home data parity | Native Home renders all `/api/home` sections, including promos and personalized sections, plus top artists |
| 58 | Returned media URLs | Covers, player grants and downloads continue to use the absolute URLs returned by the API; offline downloads reject non-2xx responses |

Remaining Phase 4 limitation: account deletion is not available in the Android app; it remains available on the web or by contacting Geet.
