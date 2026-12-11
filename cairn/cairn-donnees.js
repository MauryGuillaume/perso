/* cairn-donnees.js — Cairn : base IndexedDB « cairn » (itinéraires, sorties, zones, réglages) et petits évènements internes.
   Tout reste sur le téléphone. Les tuiles des zones sont dans Cache Storage (cairn-tuiles.js). */
(function () {
  'use strict';
  const C = window.cairn = window.cairn || {};
  const BASE = 'cairn', VERSION_BASE = 1;
  C.CONFIG = window.CAIRN_CONFIG;

  /* ---------- Évènements internes ---------- */
  const abonnes = {};
  C.ecouter = (quoi, fn) => { (abonnes[quoi] = abonnes[quoi] || []).push(fn); return () => { abonnes[quoi] = (abonnes[quoi] || []).filter(f => f !== fn); }; };
  C.signaler = (quoi, d) => (abonnes[quoi] || []).slice().forEach(fn => { try { fn(d); } catch (e) { console.error(e); } });

  /* ---------- IndexedDB ---------- */
  let db = null;
  function ouvrir() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB absent'));
      const r = indexedDB.open(BASE, VERSION_BASE);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('itineraires')) d.createObjectStore('itineraires', { keyPath: 'id' }).createIndex('modifie_le', 'modifie_le');
        if (!d.objectStoreNames.contains('sorties')) d.createObjectStore('sorties', { keyPath: 'id' }).createIndex('debut', 'debut');
        if (!d.objectStoreNames.contains('zones')) d.createObjectStore('zones', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('reglages')) d.createObjectStore('reglages', { keyPath: 'cle' });
      };
      r.onsuccess = () => { db = r.result; db.onversionchange = () => db.close(); resolve(db); };
      r.onerror = () => reject(r.error);
      r.onblocked = () => reject(new Error('Base bloquée : ferme les autres onglets de Cairn.'));
    });
  }
  function requete(magasin, mode, faire) {
    return new Promise((resolve, reject) => {
      if (!db) return reject(new Error('Stockage indisponible.'));
      const tx = db.transaction(magasin, mode);
      const st = tx.objectStore(magasin);
      let res;
      const r = faire(st);
      if (r) r.onsuccess = () => { res = r.result; };
      tx.oncomplete = () => resolve(res);
      tx.onerror = () => reject(tx.error && tx.error.name === 'QuotaExceededError' ? new Error('Le téléphone est plein : libère de la place.') : tx.error);
      tx.onabort = () => reject(tx.error || new Error('Enregistrement annulé.'));
    });
  }
  const tous = m => requete(m, 'readonly', st => st.getAll()).then(l => l || []);
  const un = (m, id) => requete(m, 'readonly', st => st.get(id)).then(x => x || null);
  const poser = (m, obj) => requete(m, 'readwrite', st => st.put(obj)).then(() => obj);
  const enlever = (m, id) => requete(m, 'readwrite', st => st.delete(id));

  C.id = prefixe => prefixe + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const maintenant = () => new Date().toISOString();

  /* ---------- Réglages (une fiche ; le prénom est une donnée personnelle : pas de localStorage) ---------- */
  const REGLAGES_DEFAUT = () => ({ cle: 'reglages', prenom: '', objectif_km: 10, rythme: 'normal', seuil_hors_trace: 50, sons: true, vibration: true,
    economie: false, fond: 'plan', avertissement_lu: false, prochaine: null });
  let reglages = REGLAGES_DEFAUT();
  C.reglages = () => reglages;
  C.regler = async function (champs) {
    reglages = Object.assign({}, reglages, champs);
    await poser('reglages', reglages);
    C.signaler('reglages');
    return reglages;
  };

  /* ---------- Itinéraires ---------- */
  C.itineraires = () => tous('itineraires').then(l => l.sort((a, b) => (b.modifie_le || '').localeCompare(a.modifie_le || '')));
  C.itineraire = id => un('itineraires', id);
  /** Enregistre un itinéraire : recalcule distance, dénivelés, altitudes extrêmes et durée. */
  C.enregistrerItineraire = async function (it) {
    const g = C.geo;
    const propre = {
      id: it.id || C.id('i'),
      nom: String(it.nom || 'Itinéraire').trim().slice(0, 80) || 'Itinéraire',
      points: (it.points || []).map(p => ({ lat: g.arrondi(p.lat, 6), lon: g.arrondi(p.lon, 6), ele: p.ele == null || !isFinite(p.ele) ? null : g.arrondi(p.ele, 1) })),
      reperes: it.reperes ? it.reperes.map(p => ({ lat: g.arrondi(p.lat, 6), lon: g.arrondi(p.lon, 6) })) : null,
      source: it.source === 'trace' ? 'trace' : 'gpx',
      description: it.description ? String(it.description).slice(0, 500) : '',
      cree_le: it.cree_le || maintenant(),
      modifie_le: maintenant()
    };
    if (propre.points.length < 2) throw new Error('Il faut au moins 2 points.');
    Object.assign(propre, g.resume(propre.points));
    propre.duree_estimee = g.naismith(propre.distance, propre.denivele.plus, reglages.rythme);
    await poser('itineraires', propre);
    C.signaler('itineraires');
    return propre;
  };
  /** Supprime ; renvoie une fonction « Annuler ». */
  C.supprimerItineraire = async function (id) {
    const it = await C.itineraire(id);
    if (!it) return null;
    await enlever('itineraires', id);
    const etaitProchaine = reglages.prochaine === id;
    if (etaitProchaine) await C.regler({ prochaine: null });
    C.signaler('itineraires');
    return async () => { await poser('itineraires', it); if (etaitProchaine) await C.regler({ prochaine: id }); C.signaler('itineraires'); };
  };
  /** La prochaine rando : l'itinéraire épinglé, sinon le plus récent. */
  C.prochaine = async function () {
    if (reglages.prochaine) { const it = await C.itineraire(reglages.prochaine); if (it) return it; }
    return (await C.itineraires())[0] || null;
  };
  /** Recalcule la durée estimée de tous les itinéraires (après un changement de rythme). */
  C.recalculerDurees = async function () {
    for (const it of await tous('itineraires')) { it.duree_estimee = C.geo.naismith(it.distance, it.denivele.plus, reglages.rythme); await poser('itineraires', it); }
    C.signaler('itineraires');
  };

  /* ---------- Sorties ---------- */
  C.sorties = () => tous('sorties').then(l => l.sort((a, b) => (b.debut || '').localeCompare(a.debut || '')));
  C.sortie = id => un('sorties', id);
  C.enregistrerSortie = async function (s) {
    const propre = Object.assign({}, s, { id: s.id || C.id('s') });
    propre.nom = String(propre.nom || 'Sortie').slice(0, 80);
    const r = C.geo.resume(propre.points || []);
    propre.distance = r.distance; propre.denivele = r.denivele;
    await poser('sorties', propre);
    C.signaler('sorties');
    return propre;
  };
  C.supprimerSortie = async function (id) {
    const s = await C.sortie(id);
    if (!s) return null;
    await enlever('sorties', id);
    C.signaler('sorties');
    return async () => { await poser('sorties', s); C.signaler('sorties'); };
  };
  C.sortieEnCours = async () => (await tous('sorties')).find(s => s.en_cours) || null;

  /* ---------- Zones (fiches ; les tuiles sont dans Cache Storage) ---------- */
  C.zones = () => tous('zones').then(l => l.sort((a, b) => (b.telecharge_le || '').localeCompare(a.telecharge_le || '')));
  C.zone = id => un('zones', id);
  C.enregistrerZone = async z => { await poser('zones', z); C.signaler('zones'); return z; };
  C.retirerZone = async id => { await enlever('zones', id); C.signaler('zones'); };

  /* ---------- Tout effacer ---------- */
  C.toutEffacer = async function () {
    for (const m of ['itineraires', 'sorties', 'zones', 'reglages']) await requete(m, 'readwrite', st => st.clear());
    try { await caches.delete(C.CONFIG.CACHE_TUILES); } catch (e) { /* rien */ }
    reglages = REGLAGES_DEFAUT();
    ['itineraires', 'sorties', 'zones', 'reglages'].forEach(C.signaler);
  };

  /** Démarrage : ouvre la base et lit les réglages (appelé par app.js avant le premier écran). */
  C.demarrer = async function () {
    await ouvrir();
    const r = await un('reglages', 'reglages');
    reglages = Object.assign(REGLAGES_DEFAUT(), r || {});
    if (navigator.storage && navigator.storage.persisted) {
      navigator.storage.persisted().then(p => { if (!p && navigator.storage.persist) navigator.storage.persist().catch(() => {}); }).catch(() => {});
    }
  };

  /* ---------- Fichiers : télécharger ou partager ---------- */
  C.donnerFichier = async function (nom, contenu, type) {
    const blob = new Blob([contenu], { type });
    try {
      const f = new File([blob], nom, { type });
      if (navigator.canShare && navigator.canShare({ files: [f] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) { await navigator.share({ files: [f], title: nom }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };
  C.nomFichier = nom => (String(nom).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'cairn');
})();
