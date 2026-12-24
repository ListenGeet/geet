import { discordRequest } from './discord-rest.mjs';
import { embed, sendToChannel } from './messages.mjs';
import { handleInteraction } from './commands.mjs';

const INTENTS = (1 << 0) | (1 << 1) | (1 << 2) | (1 << 9);
const bursts = new Map();

function logError(label, error) {
  const message = error instanceof Error ? error.message : 'unknown error';
  console.error(`[discord] ${label}: ${message}`);
}

async function staffLog(config, title, description) {
  try {
    await sendToChannel(config, 'moderationLog', {
      embeds: [embed({ title, description })],
      allowed_mentions: { parse: [] },
    });
  } catch (error) {
    logError('moderation log delivery failed', error);
  }
}

async function botLog(config, title, description) {
  try {
    await sendToChannel(config, 'botLogs', {
      embeds: [embed({ title, description })],
      allowed_mentions: { parse: [] },
    });
  } catch (error) {
    logError('bot log delivery failed', error);
  }
}

async function memberJoined(config, member) {
  const roleId = config.roles?.Listener;
  const memberId = member.user?.id;
  if (roleId && memberId) {
    try {
      await discordRequest(
        `/guilds/${config.guildId}/members/${memberId}/roles/${roleId}`,
        { method: 'PUT' },
      );
    } catch (error) {
      logError('listener role assignment failed', error);
      await botLog(config, 'Onboarding role assignment failed', `Member ID: ${memberId}`);
    }
  }
  try {
    await sendToChannel(config, 'welcome', {
      embeds: [
        embed({
          title: 'Welcome to ListenGeet',
          description:
            'Start with #rules, explore music, and use `/help` to open a support thread. Use `/submit` for music you have permission to share and `/report` for rights requests.',
          url: 'https://listengeet.com',
        }),
      ],
      allowed_mentions: { parse: [] },
    });
  } catch (error) {
    logError('welcome message failed', error);
  }
}

function isStaff(member, config) {
  const roleIds = new Set(member?.roles ?? []);
  return ['Owner', 'Administrator', 'Moderator'].some((name) => roleIds.has(config.roles?.[name]));
}

async function moderateMessage(config, message) {
  if (message.guild_id !== config.guildId || message.author?.bot || !message.author?.id) return;
  const mentionCount =
    (message.mentions?.length ?? 0) +
    (message.mention_roles?.length ?? 0) +
    (message.mention_everyone ? 5 : 0);
  const key = `${message.guild_id}:${message.channel_id}:${message.author.id}`;
  const recent = (bursts.get(key) ?? []).filter((time) => Date.now() - time < 10_000);
  recent.push(Date.now());
  bursts.set(key, recent);
  const burst = recent.length > 8;
  const mentionAbuse = message.mention_everyone === true || mentionCount > 5;
  if (!burst && !mentionAbuse) return;
  if (isStaff(message.member, config)) return;
  if (bursts.size > 5000) {
    for (const key of bursts.keys()) {
      bursts.delete(key);
      if (bursts.size <= 4500) break;
    }
  }

  const deleted = await discordRequest(
    `/channels/${message.channel_id}/messages/${message.id}`,
    { method: 'DELETE' },
  ).then(() => true).catch((error) => {
    logError('spam message removal failed', error);
    return false;
  });
  if (!deleted) return;
  const cooldownKey = `notice:${key}`;
  const priorNotice = bursts.get(cooldownKey)?.[0] ?? 0;
  if (Date.now() - priorNotice < 30_000) return;
  bursts.set(cooldownKey, [Date.now()]);
  await discordRequest(`/channels/${message.channel_id}/messages`, {
    method: 'POST',
    body: {
      content: 'Please slow down. Rapid messages and mass mentions are removed to keep the community comfortable.',
      allowed_mentions: { parse: [] },
    },
  }).catch((error) => logError('spam warning failed', error));
  await staffLog(
    config,
    'Automated spam prevention',
    `Removed ${burst ? 'a rapid message burst' : 'a mass mention'} from user ${message.author.id} in channel ${message.channel_id}.`,
  );
}

