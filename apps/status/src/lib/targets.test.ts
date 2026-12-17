import { describe, expect, it } from 'vitest';
import { getTargets } from './targets';

describe('getTargets', () => {
  const targets = getTargets({});

  it('watches the website, API, media, docs and developer docs', () => {
    expect(targets.map((target) => target.id)).toEqual(['web', 'api', 'cdn', 'docs', 'developers']);
  });

  it('has unique ids and valid https URLs', () => {
    expect(new Set(targets.map((target) => target.id)).size).toBe(targets.length);
    for (const target of targets) {
      expect(new URL(target.url).protocol).toBe('https:');
      expect(target.name.length).toBeGreaterThan(2);
      expect(target.degradedMs).toBeGreaterThan(0);
      expect(target.expectStatus).toBe(200);
    }
  });

  it('checks the API through its health endpoint and reads the JSON', () => {
    const api = targets.find((target) => target.id === 'api');
    expect(api?.url).toMatch(/\/api\/health$/);
    expect(api?.json).toBe(true);
  });

  it('lets an environment variable override one URL', () => {
    const overridden = getTargets({ STATUS_API_URL: 'https://staging.example.test/api/health' });
    expect(overridden.find((target) => target.id === 'api')?.url).toBe(
      'https://staging.example.test/api/health',
    );
    expect(overridden.find((target) => target.id === 'web')?.url).toBe('https://listengeet.com');
  });

  it('ignores blank overrides', () => {
    expect(getTargets({ STATUS_WEB_URL: '   ' }).find((target) => target.id === 'web')?.url).toBe(
      'https://listengeet.com',
    );
  });
});
