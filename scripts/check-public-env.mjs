import { execFileSync } from 'node:child_process';
import { createReadStream, readFileSync } from 'node:fs';
import path from 'node:path';
import { createInterface } from 'node:readline';

const trackedFiles = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter(Boolean);
const sourceExtensions = new Set([
  '.cjs',
  '.css',
  '.html',
  '.js',
  '.json',
  '.mjs',
  '.mts',
  '.ts',
  '.tsx',
  '.yml',
  '.yaml',
]);
const secretLike =
  /(?:SECRET|TOKEN|PASSWORD|PRIVATE|SERVICE_ROLE|API_KEY|WEBHOOK|SIGNING|ACCESS_KEY)/;
const publicNames = new Map();

for (const file of trackedFiles) {
  const name = path.posix.basename(file);
  if (name.startsWith('.env') && name !== '.env.example') continue;
  if (name === '.env.example') {
    const lines = createInterface({ input: createReadStream(file), crlfDelay: Infinity });
    for await (const line of lines) {
      const variableName = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/.exec(line)?.[1];
      if (variableName?.startsWith('NEXT_PUBLIC_')) {
        publicNames.set(variableName, file);
      }
    }
    continue;
  }
  if (!sourceExtensions.has(path.extname(name))) continue;

  const source = readFileSync(file, 'utf8');
  for (const match of source.matchAll(/\bNEXT_PUBLIC_[A-Z0-9_]+\b/g)) {
    publicNames.set(match[0], file);
  }
}

const violations = [...publicNames.entries()].filter(([name]) => secretLike.test(name));
if (violations.length > 0) {
  for (const [name, file] of violations) {
    console.error(`${file}: ${name} looks secret-like and must not be NEXT_PUBLIC_`);
  }
  process.exitCode = 1;
} else {
  console.log(
    `Checked ${publicNames.size} NEXT_PUBLIC_ variable names; no secret-like names found.`,
  );
}
