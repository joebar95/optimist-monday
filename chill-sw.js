// Service Worker limité au dossier /monday-chill/ : met en cache l'interface.
// La musique n'est jamais mise en cache ici : elle reste dans IndexedDB.
const CACHE = 'monday-chill-v1';
const FILES = ['./', './index.html', './chill-app.js', './chill-logic.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('monday-chill-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r ||
    fetch(e.request).then(resp => { const copy = resp.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return resp; })));
});
