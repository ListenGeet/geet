/**
 * Runs one round of checks for the status-probe workflow.
 *
 *   tsx scripts/probe.ts --history history.json --out result.json
 *
 * Reads the history file if it exists, adds this round, writes it back, and writes a result file
 * listing every component with its status. Exit code is 0 even when a component is down: the
 * workflow decides what to do with the result.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { probeAll } from '../src/lib/probe';
import { emptyHistory, isHistory, recordResults } from '../src/lib/summary';
import { getTargets } from '../src/lib/targets';

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

const historyPath = arg('history') ?? 'history.json';
const outPath = arg('out') ?? 'result.json';
const now = new Date();

let history = emptyHistory(now);
if (existsSync(historyPath)) {
  try {
    const parsed: unknown = JSON.parse(readFileSync(historyPath, 'utf8'));
    if (isHistory(parsed)) history = parsed;
  } catch {
    console.warn('history.json was unreadable; starting a new history');
  }
}

const targets = getTargets();
const results = await probeAll(targets, { retryDelayMs: 10_000 });
writeFileSync(historyPath, `${JSON.stringify(recordResults(history, results, now))}\n`);
writeFileSync(
  outPath,
  `${JSON.stringify(
    results.map((item) => ({
      id: item.id,
      name: targets.find((target) => target.id === item.id)?.name ?? item.id,
      status: item.status,
      reason: item.reason ?? null,
      latencyMs: item.latencyMs,
    })),
    null,
    2,
  )}\n`,
);
for (const item of results) {
  console.log(
    `${item.status.padEnd(11)} ${item.id.padEnd(11)} ${item.latencyMs ?? '-'} ms ${item.reason ?? ''}`,
  );
}
