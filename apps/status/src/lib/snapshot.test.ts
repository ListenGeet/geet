import { describe, expect, it } from 'vitest';
import { buildSnapshot } from './snapshot';
import { emptyHistory, recordResults } from './summary';
import type { ProbeResult, Target } from './types';

const now = new Date('2026-12-17T10:00:00Z');
const targets: Target[] = [
  {
    id: 'web',
    name: 'Website',
    description: 'w',
    url: 'https://a.test',
    expectStatus: 200,
    degradedMs: 100,
  },
  {
    id: 'api',
    name: 'API',
    description: 'a',
    url: 'https://b.test',
    expectStatus: 200,
    degradedMs: 100,
  },
];
const res = (id: string, status: ProbeResult['status']): ProbeResult => ({
  id,
  status,
  latencyMs: 10,
  httpStatus: 200,
  checkedAt: now.toISOString(),
});

describe('buildSnapshot', () => {
  it('is operational when all components are', () => {
    const snapshot = buildSnapshot(
      targets,
      [res('web', 'operational'), res('api', 'operational')],
      null,
      now,
    );
    expect(snapshot.overall).toBe('operational');
    expect(snapshot.hasHistory).toBe(false);
    expect(snapshot.components).toHaveLength(2);
    expect(snapshot.components[0]?.days).toHaveLength(90);
  });

  it('takes the worst component as the overall status', () => {
    const snapshot = buildSnapshot(
      targets,
      [res('web', 'degraded'), res('api', 'down')],
      null,
      now,
    );
    expect(snapshot.overall).toBe('down');
  });

  it('marks a component with no result as down', () => {
    const snapshot = buildSnapshot(targets, [res('web', 'operational')], null, now);
    expect(snapshot.components[1]?.result).toMatchObject({ status: 'down', reason: 'No result' });
    expect(snapshot.overall).toBe('down');
  });

  it('computes uptime from history', () => {
    let history = emptyHistory(now);
    history = recordResults(history, [res('web', 'operational'), res('api', 'operational')], now);
    history = recordResults(history, [res('web', 'down'), res('api', 'operational')], now);
    const snapshot = buildSnapshot(
      targets,
      [res('web', 'operational'), res('api', 'operational')],
      history,
      now,
    );
    expect(snapshot.hasHistory).toBe(true);
    expect(snapshot.components[0]?.uptime90).toBe(50);
    expect(snapshot.components[1]?.uptime90).toBe(100);
  });

  it('reports null uptime when there is no history', () => {
    const snapshot = buildSnapshot(
      targets,
      [res('web', 'operational'), res('api', 'operational')],
      null,
      now,
    );
    expect(snapshot.components.every((component) => component.uptime90 === null)).toBe(true);
  });
});

describe('liveSnapshot cache', () => {
  it('probes once per minute and again after the cache expires', async () => {
    const { liveSnapshot, resetSnapshotCache, SNAPSHOT_TTL_MS } = await import('./snapshot');
    const { vi } = await import('vitest');
    let calls = 0;
    const original = globalThis.fetch;
    globalThis.fetch = (async () => {
      calls += 1;
      return new Response(JSON.stringify({ ok: true }));
    }) as typeof fetch;
    try {
      resetSnapshotCache();
      const start = new Date('2026-12-17T10:00:00Z');
      await liveSnapshot(start);
      const afterFirst = calls;
      expect(afterFirst).toBeGreaterThan(0);
      await liveSnapshot(new Date(start.getTime() + 1000));
      expect(calls).toBe(afterFirst);
      await liveSnapshot(new Date(start.getTime() + SNAPSHOT_TTL_MS + 1));
      expect(calls).toBeGreaterThan(afterFirst);
      vi.restoreAllMocks();
    } finally {
      globalThis.fetch = original;
      resetSnapshotCache();
    }
  });
});
