#!/usr/bin/env node
/**
 * node scripts/bump-version.mjs patch|minor|major|x.y.z   bump VERSION and VERSION_CODE in app.config.ts
 * node scripts/bump-version.mjs --check vX.Y.Z            CI: fail unless the tag matches VERSION
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { applyBump, checkTag } from './version.mjs';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'app.config.ts');
const [arg, tag] = process.argv.slice(2);
try {
  const source = readFileSync(file, 'utf8');
  if (arg === '--check') {
    console.log(`Tag ${tag} matches version ${checkTag(source, tag ?? '')}.`);
  } else if (arg) {
    const next = applyBump(source, arg);
    writeFileSync(file, next.source);
    console.log(`Version ${next.version}, versionCode ${next.versionCode}.`);
    console.log(
      `Next: git commit -am "Release ${next.version}" && git tag v${next.version} && git push --follow-tags`,
    );
  } else {
    console.error('Usage: bump-version.mjs patch|minor|major|x.y.z  |  --check vX.Y.Z');
    process.exit(2);
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
}
