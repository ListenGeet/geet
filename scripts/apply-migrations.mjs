import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const migrationsDir = join(root, 'supabase', 'migrations');
const dryRun = process.argv.includes('--dry-run');
const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!baseUrl || !serviceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

async function rpc(name, body = {}) {
  const response = await fetch(`${baseUrl}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (response.status === 404)
    throw new Error(
      'Bootstrap migration function is missing. Run supabase/bootstrap/ci_migrate.sql once in the Supabase SQL editor.',
    );
  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Supabase RPC ${name} failed (${response.status})${text ? `: ${text}` : ''}`);
  }
  return response.status === 204 ? null : response.json();
}

const files = readdirSync(migrationsDir)
  .filter((name) => name.endsWith('.sql'))
  .sort();
const applied = new Set((await rpc('ci_applied_migrations')).map((value) => String(value)));
const pending = files.filter((file) => !applied.has(file.slice(0, file.indexOf('_'))));

if (dryRun) {
  for (const file of pending) console.log(file);
  process.exit(0);
}

for (const file of pending) {
  const separator = file.indexOf('_');
  const version = separator < 0 ? file.replace(/\.sql$/, '') : file.slice(0, separator);
  const name = separator < 0 ? '' : file.slice(separator + 1).replace(/\.sql$/, '');
  try {
    await rpc('ci_apply_migration', {
      p_version: version,
      p_name: name,
      p_sql: readFileSync(join(migrationsDir, file), 'utf8'),
    });
  } catch (error) {
    console.error(`Migration failed: ${file}`);
    console.error(error instanceof Error ? error.message : 'Unknown migration error');
    process.exit(1);
  }
}
