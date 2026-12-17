// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import nextConfig from '../next.config';
const sitemapSource = ['./app/sitemap.xml/route.ts', './app/sitemap/[id]/route.ts']
  .map((path) => readFileSync(new URL(path, import.meta.url), 'utf8'))
  .join('\n');

describe('admin moved to its own subdomain', () => {
  it('redirects /admin temporarily', async () => {
    const redirects = await nextConfig.redirects!();
    expect(redirects).toContainEqual({
      source: '/admin',
      destination: 'https://admin.listengeet.com',
      permanent: false,
    });
    expect(redirects).toContainEqual({
      source: '/admin/:path*',
      destination: 'https://admin.listengeet.com/:path*',
      permanent: false,
    });
  });

  it('keeps admin out of the sitemap', () => {
    expect(sitemapSource).not.toContain('admin');
  });
});
