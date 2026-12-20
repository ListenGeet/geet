import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

function fail(message) {
  console.error(`[with-secrets] ${message}`);
  process.exit(1);
}

const args = process.argv.slice(2);
if (!args.length) fail('Provide a command to run.');

if (process.env.CI !== 'true') {
  const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
  const defaultSecrets = path.resolve(repoRoot, '..', 'z_secrets', '.env.local');
  const configured = process.env.GEET_SECRETS_FILE;
  const secretsFile = configured ? path.resolve(configured) : defaultSecrets;

  if (!fs.existsSync(secretsFile)) fail(`Secrets file not found: ${secretsFile}`);

  try {
    process.loadEnvFile(secretsFile);
  } catch (error) {
    fail(
      `Could not load secrets file: ${error instanceof Error ? error.message : 'unknown error'}`,
    );
  }

  if (!process.env.GH_ASK_GEET_TOKEN) {
    const sourceName =
      process.env.GEET_GH_ASK_GEET_TOKEN_SOURCE ??
      Object.keys(process.env).find(
        (name) =>
          /^(GH|GITHUB).*TOKEN/i.test(name) &&
          name !== 'GH_ASK_GEET_TOKEN' &&
          Boolean(process.env[name]),
      );
    if (sourceName && process.env[sourceName])
      process.env.GH_ASK_GEET_TOKEN = process.env[sourceName];
  }

  if (!process.env.GH_ASK_GEET_TOKEN)
    fail('Missing GH_ASK_GEET_TOKEN variable in the secrets file.');
}

const child = spawn(args[0], args.slice(1), { stdio: 'inherit', env: process.env });
child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
