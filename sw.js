'use strict';
/* Déclic hors ligne. Toutes les applications partagent la même adresse : celle-ci ne touche qu'à ses propres caches. */
const APP = 'declic';
const VERSION = 'v2'; // à augmenter à chaque livraison, comme VERSION_APP dans app.js
const CACHE = `${APP}-${VERSION}`;
const PROPRES = new RegExp(`^${APP}-v\\d+$`);
const FICHIERS = ['./', 'index.html', 'styles.css', 'outils.js', 'catalogue.js', 'annexes.js', 'voyage-france.js', 'cartes-france.js', 'voyage-suisse.js', 'cartes-suisse.js',
  'verbes.js', 'repliques.js', 'personnages.js', 'enluminures.js', 'icones.js', 'moteur.js', 'seance.js', 'jeux.js', 'camera.js', 'app.js',
  'manrope.woff2', 'almendra.woff2', 'josefin.woff2', 'patrick.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all(FICHIERS.map(async (f) => {
      const r = await fetch(`${f}?v=${VERSION}`, { cache: 'reload' });
      if (!r.ok) throw new Error(`Téléchargement impossible : ${f}`);
      await cache.put(f, r);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const cles = await caches.keys();
    await Promise.all(cles.filter((k) => PROPRES.test(k) && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const options = { ignoreSearch: true, cacheName: CACHE };
    const garde = await caches.match(e.request, options);
    if (garde) return garde;
    try { return await fetch(e.request); } catch (err) {
      if (e.request.mode === 'navigate') {
        const debut = await caches.match('index.html', options);
        if (debut) return debut;
      }
      throw err;
    }
  })());
});
