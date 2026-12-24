import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const discordDirectory = dirname(fileURLToPath(import.meta.url));
export const envPath = join(discordDirectory, '.env');
export const configPath = join(discordDirectory, '.discord-config.json');

export function loadEnvironment() {
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/u)) {
    const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/u.exec(line);
    if (!match || match[1].startsWith('#') || process.env[match[1]] !== undefined) continue;
    let value = match[2];
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    )
      value = value.slice(1, -1);
    process.env[match[1]] = value;
  }
}

export function readDiscordConfig() {
  if (!existsSync(configPath)) return null;
  return JSON.parse(readFileSync(configPath, 'utf8'));
}

export function writeDiscordConfig(config) {
  writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o600 });
}

export function updateEnvironment(values) {
  const current = existsSync(envPath) ? readFileSync(envPath, 'utf8') : '';
  const lines = current.split(/\r?\n/u);
  for (const [key, value] of Object.entries(values)) {
    const pattern = new RegExp(`^\\s*${key}\\s*=`);
    const index = lines.findIndex((line) => pattern.test(line));
    const entry = `${key}=${value}`;
    if (index >= 0) lines[index] = entry;
    else lines.push(entry);
  }
  writeFileSync(envPath, `${lines.filter(Boolean).join('\n')}\n`, { mode: 0o600 });
}

loadEnvironment();
