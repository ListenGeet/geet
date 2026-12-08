import { describe, expect, it } from 'vitest';
import { isNonProductionSite } from './site';

describe('isNonProductionSite', () => {
  it('is true for local and preview deployments', () => {
    expect(isNonProductionSite('http://localhost:3000')).toBe(true);
    expect(isNonProductionSite('https://preview-geet.vercel.app')).toBe(true);
  });
  it('is false for production and for nothing', () => {
    expect(isNonProductionSite('https://listengeet.com')).toBe(false);
    expect(isNonProductionSite(undefined)).toBe(false);
    expect(isNonProductionSite('not a url')).toBe(false);
  });
});
