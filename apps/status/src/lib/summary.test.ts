import { describe, expect, it } from 'vitest';
import {
  dayKey,
  dayStatus,
  emptyHistory,
  isHistory,
  lastDays,
  overallStatus,
  recordResults,
  statusHeadline,
  statusLabel,
  uptimePercent,
} from './summary';
import type { DayBucket, ProbeResult, Status } from './types';

const now = new Date('2026-12-17T10:00:00Z');
const result = (id: string, status: Status, latencyMs: number | null = 100): ProbeResult => ({
  id,
  status,
  latencyMs,
  httpStatus: status === 'down' ? 500 : 200,
  checkedAt: now.toISOString(),
});
const bucket = (checks: number, ok: number, degraded = 0): DayBucket => ({
  checks,
  ok,
  degraded,
  latencyTotalMs: 0,
  latencySamples: 0,
});

describe('overallStatus', () => {
  it.each<[Status[], Status]>([
    [[], 'operational'],
    [['operational'], 'operational'],
    [['operational', 'degraded'], 'degraded'],
    [['degraded', 'operational', 'down'], 'down'],
    [['down', 'down'], 'down'],
    [['degraded', 'degraded'], 'degraded'],
  ])('%j gives %s', (statuses, expected) => {
    expect(overallStatus(statuses.map((status) => ({ status })))).toBe(expected);
  });
});

describe('labels', () => {
  it('has a headline and label for every status', () => {
    for (const status of ['operational', 'degraded', 'down'] as Status[]) {
      expect(statusHeadline(status).length).toBeGreaterThan(5);
      expect(statusLabel(status).length).toBeGreaterThan(1);
    }
    expect(statusHeadline('operational')).toBe('All systems operational');
  });
});

describe('uptimePercent', () => {
  it('is null with no checks', () => {
    expect(uptimePercent([])).toBeNull();
    expect(uptimePercent([bucket(0, 0)])).toBeNull();
  });
  it.each([
    [[bucket(100, 100)], 100],
    [[bucket(100, 99)], 99],
    [[bucket(1000, 999)], 99.9],
    [[bucket(3, 2)], 66.67],
    [[bucket(10, 5, 5)], 100],
    [[bucket(10, 0)], 0],
    [[bucket(10, 10), bucket(10, 0)], 50],
  ])('%j gives %f', (buckets, expected) => {
    expect(uptimePercent(buckets)).toBe(expected);
  });
});

describe('dayStatus', () => {
  it('is unknown without data', () => {
    expect(dayStatus(null)).toBe('unknown');
    expect(dayStatus(bucket(0, 0))).toBe('unknown');
  });
  it('is down when any check failed', () => {
    expect(dayStatus(bucket(10, 9))).toBe('down');
  });
  it('is degraded when some checks were slow but none failed', () => {
    expect(dayStatus(bucket(10, 8, 2))).toBe('degraded');
  });
  it('is operational when everything passed', () => {
    expect(dayStatus(bucket(10, 10))).toBe('operational');
  });
});

describe('dayKey', () => {
  it('uses the UTC date', () => {
    expect(dayKey(new Date('2026-12-17T23:59:59Z'))).toBe('2026-12-17');
    expect(dayKey(new Date('2026-12-18T00:00:00Z'))).toBe('2026-12-18');
  });
});

describe('recordResults', () => {
  it('creates a bucket for each component', () => {
    const history = recordResults(emptyHistory(now), [result('web', 'operational', 200)], now);
    expect(history.days.web?.['2026-12-17']).toEqual({
      checks: 1,
      ok: 1,
      degraded: 0,
      latencyTotalMs: 200,
      latencySamples: 1,
    });
  });

  it('accumulates across rounds in the same day', () => {
    let history = emptyHistory(now);
    for (const status of ['operational', 'operational', 'degraded', 'down'] as Status[]) {
      history = recordResults(
        history,
        [result('api', status, status === 'down' ? null : 100)],
        now,
      );
    }
    expect(history.days.api?.['2026-12-17']).toMatchObject({
      checks: 4,
      ok: 2,
      degraded: 1,
      latencySamples: 3,
      latencyTotalMs: 300,
    });
  });

  it('keeps separate days separate', () => {
    let history = recordResults(emptyHistory(now), [result('web', 'operational')], now);
    history = recordResults(
      history,
      [result('web', 'down', null)],
      new Date('2026-12-18T01:00:00Z'),
    );
    expect(Object.keys(history.days.web ?? {})).toEqual(['2026-12-17', '2026-12-18']);
  });

  it('drops days older than the retention window', () => {
    let history = emptyHistory(new Date('2026-01-01T00:00:00Z'));
    history = recordResults(
      history,
      [result('web', 'operational')],
      new Date('2026-01-01T00:00:00Z'),
    );
    history = recordResults(history, [result('web', 'operational')], now);
    expect(Object.keys(history.days.web ?? {})).toEqual(['2026-12-17']);
  });

  it('removes components that no longer have any data', () => {
    let history = recordResults(
      emptyHistory(now),
      [result('old', 'operational')],
      new Date('2026-01-01T00:00:00Z'),
    );
    history = recordResults(history, [result('web', 'operational')], now);
    expect(history.days.old).toBeUndefined();
  });

  it('does not change the input history', () => {
    const start = emptyHistory(now);
    recordResults(start, [result('web', 'operational')], now);
    expect(start.days).toEqual({});
  });

  it('respects a custom retention', () => {
    let history = recordResults(
      emptyHistory(now),
      [result('web', 'operational')],
      new Date('2026-12-10T00:00:00Z'),
    );
    history = recordResults(history, [result('web', 'operational')], now, 3);
    expect(Object.keys(history.days.web ?? {})).toEqual(['2026-12-17']);
  });

  it('records the update time', () => {
    expect(recordResults(emptyHistory(now), [], now).updatedAt).toBe(now.toISOString());
  });
});

describe('lastDays', () => {
  it('returns exactly the requested number of days ending today, oldest first', () => {
    const days = lastDays(null, 'web', now, 90);
    expect(days).toHaveLength(90);
    expect(days[89]?.day).toBe('2026-12-17');
    expect(days[88]?.day).toBe('2026-12-16');
    expect(days.every((day) => day.bucket === null)).toBe(true);
  });

  it('attaches buckets by date', () => {
    const history = recordResults(emptyHistory(now), [result('web', 'operational')], now);
    const days = lastDays(history, 'web', now, 5);
    expect(days[4]?.bucket?.checks).toBe(1);
    expect(days.slice(0, 4).every((day) => day.bucket === null)).toBe(true);
  });

  it.each([1, 7, 30, 90, 365])('supports %i days', (count) => {
    expect(lastDays(null, 'x', now, count)).toHaveLength(count);
  });
});

describe('isHistory', () => {
  it.each([
    [{ version: 1, updatedAt: 'x', days: {} }, true],
    [{ version: 2, days: {} }, false],
    [{ version: 1 }, false],
    [{ version: 1, days: null }, false],
    [null, false],
    ['text', false],
    [[], false],
    [undefined, false],
  ])('%j is %s', (value, expected) => {
    expect(isHistory(value)).toBe(expected);
  });
});
