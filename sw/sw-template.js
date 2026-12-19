/* OptiMIST Monday — Service Worker (généré à la construction, ne pas modifier dist/sw.js).
 * Stratégie :
 *  - pré-cache de TOUTE l'application (interface, JS, CSS, icônes, bibliothèques de contenus intégrées au JS) ;
 *  - réponses servies depuis le cache (fonctionnement hors ligne complet) ;
 *  - nouvelle version installée en arrière-plan, activée uniquement à la demande (« Mettre à jour ») ;
 *  - aucune donnée utilisateur ici : IndexedDB n'est jamais touchée par le Service Worker.
 */
const VERSION = '__SW_VERSION__';
const PREFIX = 'optimist-monday-';
const CACHE = PREFIX + VERSION;
const PRECACHE = "__PRECACHE_URLS__";

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' })))),
  );
  // Pas de skipWaiting automatique : la mise à jour attend l'accord de l'utilisateur.
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data && event.data.type === 'GET_VERSION' && event.ports && event.ports[0]) event.ports[0].postMessage(VERSION);
});

async function handleFetch(request) {
  const cache = await caches.open(CACHE);
  if (request.mode === 'navigate') {
    // Application monopage : toujours l'index pré-caché (hors ligne compris)
    const shell = (await cache.match('./index.html', { ignoreVary: true })) || (await cache.match('./', { ignoreVary: true }));
    if (shell) return shell;
    return fetch(request);
  }
  const cached = await cache.match(request, { ignoreSearch: true, ignoreVary: true });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === 'basic') cache.put(request, response.clone());
    return response;
  } catch (e) {
    return new Response('', { status: 504, statusText: 'Hors ligne' });
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/version.json')) return; // toujours réseau
  event.respondWith(handleFetch(request));
});
