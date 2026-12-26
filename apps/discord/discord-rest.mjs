const API = 'https://discord.com/api/v10';
const MAX_ATTEMPTS = 6;
const MAX_RETRY_DELAY_MS = 30_000;

function safeRoute(path) {
  return path
    .replace(/\/webhooks\/\d+\/[^/?]+/gu, '/webhooks/:id/:token')
    .replace(/\/interactions\/\d+\/[^/?]+/gu, '/interactions/:id/:token');
}

export async function discordRequest(path, options = {}) {
  const method = options.method ?? 'GET';
  const headers = new Headers(options.headers);
  if (options.auth !== false) {
    const token = process.env.DISCORD_BOT_TOKEN;
    if (!token) throw new Error('DISCORD_BOT_TOKEN is not configured');
    headers.set('Authorization', `Bot ${token}`);
  }
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const response = await fetch(`${API}${path}`, {
      method,
      headers,
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
      signal: AbortSignal.timeout(10_000),
      redirect: 'error',
    });
    if (response.status === 429) {
      const data = await response.json().catch(() => null);
      const headerDelay = Number(response.headers.get('retry-after'));
      const bodyDelay = Number(data?.retry_after);
      const delaySeconds = Math.max(
        Number.isFinite(headerDelay) && response.headers.has('retry-after') ? headerDelay : 0,
        Number.isFinite(bodyDelay) ? bodyDelay : 0,
        1,
      );
      const delay = Math.ceil(delaySeconds * 1000);
      if (attempt === MAX_ATTEMPTS - 1 || delay > MAX_RETRY_DELAY_MS) {
        const label = options.label ? ` (${options.label})` : '';
        throw new Error(
          `Discord rate limit exceeded for ${method} ${safeRoute(path)}${label}; retry after ${delaySeconds.toFixed(2)} seconds and rerun setup`,
        );
      }
      await new Promise((resolve) => setTimeout(resolve, delay + 50));
      continue;
    }
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      const details = data ? `: ${JSON.stringify(data).slice(0, 1200)}` : '';
      const label = options.label ? ` (${options.label})` : '';
      const error = new Error(
        `Discord API ${method} ${safeRoute(path)}${label} failed (${response.status})${details}`,
      );
      error.status = response.status;
      throw error;
    }
    if (response.status === 204) return null;
    return response.json();
  }
  throw new Error(`Discord API ${method} ${safeRoute(path)} exhausted retries`);
}
