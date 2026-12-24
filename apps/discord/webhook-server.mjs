import { createServer } from 'node:http';
import { EventDeduplicator, verifyEventSignature, verifyGithubSignature } from './security.mjs';
import { handleApplicationEvent, handleGithubEvent, supportedGithubEvent } from './events.mjs';
import { embed, sendToChannel, text } from './messages.mjs';

const MAX_GITHUB_BYTES = 2 * 1024 * 1024;
const MAX_EVENT_BYTES = 64 * 1024;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 90;

function json(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(body));
}

async function readBody(request, maxBytes) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBytes) throw Object.assign(new Error('request too large'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function parseJson(rawBody) {
  try {
    return JSON.parse(rawBody);
  } catch {
    throw Object.assign(new Error('invalid JSON'), { status: 400 });
  }
}

function validEvent(event) {
  if (!event || typeof event !== 'object' || Array.isArray(event)) return false;
  if (typeof event.eventId !== 'string' || !/^[A-Za-z0-9:_.-]{1,180}$/u.test(event.eventId))
    return false;
  return new Set([
    'song.published',
    'song.featured',
    'album.published',
    'artist.published',
    'playlist.published',
    'announcement',
    'maintenance',
    'deployment.completed',
    'status.changed',
  ]).has(event.type);
}

function createRateLimiter(now = Date.now) {
  const requests = new Map();
  return function allowed(address) {
    const current = requests.get(address) ?? [];
    const fresh = current.filter((time) => now() - time < RATE_WINDOW_MS);
    if (fresh.length >= RATE_LIMIT) {
      requests.set(address, fresh);
      return false;
    }
    fresh.push(now());
    requests.set(address, fresh);
    if (requests.size > 5000) {
      for (const [key] of requests) {
        requests.delete(key);
        if (requests.size <= 4500) break;
      }
    }
    return true;
  };
}

export function createWebhookServer(config, health = { gatewayReady: false }) {
  const deduplicator = new EventDeduplicator();
  const allowed = createRateLimiter();

  return createServer(async (request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    if (request.method === 'GET' && url.pathname === '/healthz')
      return json(response, health.gatewayReady ? 200 : 503, {
        ok: health.gatewayReady,
        gateway: health.gatewayReady ? 'connected' : 'disconnected',
      });
    if (request.method !== 'POST' || !['/events', '/github'].includes(url.pathname))
      return json(response, 404, { error: 'not_found' });
    if (!allowed(request.socket.remoteAddress ?? 'unknown'))
      return json(response, 429, { error: 'rate_limited' });
    if (!(request.headers['content-type'] ?? '').toLowerCase().startsWith('application/json'))
      return json(response, 415, { error: 'unsupported_media_type' });

    const isGithub = url.pathname === '/github';
    let rawBody;
    try {
      rawBody = await readBody(request, isGithub ? MAX_GITHUB_BYTES : MAX_EVENT_BYTES);
    } catch (error) {
      request.resume();
      return json(response, error.status ?? 400, { error: error.message });
    }

    if (isGithub) {
      if (!verifyGithubSignature(
        process.env.DISCORD_GITHUB_WEBHOOK_SECRET,
        rawBody,
        request.headers['x-hub-signature-256'],
      ))
        return json(response, 401, { error: 'invalid_signature' });
      const deliveryId = request.headers['x-github-delivery'];
      const eventName = request.headers['x-github-event'];
      if (typeof deliveryId !== 'string' || deliveryId.length > 200)
        return json(response, 400, { error: 'invalid_delivery_id' });
      if (!['push', 'pull_request', 'issues', 'release'].includes(eventName))
        return json(response, 202, { accepted: true, ignored: true });
      let data;
      try {
        data = parseJson(rawBody);
      } catch (error) {
        return json(response, error.status ?? 400, { error: error.message });
      }
      if (!supportedGithubEvent(eventName, data.action))
        return json(response, 202, { accepted: true, ignored: true });
      if (!deduplicator.begin(deliveryId))
        return json(response, 202, { accepted: true, duplicate: true });
      try {
        await handleGithubEvent(config, eventName, data);
        deduplicator.commit(deliveryId);
        return json(response, 202, { accepted: true });
      } catch (error) {
        deduplicator.release(deliveryId);
        console.error('[discord] GitHub event delivery failed:', error.message);
        await sendToChannel(config, 'botLogs', {
          embeds: [
            embed({
              title: 'GitHub webhook delivery failed',
              description: `Event: ${text(eventName, 80)}. Check service logs for details.`,
            }),
          ],
          allowed_mentions: { parse: [] },
        }).catch((logError) => console.error('[discord] error log delivery failed:', logError.message));
        return json(response, 503, { error: 'delivery_failed' });
      }
    }

    const timestamp = request.headers['x-geet-timestamp'];
    const signature = request.headers['x-geet-signature'];
    if (
      typeof timestamp !== 'string' ||
      !verifyEventSignature(
        process.env.DISCORD_EVENT_SECRET,
        timestamp,
        rawBody,
        signature,
      )
    )
      return json(response, 401, { error: 'invalid_signature' });

    let event;
    try {
      event = parseJson(rawBody);
    } catch (error) {
      return json(response, error.status ?? 400, { error: error.message });
    }
    if (!validEvent(event)) return json(response, 400, { error: 'invalid_event' });
    if (!deduplicator.begin(event.eventId))
      return json(response, 202, { accepted: true, duplicate: true });
    try {
      await handleApplicationEvent(config, event);
      deduplicator.commit(event.eventId);
      return json(response, 202, { accepted: true });
    } catch (error) {
      deduplicator.release(event.eventId);
      console.error('[discord] application event delivery failed:', error.message);
      await sendToChannel(config, 'botLogs', {
        embeds: [
          embed({
            title: 'Platform event delivery failed',
            description: `Event: ${text(event.type, 80)}. Check service logs for details.`,
          }),
        ],
        allowed_mentions: { parse: [] },
      }).catch((logError) => console.error('[discord] error log delivery failed:', logError.message));
      return json(response, 503, { error: 'delivery_failed' });
    }
  });
}
