#!/usr/bin/env node
/**
 * node scripts/bump-version.mjs patch|minor|major|x.y.z   bump VERSION in app.config.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { applyBump } from './version.mjs';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app.config.ts');
const [arg] = process.argv.slice(2);
try {
  const source = readFileSync(file, 'utf8');
  if (arg) {
    const next = applyBump(source, arg);
    writeFileSync(file, next.source);
    console.log(`Version ${next.version}.`);
    console.log(
      'Bump this only for native changes; OTA updates keep the existing runtime version.',
    );
  } else {
    console.error('Usage: bump-version.mjs patch|minor|major|x.y.z');
    process.exit(2);
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
