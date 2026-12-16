const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const MEDIA_KEY = new RegExp(
  `^(?:covers/${UUID}\\.jpg|tracks/${UUID}/(?:preview|full)\\.m4a)$`,
  'i',
);
const MAX_PASS_SECONDS = 30 * 60;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Range, If-Range, If-None-Match',
  'Access-Control-Expose-Headers': 'Accept-Ranges, Content-Length, Content-Range, ETag',
};

function decodeBase64Url(value) {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  try {
    return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

function equalBytes(left, right) {
  if (!left || left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index++) mismatch |= left[index] ^ right[index];
  return mismatch === 0;
}

export async function verifyMediaPass(token, secret, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (!secret || typeof token !== 'string') return false;
  const match = /^([0-9]{10})\.([A-Za-z0-9_-]{43})$/.exec(token);
  if (!match) return false;
  const expiresAt = Number(match[1]);
  if (expiresAt <= nowSeconds || expiresAt > nowSeconds + MAX_PASS_SECONDS) return false;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const expected = new Uint8Array(
    await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`media.${expiresAt}`)),
  );
  return equalBytes(decodeBase64Url(match[2]), expected);
}

function response(body, status, extra = {}) {
  return new Response(body, {
    status,
    headers: { ...corsHeaders, ...extra },
  });
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return response(null, 204);
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return response('Method not allowed', 405, { Allow: 'GET, HEAD, OPTIONS' });
    }

    const url = new URL(request.url);
    let key;
    try {
      key = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
    } catch {
      return response('Not found', 404);
    }
    if (!MEDIA_KEY.test(key)) return response('Not found', 404);
    if (key.startsWith('tracks/') && key.endsWith('/full.m4a')) {
      if (!env.MEDIA_SIGNING_SECRET) return response('Media signing is unavailable', 503);
      if (!(await verifyMediaPass(url.searchParams.get('t'), env.MEDIA_SIGNING_SECRET))) {
        return response('Forbidden', 403, { 'Cache-Control': 'no-store' });
      }
    }
    if (!env.MEDIA_BUCKET) return response('Media storage is unavailable', 503);

    let object;
    try {
      object = await env.MEDIA_BUCKET.get(key, { range: request.headers });
    } catch (error) {
      console.error(
        '[media] object read failed:',
        error instanceof Error ? error.message : 'unknown',
      );
      return response('Media is unavailable', 502);
    }
    if (!object) return response('Not found', 404);

    const headers = new Headers(corsHeaders);
    object.writeHttpMetadata?.(headers);
    headers.set('Accept-Ranges', 'bytes');
    if (object.httpEtag) headers.set('ETag', object.httpEtag);
    headers.set(
      'Content-Type',
      object.httpMetadata?.contentType ??
        (key.endsWith('.m4a') ? 'audio/mp4' : key.endsWith('.png') ? 'image/png' : 'image/jpeg'),
    );
    const fullTrack = key.startsWith('tracks/') && key.endsWith('/full.m4a');
    headers.set(
      'Cache-Control',
      fullTrack ? 'private, no-store' : 'public, max-age=86400, stale-while-revalidate=604800',
    );
    const range = object.range;
    if (range) {
      headers.set('Content-Length', String(range.length));
      headers.set(
        'Content-Range',
        `bytes ${range.offset}-${range.offset + range.length - 1}/${object.size}`,
      );
    } else {
      headers.set('Content-Length', String(object.size));
    }
    return new Response(request.method === 'HEAD' ? null : object.body, {
      status: range ? 206 : 200,
      headers,
    });
  },
};