export async function handleGatewayEvent(config, type, data) {
  if (type === 'INTERACTION_CREATE') {
    await handleInteraction(data, config).catch((error) =>
      logError('interaction handler failed', error),
    );
    return;
  }
  if (data.guild_id && data.guild_id !== config.guildId) return;
  if (type === 'GUILD_MEMBER_ADD') {
    await memberJoined(config, data);
  } else if (type === 'MESSAGE_CREATE') {
    await moderateMessage(config, data);
  } else if (type === 'MESSAGE_DELETE') {
    await staffLog(
      config,
      'Message deleted',
      `Message ${data.id} was deleted from channel ${data.channel_id}.`,
    );
  } else if (type === 'MESSAGE_UPDATE') {
    if (data.edited_timestamp)
      await staffLog(
        config,
        'Message edited',
        `Message ${data.id} was edited in channel ${data.channel_id}.`,
      );
  } else if (type === 'GUILD_BAN_ADD') {
    await staffLog(config, 'Member banned', `User ID: ${data.user?.id ?? 'unknown'}`);
  } else if (type === 'GUILD_BAN_REMOVE') {
    await staffLog(config, 'Member unbanned', `User ID: ${data.user?.id ?? 'unknown'}`);
  }
}

export async function startGateway(config, health = { gatewayReady: false }) {
  if (typeof WebSocket !== 'function')
    throw new Error('This Node.js runtime does not provide the WebSocket client; use Node 22.12 or newer.');

  let socket;
  let sequence = null;
  let sessionId = null;
  let resumeUrl = null;
  let heartbeatTimer;
  let reconnectTimer;
  let heartbeatAcknowledged = true;
  let stopped = false;

  const scheduleReconnect = (delay = 3000) => {
    if (stopped || reconnectTimer) return;
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect().catch(async (error) => {
        logError('gateway reconnect failed', error);
        await botLog(config, 'Gateway reconnect failed', 'The bot is retrying its Discord connection.');
        scheduleReconnect(10_000);
      });
    }, delay);
  };

  const connect = async () => {
    const gateway = resumeUrl || (await discordRequest('/gateway/bot')).url;
    socket = new WebSocket(`${gateway}?v=10&encoding=json`);
    socket.addEventListener('message', (event) => {
      let packet;
      try {
        packet = JSON.parse(String(event.data));
      } catch (error) {
        logError('invalid gateway packet', error);
        socket.close();
        return;
      }
      if (Number.isInteger(packet.s)) sequence = packet.s;
      if (packet.op === 10) {
        const interval = packet.d.heartbeat_interval;
        heartbeatAcknowledged = true;
        clearInterval(heartbeatTimer);
        heartbeatTimer = setInterval(() => {
          if (!heartbeatAcknowledged) {
            socket.close();
            return;
          }
          heartbeatAcknowledged = false;
          if (socket.readyState === WebSocket.OPEN)
            socket.send(JSON.stringify({ op: 1, d: sequence }));
        }, interval);
        const identify = sessionId
          ? { op: 6, d: { token: process.env.DISCORD_BOT_TOKEN, session_id: sessionId, seq: sequence } }
          : {
              op: 2,
              d: {
                token: process.env.DISCORD_BOT_TOKEN,
                intents: INTENTS,
                properties: { os: process.platform, browser: 'listen-geet', device: 'listen-geet' },
              },
            };
        socket.send(JSON.stringify(identify));
      } else if (packet.op === 11) {
        heartbeatAcknowledged = true;
      } else if (packet.op === 7) {
        socket.close();
      } else if (packet.op === 9) {
        if (!packet.d) {
          sessionId = null;
          sequence = null;
        }
        socket.close();
      } else if (packet.op === 0) {
        if (packet.t === 'READY') {
          sessionId = packet.d.session_id;
          resumeUrl = packet.d.resume_gateway_url;
          health.gatewayReady = true;
          console.info('[discord] gateway ready');
        }
        void handleGatewayEvent(config, packet.t, packet.d).catch(async (error) => {
          logError(`gateway event ${packet.t} failed`, error);
          await botLog(config, 'Gateway event failed', `Event type: ${packet.t}`);
        });
      }
    });
    socket.addEventListener('close', () => {
      health.gatewayReady = false;
      clearInterval(heartbeatTimer);
      scheduleReconnect();
    });
    socket.addEventListener('error', () => logError('gateway socket error', 'connection failed'));
  };

  await connect();
  return () => {
    stopped = true;
    clearInterval(heartbeatTimer);
    clearTimeout(reconnectTimer);
    socket?.close();
  };
}
