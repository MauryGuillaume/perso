/* sw.js — service worker de Respiraly. CHANGER LA VERSION À CHAQUE LIVRAISON, sinon les téléphones gardent l'ancienne app. */
const VERSION = 'respiraly-v1.2.0';
const FICHIERS = ['./', 'index.html', 'style.css', 'charte-commune.css', 'polices/inter.woff2', 'app.js', 'donnees.js', 'son.js', 'animations.js', 'rappels.js',
  'ecran-accueil.js', 'ecran-exercices.js', 'ecran-programmes.js', 'ecran-comprendre.js', 'ecran-bienvenue.js', 'ecran-seance.js', 'ecran-fin.js', 'ecran-historique.js', 'ecran-reglages.js',
  'manifest.webmanifest', 'icone.svg', 'icone-180.png', 'icone-192.png', 'icone-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(cles => Promise.all(cles.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // API : toujours le réseau (jamais de données en cache : elles peuvent être personnelles). Respiraly n'en appelle pas.
  if (url.pathname.startsWith('/api/')) return;
  // Fichiers de l'app : le cache d'abord, puis le réseau ; l'app s'ouvre hors ligne
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).catch(() => caches.match('index.html'))));
});

// Toucher un rappel ouvre l'app (ou la remet au premier plan) sur le choix de l'exercice
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const cible = new URL('./#/accueil', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(fenetres => {
    const f = fenetres.find(c => c.url.startsWith(self.registration.scope));
    if (f) { f.navigate(cible).catch(() => {}); return f.focus(); }
    return self.clients.openWindow(cible);
  }));
});
