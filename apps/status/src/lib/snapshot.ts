import { loadHistory } from './history';
import { probeAll } from './probe';
import { lastDays, overallStatus, uptimePercent } from './summary';
import { getTargets } from './targets';
import type { History, ProbeResult, Status, Target } from './types';

export interface ComponentView {
  target: Pick<Target, 'id' | 'name' | 'description'>;
  result: ProbeResult;
  uptime90: number | null;
  days: ReturnType<typeof lastDays>;
}

export interface Snapshot {
  generatedAt: string;
  overall: Status;
  components: ComponentView[];
  hasHistory: boolean;
}

export function buildSnapshot(
  targets: Target[],
  results: ProbeResult[],
  history: History | null,
  now: Date,
): Snapshot {
  const components = targets.map((target) => {
    const result = results.find((item) => item.id === target.id) ?? {
      id: target.id,
      status: 'down' as const,
      latencyMs: null,
      httpStatus: null,
      reason: 'No result',
      checkedAt: now.toISOString(),
    };
    const days = lastDays(history, target.id, now);
    const buckets = days.flatMap((day) => (day.bucket ? [day.bucket] : []));
    return {
      target: { id: target.id, name: target.name, description: target.description },
      result,
      uptime90: uptimePercent(buckets),
      days,
    };
  });
  return {
    generatedAt: now.toISOString(),
    overall: overallStatus(components.map((component) => component.result)),
    components,
    hasHistory: history !== null,
  };
}

export const SNAPSHOT_TTL_MS = 60_000;

let cache: { at: number; pending: Promise<Snapshot> } | null = null;

/** Clears the in-process cache. Used by tests. */
export function resetSnapshotCache(): void {
  cache = null;
}

/**
 * Probes every target and loads the history. The result is kept for a minute in this process so a
 * burst of visitors cannot turn the status page into a load test of the services it watches.
 */
export function liveSnapshot(now = new Date()): Promise<Snapshot> {
  if (cache && now.getTime() - cache.at < SNAPSHOT_TTL_MS) return cache.pending;
  const targets = getTargets();
  const pending = Promise.all([probeAll(targets, { retryDelayMs: 1500 }), loadHistory()]).then(
    ([results, history]) => buildSnapshot(targets, results, history, now),
  );
  cache = { at: now.getTime(), pending };
  pending.catch(() => {
    if (cache?.pending === pending) cache = null;
  });
  return pending;
}
