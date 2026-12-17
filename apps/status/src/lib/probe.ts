import type { ProbeResult, Status, Target } from './types';

export type Fetcher = typeof fetch;

export interface ProbeOptions {
  fetcher?: Fetcher;
  timeoutMs?: number;
  now?: () => number;
}

const DEFAULT_TIMEOUT_MS = 8000;

function result(
  target: Target,
  status: Status,
  latencyMs: number | null,
  httpStatus: number | null,
  checkedAt: number,
  reason?: string,
): ProbeResult {
  return {
    id: target.id,
    status,
    latencyMs,
    httpStatus,
    ...(reason ? { reason } : {}),
    checkedAt: new Date(checkedAt).toISOString(),
  };
}

/** Checks one target. Never throws: every failure becomes a `down` result with a reason. */
export async function probeTarget(
  target: Target,
  options: ProbeOptions = {},
): Promise<ProbeResult> {
  const fetcher = options.fetcher ?? fetch;
  const now = options.now ?? Date.now;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const started = now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetcher(target.url, {
      method: 'GET',
      redirect: 'follow',
      cache: 'no-store',
      signal: controller.signal,
      headers: { 'user-agent': 'GeetStatus/1.0 (+https://status.listengeet.com)' },
    });
    const latency = now() - started;
    const http = response.status;
    if (http !== target.expectStatus) {
      return result(target, 'down', latency, http, started, `Answered with HTTP ${http}`);
    }
    if (target.json) {
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        return result(target, 'down', latency, http, started, 'Answered with an unreadable body');
      }
      const ok =
        typeof body === 'object' && body !== null && (body as { ok?: unknown }).ok === true;
      if (!ok)
        return result(target, 'down', latency, http, started, 'Health check reported a problem');
    } else {
      // Drain the body so slow responses are measured to the end.
      await response.arrayBuffer().catch(() => undefined);
    }
    const total = now() - started;
    if (total > target.degradedMs) {
      return result(target, 'degraded', total, http, started, `Slow: ${total} ms`);
    }
    return result(target, 'operational', total, http, started);
  } catch (error) {
    const aborted = error instanceof Error && error.name === 'AbortError';
    return result(
      target,
      'down',
      null,
      null,
      started,
      aborted ? `No answer within ${Math.round(timeoutMs / 1000)} s` : 'Could not connect',
    );
  } finally {
    clearTimeout(timer);
  }
}

/** Probes every target at the same time. A failed probe is repeated once to avoid false alarms. */
export async function probeAll(
  targets: Target[],
  options: ProbeOptions & { retryDelayMs?: number } = {},
): Promise<ProbeResult[]> {
  const retryDelay = options.retryDelayMs ?? 0;
  return Promise.all(
    targets.map(async (target) => {
      const first = await probeTarget(target, options);
      if (first.status !== 'down') return first;
      if (retryDelay > 0) await new Promise((resolve) => setTimeout(resolve, retryDelay));
      return probeTarget(target, options);
    }),
  );
}
