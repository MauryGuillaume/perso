/* sw.js — service worker de Soleilis (socle PWA). CHANGER LA VERSION À CHAQUE LIVRAISON, sinon les téléphones gardent l'ancienne app. */
const VERSION = 'soleilis-v1.0.0';
const FICHIERS = ['./', 'index.html', 'univers.css', 'charte.css', 'style.css', 'polices/inter.woff2', 'lib/suncalc.js',
  'soleilis-calculs.js', 'soleilis-donnees.js', 'rappels.js', 'ecran-commun.js', 'ecran-aujourdhui.js', 'ecran-boussole.js',
  'ecran-calendrier.js', 'ecran-lieux.js', 'ecran-reglages.js', 'app.js', 'manifest.webmanifest', 'icone.svg', 'icone-180.png', 'icone-192.png', 'icone-512.png'];
// villes.js (communes de France, ≈ 1,3 Mo) n'est pas téléchargé à l'installation : il est mis en cache à la première recherche.
const A_LA_DEMANDE = ['villes.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(cles => Promise.all(cles.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // API : toujours le réseau (jamais de données en cache : elles peuvent être personnelles)
  if (url.pathname.startsWith('/api/')) return;
  // Fichiers de l'app : le cache d'abord, puis le réseau ; l'app s'ouvre hors ligne
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(rep => {
    if (rep.ok && A_LA_DEMANDE.some(f => url.pathname.endsWith('/' + f))) { const copie = rep.clone(); caches.open(VERSION).then(c => c.put(e.request, copie)); }
    return rep;
  }).catch(() => e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});

// Toucher la notification du rappel : ouvre (ou ramène) l'app
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => l.length ? l[0].focus() : self.clients.openWindow('./')));
});
