import type { DayBucket, History, ProbeResult, Status } from './types';

const RANK: Record<Status, number> = { operational: 0, degraded: 1, down: 2 };

/** The worst status wins. An empty list is treated as operational. */
export function overallStatus(results: Pick<ProbeResult, 'status'>[]): Status {
  let worst: Status = 'operational';
  for (const item of results) if (RANK[item.status] > RANK[worst]) worst = item.status;
  return worst;
}

export function statusHeadline(status: Status): string {
  if (status === 'operational') return 'All systems operational';
  if (status === 'degraded') return 'Some systems are slow';
  return 'Some systems are down';
}

export function statusLabel(status: Status): string {
  return { operational: 'Operational', degraded: 'Slow', down: 'Down' }[status];
}

export function dayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Share of checks that were up, as a percentage with two decimals. Degraded counts as up. */
export function uptimePercent(buckets: DayBucket[]): number | null {
  let checks = 0;
  let up = 0;
  for (const bucket of buckets) {
    checks += bucket.checks;
    up += bucket.ok + bucket.degraded;
  }
  if (checks === 0) return null;
  return Math.round((up / checks) * 10000) / 100;
}

export function emptyHistory(now: Date): History {
  return { version: 1, updatedAt: now.toISOString(), days: {} };
}

/** Adds one round of results to the history and drops days older than `retentionDays`. */
export function recordResults(
  history: History,
  results: ProbeResult[],
  now: Date,
  retentionDays = 90,
): History {
  const today = dayKey(now);
  const cutoff = dayKey(new Date(now.getTime() - retentionDays * 86_400_000));
  const days: History['days'] = {};
  for (const [id, byDay] of Object.entries(history.days)) {
    const kept = Object.fromEntries(Object.entries(byDay).filter(([day]) => day > cutoff));
    if (Object.keys(kept).length) days[id] = kept;
  }
  for (const item of results) {
    const byDay = (days[item.id] ??= {});
    const bucket = (byDay[today] ??= {
      checks: 0,
      ok: 0,
      degraded: 0,
      latencyTotalMs: 0,
      latencySamples: 0,
    });
    bucket.checks += 1;
    if (item.status === 'operational') bucket.ok += 1;
    if (item.status === 'degraded') bucket.degraded += 1;
    if (item.latencyMs !== null) {
      bucket.latencyTotalMs += item.latencyMs;
      bucket.latencySamples += 1;
    }
  }
  return { version: 1, updatedAt: now.toISOString(), days };
}

/** The last `count` days ending today, oldest first, each with that day's bucket if any. */
export function lastDays(
  history: History | null,
  id: string,
  now: Date,
  count = 90,
): { day: string; bucket: DayBucket | null }[] {
  const out: { day: string; bucket: DayBucket | null }[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const day = dayKey(new Date(now.getTime() - offset * 86_400_000));
    out.push({ day, bucket: history?.days[id]?.[day] ?? null });
  }
  return out;
}

export function dayStatus(bucket: DayBucket | null): Status | 'unknown' {
  if (!bucket || bucket.checks === 0) return 'unknown';
  const downChecks = bucket.checks - bucket.ok - bucket.degraded;
  if (downChecks > 0) return 'down';
  if (bucket.degraded > 0) return 'degraded';
  return 'operational';
}

export function isHistory(value: unknown): value is History {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<History>;
  return candidate.version === 1 && typeof candidate.days === 'object' && candidate.days !== null;
}
