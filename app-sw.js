// The installed game: always the newest files when there is internet, and what you played last when there is none.
const NAME = 'shed-web-1', HERE = new URL('./', location).href, THREE = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
const OURS = /^(hub|cricket|bowling|tennis|baseball|tabletennis|darts|bowls|sports|tools\/icons)\//;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || q.headers.has('range')) return;
  const u = new URL(q.url), three = q.url.startsWith(THREE); if (!three && !(q.url.startsWith(HERE) && OURS.test(q.url.slice(HERE.length)))) return;
  const key = u.origin + u.pathname;
  e.respondWith((async () => {
    const c = await caches.open(NAME); if (three) { const old = await c.match(key); if (old) return old; } // this one never changes
    try {
      const r = await fetch(q);
      if (r.ok && r.type !== 'opaque') { const copy = r.clone(); e.waitUntil((async () => { const old = await c.match(key), tag = r.headers.get('etag'); if (!old || !tag || old.headers.get('etag') !== tag) await c.put(key, copy); })().catch(() => { /* full up: it still plays, with internet */ })); }
      return r;
    } catch (err) { const old = await c.match(key); if (old) return old; throw err; }
  })());
});
