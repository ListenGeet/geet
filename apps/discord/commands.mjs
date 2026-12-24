import { announceStaffMessage, createSupportThread } from './events.mjs';
import { discordRequest } from './discord-rest.mjs';
import { embed, directLink, sendToChannel, text } from './messages.mjs';

const SITE = 'https://listengeet.com';
const API = () => (process.env.GEET_API_BASE_URL || 'https://api.listengeet.com').replace(/\/$/u, '');
const STATUS = process.env.GEET_STATUS_URL || 'https://status.listengeet.com';
const limits = new Map();
const supportThreads = new Map();

function option(interaction, name) {
  return interaction.data?.options?.find((item) => item.name === name)?.value;
}

function isStaff(interaction, config, adminsOnly = false) {
  const roles = new Set(interaction.member?.roles ?? []);
  const allowed = adminsOnly
    ? ['Owner', 'Administrator']
    : ['Owner', 'Administrator', 'Moderator'];
  return allowed.some((name) => roles.has(config.roles?.[name]));
}

function rateLimited(userId) {
  const now = Date.now();
  const recent = (limits.get(userId) ?? []).filter((time) => now - time < 60_000);
  if (recent.length >= 6 || (recent.length > 0 && now - recent[recent.length - 1] < 1500)) {
    limits.set(userId, recent);
    return true;
  }
  recent.push(now);
  limits.set(userId, recent);
  if (limits.size > 5000) {
    for (const [id] of limits) {
      limits.delete(id);
      if (limits.size <= 4500) break;
    }
  }
  return false;
}

function reply(title, description, url, thumbnail) {
  return {
    embeds: [embed({ title, description, url, thumbnail })],
    allowed_mentions: { parse: [] },
  };
}

