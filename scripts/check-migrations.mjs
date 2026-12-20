import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const migrations = readdirSync(join(root, 'supabase', 'migrations'))
  .filter((name) => name.endsWith('.sql'))
  .sort();
const versions = migrations.map((name) => name.match(/^(\d+)_/)?.[1]).filter(Boolean);
if (new Set(versions).size !== versions.length) {
  console.error('Migration filenames contain duplicate numeric prefixes.');
  process.exit(1);
}
for (let i = 1; i < versions.length; i++) {
  if (Number(versions[i]) !== Number(versions[i - 1]) + 1) {
    console.error('Migration numeric prefixes are not strictly ordered.');
    process.exit(1);
  }
}
console.log(`Migration filenames valid: ${versions.length}`);
