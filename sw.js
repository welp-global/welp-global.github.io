const VERSION = 'welp-2026-12-11-1322';
const CORE = [
  './',
  'index.html',
  'home.html',
  'manifest.webmanifest',
  'favicon.svg',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
  'fonts/fonts.css',
  'i18n/interface/en.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION)
      .then(cache => Promise.allSettled(CORE.map(url => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function store(request, response) {
  if (response && response.ok && response.status === 200) {
    const copy = response.clone();
    caches.open(VERSION).then(cache => cache.put(request, copy));
  }
  return response;
}

function networkFirst(request) {
  return fetch(request, { cache: 'no-cache' })
    .then(response => store(request, response))
    .catch(() => caches.match(request, { ignoreSearch: true }).then(hit => hit || caches.match('home.html')));
}

function ranged(request, hit) {
  const range = request.headers.get('range');
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!m || hit.status !== 200) return hit;
  return hit.arrayBuffer().then(buf => {
    const size = buf.byteLength;
    const start = m[1] === '' ? Math.max(0, size - Number(m[2])) : Number(m[1]);
    const end = m[1] === '' || m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
    return new Response(buf.slice(start, end + 1), {
      status: 206,
      headers: {
        'Content-Type': hit.headers.get('Content-Type') || 'audio/mpeg',
        'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
        'Content-Length': String(end - start + 1)
      }
    });
  });
}

function cacheFirst(request) {
  return caches.match(request).then(hit => {
    if (hit) return ranged(request, hit);
    return fetch(request).then(response => store(request, response));
  });
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;

  const isCode = request.mode === 'navigate' || /\.(html|js|css|webmanifest)$/i.test(url.pathname) || url.pathname.endsWith('/');
  if (isCode) {
    event.respondWith(networkFirst(request));
    return;
  }
  if (request.headers.has('range')) {
    event.respondWith(caches.match(request.url).then(hit => hit ? ranged(request, hit) : fetch(request)));
    return;
  }
  event.respondWith(cacheFirst(request));
});

self.addEventListener('message', event => {
  if (!event.data || event.data.type !== 'offline') return;
  const src = event.source;
  const say = m => { try { src.postMessage(m); } catch (e) {} };
  event.waitUntil(
    fetch('offline.json', { cache: 'no-cache' }).then(r => r.json()).then(all => {
      const lang = String(event.data.lang || '');
      const list = all.filter(u => { const m = /^i18n\/([a-z0-9]+)\/([a-z]+)\.js$/.exec(u); return !m || m[2] === lang || (m[1] === 'legal' && (m[2] === 'index' || m[2] === 'en')); });
      return list;
    }).then(list =>
      caches.open(VERSION).then(cache => {
        let done = 0, bad = 0;
        return Promise.all(list.map(url =>
          fetch(url, { cache: 'no-cache' })
            .then(r => { if (r.status === 404) return; if (!r.ok) throw new Error(); return cache.put(url, r); })
            .catch(() => { bad++; })
            .then(() => { done++; say({ type: 'offline', done, total: list.length, bad, version: VERSION }); })
        ));
      })
    ).catch(() => say({ type: 'offline', fail: true }))
  );
});
