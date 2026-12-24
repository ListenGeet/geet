import { loadEnvironment, readDiscordConfig } from './config.mjs';
import { createWebhookServer } from './webhook-server.mjs';
import { startGateway } from './gateway.mjs';

loadEnvironment();

const config = readDiscordConfig();
if (!config?.guildId || !config?.applicationId || !process.env.DISCORD_BOT_TOKEN) {
  console.error('[discord] run npm run discord:setup and configure DISCORD_BOT_TOKEN first');
  process.exit(1);
}

const health = { gatewayReady: false };
const server = createWebhookServer(config, health);
const port = Number(process.env.PORT ?? 8787);
server.listen(port, '0.0.0.0', () => {
  console.info(`[discord] webhook receiver listening on port ${port}`);
});

const stop = await startGateway(config, health).catch((error) => {
  console.error('[discord] gateway startup failed:', error.message);
  process.exit(1);
});

function shutdown() {
  stop();
  server.close(() => process.exit(0));
}

process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
