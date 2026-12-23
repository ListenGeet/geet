let memo = null;
let inflight = null;

async function b2Auth(env, force = false) {
  if (!force && memo && memo.exp > Date.now()) return memo.data;
  if (inflight) return inflight;
  inflight = (async () => {
    const response = await fetch('https://api.backblazeb2.com/b2api/v3/b2_authorize_account', {
      headers: { Authorization: `Basic ${btoa(`${env.B2_KEY_ID}:${env.B2_APP_KEY}`)}` },
    });
    if (!response.ok) throw new Error(`b2 auth failed: ${response.status}`);
    const result = await response.json();
    const data = { token: result.authorizationToken, base: result.apiInfo.storageApi.downloadUrl };
    memo = { data, exp: Date.now() + 6 * 60 * 60 * 1000 };
    return data;
  })();
  try {
    return await inflight;
  } finally {
    inflight = null;
  }
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': 'Range',
  'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges',
  'Access-Control-Max-Age': '86400',
};

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
// Keep public paths aligned with the top-level folders served from the B2 bucket.
const PUBLIC_KEY = new RegExp(
  `^(covers/${UUID}\\.jpg|tracks/${UUID}/preview\\.m4a|(artists|promos)/[A-Za-z0-9._/-]+)$`,
  'i',
);
const FULL_KEY = new RegExp(`^tracks/${UUID}/full\\.m4a$`, 'i');

const deny = (status, message) =>
  new Response(message, { status, headers: { ...CORS, 'Cache-Control': 'no-store' } });

const MAX_MEDIA_PASS_SECONDS = 30 * 60;

export async function verifyMediaPass(token, secret, nowSeconds = Math.floor(Date.now() / 1000)) {
  const [expStr, sig] = (token || '').split('.');
  const exp = Number(expStr);
  if (
    !secret ||
    !sig ||
    !Number.isSafeInteger(exp) ||
    exp <= nowSeconds ||
    exp - nowSeconds > MAX_MEDIA_PASS_SECONDS
  )
    return false;
  try {
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const bytes = Uint8Array.from(atob(sig.replace(/-/g, '+').replace(/_/g, '/')), (char) =>
      char.charCodeAt(0),
    );
    return await crypto.subtle.verify('HMAC', key, bytes, new TextEncoder().encode(`media.${exp}`));
  } catch {
    return false;
  }
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method !== 'GET' && request.method !== 'HEAD')
      return deny(405, 'Method not allowed');

    const url = new URL(request.url);
    let key;
    try {
      key = decodeURIComponent(url.pathname.replace(/^\/+/, ''));
    } catch {
      return deny(400, 'Bad path');
    }
    if (!key || key.includes('..') || key.includes('\\')) return deny(404, 'Not found');

    const isFull = FULL_KEY.test(key);
    if (!isFull && !PUBLIC_KEY.test(key)) return deny(404, 'Not found');
    if (
      isFull &&
      !(await verifyMediaPass(
        url.searchParams.get('t'),
        env.MEDIA_SIGNING_SECRET,
        Math.floor(Date.now() / 1000),
      ))
    ) {
      return deny(403, 'Forbidden');
    }

    const range = request.headers.get('Range');
    const init = {
      method: request.method,
      headers: range ? { Range: range } : {},
      cf: {
        cacheEverything: true,
        cacheTtlByStatus: { '200-299': 86400, '400-599': 0 },
        cacheKey: `https://media.listengeet.com/${key}`,
      },
    };

    let response;
    try {
      const build = ({ token, base }) =>
        `${base}/file/${env.B2_BUCKET}/${encodeURI(key)}?Authorization=${token}`;
      response = await fetch(build(await b2Auth(env)), init);
      if (response.status === 401) response = await fetch(build(await b2Auth(env, true)), init);
    } catch (error) {
      return deny(502, error instanceof Error ? error.message : 'B2 request failed');
    }

    const headers = new Headers(response.headers);
    headers.delete('Set-Cookie');
    for (const name of [...headers.keys()]) if (name.startsWith('x-bz-')) headers.delete(name);
    headers.set('Accept-Ranges', 'bytes');
    headers.set('Referrer-Policy', 'no-referrer');
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set(
      'Cache-Control',
      !response.ok ? 'no-store' : isFull ? 'private, max-age=86400' : 'public, max-age=86400',
    );
    for (const [name, value] of Object.entries(CORS)) headers.set(name, value);

    return new Response(response.body, { status: response.status, headers });
  },
};
