// Service Worker simples: pré-cache do app e "stale-while-revalidate".
// Ao publicar mudanças, incremente VERSAO para forçar atualização do cache.
const VERSAO = 'radioprot-v1';
const ARQUIVOS = [
  './', 'index.html', 'manifest.json', 'css/style.css',
  'js/store.js', 'js/app.js', 'js/modulos/prazos.js', 'js/modulos/tarefas.js',
  'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req).then(cache => {
      const rede = fetch(req).then(res => {
        if (res.ok) { const copia = res.clone(); caches.open(VERSAO).then(c => c.put(req, copia)); }
        return res;
      }).catch(() => cache || caches.match('index.html'));
      return cache || rede;
    })
  );
});
