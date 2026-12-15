# W10 PR notes — public SEO and playlists

- Added album pages derived from ready catalogue tracks and public playlist sharing with Private (default), Unlisted, and Public visibility.
- Public pages omit hidden and removed tracks; Unlisted pages are noindex and excluded from sitemap entries.
- Updated `0018_artist_credits_and_images.sql` to include playlist visibility. Apply through the normal reviewed database migration process.
- Domain/canonical choice remains a manual operations check in `ops/MANUAL_STEPS.md`.
- Typecheck, lint, format check, and application tests pass. PostgreSQL SQL tests could not authenticate to the local server; Docker is unavailable.
- Lighthouse/Core Web Vitals remain unverified. See `ops/PROGRESS.md`.
