// Corre à parte da app, entre ela e a rede (um "service worker"). Guarda os ficheiros no telemóvel, para abrir sem rede.
// Os valores entre __ são preenchidos no build, em vite.config.ts.
const GUARDADOS = 'pelada-__VERSAO__';
const FICHEIROS = __FICHEIROS__;

self.addEventListener('install', (e) => {
  // Ou ficam todos ou nenhum: nunca há meia versão.
  e.waitUntil(caches.open(GUARDADOS).then((c) => c.addAll(FICHEIROS.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('pelada-') && n !== GUARDADOS).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// Uma versão nova espera até a app dizer que pode entrar: ver atualizar.ts.
self.addEventListener('message', (e) => { if (e.data === 'entrar') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const pedido = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(GUARDADOS).then((c) => c.match(pedido, { ignoreSearch: true })).then((r) => r ?? fetch(e.request)));
});
