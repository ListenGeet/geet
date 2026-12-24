import { loadEnvironment } from './config.mjs';
import { signature } from './security.mjs';

loadEnvironment();

function value(name) {
  const index = process.argv.indexOf(`--${name}`);
  return index < 0 ? undefined : process.argv[index + 1];
}

async function main() {
  const endpoint = process.env.DISCORD_EVENTS_URL;
  const secret = process.env.DISCORD_EVENT_SECRET;
  const type = value('type');
  if (!endpoint || !secret || secret.length < 32)
    throw new Error('Set DISCORD_EVENTS_URL and DISCORD_EVENT_SECRET.');

  let event;
  if (type === 'deployment') {
    const status = value('status');
    if (!['success', 'failure'].includes(status))
      throw new Error('Deployment status must be success or failure.');
    const runId = process.env.GITHUB_RUN_ID ?? Date.now().toString();
    event = {
      eventId: `deployment:${runId}:${status}`,
      type: 'deployment.completed',
      status,
      summary: value('summary') ?? `Production deployment ${status}.`,
      url: process.env.GITHUB_SERVER_URL && process.env.GITHUB_REPOSITORY
        ? `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${runId}`
        : undefined,
    };
  } else if (type === 'status') {
    const status = value('status');
    const component = value('component');
    if (!['down', 'operational'].includes(status) || !component)
      throw new Error('Status events require --status down|operational and --component.');
    const runId = process.env.GITHUB_RUN_ID ?? Date.now().toString();
    event = {
      eventId: `status:${runId}:${component}:${status}`,
      type: 'status.changed',
      status,
      component,
      reason: value('reason') ?? '',
      timestamp: new Date().toISOString(),
    };
  } else if (type === 'maintenance') {
    const title = value('title');
    const message = value('message');
    if (!title || !message) throw new Error('Maintenance events require --title and --message.');
    event = {
      eventId: `maintenance:${Date.now()}:${process.pid}`,
      type: 'maintenance',
      title,
      message,
      url: 'https://status.listengeet.com',
    };
  } else {
    throw new Error('Supported event types: deployment, status, maintenance.');
  }

  const body = JSON.stringify(event);
  const timestamp = Math.floor(Date.now() / 1000).toString();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Geet-Timestamp': timestamp,
          'X-Geet-Signature': `sha256=${signature(secret, `${timestamp}.${body}`)}`,
        },
        body,
        signal: AbortSignal.timeout(8000),
        redirect: 'error',
      });
      if (response.ok) {
        console.info(`Discord ${type} event accepted.`);
        return;
      }
      if (response.status < 500 && response.status !== 429)
        throw new Error(`Discord event receiver returned ${response.status}.`);
      if (attempt === 2) throw new Error(`Discord event receiver returned ${response.status}.`);
    } catch (error) {
      if (
        attempt === 2 ||
        (error instanceof Error && error.message.startsWith('Discord event receiver returned'))
      )
        throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
  }
}

main().catch((error) => {
  console.error('[discord notify] failed:', error instanceof Error ? error.message : 'unknown error');
  process.exitCode = 1;
});
