/* cairn-ign.js — Cairn : services de l'IGN Géoplateforme (gratuits, sans clé, Licence Ouverte) :
   adresses des tuiles WMTS, altitudes (API altimétrie, ≤ 5 requêtes/s), zones hors ligne (Cache Storage « cairn-tuiles »). */
(function () {
  'use strict';
  const C = window.cairn = window.cairn || {};
  const ign = C.ign = {};
  const K = window.CAIRN_CONFIG;
  const attendre = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- Tuiles WMTS (grille PM = Web Mercator, comme Leaflet) ---------- */
  /** Adresse d'une tuile : la même pour l'affichage et pour le téléchargement (le service worker la retrouve dans le cache). */
  ign.urlTuile = (fond, z, x, y) => {
    const f = K.FONDS[fond] || K.FONDS.plan;
    return `${K.IGN_WMTS}?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${f.couche}&STYLE=normal&FORMAT=${f.format}&TILEMATRIXSET=PM&TILEMATRIX=${z}&TILEROW=${y}&TILECOL=${x}`;
  };
  const lon2x = (lon, z) => Math.floor((lon + 180) / 360 * 2 ** z);
  const lat2y = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z); };

  /** Tuiles d'un cadre [ouest, sud, est, nord] pour les fonds et zooms donnés. */
  ign.tuiles = function (cadre, fonds, zMin, zMax) {
    const l = [];
    for (const fond of fonds) for (let z = zMin; z <= zMax; z++) {
      const x0 = lon2x(cadre[0], z), x1 = lon2x(cadre[2], z), y0 = lat2y(cadre[3], z), y1 = lat2y(cadre[1], z);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) l.push({ fond, z, x, y });
    }
    return l;
  };
  /** Estimation avant téléchargement ; abaisse le zoom maximal si la zone dépasse le plafond. */
  ign.estimer = function (cadre, fonds) {
    let zMax = K.ZONE_ZOOM_MAX, l;
    for (;;) {
      l = ign.tuiles(cadre, fonds, K.ZONE_ZOOM_MIN, zMax);
      if (l.length <= K.ZONE_TUILES_MAX || zMax <= K.ZONE_ZOOM_MIN) break;
      zMax--;
    }
    const octets = l.reduce((s, t) => s + K.FONDS[t.fond].octetsTuile, 0);
    return { nb: l.length, octets, zMax, reduit: zMax < K.ZONE_ZOOM_MAX, trop: l.length > K.ZONE_TUILES_MAX, secondes: Math.ceil(l.length / K.TUILES_PAR_SECONDE) };
  };

  /* ---------- Téléchargement d'une zone (un seul à la fois, poursuivi d'un écran à l'autre) ---------- */
  C.telechargement = null; // { zone, fait, total, octets, erreurs, controleur }
  async function recupererTuile(url, signal) {
    let r;
    try { r = await fetch(url, { mode: 'cors', signal }); } catch (e) {
      if (signal.aborted) throw e;
      r = await fetch(url, { mode: 'no-cors', signal }); // sans en-têtes CORS : réponse opaque, gardée quand même
    }
    if (r.type !== 'opaque' && !r.ok) throw new Error('HTTP ' + r.status);
    return r;
  }
  /** Télécharge (ou met à jour) une zone. zone : { id?, nom, itineraire_id?, bbox, fonds }. */
  ign.telechargerZone = async function (zone, majForcee) {
    if (C.telechargement) throw new Error('Un téléchargement est déjà en cours.');
    if (!('caches' in window)) throw new Error('Ce navigateur ne garde pas de cartes hors ligne.');
    if (!navigator.onLine) throw new Error('Pas de connexion : connecte-toi pour télécharger la zone.');
    const est = ign.estimer(zone.bbox, zone.fonds);
    const liste = ign.tuiles(zone.bbox, zone.fonds, K.ZONE_ZOOM_MIN, est.zMax);
    const fiche = Object.assign({ id: C.id('z') }, zone, { zooms: [K.ZONE_ZOOM_MIN, est.zMax], nb_tuiles: liste.length, octets: 0, telecharge_le: null, complete: false });
    await C.enregistrerZone(fiche);
    const cache = await caches.open(K.CACHE_TUILES);
    const controleur = new AbortController();
    const etat = C.telechargement = { zone: fiche, fait: 0, total: liste.length, octets: 0, erreurs: 0, controleur };
    C.signaler('telechargement', etat);
    const enVol = new Set();
    const traiter = async t => {
      const url = ign.urlTuile(t.fond, t.z, t.x, t.y);
      try {
        const deja = majForcee ? null : await cache.match(url, { ignoreVary: true });
        if (deja) { etat.octets += Number(deja.headers.get('content-length')) || K.FONDS[t.fond].octetsTuile; return; }
        const r = await recupererTuile(url, controleur.signal);
        const taille = r.type === 'opaque' ? K.FONDS[t.fond].octetsTuile : (await r.clone().blob()).size;
        await cache.put(url, r);
        etat.octets += taille;
      } catch (e) { if (!controleur.signal.aborted) etat.erreurs++; }
      finally { etat.fait++; C.signaler('telechargement', etat); }
    };
    try {
      for (const t of liste) {
        if (controleur.signal.aborted) break;
        while (enVol.size >= 4) await Promise.race(enVol);
        const p = traiter(t).finally(() => enVol.delete(p));
        enVol.add(p);
        await attendre(1000 / K.TUILES_PAR_SECONDE);
      }
      await Promise.all(enVol);
    } finally {
      C.telechargement = null;
    }
    const annule = controleur.signal.aborted;
    fiche.octets = etat.octets;
    fiche.erreurs = etat.erreurs;
    fiche.complete = !annule && etat.erreurs === 0;
    fiche.telecharge_le = new Date().toISOString();
    if (annule && etat.fait === 0) await C.retirerZone(fiche.id); else await C.enregistrerZone(fiche);
    C.signaler('telechargement', null);
    return { fiche, annule, erreurs: etat.erreurs };
  };
  ign.annulerTelechargement = () => { if (C.telechargement) C.telechargement.controleur.abort(); };

  /** Supprime une zone et ses tuiles (sauf celles qu'une autre zone utilise encore). */
  ign.supprimerZone = async function (id) {
    const zones = await C.zones();
    const z = zones.find(x => x.id === id);
    if (!z) return;
    const garder = new Set();
    zones.filter(x => x.id !== id).forEach(o => ign.tuiles(o.bbox, o.fonds, o.zooms[0], o.zooms[1]).forEach(t => garder.add(ign.urlTuile(t.fond, t.z, t.x, t.y))));
    try {
      const cache = await caches.open(K.CACHE_TUILES);
      for (const t of ign.tuiles(z.bbox, z.fonds, z.zooms[0], z.zooms[1])) {
        const url = ign.urlTuile(t.fond, t.z, t.x, t.y);
        if (!garder.has(url)) await cache.delete(url, { ignoreVary: true });
      }
    } catch (e) { /* cache absent : rien à faire */ }
    await C.retirerZone(id);
  };

  /** Zone qui couvre entièrement un itinéraire (pour la pastille « Hors ligne »). */
  ign.zonePour = (zones, it) => {
    if (!it || !it.points || !it.points.length) return null;
    const c = C.geo.cadre(it.points);
    return zones.find(z => z.complete && (z.itineraire_id === it.id || (z.bbox[0] <= c[0] && z.bbox[1] <= c[1] && z.bbox[2] >= c[2] && z.bbox[3] >= c[3]))) || null;
  };

  /* ---------- Altitudes (API altimétrie de l'IGN) ---------- */
  /** Complète les altitudes manquantes des points (modifie la liste). progres(fait, total). Lance une erreur lisible hors connexion. */
  ign.completerAltitudes = async function (points, progres) {
    const manque = points.map((p, i) => (p.ele == null || !isFinite(p.ele)) ? i : -1).filter(i => i >= 0);
    if (!manque.length) return 0;
    if (!navigator.onLine) throw new Error('Pas de connexion : les altitudes seront ajoutées plus tard.');
    let fait = 0;
    for (let k = 0; k < manque.length; k += K.ALTI_PAR_REQUETE) {
      const lot = manque.slice(k, k + K.ALTI_PAR_REQUETE);
      const lon = lot.map(i => points[i].lon.toFixed(6)).join('|'), lat = lot.map(i => points[i].lat.toFixed(6)).join('|');
      const url = `${K.IGN_ALTI}?lon=${lon}&lat=${lat}&resource=${encodeURIComponent(K.IGN_ALTI_RESSOURCE)}&delimiter=|&zonly=true&indent=false`;
      let d = null;
      for (let essai = 0; essai < 3 && !d; essai++) {
        try {
          const r = await fetch(url, { headers: { Accept: 'application/json' } });
          if (r.status === 429) { await attendre(1500 * (essai + 1)); continue; }
          if (!r.ok) throw new Error('HTTP ' + r.status);
          d = await r.json();
        } catch (e) { if (essai === 2) throw new Error("Le service d'altitude de l'IGN ne répond pas. Réessaie plus tard."); await attendre(800); }
      }
      const z = (d && d.elevations) || [];
      lot.forEach((i, j) => {
        const v = typeof z[j] === 'object' && z[j] ? z[j].z : z[j];
        points[i].ele = (isFinite(v) && v > -1000) ? Math.round(v * 10) / 10 : null;
      });
      fait += lot.length;
      if (progres) progres(fait, manque.length);
      await attendre(K.ALTI_PAUSE_MS);
    }
    return fait;
  };
})();
