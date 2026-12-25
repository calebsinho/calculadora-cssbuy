// Con internet trae siempre la última versión; sin internet usa la copia guardada.
const C = 'cssbuy-1';
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'])));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Los precios en vivo no se guardan: sin internet la página usa el último y lo aclara.
  if (/binance|er-api|dolarapi|cssbuy\.com$/.test(new URL(e.request.url).hostname)) return;
  // 'no-cache' le pregunta al servidor si hay una versión nueva en vez de usar la guardada.
  const req = e.request.mode === 'navigate' ? new Request(e.request.url, { cache: 'no-cache' }) : e.request;
  e.respondWith(fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(C).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || Response.error()));
});
