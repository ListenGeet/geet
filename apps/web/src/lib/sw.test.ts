import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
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
const cdnRoot = resolve(process.cwd(), '../../apps/cdn-assets/public');

function listImageAssets(directory: string, prefix = ''): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const relative = join(prefix, entry.name).replaceAll('\\', '/');
    if (entry.isDirectory()) return listImageAssets(resolve(directory, entry.name), relative);
    return /\.(png|jpe?g|webp|gif|svg|ico|avif)$/i.test(entry.name) ? [`/${relative}`] : [];
  });
}

describe('sw.js', () => {
  it('uses the v8 shell cache and keeps the other cache names', () => {
    expect(sw).toContain("const SHELL = 'geet-shell-v8'");
    expect(sw).not.toContain('geet-shell-v3');
    for (const n of ['geet-audio-v1', 'geet-covers-v1', 'geet-pages-v2', 'geet-data-v2'])
      expect(sw).toContain(n);
  });

  it('precaches both white wordmarks', () => {
    expect(cdnPrecaches).toContain('/brand/geet-wordmark-white.png');
    expect(cdnPrecaches).toContain('/brand/geet-wordmark-white-bars.png');
  });

  it('precaches only files that exist, or install fails', () => {
    expect(localPrecaches.length).toBeGreaterThan(1);
    for (const path of localPrecaches)
      expect(existsSync(resolve(pub, path.slice(1))), path).toBe(true);
    expect(cdnPrecaches.length).toBeGreaterThan(5);
    for (const path of cdnPrecaches)
      expect(existsSync(resolve(cdnRoot, path.slice(1))), path).toBe(true);
    for (const path of listImageAssets(cdnRoot)) {
      if (path !== '/og/geet-default.jpg') expect(cdnPrecaches).toContain(path);
    }
  });

  it('caches listed CDN image paths cache-first', () => {
    expect(sw).toContain('SHARED_ASSETS.includes(url.pathname)');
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
