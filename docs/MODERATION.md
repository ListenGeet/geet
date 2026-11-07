# Moderation and takedown policy

- Uploaders must accept the terms checkbox confirming they own or have permission to share what they upload.
- Anyone signed in can press **Report** on a track. Reports appear on `/admin`.
- At least **two authorized reviewers** (admins). Review reports within 48 hours; rights complaints from a rights holder within 24 hours.
- **Remove** (admin page) deletes the track's audio files from storage and hides it from playlists.
- Repeat infringers: maintainers decide case by case and may remove their account in Clerk (no automatic strike system exists yet).
- Keep complainant contact details only as long as needed; do not put them in the repository.

## Takedown latency (signed URLs)

Playback uses signed storage URLs that stay valid for about 2 hours, and `/api/stream/[id]` caches the signed URL for 1 hour. After **Remove** deletes the audio objects, a listener who already holds a signed URL can keep streaming until it expires or the object is gone from the CDN. This is accepted: deleting the object is what ends playback for new requests (this instance stops serving it immediately; other warm instances within 30 s). If a rights holder asks for confirmation, tell them removal is complete within 2 hours.

## Public pages

The public takedown and grievance procedure is `/copyright`; the grievance contact name and address come from `GRIEVANCE_OFFICER_NAME` / `GRIEVANCE_OFFICER_ADDRESS`. Mailboxes `copyright@`, `grievance@`, `privacy@` and `support@listengeet.com` must exist and be read by at least two people. Acknowledge grievances within 24 hours; the SLAs on the page must match what you actually do.
