/* apogee-donnees.js — Apogée : base IndexedDB « cave-a-vin-apogee » (vins, bouteilles, rangements, dégustations, photos, meta)
   et réglages (localStorage, préférences seulement). Tout reste sur l'appareil. Les données sont gardées en mémoire après
   le démarrage (une cave fait quelques centaines de bouteilles) : les écrans lisent sans attendre, chaque écriture va en base. */
(function () {
  'use strict';
  const P = window.apogee = window.apogee || {};
  const BASE = 'cave-a-vin-apogee', VERSION_BASE = 1;
  const MAGASINS = ['vins', 'bouteilles', 'rangements', 'degustations', 'photos', 'meta'];
  P.CONFIG = window.APOGEE_CONFIG;

  /* ---------- Évènements internes ---------- */
  const abonnes = {};
  P.ecouter = (quoi, fn) => { (abonnes[quoi] = abonnes[quoi] || []).push(fn); return () => { abonnes[quoi] = (abonnes[quoi] || []).filter(f => f !== fn); }; };
  P.signaler = (quoi, d) => (abonnes[quoi] || []).slice().forEach(fn => { try { fn(d); } catch (e) { console.error(e); } });

  /* ---------- IndexedDB ---------- */
  let db = null;
  function ouvrir() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) return reject(new Error('IndexedDB absent'));
      const r = indexedDB.open(BASE, VERSION_BASE);
      r.onupgradeneeded = () => {
        const d = r.result;
        const creer = (nom, cle, index) => { if (d.objectStoreNames.contains(nom)) return; const st = d.createObjectStore(nom, { keyPath: cle }); (index || []).forEach(i => st.createIndex(i, i)); };
        creer('vins', 'id', ['appellation_id', 'couleur', 'fin_garde']);
        creer('bouteilles', 'id', ['vin_id', 'rangement_id', 'etat']);
        creer('rangements', 'id');
        creer('degustations', 'id', ['vin_id', 'date']);
        creer('photos', 'id');
        creer('meta', 'cle');
      };
      r.onsuccess = () => { db = r.result; db.onversionchange = () => db.close(); resolve(db); };
      r.onerror = () => reject(r.error);
      r.onblocked = () => reject(new Error('Base bloquée : fermez les autres onglets d’Apogée.'));
    });
  }
  /** Une transaction sur un ou plusieurs magasins ; faire(magasins) lance les requêtes. */
  function tx(noms, mode, faire) {
    return new Promise((resolve, reject) => {
      if (!db) return reject(new Error('Stockage indisponible.'));
      const t = db.transaction(noms, mode);
      const st = Object.fromEntries([].concat(noms).map(n => [n, t.objectStore(n)]));
      let res;
      const r = faire(st);
      if (r && 'onsuccess' in r) r.onsuccess = () => { res = r.result; };
      t.oncomplete = () => resolve(res);
      t.onerror = () => reject(t.error && t.error.name === 'QuotaExceededError' ? new Error('L’appareil est plein : libérez de la place.') : t.error);
      t.onabort = () => reject(t.error || new Error('Enregistrement annulé.'));
    });
  }
  const tous = m => tx(m, 'readonly', st => st[m].getAll()).then(l => l || []);

  P.id = prefixe => prefixe + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const maintenant = () => new Date().toISOString();
  P.aujourdhui = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  /* ---------- Mémoire ---------- */
  const M = { vins: new Map(), bouteilles: new Map(), rangements: new Map(), degustations: new Map(), meta: {} };
  async function charger() {
    const [v, b, r, d, m] = await Promise.all(['vins', 'bouteilles', 'rangements', 'degustations', 'meta'].map(tous));
    M.vins = new Map(v.map(x => [x.id, x]));
    M.bouteilles = new Map(b.map(x => [x.id, x]));
    M.rangements = new Map(r.map(x => [x.id, x]));
    M.degustations = new Map(d.map(x => [x.id, x]));
    M.meta = Object.fromEntries(m.map(x => [x.cle, x.valeur]));
  }
  P.demarrer = async function () {
    await ouvrir();
    await charger();
    P.signaler('donnees');
  };

  /* ---------- Réglages (localStorage : préférences et rappels, aucune donnée personnelle) ---------- */
  const CLE_REGLAGES = 'reglages';
  const REGLAGES_DEFAUT = { rappel_mois: 1, delai_fin_mois: 6, devise: 'EUR', periode_accueil: '12m', tri_cave: 'urgence', vue_cave: 'liste', pub_index: 0 };
  let reglages;
  try { reglages = Object.assign({}, REGLAGES_DEFAUT, JSON.parse(localStorage.getItem(CLE_REGLAGES) || '{}')); } catch (e) { reglages = Object.assign({}, REGLAGES_DEFAUT); }
  P.reglages = () => reglages;
  P.regler = function (champs) {
    reglages = Object.assign({}, reglages, champs);
    try { localStorage.setItem(CLE_REGLAGES, JSON.stringify(reglages)); } catch (e) { /* stockage plein ou privé : on garde en mémoire */ }
    P.signaler('reglages');
    return reglages;
  };

  /* ---------- Meta (dernière sauvegarde, changements depuis) ---------- */
  P.meta = cle => M.meta[cle];
  async function poserMeta(cle, valeur) { M.meta[cle] = valeur; await tx('meta', 'readwrite', st => st.meta.put({ cle, valeur })); }
  P.poserMeta = poserMeta;
  async function changement() { await poserMeta('changements', (M.meta.changements || 0) + 1); P.signaler('donnees'); }

  /* ---------- Lecture ---------- */
  P.vins = () => [...M.vins.values()];
  P.vin = id => M.vins.get(id) || null;
  P.bouteilles = vinId => [...M.bouteilles.values()].filter(b => !vinId || b.vin_id === vinId);
  P.bouteille = id => M.bouteilles.get(id) || null;
  P.enCave = vinId => P.bouteilles(vinId).filter(b => b.etat === 'en_cave');
  P.quantite = vinId => P.enCave(vinId).length;
  P.vinsEnCave = () => P.vins().filter(v => P.quantite(v.id) > 0);
  P.rangements = () => [...M.rangements.values()].sort((a, b) => (a.ordre || 0) - (b.ordre || 0) || a.nom.localeCompare(b.nom));
  P.rangement = id => M.rangements.get(id) || null;
  P.degustations = vinId => [...M.degustations.values()].filter(d => !vinId || d.vin_id === vinId).sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  /** Nom court d'un vin : « Domaine – Cuvée 2018 », à défaut l'appellation. */
  P.nomVin = function (v, sansAnnee) {
    const nom = [v.domaine, v.cuvee].filter(Boolean).join(' – ') || v.appellation || 'Vin sans nom';
    return sansAnnee ? nom : nom + (v.millesime ? ' ' + v.millesime : '');
  };
  /** Bouteille rangée dans une case précise (ou null). */
  P.dansCase = (rangementId, cas) => P.bouteilles().find(b => b.etat === 'en_cave' && b.rangement_id === rangementId && b.case === cas) || null;
  P.dansRangement = rangementId => P.bouteilles().filter(b => b.etat === 'en_cave' && b.rangement_id === rangementId);

  /* ---------- Cases d'une grille : A1, A2… (lettre = ligne, chiffre = colonne) ---------- */
  P.nomCase = (ligne, colonne) => String.fromCharCode(65 + ligne) + (colonne + 1);
  P.casesLibres = function (rangementId) {
    const r = P.rangement(rangementId);
    if (!r || r.type !== 'grille') return [];
    const prises = new Set(P.dansRangement(rangementId).map(b => b.case));
    const libres = [];
    for (let l = 0; l < r.lignes; l++) for (let c = 0; c < r.colonnes; c++) { const n = P.nomCase(l, c); if (!prises.has(n)) libres.push(n); }
    return libres;
  };
  P.emplacement = function (b) {
    if (!b || !b.rangement_id) return '';
    const r = P.rangement(b.rangement_id);
    if (!r) return '';
    return b.case ? `${r.nom} · ${b.case}` : r.nom;
  };

  /* ---------- Vins ---------- */
  const texte = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
  /** Enregistre un vin (création ou modification) ; options.quantite crée ou retire des bouteilles, options.rangement_id les range. */
  P.enregistrerVin = async function (v, options = {}) {
    const ancien = v.id ? P.vin(v.id) : null;
    const annee = new Date().getFullYear();
    const millesime = v.millesime == null || v.millesime === '' ? null : Math.round(Number(v.millesime));
    const propre = {
      id: v.id || P.id('v'),
      domaine: texte(v.domaine, 80),
      cuvee: texte(v.cuvee, 80),
      appellation_id: v.appellation_id || null,
      appellation: texte(v.appellation, 120),
      region: texte(v.region, 60),
      couleur: ['r', 'b', 'o', 'e', 'l', 'm'].includes(v.couleur) ? v.couleur : 'r',
      millesime: millesime && millesime >= 1900 && millesime <= annee ? millesime : null,
      prix: v.prix === '' || v.prix == null || !isFinite(Number(v.prix)) ? null : Math.max(0, Math.round(Number(v.prix) * 100) / 100),
      provenance: v.provenance === 'cadeau' ? 'cadeau' : 'achat',
      offert_par: v.provenance === 'cadeau' ? texte(v.offert_par, 60) : '',
      entree_le: /^\d{4}-\d{2}-\d{2}$/.test(v.entree_le || '') ? v.entree_le : P.aujourdhui(),
      garde_reglage: ['moins', 'normal', 'plus'].includes(v.garde_reglage) ? v.garde_reglage : 'normal',
      garde_libre: v.garde_libre && isFinite(v.garde_libre.debut) && isFinite(v.garde_libre.fin) ? {
        debut: Math.round(v.garde_libre.debut), apogee: Math.round(isFinite(v.garde_libre.apogee) ? v.garde_libre.apogee : (v.garde_libre.debut + v.garde_libre.fin) / 2), fin: Math.round(v.garde_libre.fin)
      } : null,
      photo_id: v.photo_id || null,
      vignette: v.vignette || null,
      notes: texte(v.notes, 1000),
      cree_le: (ancien && ancien.cree_le) || maintenant(),
      modifie_le: maintenant()
    };
    const f = P.garde.fenetre(propre);
    propre.debut_garde = f.debut; propre.apogee = f.apogee; propre.fin_garde = f.fin;
    await tx('vins', 'readwrite', st => st.vins.put(propre));
    M.vins.set(propre.id, propre);
    if (options.quantite != null) await ajusterQuantite(propre.id, Math.max(0, Math.min(500, Math.round(options.quantite))), options.rangement_id || null);
    await changement();
    return propre;
  };

  /** Ajoute ou retire des bouteilles en cave pour atteindre n. Les ajoutées sont rangées dans les premières cases libres. */
  async function ajusterQuantite(vinId, n, rangementId) {
    const enCave = P.enCave(vinId);
    if (n > enCave.length) await P.ajouterBouteilles(vinId, n - enCave.length, rangementId, true);
    else if (n < enCave.length) {
      // On retire d'abord les bouteilles non rangées, puis les plus récentes
      const aRetirer = enCave.sort((a, b) => (a.rangement_id ? 1 : 0) - (b.rangement_id ? 1 : 0) || (b.cree_le || '').localeCompare(a.cree_le || '')).slice(0, enCave.length - n);
      await tx('bouteilles', 'readwrite', st => { aRetirer.forEach(b => st.bouteilles.delete(b.id)); });
      aRetirer.forEach(b => M.bouteilles.delete(b.id));
    }
  }
  P.ajouterBouteilles = async function (vinId, n, rangementId, sansSignal) {
    const r = rangementId ? P.rangement(rangementId) : null;
    const libres = r && r.type === 'grille' ? P.casesLibres(r.id) : [];
    const nouvelles = [];
    for (let i = 0; i < n; i++) {
      const cas = r && r.type === 'grille' ? libres.shift() || null : null;
      nouvelles.push({ id: P.id('b'), vin_id: vinId, format: '75cl', rangement_id: r && (r.type !== 'grille' || cas) ? r.id : null, case: cas, etat: 'en_cave', sortie_le: null, cree_le: maintenant() });
    }
    await tx('bouteilles', 'readwrite', st => { nouvelles.forEach(b => st.bouteilles.put(b)); });
    nouvelles.forEach(b => M.bouteilles.set(b.id, b));
    if (!sansSignal) await changement();
    return nouvelles;
  };
  P.supprimerVin = async function (id) {
    const v = P.vin(id);
    if (!v) return;
    const bs = P.bouteilles(id), ds = P.degustations(id);
    await tx(['vins', 'bouteilles', 'degustations', 'photos'], 'readwrite', st => {
      st.vins.delete(id);
      bs.forEach(b => st.bouteilles.delete(b.id));
      ds.forEach(d => st.degustations.delete(d.id));
      if (v.photo_id) st.photos.delete(v.photo_id);
    });
    M.vins.delete(id); bs.forEach(b => M.bouteilles.delete(b.id)); ds.forEach(d => M.degustations.delete(d.id));
    await changement();
    return { vin: v, bouteilles: bs, degustations: ds };
  };
  /** Remet un vin supprimé (bouton « Annuler »). La photo est perdue : la vignette reste. */
  P.restaurerVin = async function (sauve) {
    const v = Object.assign({}, sauve.vin, { photo_id: null });
    await tx(['vins', 'bouteilles', 'degustations'], 'readwrite', st => {
      st.vins.put(v); sauve.bouteilles.forEach(b => st.bouteilles.put(b)); sauve.degustations.forEach(d => st.degustations.put(d));
    });
    M.vins.set(v.id, v); sauve.bouteilles.forEach(b => M.bouteilles.set(b.id, b)); sauve.degustations.forEach(d => M.degustations.set(d.id, d));
    await changement();
  };

  /* ---------- Bouteilles ---------- */
  P.majBouteille = async function (b) {
    await tx('bouteilles', 'readwrite', st => st.bouteilles.put(b));
    M.bouteilles.set(b.id, b);
    await changement();
    return b;
  };
  /** Range une bouteille (case = null en zone libre). Si la case est prise, les deux bouteilles échangent leur place. */
  P.placer = async function (bouteilleId, rangementId, cas) {
    const b = P.bouteille(bouteilleId);
    if (!b) return;
    const occupant = cas ? P.dansCase(rangementId, cas) : null;
    const changes = [];
    if (occupant && occupant.id !== b.id) changes.push(Object.assign({}, occupant, { rangement_id: b.rangement_id, case: b.case }));
    changes.push(Object.assign({}, b, { rangement_id: rangementId || null, case: rangementId ? cas || null : null }));
    await tx('bouteilles', 'readwrite', st => { changes.forEach(x => st.bouteilles.put(x)); });
    changes.forEach(x => M.bouteilles.set(x.id, x));
    await changement();
  };
  /** Sort une bouteille de la cave (bue, offerte, perdue) : elle libère sa case. */
  P.sortir = async function (bouteilleId, etat, date) {
    const b = P.bouteille(bouteilleId);
    if (!b) return null;
    const avant = Object.assign({}, b);
    await P.majBouteille(Object.assign({}, b, { etat, sortie_le: date || P.aujourdhui(), rangement_id: null, case: null }));
    return avant;
  };

  /* ---------- Rangements ---------- */
  P.enregistrerRangement = async function (r) {
    const ancien = r.id ? P.rangement(r.id) : null;
    const propre = {
      id: r.id || P.id('r'),
      nom: texte(r.nom, 40) || 'Rangement',
      type: r.type === 'zone' ? 'zone' : 'grille',
      lignes: r.type === 'zone' ? 0 : Math.max(1, Math.min(26, Math.round(r.lignes || 1))),
      colonnes: r.type === 'zone' ? 0 : Math.max(1, Math.min(30, Math.round(r.colonnes || 1))),
      ordre: ancien ? ancien.ordre : P.rangements().length,
      cree_le: (ancien && ancien.cree_le) || maintenant()
    };
    // Les bouteilles qui ne tiennent plus dans une grille réduite redeviennent « non rangées »
    const deplacees = [];
    if (ancien) P.dansRangement(propre.id).forEach(b => {
      if (propre.type === 'zone' && b.case) deplacees.push(Object.assign({}, b, { case: null }));
      else if (propre.type === 'grille') {
        const l = b.case ? b.case.charCodeAt(0) - 65 : -1, c = b.case ? parseInt(b.case.slice(1), 10) - 1 : -1;
        if (!b.case || l >= propre.lignes || c >= propre.colonnes) deplacees.push(Object.assign({}, b, { rangement_id: null, case: null }));
      }
    });
    await tx(['rangements', 'bouteilles'], 'readwrite', st => { st.rangements.put(propre); deplacees.forEach(b => st.bouteilles.put(b)); });
    M.rangements.set(propre.id, propre); deplacees.forEach(b => M.bouteilles.set(b.id, b));
    await changement();
    return { rangement: propre, deplacees: deplacees.length };
  };
  P.supprimerRangement = async function (id) {
    const bs = P.dansRangement(id).map(b => Object.assign({}, b, { rangement_id: null, case: null }));
    await tx(['rangements', 'bouteilles'], 'readwrite', st => { st.rangements.delete(id); bs.forEach(b => st.bouteilles.put(b)); });
    M.rangements.delete(id); bs.forEach(b => M.bouteilles.set(b.id, b));
    await changement();
  };

  /* ---------- Dégustations ---------- */
  P.deguster = async function (d) {
    const propre = {
      id: d.id || P.id('d'), vin_id: d.vin_id, bouteille_id: d.bouteille_id || null,
      date: /^\d{4}-\d{2}-\d{2}$/.test(d.date || '') ? d.date : P.aujourdhui(),
      note: d.note ? Math.max(1, Math.min(5, Math.round(d.note))) : null,
      ressenti: ['trop_tot', 'parfait', 'trop_tard'].includes(d.ressenti) ? d.ressenti : null,
      commentaire: texte(d.commentaire, 1000), occasion: texte(d.occasion, 80), plat: texte(d.plat, 80)
    };
    await tx('degustations', 'readwrite', st => st.degustations.put(propre));
    M.degustations.set(propre.id, propre);
    await changement();
    return propre;
  };
  P.supprimerDegustation = async function (id) {
    await tx('degustations', 'readwrite', st => st.degustations.delete(id));
    M.degustations.delete(id);
    await changement();
  };

  /* ---------- Photos (Blob en base, vignette en data: dans le vin pour des listes instantanées) ---------- */
  P.enregistrerPhoto = async function (blob) {
    const id = P.id('p');
    await tx('photos', 'readwrite', st => st.photos.put({ id, blob }));
    return id;
  };
  P.photo = id => id ? tx('photos', 'readonly', st => st.photos.get(id)).then(x => x || null) : Promise.resolve(null);
  P.supprimerPhoto = id => id ? tx('photos', 'readwrite', st => st.photos.delete(id)) : Promise.resolve();

  /* ---------- Sauvegarde complète : lire et remplacer ---------- */
  P.toutLire = async function () {
    const out = {};
    for (const m of MAGASINS) out[m] = await tous(m);
    return out;
  };
  /** Écrit une sauvegarde. mode 'remplacer' vide tout avant ; 'fusionner' garde ce qui existe (les mêmes id sont remplacés). */
  P.toutEcrire = async function (donnees, mode) {
    await tx(MAGASINS, 'readwrite', st => {
      if (mode === 'remplacer') MAGASINS.forEach(m => st[m].clear());
      MAGASINS.forEach(m => (donnees[m] || []).forEach(x => st[m].put(x)));
    });
    await charger();
    P.signaler('donnees');
  };
  P.toutEffacer = async function () {
    await tx(MAGASINS, 'readwrite', st => { MAGASINS.forEach(m => st[m].clear()); });
    await charger();
    P.signaler('donnees');
  };

  /** Demande au navigateur de ne pas vider la cave quand l'appareil manque de place. */
  P.persister = function () { try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* sans effet */ } };
})();
