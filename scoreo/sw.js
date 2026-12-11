/* sw.js — service worker de Scoreo (socle PWA). CHANGER LA VERSION À CHAQUE LIVRAISON, sinon les téléphones gardent l'ancienne app. */
const VERSION = 'scoreo-v1.0.0';
const FICHIERS = ['./', 'index.html', 'univers.css', 'charte.css', 'style.css', 'polices/inter.woff2',
  'scoreo-jeux.js', 'scoreo-donnees.js', 'ecran-commun.js', 'ecran-accueil.js', 'ecran-partie.js', 'ecran-historique.js',
  'ecran-joueurs.js', 'ecran-nouvelle.js', 'ecran-manche.js', 'ecran-regle.js', 'app.js',
  'manifest.webmanifest', 'icone.svg', 'icone-180.png', 'icone-192.png', 'icone-512.png', 'icone-maskable-512.png'];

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
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).catch(() => (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
