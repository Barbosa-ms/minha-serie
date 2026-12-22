const SHELL = 'shell-v2', IMAGES = 'exemplos-v1';
const FILES = ['./', 'index.html', 'styles.css', 'data.js', 'app.js', 'share.js', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(SHELL).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== SHELL && k !== IMAGES).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.hostname === 'raw.githubusercontent.com') {
    // Fotos de exemplo: guarda na primeira vez e depois funciona sem internet
    e.respondWith(caches.open(IMAGES).then(async c => {
      const hit = await c.match(url.href);
      if (hit) return hit;
      const res = await fetch(e.request);
      if (res.ok) c.put(url.href, res.clone());
      return res;
    }));
  } else if (url.origin === location.origin) {
    // Arquivos do app: rede primeiro para receber atualizações, cópia local se estiver sem sinal
    e.respondWith(fetch(e.request).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(SHELL).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true })));
  }
});