async function apiJson(path) {
  const response = await fetch(`${API()}${path}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(7000),
    redirect: 'error',
  });
  if (!response.ok) throw new Error(`ListenGeet API returned ${response.status}`);
  return response.json();
}

async function commandResponse(interaction, config) {
  const command = interaction.data?.name;
  const userId = interaction.member?.user?.id ?? interaction.user?.id ?? 'unknown';
  const username = interaction.member?.user?.global_name || interaction.user?.global_name ||
    interaction.member?.user?.username || interaction.user?.username || 'member';

  if (command === 'about')
    return {
      ...reply(
        'ListenGeet',
        'Free music to share with friends. Discover Punjabi, Hindi, and English music, build playlists, and listen together.',
        SITE,
      ),
      components: directLink('Open ListenGeet', SITE),
    };

  if (command === 'status') {
    try {
      const health = await apiJson('/api/health');
      const apiState = health.ok ? 'Operational' : 'Unavailable';
      const databaseState = health.db === 'up' ? 'Connected' : 'Unavailable';
      return {
        ...reply(
          'ListenGeet service status',
          `API: ${apiState}\nDatabase: ${databaseState}`,
          STATUS,
        ),
        components: directLink('View status page', STATUS),
      };
    } catch (error) {
      console.warn('[discord] status API check failed:', error instanceof Error ? error.message : 'unknown');
      return {
        ...reply(
          'ListenGeet service status',
          'The API health check could not be reached. Check the live status page for current updates.',
          STATUS,
        ),
        components: directLink('View status page', STATUS),
      };
    }
  }

  if (command === 'latest') {
    const result = await apiJson('/api/tracks?sort=new&limit=1');
    const track = result.items?.[0];
    if (!track)
      return reply('Latest release', 'There are no published releases to show yet.', `${SITE}/new`);
    const url = `${SITE}/t/${encodeURIComponent(track.id)}`;
    const coverUrl = track.coverUrl ? new URL(track.coverUrl, API()).toString() : undefined;
    return {
      ...reply(
        `Latest release · ${text(track.title, 180)}`,
        `${text(track.artist, 300)}${track.album ? `\nAlbum: ${text(track.album, 180)}` : ''}`,
        url,
        coverUrl,
      ),
      components: directLink('Listen', url),
    };
  }

  if (command === 'artist') {
    const name = String(option(interaction, 'name') ?? '').trim();
    if (!name) return reply('Artist', 'Enter an artist name to search.');
    const artist = await apiJson(`/api/artists/${encodeURIComponent(name)}`);
    const url = `${SITE}/artist/${encodeURIComponent(artist.id)}`;
    const cover = artist.tracks?.[0]?.coverUrl;
    return {
      ...reply(
        artist.name,
        `${Number(artist.trackCount) || artist.tracks?.length || 0} published songs on ListenGeet.`,
        url,
        cover ? new URL(cover, API()).toString() : undefined,
      ),
      components: directLink('View artist', url),
    };
  }

  if (command === 'submit') {
    const url = `${SITE}/upload`;
    return {
      ...reply(
        'Submit music to ListenGeet',
        'Sign in to upload music you created or have permission to share. Songs are checked before they become playable.',
        url,
      ),
      components: directLink('Open song upload', url),
    };
  }

  if (command === 'report') {
    const url = `${SITE}/copyright`;
    return {
      ...reply(
        'Report a song or submit a rights request',
        'Use the secure ListenGeet copyright form. Do not post personal or legal documents in a public Discord channel.',
        url,
      ),
      components: directLink('Open copyright form', url),
    };
  }

  if (command === 'invite') {
    const url = process.env.DISCORD_INVITE_URL;
    if (!url || !/^https:\/\/(discord\.gg|discord\.com\/invite)\//iu.test(url))
      return reply(
        'Join the ListenGeet community',
        'The server invite has not been configured yet. Visit ListenGeet while the community invite is being prepared.',
        SITE,
      );
    return {
      ...reply('Invite someone to ListenGeet', 'Share the community invite.', url),
      components: directLink('Open server invite', url),
    };
  }

  if (command === 'help') {
    const lastThreadAt = supportThreads.get(userId) ?? 0;
    if (Date.now() - lastThreadAt < 60_000)
      return reply('Support thread recently created', 'Please continue in your existing support thread for a minute before opening another.');
    const thread = await createSupportThread(config, interaction.member, option(interaction, 'question'));
    supportThreads.set(userId, Date.now());
    if (supportThreads.size > 5000) {
      for (const [id] of supportThreads) {
        supportThreads.delete(id);
        if (supportThreads.size <= 4500) break;
      }
    }
    const url = `https://discord.com/channels/${config.guildId}/${thread.id}`;
    return {
      ...reply(
        'Support thread created',
        'A public support thread is ready. Please do not include passwords, personal details, or copyright documents.',
        url,
      ),
      components: directLink('Open support thread', url),
    };
  }

  if (command === 'announce') {
    if (!isStaff(interaction, config, true))
      return reply('Not authorized', 'Only ListenGeet owners and administrators can publish announcements.');
    const title = text(option(interaction, 'title'), 120);
    const message = text(option(interaction, 'message'), 1800);
    if (!title || !message) return reply('Announcement not sent', 'A title and message are required.');
    await announceStaffMessage(config, title, message, SITE);
    return reply('Announcement published', 'Your update was posted to #announcements.', SITE);
  }

  return reply('Command unavailable', 'That command is not supported.');
}

export async function handleInteraction(interaction, config) {
  if (interaction.type !== 2 || !interaction.data?.name) return;
  const applicationId = config.applicationId;
  const callbackPath = `/interactions/${interaction.id}/${interaction.token}/callback`;
  const originalPath = `/webhooks/${applicationId}/${interaction.token}/messages/@original`;

  await discordRequest(callbackPath, {
    method: 'POST',
    auth: false,
    body: { type: 5, data: { flags: 64 } },
  });

  const userId = interaction.member?.user?.id ?? interaction.user?.id ?? 'unknown';
  if (rateLimited(userId)) {
    await discordRequest(originalPath, {
      method: 'PATCH',
      auth: false,
      body: reply('Please slow down', 'Try again in a few seconds.'),
    });
    return;
  }

  try {
    const response = await commandResponse(interaction, config);
    await discordRequest(originalPath, { method: 'PATCH', auth: false, body: response });
  } catch (error) {
    console.error(
      `[discord] command ${interaction.data.name} failed:`,
      error instanceof Error ? error.message : 'unknown error',
    );
    await sendToChannel(config, 'botLogs', {
      embeds: [
        embed({
          title: 'Slash command failed',
          description: `Command: /${text(interaction.data.name, 80)}. Check service logs for details.`,
        }),
      ],
      allowed_mentions: { parse: [] },
    }).catch((logError) =>
      console.error('[discord] command error log failed:', logError instanceof Error ? logError.message : 'unknown'),
    );
    await discordRequest(originalPath, {
      method: 'PATCH',
      auth: false,
      body: reply(
        'Something went wrong',
        'The request could not be completed. Please try again later or use the support channel.',
      ),
    });
  }
}
