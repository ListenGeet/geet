import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse, type NextRequest } from 'next/server';
import { slugWithId } from '@geet/shared';

type LegacyEntity =
  | { kind: 'song'; value: string }
  | { kind: 'artist'; value: string }
  | { kind: 'album'; value: string };

function decodeSegment(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

function isCanonicalSegment(value: string) {
  return /^.+-[a-z0-9]{12}$/.test(value);
}

function legacyEntity(pathname: string): LegacyEntity | null {
  const song = pathname.match(/^\/t\/([^/]+)\/?$/);
  if (song) {
    const value = decodeSegment(song[1]!);
    return value ? { kind: 'song', value } : null;
  }

  const artist = pathname.match(/^\/artist\/([^/]+)\/?$/);
  if (artist) {
    const value = decodeSegment(artist[1]!);
    return value && !isCanonicalSegment(value) ? { kind: 'artist', value } : null;
  }

  const album = pathname.match(/^\/album\/([^/]+)\/?$/);
  if (album) {
    const value = decodeSegment(album[1]!);
    return value && !isCanonicalSegment(value) ? { kind: 'album', value } : null;
  }

  return null;
}

function legacyLookupUrl(api: string, entity: LegacyEntity) {
  const key = encodeURIComponent(entity.value);
  switch (entity.kind) {
    case 'song':
      return `${api}/api/tracks/${key}`;
    case 'artist':
      return `${api}/api/artists/${key}`;
    case 'album':
      return `${api}/api/albums/${key}`;
  }
}

function canonicalPath(entity: LegacyEntity, payload: unknown): string {
  if (!payload || typeof payload !== 'object') throw new Error('Invalid SEO redirect lookup.');
  const record = payload as Record<string, unknown>;

  if (entity.kind === 'song') {
    const track = record.track;
    if (!track || typeof track !== 'object')
      throw new Error('Song redirect lookup is missing track.');
    const { title, publicId } = track as Record<string, unknown>;
    if (typeof title !== 'string' || typeof publicId !== 'string')
      throw new Error('Song redirect lookup is missing its title or public ID.');
    return `/song/${slugWithId(title, publicId)}`;
  }

  const { id } = record;
  if (typeof id !== 'string') throw new Error('Entity redirect lookup is missing its ID.');
  if (entity.kind === 'artist') {
    if (typeof record.name !== 'string')
      throw new Error('Artist redirect lookup is missing its name.');
    return `/artist/${slugWithId(record.name, id)}`;
  }

  if (typeof record.title !== 'string')
    throw new Error('Album redirect lookup is missing its title.');
  return `/album/${slugWithId(record.title, id)}`;
}

const removedSongHtml =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Song removed | Geet</title></head><body><main><h1>This song is no longer available</h1><p>This song has been removed from Geet.</p><a href="/">Go to Geet</a> · <a href="/search">Search songs</a></main></body></html>';

export async function handleSeoRedirects(request: NextRequest) {
  const hostname = request.nextUrl.hostname.toLowerCase();
  const noindex = process.env.VERCEL_ENV !== 'production' || hostname.endsWith('.vercel.app');
  const response = NextResponse.next();
  if (noindex) response.headers.set('X-Robots-Tag', 'noindex, nofollow');

  const isPageRequest = request.method === 'GET' || request.method === 'HEAD';
  const isWww = hostname === 'www.listengeet.com';
  const entity = isPageRequest ? legacyEntity(request.nextUrl.pathname) : null;
  const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '');

  if (entity && api) {
    const forwardedHeaders = new Headers();
    for (const key of ['x-forwarded-for', 'x-real-ip']) {
      const value = request.headers.get(key);
      if (value) forwardedHeaders.set(key, value);
    }
    const lookup = await fetch(legacyLookupUrl(api, entity), {
      method: 'GET',
      headers: forwardedHeaders,
      cache: 'no-store',
    });

    if (entity.kind === 'song' && lookup.status === 410) {
      return new Response(request.method === 'HEAD' ? null : removedSongHtml, {
        status: 410,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      });
    }
    if (lookup.status !== 404 && !lookup.ok) {
      const headers = new Headers();
      const retryAfter = lookup.headers.get('Retry-After');
      if (retryAfter) headers.set('Retry-After', retryAfter);
      if (noindex) headers.set('X-Robots-Tag', 'noindex, nofollow');
      return new Response(null, { status: lookup.status, headers });
    }
    if (lookup.ok) {
      const url = new URL(request.url);
      if (isWww) {
        url.hostname = 'listengeet.com';
        url.pathname = url.pathname.replace(/\/+$/, '') || '/';
      }
      url.pathname = canonicalPath(entity, await lookup.json());
      const redirect = NextResponse.redirect(url, 301);
      if (noindex) redirect.headers.set('X-Robots-Tag', 'noindex, nofollow');
      return redirect;
    }
  }

  if (isPageRequest && isWww) {
    const url = new URL(request.url);
    url.hostname = 'listengeet.com';
    url.pathname = url.pathname.replace(/\/+$/, '') || '/';
    const redirect = NextResponse.redirect(url, 301);
    if (noindex) redirect.headers.set('X-Robots-Tag', 'noindex, nofollow');
    return redirect;
  }

  return response;
}

export default clerkMiddleware(async (_auth, request: NextRequest) => handleSeoRedirects(request));

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
    '/__clerk/(.*)',
  ],
};
