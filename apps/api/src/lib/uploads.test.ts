import { afterEach, describe, expect, it, vi } from 'vitest';
import { mayUpload } from './uploads';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('upload access', () => {
  it.each(['user', 'uploader', 'admin'] as const)(
    'allows signed-in %s accounts regardless of the legacy mode',
    (role) => {
      vi.stubEnv('UPLOAD_MODE', 'admin');
      expect(mayUpload({ role })).toBe(true);
    },
  );
});
