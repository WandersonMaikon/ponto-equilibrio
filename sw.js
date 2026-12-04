// Service worker — funciona offline (BL-03).
// Estratégia: stale-while-revalidate. Responde do cache na hora e atualiza em
// segundo plano.
// Versão nova (BL-14): o SW novo instala e ESPERA. O app mostra "Nova versão
// disponível · Atualizar"; ao tocar, o app manda 'skip-waiting' e recarrega.
// Ao adicionar ou mudar um arquivo do app, inclua-o em ASSETS e rode
// `npm run sw:version` (tests/sw.test.js confere as duas coisas).

const VERSION = 'pe-cb1538acee';

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/app.css',
  './assets/fonts/inter-latin-wght-normal.woff2',
  './assets/fonts/plus-jakarta-sans-latin-wght-normal.woff2',
  './assets/icons/icon.svg',
  './assets/icons/favicon-32.png',
  './assets/icons/apple-touch-icon.png',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './src/main.js',
  './src/core/format.js',
  './src/core/pricing.js',
  './src/core/summary.js',
  './src/state/storage.js',
  './src/ui/dom.js',
  './src/ui/ingredients.js',
  './src/ui/results.js',
  './src/ui/share.js',
  './src/ui/toast.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      // cache: 'reload' ignora o cache HTTP do navegador: a versão nova baixa os arquivos novos.
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })))),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const cached = await cache.match(request, { ignoreSearch: true });
      const network = fetch(request)
        .then((response) => {
          if (response.ok) cache.put(request, response.clone());
          return response;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(network);
        return cached;
      }
      const fresh = await network;
      if (fresh) return fresh;
      if (request.mode === 'navigate') return cache.match('./index.html');
      return Response.error();
    }),
  );
});
