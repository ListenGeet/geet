import { createHmac } from 'node:crypto';
import { discordRequest } from './discord-rest.mjs';
import { embed, sendToChannel } from './messages.mjs';
import { handleInteraction } from './commands.mjs';
import { moderationConfigFromEnv, escalationTimeoutSeconds } from './moderation.mjs';

const INTENTS =
  (1 << 0) | // GUILDS
  (1 << 1) | // GUILD_MEMBERS
  (1 << 2) | // GUILD_MODERATION
  (1 << 21); // AUTO_MODERATION_EXECUTION
const FATAL_CLOSE_CODES = new Set([4004, 4010, 4011, 4012, 4013, 4014]);
let escalationFailureLogged = false;

export function gatewayReconnectDelay(attempt, random = Math.random) {
  const exponent = Math.max(0, Math.min(6, attempt));
  const base = Math.min(1000 * 2 ** exponent, 60_000);
  return Math.floor(base * (0.75 + random() * 0.5));
}

function logError(label, error) {
  const kind = error instanceof Error ? error.name : 'unknown error';
  console.error(`[discord] ${label} (${kind})`);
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
      await discordRequest(`/guilds/${config.guildId}/members/${memberId}/roles/${roleId}`, {
        method: 'PUT',
      });
    } catch (error) {
      logError('listener role assignment failed', error);
      await botLog(
        config,
        'Onboarding role assignment failed',
        'The bot could not assign the default Listener role. Check its Manage Roles permission and role position.',
      );
    }
  }
  const rules = config.channels?.rules;
  const help = config.channels?.help;
  const releases = config.channels?.newReleases;
  await sendToChannel(config, 'welcome', {
    embeds: [
      embed({
        title: 'Welcome to ListenGeet',
        description:
          'Discover music, meet other listeners, and help shape the community. Start with the rules, explore new releases, or use `/help` to open a support thread.',
        url: 'https://listengeet.com',
        fields: [
          ...(rules ? [{ name: 'Start here', value: `<#${rules}>` }] : []),
          ...(releases ? [{ name: 'New music', value: `<#${releases}>` }] : []),
          ...(help ? [{ name: 'Need help?', value: `Use \`/help\` or visit <#${help}>.` }] : []),
        ],
      }),
    ],
    allowed_mentions: { parse: [] },
  }).catch((error) => logError('welcome message failed', error));
}

async function handleAutoModeration(config, data, sequence, health, deliveryQueue, settings) {
  if (
    data.guild_id !== config.guildId ||
    !data.user_id ||
    data.action?.type !== 1 ||
    !Object.values(config.autoModRules ?? {}).includes(data.rule_id)
  )
    return;

  const secret = process.env.DISCORD_EVENT_SECRET;
  if (!secret || !deliveryQueue) {
    health.moderationState = 'degraded';
    return;
  }
  const memberKey = createHmac('sha256', secret)
    .update(`discord-member:${config.guildId}:${data.user_id}`)
    .digest('hex');
  const eventReference = data.message_id
    ? `message:${data.rule_id}:${data.message_id}`
    : `sequence:${data.rule_id}:${sequence ?? `${data.channel_id}:${Math.floor(Date.now() / 1000)}`}`;
  const executionId = createHmac('sha256', secret)
    .update(`discord-automod:${config.guildId}:${eventReference}`)
    .digest('hex');

  let violation;
  try {
    violation = await deliveryQueue.recordViolation(
      memberKey,
      executionId,
      settings.violationWindowMs,
    );
  } catch (error) {
    health.moderationState = 'degraded';
    logError('moderation state persistence failed', error);
    return;
  }
  if (violation.duplicate) return;

  const timeoutSeconds = escalationTimeoutSeconds(
    violation.count,
    settings.escalationTimeoutsSeconds,
  );
  if (!timeoutSeconds) return;

  try {
    await discordRequest(`/guilds/${config.guildId}/members/${data.user_id}`, {
      method: 'PATCH',
      body: {
        communication_disabled_until: new Date(Date.now() + timeoutSeconds * 1000).toISOString(),
      },
    });
    await staffLog(
      config,
      'Repeated AutoMod violations',
      `Native AutoMod recorded ${violation.count} blocked messages in the configured window. A ${Math.ceil(timeoutSeconds / 60)}-minute timeout was applied.`,
    );
  } catch (error) {
    health.moderationState = 'degraded';
    logError('AutoMod escalation failed', error);
    if (!escalationFailureLogged) {
      escalationFailureLogged = true;
      await botLog(
        config,
        'AutoMod escalation unavailable',
        'A configured timeout could not be applied. Verify the bot has Moderate Members permission and a role above regular members.',
      );
    }
  }
}

export async function handleGatewayEvent(
  config,
  type,
  data,
  health = {},
  sequence = null,
  deliveryQueue,
  settings = moderationConfigFromEnv(),
) {
  if (type === 'INTERACTION_CREATE') {
    await handleInteraction(data, config, health);
    return;
  }
  if (data.guild_id && data.guild_id !== config.guildId) return;
  if (type === 'GUILD_MEMBER_ADD') {
    await memberJoined(config, data);
  } else if (type === 'AUTO_MODERATION_ACTION_EXECUTION') {
    await handleAutoModeration(config, data, sequence, health, deliveryQueue, settings);
  } else if (type === 'GUILD_BAN_ADD') {
    await staffLog(config, 'Member banned', 'A member was banned by server moderation.');
  } else if (type === 'GUILD_BAN_REMOVE') {
    await staffLog(config, 'Member unbanned', 'A member ban was removed by server moderation.');
  }
}

