import { test } from 'node:test';
import assert from 'node:assert/strict';
import { logger, withLogContext, setLogContext } from '../src/lib/logger';

function capture(fn: () => void): Record<string, unknown>[] {
  const out: string[] = [];
  const o = process.stdout.write.bind(process.stdout);
  const e = process.stderr.write.bind(process.stderr);
  process.stdout.write = ((s: string) => (out.push(String(s)), true)) as typeof process.stdout.write;
  process.stderr.write = ((s: string) => (out.push(String(s)), true)) as typeof process.stderr.write;
  try {
    fn();
  } finally {
    process.stdout.write = o;
    process.stderr.write = e;
  }
  return out.map((l) => JSON.parse(l));
}

test('lines are JSON and carry the request context, including a uid set later', () => {
  const [a, b] = capture(() =>
    withLogContext({ route: '/api/x', requestId: 'r1' }, () => {
      logger.info('hello', { n: 1 });
      setLogContext({ uid: 'u1' });
      logger.error('boom', new Error('bad'));
    }),
  );
  assert.equal(a.msg, 'hello');
  assert.equal(a.route, '/api/x');
  assert.equal(a.requestId, 'r1');
  assert.equal(a.n, 1);
  assert.equal(a.uid, undefined);
  assert.equal(b.level, 'error');
  assert.equal(b.uid, 'u1');
  assert.equal(b.error, 'bad');
});

test('debug lines are dropped at the default level', () => {
  assert.equal(capture(() => logger.debug('quiet')).length, 0);
});
