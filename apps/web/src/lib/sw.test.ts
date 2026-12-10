import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const pub = resolve(process.cwd(), 'public');
const sw = readFileSync(resolve(pub, 'sw.js'), 'utf8');
const install = sw.slice(
  sw.indexOf("addEventListener('install'"),
  sw.indexOf("addEventListener('activate'"),
);
const sharedAssets = sw.slice(
  sw.indexOf('const SHARED_ASSETS = ['),
  sw.indexOf('];', sw.indexOf('const SHARED_ASSETS = [')),
);
const localPrecaches = [...install.matchAll(/'(\/[^']+)'/g)].map((m) => m[1] as string);
const cdnPrecaches = [...sharedAssets.matchAll(/'(\/[^']+)'/g)].map((m) => m[1] as string);

describe('sw.js', () => {
  it('uses the v6 shell cache and keeps the other cache names', () => {
    expect(sw).toContain("const SHELL = 'geet-shell-v6'");
    expect(sw).not.toContain('geet-shell-v3');
    for (const n of ['geet-audio-v1', 'geet-covers-v1', 'geet-pages-v2', 'geet-data-v2'])
      expect(sw).toContain(n);
  });

  it('precaches both white wordmarks', () => {
    expect(cdnPrecaches).toContain('/brand/geet-wordmark-white.png');
    expect(cdnPrecaches).toContain('/brand/geet-wordmark-white-bars.png');
  });

  it('precaches only files that exist, or install fails', () => {
    expect(localPrecaches.length).toBeGreaterThan(5);
    for (const path of localPrecaches)
      expect(existsSync(resolve(pub, path.slice(1))), path).toBe(true);
    expect(cdnPrecaches.length).toBeGreaterThan(5);
    for (const path of cdnPrecaches)
      expect(
        existsSync(resolve(process.cwd(), '../../apps/cdn-assets/public', path.slice(1))),
        path,
      ).toBe(true);
  });

  it('serves /brand/ cache-first like /icons/', () => {
    expect(sw).toContain("url.pathname.startsWith('/brand/')");
  });

  it('caches CORS-enabled CDN illustrations and wordmarks for offline use', () => {
    expect(sw).toContain('url.origin !== self.location.origin');
    expect(sw).toContain("mode: 'cors', credentials: 'omit'");
    expect(sw).toContain("response.type !== 'opaque'");
  });

  it('falls back to /offline.html and not to the home page shell', () => {
    expect(sw).toContain("caches.match('/offline.html')");
    expect(sw).not.toContain("cache.match('/'");
  });

  it('waits for a user reload before activating an update', () => {
    expect(sw).toContain("event.data?.type === 'SKIP_WAITING'");
    expect(install).not.toContain('skipWaiting');
  });
});
