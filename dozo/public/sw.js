/* sw.js — service worker du kit « App complète ». Changer VERSION à chaque livraison.
   Réseau d'abord (l'app est toujours à jour), cache en secours hors ligne. L'API n'est JAMAIS mise en cache
   (données personnelles). Dozo : affichage des notifications (dose du matin, rappel du soir) et ouverture de l'app au toucher. */
const VERSION = 'dozo-v1.0.0';
const FICHIERS = ['/', '/index.html', '/univers.css', '/charte.css', '/socle.css', '/app.css', '/affichage.js', '/noyau.js', '/app-ecrans.js', '/manifest.webmanifest',
  '/icone.svg', '/icone-192.png', '/img/gelule-bleue.svg', '/img/gelule-jaune.svg', '/polices/inter.woff2'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(cles => Promise.all(cles.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copie = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copie)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('/index.html'))));
});

/* Notifications : { title, body, url, tag } envoyés par app/app.js */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Dozo', { body: d.body || '', tag: d.tag || 'dozo', icon: '/icone-192.png', badge: '/icone-192.png', data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const cible = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(fenetres => {
    for (const f of fenetres) if (new URL(f.url).origin === self.location.origin) { f.focus(); return f.navigate(cible); }
    return self.clients.openWindow(cible);
  }));
});
