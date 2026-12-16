// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { NextResponse } from 'next/server';
import nextConfig from '../next.config';
import robots from './app/robots';
import { isPublicPath, noindex } from './lib/guard';

const tag = 'noindex, nofollow, noarchive, nosnippet';

describe('noindex and security headers', () => {
  it('sets them on every path', async () => {
    const rules = await nextConfig.headers!();
    expect(rules).toHaveLength(1);
    expect(rules[0]!.source).toBe('/:path*');
    const headers = Object.fromEntries(rules[0]!.headers.map((h) => [h.key, h.value]));
    expect(headers['X-Robots-Tag']).toBe(tag);
    expect(headers['X-Frame-Options']).toBe('DENY');
    expect(headers['Referrer-Policy']).toBe('no-referrer');
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['Content-Security-Policy']).toContain("frame-ancestors 'none'");
    expect(headers['Content-Security-Policy']).not.toContain('google');
  });

  it('sets the robots header on proxy responses, redirects included', () => {
    for (const response of [
      NextResponse.next(),
      NextResponse.redirect('https://admin.listengeet.com/sign-in'),
    ])
      expect(noindex(response).headers.get('X-Robots-Tag')).toBe(tag);
  });

  it('disallows all crawling and lists no sitemap', () => {
    expect(robots()).toEqual({ rules: { userAgent: '*', disallow: '/' } });
  });
});

describe('proxy guard', () => {
  it('leaves only sign-in, robots and pass-through paths public', () => {
    for (const path of ['/sign-in', '/sign-in/factor-one', '/robots.txt', '/api/me'])
      expect(isPublicPath(path)).toBe(true);
    for (const path of ['/', '/sign-inx', '/reports', '/admin'])
      expect(isPublicPath(path)).toBe(false);
  });
});
