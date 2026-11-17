import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { MOBILE_TOKEN_TTL_S, signSupabaseJwt } from '../src/lib/auth';

test('mobile tokens are capped at 30 minutes and signed with the shared secret', () => {
  process.env.SUPABASE_JWT_SECRET = 'test-secret';
  const [h, p, sig] = signSupabaseJwt('user-1').split('.');
  const claims = JSON.parse(Buffer.from(p, 'base64url').toString());
  assert.equal(MOBILE_TOKEN_TTL_S, 1800);
  assert.equal(claims.exp - claims.iat, 1800);
  assert.equal(claims.sub, 'user-1');
  assert.equal(claims.role, 'authenticated');
  assert.equal(sig, createHmac('sha256', 'test-secret').update(`${h}.${p}`).digest('base64url'));
});
