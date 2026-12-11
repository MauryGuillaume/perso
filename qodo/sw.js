/* sw.js — service worker de Qodo (socle PWA). CHANGER LA VERSION À CHAQUE LIVRAISON, sinon les téléphones gardent l'ancienne app. */
const VERSION = 'qodo-v1.1.0';
const FICHIERS = ['./', 'index.html', 'style.css', 'charte-commune.css', 'polices/inter.woff2', 'app.js', 'manifest.webmanifest', 'icone.svg', 'icone-180.png', 'icone-192.png', 'icone-512.png',
  'qodo-icones.js', 'qodo-donnees.js', 'qodo-analyse.js', 'qodo-qr.js',
  'ecran-scanner.js', 'ecran-resultat.js', 'ecran-creer.js', 'ecran-historique.js',
  'lib/qrcode.js', 'lib/jsqr.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(cles => Promise.all(cles.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // API : toujours le réseau (jamais de données en cache : elles peuvent être personnelles). Qodo n'en a pas, la règle reste.
  if (url.pathname.startsWith('/api/')) return;
  // Fichiers de l'app : le cache d'abord, puis le réseau ; l'app s'ouvre hors ligne
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).catch(() => caches.match('index.html'))));
});
