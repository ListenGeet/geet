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

Open question: add the onboarding screens (username, music languages, favourite artists) to Phase 4 with Profile?
