/* sw.js — service worker de Cairn (socle PWA). CHANGER LA VERSION À CHAQUE LIVRAISON, sinon les téléphones gardent l'ancienne app.
   Deux caches : VERSION (les fichiers de l'app, remplacé à chaque livraison) et « cairn-tuiles » (cartes IGN des zones
   téléchargées, gardé d'une version à l'autre). Pas de serveur à nous : l'exclusion /api/ du socle reste pour la suite. */
const VERSION = 'cairn-v1.0.0';
const CACHE_TUILES = 'cairn-tuiles';
const FICHIERS = ['./', 'index.html', 'config.js', 'lib/leaflet/leaflet.js', 'lib/leaflet/leaflet.css', 'univers.css', 'charte.css', 'style.css',
  'polices/inter.woff2', 'cairn-donnees.js', 'cairn-geo.js', 'cairn-gpx.js', 'cairn-ign.js', 'cairn-gps.js', 'cairn-carte.js',
  'ecran-commun.js', 'ecran-accueil.js', 'ecran-itineraires.js', 'ecran-carte.js', 'ecran-itineraire.js', 'ecran-rando.js',
  'ecran-sortie.js', 'ecran-zones.js', 'ecran-reglages.js', 'app.js', 'manifest.webmanifest', 'icone.svg', 'icone-180.png', 'icone-192.png', 'icone-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(cles => Promise.all(cles.filter(k => k !== VERSION && k !== CACHE_TUILES).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Tuiles IGN : celles des zones téléchargées d'abord (hors ligne), sinon le réseau (jamais d'altitudes en cache)
  if (url.origin === 'https://data.geopf.fr' && url.pathname === '/wmts') {
    e.respondWith(caches.open(CACHE_TUILES).then(c => c.match(e.request.url, { ignoreVary: true })).then(r => r || fetch(e.request)));
    return;
  }
  if (url.origin !== location.origin) return;
  // API : toujours le réseau (jamais de données en cache : elles peuvent être personnelles)
  if (url.pathname.startsWith('/api/')) return;
  // Fichiers de l'app : le cache d'abord, puis le réseau ; l'app s'ouvre hors ligne
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