export async function startGateway(
  config,
  health = { gatewayReady: false },
  deliveryQueue,
) {
  if (typeof WebSocket !== 'function')
    throw new Error('This Node.js runtime does not provide the WebSocket client; use Node 22.12 or newer.');

  const settings = moderationConfigFromEnv();
  let socket;
  let sequence = null;
  let sessionId = null;
  let resumeUrl = null;
  let heartbeatTimer;
  let reconnectTimer;
  let heartbeatAcknowledged = true;
  let reconnectAttempt = 0;
  let connecting = false;
  let stopped = false;

  const scheduleReconnect = (delay) => {
    if (stopped || reconnectTimer) return;
    health.gatewayReady = false;
    health.gatewayState = 'reconnecting';
    const wait = delay ?? gatewayReconnectDelay(reconnectAttempt++);
    reconnectTimer = setTimeout(() => {
      reconnectTimer = undefined;
      void connect();
    }, wait);
    reconnectTimer.unref?.();
  };

  const connect = async () => {
    if (stopped || connecting) return;
    connecting = true;
    health.gatewayReady = false;
    health.gatewayState = sessionId ? 'reconnecting' : 'connecting';
    try {
      const gateway = resumeUrl || (await discordRequest('/gateway/bot')).url;
      if (typeof gateway !== 'string' || !gateway.startsWith('wss://'))
        throw new Error('Discord did not return a secure Gateway URL.');
      const connection = new WebSocket(`${gateway}?v=10&encoding=json`);
      socket = connection;
      connection.addEventListener('message', (event) => {
        if (stopped || socket !== connection) return;
        let packet;
        try {
          packet = JSON.parse(String(event.data));
        } catch (error) {
          logError('invalid gateway packet', error);
          connection.close();
          return;
        }
        if (Number.isInteger(packet.s)) sequence = packet.s;
        if (packet.op === 10) {
          const interval = packet.d.heartbeat_interval;
          heartbeatAcknowledged = true;
          clearInterval(heartbeatTimer);
          heartbeatTimer = setInterval(() => {
            if (!heartbeatAcknowledged) {
              connection.close();
              return;
            }
            heartbeatAcknowledged = false;
            if (connection.readyState === WebSocket.OPEN)
              connection.send(JSON.stringify({ op: 1, d: sequence }));
          }, interval);
          heartbeatTimer.unref?.();
          const identify = sessionId
            ? {
                op: 6,
                d: {
                  token: process.env.DISCORD_BOT_TOKEN,
                  session_id: sessionId,
                  seq: sequence,
                },
              }
            : {
                op: 2,
                d: {
                  token: process.env.DISCORD_BOT_TOKEN,
                  intents: INTENTS,
                  properties: {
                    os: process.platform,
                    browser: 'listen-geet',
                    device: 'listen-geet',
                  },
                },
              };
          connection.send(JSON.stringify(identify));
        } else if (packet.op === 11) {
          heartbeatAcknowledged = true;
        } else if (packet.op === 7 || packet.op === 9) {
          if (packet.op === 9 && !packet.d) {
            sessionId = null;
            sequence = null;
            resumeUrl = null;
          }
          connection.close();
        } else if (packet.op === 0) {
          if (packet.t === 'READY') {
            sessionId = packet.d.session_id;
            resumeUrl = packet.d.resume_gateway_url;
          }
          if (packet.t === 'READY' || packet.t === 'RESUMED') {
            health.gatewayReady = true;
            health.gatewayState = 'connected';
            health.gatewayError = null;
            reconnectAttempt = 0;
            console.info('[discord] gateway ready');
          }
          void handleGatewayEvent(
            config,
            packet.t,
            packet.d,
            health,
            packet.s,
            deliveryQueue,
            settings,
          ).catch((error) => {
            logError(`gateway event ${packet.t} failed`, error);
            void botLog(config, 'Gateway event failed', `Event type: ${packet.t}`);
          });
        }
      });
      connection.addEventListener('close', (event) => {
        if (socket !== connection) return;
        health.gatewayReady = false;
        clearInterval(heartbeatTimer);
        if (stopped) return;
        if (FATAL_CLOSE_CODES.has(event.code)) {
          health.gatewayState = 'failed';
          health.gatewayError = `close_${event.code}`;
          console.error(`[discord] gateway rejected the bot configuration (close ${event.code}); reconnect disabled`);
          return;
        }
        if (event.code === 4007 || event.code === 4009) {
          sessionId = null;
          sequence = null;
          resumeUrl = null;
        }
        scheduleReconnect();
      });
      connection.addEventListener('error', (error) => {
        if (socket === connection) logError('gateway socket error', error);
      });
    } catch (error) {
      health.gatewayReady = false;
      health.gatewayState = 'reconnecting';
      health.gatewayError = error instanceof Error ? error.name : 'unknown';
      logError('gateway connection failed', error);
      scheduleReconnect();
    } finally {
      connecting = false;
    }
  };

  await connect();
  return () => {
    stopped = true;
    health.gatewayReady = false;
    health.gatewayState = 'stopped';
    clearInterval(heartbeatTimer);
    clearTimeout(reconnectTimer);
    socket?.close();
  };
}
