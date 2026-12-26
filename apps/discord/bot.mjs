import { join } from 'node:path';
import { PersistentDeliveryQueue } from './delivery-queue.mjs';
import { loadEnvironment, readDiscordConfig, discordDirectory } from './config.mjs';
import { sendToChannel } from './messages.mjs';
import { createWebhookServer } from './webhook-server.mjs';
import { startGateway } from './gateway.mjs';

loadEnvironment();

const config = readDiscordConfig();
if (!config?.guildId || !config?.applicationId || !process.env.DISCORD_BOT_TOKEN) {
  console.error('[discord] run npm run discord:setup and configure DISCORD_BOT_TOKEN first');
  process.exit(1);
}
if (!process.env.DISCORD_EVENT_SECRET || process.env.DISCORD_EVENT_SECRET.length < 32) {
  console.error('[discord] configure a DISCORD_EVENT_SECRET of at least 32 characters');
  process.exit(1);
}

const stateDirectory =
  process.env.DISCORD_STATE_DIR || join(discordDirectory, '.state');
const deliveryQueue = new PersistentDeliveryQueue({
  filePath: join(stateDirectory, 'deliveries.json'),
  deliver: (entry) => sendToChannel(config, entry.channel, entry.payload),
});

let stopGateway = () => {};
let shutdownPromise;
let server;

try {
  await deliveryQueue.open();
  deliveryQueue.start();

  const health = {
    gatewayReady: false,
    gatewayState: 'starting',
    gatewayError: null,
    get deliveryQueue() {
      return deliveryQueue.health;
    },
  };
  server = createWebhookServer(config, health, deliveryQueue);
  const port = Number(process.env.PORT ?? 8787);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '0.0.0.0', resolve);
  });
  console.info(`[discord] webhook receiver listening on port ${port}`);
  stopGateway = await startGateway(config, health, deliveryQueue);
} catch (error) {
  console.error(
    `[discord] startup failed (${error instanceof Error ? error.name : 'unknown error'}):`,
    error instanceof Error ? error.message : 'unknown error',
  );
  await deliveryQueue.close().catch(() => {});
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
  process.exit(1);
}

async function shutdown(signal) {
  if (shutdownPromise) return shutdownPromise;
  shutdownPromise = (async () => {
    console.info(`[discord] graceful shutdown requested (${signal})`);
    stopGateway();
    const forceClose = setTimeout(() => {
      console.error('[discord] shutdown deadline reached; closing active HTTP connections');
      server.closeAllConnections?.();
    }, 15_000);
    forceClose.unref?.();
    try {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
      await deliveryQueue.close();
    } finally {
      clearTimeout(forceClose);
    }
  })();
  return shutdownPromise;
}

process.once('SIGINT', () => {
  void shutdown('SIGINT').catch((error) => {
    console.error(`[discord] shutdown failed (${error instanceof Error ? error.name : 'unknown error'})`);
    process.exitCode = 1;
  });
});
process.once('SIGTERM', () => {
  void shutdown('SIGTERM').catch((error) => {
    console.error(`[discord] shutdown failed (${error instanceof Error ? error.name : 'unknown error'})`);
    process.exitCode = 1;
  });
});
