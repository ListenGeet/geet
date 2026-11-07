import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scrubEvent, sentryCommon } from '../src/lib/sentry';
import { logger, setErrorReporter } from '../src/lib/logger';

test('scrubEvent strips user, cookies, headers, bodies and query strings', () => {
  const input = {
    user: { id: 'u1', email: 'a@b.c', ip_address: '1.2.3.4' },
    server_name: 'host-1',
    request: {
      url: 'https://listengeet.com/api/x?token=secret#frag',
      cookies: { a: '1' },
      headers: { authorization: 'Bearer x' },
      data: { password: 'p' },
      query_string: 'token=secret',
      env: { REMOTE_ADDR: '1.2.3.4' },
    },
    message: 'kept',
  };
  const e = scrubEvent(input);
  assert.equal(e.user, undefined);
  assert.equal(e.server_name, undefined);
  assert.equal(e.request?.url, 'https://listengeet.com/api/x');
  assert.deepEqual(Object.keys(e.request ?? {}), ['url']);
  assert.equal(e.message, 'kept');
});

test('scrubEvent tolerates events without a request', () => {
  const ev = { message: 'm', request: undefined };
  assert.deepEqual(scrubEvent(ev), { message: 'm', request: undefined });
});

test('Sentry stays off without a DSN and never sends default PII', () => {
  const prev = process.env.NEXT_PUBLIC_SENTRY_DSN;
  delete process.env.NEXT_PUBLIC_SENTRY_DSN;
  try {
    const off = sentryCommon();
    assert.equal(off.enabled, false);
    assert.equal(off.sendDefaultPii, false);
    process.env.NEXT_PUBLIC_SENTRY_DSN = 'https://k@o1.ingest.sentry.io/2';
    assert.equal(sentryCommon().enabled, true);
  } finally {
    if (prev === undefined) delete process.env.NEXT_PUBLIC_SENTRY_DSN;
    else process.env.NEXT_PUBLIC_SENTRY_DSN = prev;
  }
});

test('logger.error forwards to the reporter, and a throwing reporter does not break logging', () => {
  const seen: { msg: string; err: unknown }[] = [];
  const w = process.stderr.write.bind(process.stderr);
  process.stderr.write = (() => true) as typeof process.stderr.write;
  try {
    setErrorReporter((msg, err) => seen.push({ msg, err }));
    const boom = new Error('boom');
    logger.error('failed', boom);
    logger.info('not an error');
    assert.equal(seen.length, 1);
    assert.equal(seen[0].msg, 'failed');
    assert.equal(seen[0].err, boom);
    setErrorReporter(() => {
      throw new Error('reporter down');
    });
    assert.doesNotThrow(() => logger.error('still logs'));
  } finally {
    setErrorReporter(null);
    process.stderr.write = w;
  }
});
