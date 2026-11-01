/* Listengeet service worker: offline audio (with Range support), static asset cache, offline fallback page. */
const AUDIO = 'listengeet-audio-v1';
const SHELL = 'listengeet-shell-v1';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(['/offline.html', '/icons/icon-192.png'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

async function serveOfflineAudio(req, id) {
  const cache = await caches.open(AUDIO);
  const res = await cache.match('/offline-audio/' + id);
  if (!res) return new Response('Not saved on this device', { status: 404 });
  const buf = await res.arrayBuffer();
  const base = { 'Content-Type': 'audio/mp4', 'Accept-Ranges': 'bytes' };
  const range = req.headers.get('range');
  if (!range) return new Response(buf, { status: 200, headers: { ...base, 'Content-Length': String(buf.byteLength) } });
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  let start = m && m[1] ? parseInt(m[1], 10) : 0;
  let end = m && m[2] ? parseInt(m[2], 10) : buf.byteLength - 1;
  end = Math.min(end, buf.byteLength - 1);
  if (start > end) return new Response('', { status: 416, headers: { 'Content-Range': 'bytes */' + buf.byteLength } });
  const part = buf.slice(start, end + 1);
  return new Response(part, { status: 206, headers: { ...base, 'Content-Length': String(part.byteLength), 'Content-Range': `bytes ${start}-${end}/${buf.byteLength}` } });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith('/offline-audio/')) {
    e.respondWith(serveOfflineAudio(req, url.pathname.split('/').pop()));
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('/offline.html')));
    return;
  }
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/icons/')) {
    e.respondWith(caches.open(SHELL).then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    }));
  }
});
