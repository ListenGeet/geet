import { afterEach, describe, expect, it } from 'vitest';
import { register } from './instrumentation';

const original = process.env.MEDIA_SIGNING_SECRET;

afterEach(() => {
  if (original === undefined) delete process.env.MEDIA_SIGNING_SECRET;
  else process.env.MEDIA_SIGNING_SECRET = original;
});

describe('API startup configuration', () => {
  it('fails with an explicit error when the media signing secret is missing', async () => {
    delete process.env.MEDIA_SIGNING_SECRET;
    await expect(register()).rejects.toThrow(
      'MEDIA_SIGNING_SECRET is required before the API server can start.',
    );
  });
});
