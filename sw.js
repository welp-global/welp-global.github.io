const VERSION = 'welp-v7';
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

function cacheFirst(request) {
  return caches.match(request).then(hit => {
    if (hit) return hit;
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
    event.respondWith(caches.match(request.url).then(hit => hit || fetch(request)));
    return;
  }
  event.respondWith(cacheFirst(request));
});

self.addEventListener('message', event => {
  if (!event.data || event.data.type !== 'offline') return;
  const src = event.source;
  const say = m => { try { src.postMessage(m); } catch (e) {} };
  event.waitUntil(
    fetch('offline.json', { cache: 'no-cache' }).then(r => r.json()).then(list =>
      caches.open(VERSION).then(cache => {
        let done = 0, bad = 0;
        return Promise.all(list.map(url =>
          fetch(url, { cache: 'no-cache' })
            .then(r => { if (!r.ok) throw new Error(); return cache.put(url, r); })
            .catch(() => { bad++; })
            .then(() => { done++; say({ type: 'offline', done, total: list.length, bad }); })
        ));
      })
    ).catch(() => say({ type: 'offline', fail: true }))
  );
});
