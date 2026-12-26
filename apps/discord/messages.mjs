import { discordRequest } from './discord-rest.mjs';
import { forumTagId } from './setup-policy.mjs';

export const BRAND_COLOR = 0xf4c542;
const SITE = 'https://listengeet.com';

export function text(value, max = 2000) {
  return String(value ?? '')
    .replace(/@/gu, '@\u200b')
    .replace(/\u0000/gu, '')
    .trim()
    .slice(0, max);
}

function validHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function webhookPath(channelKey, config) {
  const envKey = `DISCORD_WEBHOOK_${channelKey.replace(/[A-Z]/gu, (letter) => `_${letter}`).toUpperCase()}`;
  const configuredUrl = process.env[envKey];
  const expectedId = config.webhooks?.[channelKey]?.id;
  if (!configuredUrl || !expectedId) return undefined;
  try {
    const url = new URL(configuredUrl);
    const match = /^\/api\/webhooks\/(\d+)\/([A-Za-z0-9._-]+)$/u.exec(url.pathname);
    if (
      url.protocol !== 'https:' ||
      url.hostname !== 'discord.com' ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      !match ||
      match[1] !== expectedId
    )
      throw new Error('invalid webhook URL');
    return `/webhooks/${match[1]}/${match[2]}?wait=true`;
  } catch {
    throw new Error(`${envKey} must be the Discord webhook URL created during setup`);
  }
}

export function embed({
  title,
  description,
  url,
  thumbnail,
  fields = [],
  timestamp = new Date().toISOString(),
}) {
  const result = {
    color: BRAND_COLOR,
    title: text(title, 256),
    description: text(description, 4000),
    footer: { text: 'ListenGeet' },
    timestamp: Number.isNaN(Date.parse(timestamp)) ? new Date().toISOString() : timestamp,
  };
  const safeUrl = validHttpsUrl(url);
  const safeThumbnail = validHttpsUrl(thumbnail);
  if (safeUrl) result.url = safeUrl;
  if (safeThumbnail) result.thumbnail = { url: safeThumbnail };
  if (fields.length)
    result.fields = fields.slice(0, 25).map((field) => ({
      name: text(field.name, 256) || '\u200b',
      value: text(field.value, 1024) || '\u200b',
      inline: field.inline === true,
    }));
  return result;
}

function listenButton(url) {
  const safeUrl = validHttpsUrl(url);
  return safeUrl
    ? [{ type: 1, components: [{ type: 2, style: 5, label: 'Listen', url: safeUrl }] }]
    : [];
}

export function eventMessage(event) {
  if (event.type === 'song.published' || event.type === 'song.featured') {
    const isFeatured = event.type === 'song.featured';
    const description = [
      isFeatured ? 'Featured on ListenGeet' : 'Now available on ListenGeet',
      event.album ? `Album: ${text(event.album, 180)}` : '',
      event.kicker ? text(event.kicker, 100) : '',
    ]
      .filter(Boolean)
      .join('\n');
    return {
      channel: 'newReleases',
      payload: {
        embeds: [
          embed({
            title: `${isFeatured ? 'Featured song' : 'New release'} · ${text(event.title, 180)}`,
            description: `${text(event.artist, 300)}\n${description}`,
            url: event.url,
            thumbnail: event.coverUrl,
            timestamp: event.releaseDate,
          }),
        ],
        components: listenButton(event.url),
      },
    };
  }
  if (event.type === 'album.published') {
    return {
      channel: 'newAlbums',
      payload: {
        embeds: [
          embed({
            title: `New album · ${text(event.title, 180)}`,
            description: `By ${text(event.artist, 300)}`,
            url: event.url,
            thumbnail: event.coverUrl,
            timestamp: event.releaseDate,
          }),
        ],
        components: listenButton(event.url),
      },
    };
  }
  if (event.type === 'artist.published') {
    return {
      channel: 'newArtists',
      payload: {
        embeds: [
          embed({
            title: `New artist · ${text(event.name, 180)}`,
            description: 'Discover the latest music from this artist on ListenGeet.',
            url: event.url,
            thumbnail: event.coverUrl,
            timestamp: event.releaseDate,
          }),
        ],
        components: listenButton(event.url),
      },
    };
  }
  if (event.type === 'playlist.published') {
    return {
      channel: 'newPlaylists',
      payload: {
        embeds: [
          embed({
            title: `New playlist · ${text(event.name, 180)}`,
            description: 'A new public playlist is available on ListenGeet.',
            url: event.url,
            timestamp: event.releaseDate,
          }),
        ],
        components: listenButton(event.url),
      },
    };
  }
  if (event.type === 'announcement' || event.type === 'maintenance') {
    const maintenance = event.type === 'maintenance';
    return {
      channel: 'announcements',
      payload: {
        embeds: [
          embed({
            title: text(event.title || (maintenance ? 'Maintenance update' : 'ListenGeet update'), 180),
            description: text(event.message, 3000),
            url: event.url,
          }),
        ],
      },
    };
  }
  if (event.type === 'deployment.completed') {
    return {
      channel: 'platformStatus',
      payload: {
        embeds: [
          embed({
            title:
              event.status === 'success'
                ? 'Production deployment complete'
                : 'Production deployment failed',
            description: text(event.summary || 'Production promotion workflow finished.', 1000),
            url: event.url,
          }),
        ],
      },
    };
  }
  if (event.type === 'status.changed') {
    return {
      channel: 'platformStatus',
      payload: {
        embeds: [
          embed({
            title: `${text(event.component, 100)} · ${text(event.status, 40)}`,
            description: text(event.reason || 'Status changed.', 1000),
            url: `${SITE}/status`,
            timestamp: event.timestamp,
          }),
        ],
      },
    };
  }
  return null;
}

export async function sendToChannel(config, channelKey, payload) {
  const channelId = config.channels?.[channelKey];
  if (!channelId) throw new Error(`Discord channel ${channelKey} is not configured`);
  const body = {
    ...payload,
    allowed_mentions: { parse: [] },
  };
  if (config.forumChannels?.includes(channelKey)) {
    const title = payload.embeds?.[0]?.title || 'ListenGeet update';
    const defaultTags = {
      suggestions: 'Idea',
      feedback: 'Website',
      bugReports: 'Other',
      featureRequests: 'Other',
    };
    const tagId = defaultTags[channelKey]
      ? forumTagId(config, channelKey, defaultTags[channelKey])
      : undefined;
    const thread = await discordRequest(`/channels/${channelId}/threads`, {
      method: 'POST',
      body: {
        name: text(title, 100),
        auto_archive_duration: 1440,
        ...(tagId ? { applied_tags: [tagId] } : {}),
        message: body,
      },
    });
    return thread;
  }
  const webhook = webhookPath(channelKey, config);
  if (webhook) {
    await discordRequest(webhook, {
      method: 'POST',
      auth: false,
      body: { ...body, username: 'ListenGeet' },
    });
    return;
  }
  await discordRequest(`/channels/${channelId}/messages`, { method: 'POST', body });
}

export async function publishEvent(config, event) {
  const message = eventMessage(event);
  if (!message) throw new Error(`Unsupported Discord event type: ${event.type}`);
  await sendToChannel(config, message.channel, message.payload);
}

export function directLink(label, url) {
  const safeUrl = validHttpsUrl(url);
  return safeUrl ? [{ type: 1, components: [{ type: 2, style: 5, label, url: safeUrl }] }] : [];
}
