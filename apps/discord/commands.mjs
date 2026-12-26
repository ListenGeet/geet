import {
  announceStaffMessage,
  createCommunityForumThread,
  createSupportThread,
} from './events.mjs';
import { discordRequest } from './discord-rest.mjs';
import { embed, directLink, sendToChannel, text } from './messages.mjs';

const SITE = 'https://listengeet.com';
const API = () => (process.env.GEET_API_BASE_URL || 'https://api.listengeet.com').replace(/\/$/u, '');
const STATUS = process.env.GEET_STATUS_URL || 'https://status.listengeet.com';
const GITHUB = 'https://github.com/listengeet/geet-upload';
const DEVELOPERS = 'https://developers.listengeet.com';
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

async function statusPageJson() {
  const response = await fetch(`${STATUS.replace(/\/$/u, '')}/api/status`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(7000),
    redirect: 'error',
  });
  if (!response.ok) throw new Error(`Status service returned ${response.status}`);
  return response.json();
}

export function statusLabel(status) {
  if (status === 'operational') return 'Operational';
  if (status === 'degraded') return 'Degraded';
  if (status === 'down') return 'Unavailable';
  return 'Unknown';
}

async function statusDescription(health) {
  const [apiResult, statusResult] = await Promise.allSettled([
    apiJson('/api/health'),
    statusPageJson(),
  ]);
  const lines = [];
  if (apiResult.status === 'fulfilled') {
    const api = apiResult.value;
    lines.push(`API: ${api.ok === true ? 'Operational' : 'Unavailable'}`);
    lines.push(`Database: ${api.db === 'up' ? 'Operational' : api.db === 'down' ? 'Unavailable' : 'Unknown'}`);
  } else {
    lines.push('API: Unavailable (health check failed)');
    lines.push('Database: Unknown (health check failed)');
  }

  const gateway = health.gatewayReady
    ? 'Operational'
    : health.gatewayState === 'failed'
      ? 'Unavailable'
      : 'Degraded';
  lines.push(`Discord bot gateway: ${gateway}`);
  const delivery = health.deliveryQueue;
  if (!delivery?.ready) {
    lines.push('Discord delivery queue: Unavailable');
  } else {
    lines.push(
      `Discord delivery queue: ${delivery.pending > 0 ? `Degraded (${delivery.pending} pending)` : 'Operational'}`,
    );
  }

  if (statusResult.status === 'fulfilled' && Array.isArray(statusResult.value.components)) {
    const components = statusResult.value.components.slice(0, 8);
    if (components.length) {
      lines.push('', 'Live status probes:');
      for (const component of components) {
        const name = text(component.name || component.id, 80) || 'Unnamed service';
        lines.push(`${name}: ${statusLabel(component.status)}`);
      }
    } else {
      lines.push('Live status probes: No components reported');
    }
  } else {
    lines.push('Live status probes: Unavailable');
  }
  lines.push(
    '',
    'Worker: Not independently reported',
    'Storage: Not independently reported',
  );
  return lines.join('\n');
}

export function parsePlaylistId(value) {
  const input = String(value ?? '').trim();
  let candidate = input;
  if (/^https:\/\//iu.test(input)) {
    try {
      const url = new URL(input);
      if (!['listengeet.com', 'www.listengeet.com'].includes(url.hostname)) return null;
      candidate = /^\/playlist\/([^/]+)\/?$/u.exec(url.pathname)?.[1] ?? '';
    } catch {
      return null;
    }
  }
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu.test(candidate)
    ? candidate
    : null;
}

