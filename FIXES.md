# Geet: what changed (issues.md, items 1-15)

Run **supabase/migrations/002_features.sql** once in the Supabase SQL editor (safe to re-run), then `npm install && npm run check && npm run dev`.

| # | Issue | What was done | Where |
|---|-------|---------------|-------|
| 1 | Artist tap started playing | Artist cards on Home now open an artist page listing all their songs (Play all / Shuffle there) | `src/app/artist/[name]`, `src/app/page.tsx` |
| 2 | Songs after the browser exits | Playback survives screen lock and app switching (Media Session, audio-graph wake-ups, last queue and position restored). A website cannot play after the browser is fully closed; install to the home screen and use Save for offline. | `src/lib/player.tsx`, README section 8 |
| 3 | Assistant could not make playlists or do tasks | Fixed the model (an unavailable default was being used), the tool loop and the reply. New tools: create playlist, add to playlist, list playlists, favourite, read favourites and history, play | `src/app/api/ai/chat/route.ts`, `.env.local` (`AI_MODEL`, now `nvidia/nemotron-3.5-bolt-e4b`) |
| 4 | Favourite songs | Heart on every row and in the song window; Library > Favourites | `FavButton`, `src/lib/favs.tsx`, `FavouritesPanel` |
| 5 | Song window with banner and controls | Tapping any song opens a full window with cover banner and controls | `PlayerBar.tsx`, `TrackList.tsx` |
| 6 | Lyrics | Preview in the song window; full-screen lyrics that follow the song (LRC), plain lyrics otherwise; from the file, typed by an admin, or LRCLIB | `Lyrics.tsx`, `src/lib/lyrics.ts`, `api/lyrics` |
| 7 | Search shows uploads | Search is empty until you type; the empty state shows your saved search history (database table `search_history`) | `src/app/search/page.tsx` |
| 8 | History | Every play is logged; Library > History grouped by day; Home has Recently played | `HistoryPanel`, `src/lib/library.ts` |
| 9 | Onboarding | First sign-in asks for language and favourite artists (skippable); saved on the profile and shown on Home | `src/app/onboarding`, `api/onboarding` |
| 10 | Search icon over text | Input has left padding for the icon | `search/page.tsx` |
| 11 | Sideways scroll in song window (mobile) | Control row no longer wider than the screen; page cannot scroll sideways | `PlayerBar.tsx`, `globals.css` |
| 12 | Friends layout (mobile) | Instagram-style rows: Clerk profile picture, name beside it, tap to chat. Jam, Play on another device and Remove are separate items in a menu | `src/app/friends/page.tsx` |
| 13 | Same UI offline | Service worker caches visited pages, covers, lyrics and static files; favourites and history are kept on the device. (A mismatch between the audio cache names, which would have broken offline playback, is fixed.) | `public/sw.js`, `src/lib/offline.ts` |
| 14 | Mobile menu and uploads | Three-line menu removed. Bottom bar: Home, Search, Library, Friends, Assistant. Playlists, Favourites, History, Downloads (and Uploads for admins) are tabs in Library. Inbox is an icon in the top bar. Uploading is admin-only, enforced on the server and in the database | `Shell.tsx`, `library/page.tsx`, `api/upload/*`, migration 002 |
| 15 | Rename to Geet | Name changed everywhere users see it; domain stays listengeet.com | whole project |

Other problems found and fixed: merge-conflict markers in `.devcontainer/devcontainer.json`; the app URL in `.env.local` pointed to production; missing GitHub workflows (`keepalive`, `backup`); uploaders could edit track rows straight from the browser (now admin-only); signing out now clears cached pages and personal lists on the device.
