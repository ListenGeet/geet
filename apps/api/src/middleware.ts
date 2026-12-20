import { NextResponse } from 'next/server';

export function middleware(request: Request) {
  const url = new URL(request.url);
  if (url.hostname !== 'mcp.listengeet.com') return NextResponse.next();
  const allowed = new Set([
    '/',
    '/mcp',
    '/.well-known/oauth-protected-resource',
    '/.well-known/oauth-protected-resource/mcp',
    '/.well-known/oauth-authorization-server',
    '/register',
    '/authorize',
    '/token',
    '/revoke',
  ]);
  if (!allowed.has(url.pathname)) {
    return new NextResponse('Not found', {
      status: 404,
      headers: { 'X-Robots-Tag': 'noindex', 'Cache-Control': 'no-store' },
    });
  }
  return NextResponse.next();
}