async function latestReleaseResponse() {
  const result = await apiJson('/api/tracks?sort=new&limit=1');
  const track = result.items?.[0];
  if (!track)
    return reply('Latest release', 'There are no published releases to show yet.', SITE);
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

async function commandResponse(interaction, config, health) {
  const command = interaction.data?.name;
  const userId = interaction.member?.user?.id ?? interaction.user?.id ?? 'unknown';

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
    return {
      ...reply('ListenGeet service status', await statusDescription(health), STATUS),
      components: directLink('View status page', STATUS),
    };
  }

  if (command === 'latest' || command === 'release') return latestReleaseResponse();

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

  if (command === 'rules') {
    const url = `https://discord.com/channels/${config.guildId}/${config.channels?.rules ?? config.guildId}`;
    return {
      ...reply(
        'ListenGeet community rules',
        'Please read the server rules before joining conversations. Follow Discord’s Community Guidelines and keep personal or legal information private.',
        url,
      ),
      components: directLink('Open server rules', url),
    };
  }

  if (command === 'suggest' || command === 'bug' || command === 'feedback') {
    const options = {
      suggest: { channel: 'suggestions', tag: 'Idea', label: 'Suggestion' },
      bug: { channel: 'bugReports', tag: 'Other', label: 'Bug report' },
      feedback: { channel: 'feedback', tag: 'Website', label: 'Feedback' },
    }[command];
    const title = text(option(interaction, 'title'), 100);
    const message = text(option(interaction, 'message'), 1000);
    if (!title || !message)
      return reply(`${options.label} not posted`, 'A title and message are required.');
    const thread = await createCommunityForumThread(
      config,
      options.channel,
      options.tag,
      title,
      message,
    );
    const url = `https://discord.com/channels/${config.guildId}/${thread.id}`;
    return {
      ...reply(`${options.label} posted`, 'Your post is available in the community forum.', url),
      components: directLink('Open forum post', url),
    };
  }

  if (command === 'playlist') {
    const id = parsePlaylistId(option(interaction, 'id'));
    if (!id)
      return reply('Playlist not found', 'Enter a public ListenGeet playlist ID or playlist URL.');
    const playlist = await apiJson(`/api/public/playlists/${encodeURIComponent(id)}`);
    if (playlist.visibility !== 'public')
      return reply('Playlist is not public', 'Only public playlists can be shared in the community.');
    const url = `${SITE}/playlist/${encodeURIComponent(playlist.id)}`;
    const firstCover = playlist.tracks?.[0]?.coverUrl;
    return {
      ...reply(
        text(playlist.name, 180) || 'ListenGeet playlist',
        `${playlist.tracks?.length ?? 0} public tracks${playlist.owner?.displayName ? ` · by ${text(playlist.owner.displayName, 100)}` : ''}`,
        url,
        firstCover ? new URL(firstCover, API()).toString() : undefined,
      ),
      components: directLink('Open playlist', url),
    };
  }

  if (command === 'events') {
    const events = await discordRequest(
      `/guilds/${config.guildId}/scheduled-events?with_user_count=false`,
    );
    const upcoming = (Array.isArray(events) ? events : [])
      .filter(
        (event) =>
          (event.status === 1 || event.status === 2) &&
          Date.parse(event.scheduled_start_time) >= Date.now() - 60_000,
      )
      .sort(
        (left, right) =>
          Date.parse(left.scheduled_start_time) - Date.parse(right.scheduled_start_time),
      )
      .slice(0, 5);
    const description = upcoming.length
      ? upcoming
          .map((event) => {
            const start = new Date(event.scheduled_start_time);
            const formatted = Number.isNaN(start.getTime())
              ? 'Time to be announced'
              : `${start.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' })} UTC`;
            return `**${text(event.name, 100)}**\n${formatted}`;
          })
          .join('\n\n')
      : 'There are no upcoming Discord community events scheduled.';
    return {
      ...reply('ListenGeet community events', description, `https://discord.com/channels/${config.guildId}`),
      components: directLink('Open Discord server', `https://discord.com/channels/${config.guildId}`),
    };
  }

  if (command === 'contribute') {
    return {
      ...reply(
        'Contribute to ListenGeet',
        'Browse the source code and contribution guide to find a task or propose an improvement.',
        `${GITHUB}/blob/main/CONTRIBUTING.md`,
      ),
      components: directLink('Read the contribution guide', `${GITHUB}/blob/main/CONTRIBUTING.md`),
    };
  }

  if (command === 'links') {
    const fields = [
      { name: 'ListenGeet', value: SITE },
      { name: 'Status', value: STATUS },
      { name: 'Developer docs', value: DEVELOPERS },
      { name: 'GitHub', value: GITHUB },
    ];
    const invite = process.env.DISCORD_INVITE_URL;
    if (invite && /^https:\/\/(discord\.gg|discord\.com\/invite)\//iu.test(invite))
      fields.push({ name: 'Discord invite', value: invite });
    return {
      embeds: [
        embed({
          title: 'Official ListenGeet links',
          description: 'Use these verified ListenGeet destinations.',
          fields,
        }),
      ],
      allowed_mentions: { parse: [] },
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

export async function handleInteraction(interaction, config, health = {}) {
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
    const response = await commandResponse(interaction, config, health);
    await discordRequest(originalPath, { method: 'PATCH', auth: false, body: response });
  } catch (error) {
    console.error(
      `[discord] command ${interaction.data.name} failed (${error instanceof Error ? error.name : 'unknown error'})`,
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
      console.error(`[discord] command error log failed (${logError instanceof Error ? logError.name : 'unknown error'})`),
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
