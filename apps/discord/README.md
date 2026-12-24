# ListenGeet Discord automation

This is a standalone Node.js service for the ListenGeet Discord community. It uses Discord's REST and Gateway APIs directly, so it adds no runtime packages to the application workspaces. It requires Node.js 22.12 or newer.

## One-time Discord setup

1. Create a Discord application and bot in the [Discord Developer Portal](https://discord.com/developers/applications). Copy the bot token into `apps/discord/.env` (start from `.env.example`) and set `DISCORD_GUILD_ID` to the target server ID.
2. Enable **Community** in the target server's settings. Discord requires it for announcement and forum channels; setup checks this before changing server resources.
3. Enable the **Server Members Intent** for the application. If the bot role is below the newly created staff roles, move the bot's managed role above them before running setup. The bot does not request the privileged Message Content intent.
4. Invite the bot to the server with the `bot` and `applications.commands` scopes. Grant **Manage Channels**, **Manage Roles**, and **Manage Webhooks** for idempotent setup, plus **View Channels**, **Send Messages**, **Read Message History**, **Embed Links**, **Manage Messages**, **Create Public Threads**, **Send Messages in Threads**, and **Manage Threads**. Do not grant Administrator. The setup command reports Discord's validation details for permission or channel-creation failures.
5. From the repository root, run:

   ```sh
   npm run discord:setup
   ```

The command is safe to rerun. It creates or reconciles the named roles, categories, channels, permission overwrites, webhook resources, channel ordering, and guild slash commands. It assigns `Owner` to the server owner and `Bots` to this bot. Assign the remaining staff roles to people explicitly; setup never guesses who is staff. It does not delete resources it does not manage. Staff roles never receive Discord's Administrator permission; bot-created roles have no moderation permissions.

The setup writes private local state to `apps/discord/.env` and `apps/discord/.discord-config.json`. Both are ignored by Git. The config contains channel IDs; bot and Discord webhook tokens stay in environment variables. The two signing secrets are generated locally and are never printed. Copy `DISCORD_EVENT_SECRET` and `DISCORD_GITHUB_WEBHOOK_SECRET` from the local env file to the bot host and GitHub webhook settings.

## Run the bot

Deploy `apps/discord` on a persistent Node.js 22.12+ host that permits outbound WebSocket connections and exposes an HTTPS reverse proxy to the service port. The repository does not select or assume a hosting provider.

Set `DISCORD_BOT_TOKEN`, `DISCORD_EVENT_SECRET`, `DISCORD_GITHUB_WEBHOOK_SECRET`, the generated `DISCORD_WEBHOOK_*` values, and the generated `.discord-config.json` on that host. Set `PORT` to the host's service port, then run:

```sh
npm run discord:start
```

The process serves `/healthz`, `/events`, and `/github`; Gateway events power welcome messages, slash commands, moderation logging, and spam limits. Keep the process supervised and alert on an unhealthy `/healthz`.

## Connect ListenGeet publishing

Set these server-only environment variables on the API deployment:

```text
DISCORD_EVENTS_URL=https://<your-bot-host>/events
DISCORD_EVENT_SECRET=<same value as the bot host>
```

The API sends a timestamped HMAC-SHA256 event only after the worker's existing `complete_upload_job` operation succeeds and the track is confirmed `ready`. Failed, queued, and processing uploads are never announced. Album and artist announcements are emitted only when the existing database records show their first released track. An active admin promo linked to an existing `/song/...` or `/t/...` ListenGeet page is announced as a featured song. A playlist is announced only when its visibility changes to public and it contains a ready song. Private and unlisted playlists are not announced.

Announcements use ListenGeet's existing API/database models and the real public pages. Release artwork, title, artist, album, and publication time are included when available. No upload secrets, private playlist contents, or rights-request details are sent to Discord.

## GitHub notifications

After the bot host is public, create a repository webhook in GitHub settings:

- **Payload URL:** `https://<your-bot-host>/github`
- **Content type:** `application/json`
- **Secret:** `DISCORD_GITHUB_WEBHOOK_SECRET`
- **Events:** Pushes, Pull requests, Issues, and Releases

The receiver verifies GitHub's `X-Hub-Signature-256`, accepts only these event types, deduplicates delivery IDs in process, and disables mention parsing. Pushes go to `#contributors`; pull requests go to `#development`; issues labeled `bug` go to `#bug-reports` and other issues go to `#feature-requests`; published releases go to `#contributors`.

Set repository-level Actions secrets `DISCORD_EVENTS_URL` (the `/events` URL) and `DISCORD_EVENT_SECRET`. The existing status-probe workflow posts only when its incident issue opens or closes, preventing repeated downtime/recovery notices. The production-promotion workflow reports its combined production result. Missing notification secrets do not fail those workflows.

## Commands and moderation

The bot registers `/about`, `/status`, `/latest`, `/artist`, `/submit`, `/report`, `/help`, `/invite`, and `/announce`. `/help` opens a public forum thread; it cautions members not to post personal or rights-request information. `/announce` is limited to server owners and administrators and disables mention parsing. Set `DISCORD_INVITE_URL` on the bot host after creating the server's permanent invite.

New members receive the `Listener` role and a welcome message. Burst and mass-mention protection uses gateway metadata without reading message content; spam removals and moderation events are logged to private staff channels. The bot needs Manage Messages and Manage Roles for those actions. It is not granted Kick, Ban, or Administrator permissions.

For a maintenance notice, use `/announce` or, from a trusted machine with the service env loaded:

```sh
npm run discord:notify -- --type maintenance --title "Scheduled maintenance" --message "Maintenance details and timing."
```

Errors are written to the service console and `#bot-logs`; moderation events go to `#moderation-log`. Keep webhook secrets and the bot token out of client-side variables, logs, source control, and issue reports.

## Validation

Run the focused service checks with:

```sh
npm run test:discord
npm test --workspace=@geet/api -- src/lib/discord.test.ts
```
