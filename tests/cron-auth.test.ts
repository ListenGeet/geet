import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { cronGuard, safeEqual, bearerToken } from '../src/lib/cron-auth';

const req = (url: string, auth?: string) =>
  new Request(url, { headers: auth ? { authorization: auth } : {} });

beforeEach(() => {
  process.env.CRON_SECRET = 'a-long-enough-secret';
});

test('the correct bearer token is allowed', () => {
  assert.equal(cronGuard(req('https://x.test/api/jobs/run', 'Bearer a-long-enough-secret')), null);
});

test('missing, wrong or different-length tokens are refused with 403', () => {
  for (const r of [
    req('https://x.test/a'),
    req('https://x.test/a', 'Bearer wrong-secret-value!!'),
    req('https://x.test/a', 'Bearer short'),
    req('https://x.test/a', 'a-long-enough-secret'),
  ]) {
    assert.equal(cronGuard(r)?.status, 403);
  }
});

test('the secret in the query string is no longer accepted', () => {
  assert.equal(cronGuard(req('https://x.test/a?key=a-long-enough-secret'))?.status, 403);
});

test('nothing is allowed when CRON_SECRET is unset', () => {
  delete process.env.CRON_SECRET;
  assert.equal(cronGuard(req('https://x.test/a', 'Bearer '))?.status, 403);
  assert.equal(cronGuard(req('https://x.test/a', 'Bearer undefined'))?.status, 403);
});

test('safeEqual and bearerToken basics', () => {
  assert.ok(safeEqual('abc', 'abc'));
  assert.ok(!safeEqual('abc', 'abd'));
  assert.ok(!safeEqual('abc', 'abcd'));
  assert.equal(bearerToken(req('https://x.test/a', 'bearer  tok ')), 'tok');
  assert.equal(bearerToken(req('https://x.test/a')), null);
});
