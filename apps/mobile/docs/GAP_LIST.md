# Gap list: docs vs code (the code wins)

Read: docs 00 to 08, 10, 11, 15, CHANGES.md, every `apps/api/.../route.ts` name, and the handlers for
home, search, tracks, play, me, time, browse, artists, search history, ai/confirm, playlists (names only),
plus `apps/web` api, locale, HomeScreen, SearchScreen, AuthShell and `packages/shared`.
Handlers for friends, chat, jams, uploads, downloads, lyrics, history and AI chat are read in the phase that uses them.

| # | Docs say | Code does | Followed |
|---|---|---|---|
| 1 | Home is "sections" | `GET /api/home` returns flat lists: `newTracks, popular, artists, promos, personalized, jumpBack, dailyMixes, artistsYouLike` | Code |
| 2 | Cover URL `/api/cover/{id}` | Relative path; `artistsYouLike` can contain `/illustrations/cover-fallback.svg` (a web-only asset) | Prefix API base; illustration paths draw the duotone fallback |
| 3 | `GET /api/promos` | No such route. Promos come inside `/api/home` with signed `imageUrl` and a `link` that is `/path` or `https://` | Code |
| 4 | `POST /api/ai/playlist {name, trackIds}` | Route is `POST /api/ai/confirm {action: create or add, name, playlistId, trackIds}` | Code (Phase 5) |
| 5 | `GET/PATCH/DELETE /api/playlists/{id}`, `PUT /{id}/order` | Only `/api/playlists` (GET, POST, PATCH `{id,name}`, DELETE `{id}`) and `/api/playlists/{id}/tracks` (POST, DELETE `{trackId}`). No single-playlist GET or order route in the file list. Web page calls these shapes | Code; re-verified in Phase 3 (may need a backend change for playlist detail and reorder) |
| 6 | Search uses transliteration from `packages/shared` | `romanizeIndic` is only used by the API (uploads). Search is `GET /api/search?q=&type=&language=` and the server matches | Query sent as typed; transliteration file not copied (not needed client-side) |
| 7 | `guest.strip` pa/hi: ਝਲਕ / झलक | `locale.tsx` uses ਪ੍ਰੀਵਿਊ / प्रीव्यू | Code |
| 8 | Language and genre browse | Tiles call `GET /api/tracks?language=&genre=`. `/api/search` takes `language` only, no genre | Code |
| 9 | Recent searches via API | Guests keep them locally (`geet-searches`); signed-in use `/api/search/history`; saved on submit or on playing a result | Code |
| 10 | Onboarding is a web flow (username, languages, artists) | Not in the mobile scope table | **Open question below** |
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
| 23 | The app now lives in `apps/mobile` (npm workspace, package name `mobile`, Prettier config at the repo root) | Code is formatted with the repo's Prettier config; `sync:shared` defaults to `../../packages/shared/src` |
| 24 | Brand art and illustrations moved to `apps/cdn-assets` (`https://cdn.listengeet.com`, override with `EXPO_PUBLIC_CDN_BASE_URL`); the committed app loads them through `src/shared/cdn.ts` | Logo, sign-in wordmark and the error, no-results and no-downloads illustrations load from the CDN. **The offline illustration stays bundled**, because it is shown exactly when the CDN cannot be reached |
| 25 | The API's cover fallback is now `https://cdn.listengeet.com/illustrations/cover-fallback.svg` | Treated as "no cover": the duotone fallback is drawn instead of loading an SVG |
| 26 | `GET /api/albums/{slug}`, slug = `album--artist` (NFKC, trimmed, lower case) and a web `/album/{slug}` page | Album screen, "Go to album" in the track menu, `/album/{slug}` deep link and share URL |

Open question: add the onboarding screens (username, music languages, favourite artists) to Phase 4 with Profile?
