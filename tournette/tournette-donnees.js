/* tournette-donnees.js — Tournette : listes enregistrées (IndexedDB, base « tournette », magasin « listes »),
   réglages (localStorage, clé « tournette », aucune donnée personnelle), modèles prêts, sauvegarde et restauration.
   Aucun historique des tirages : un tirage à la fois. Seul l'état d'un tirage sans remise (« restants ») est gardé dans la liste. */
(function () {
  'use strict';
  const T = window.tournette = window.tournette || {};
  const D = T.donnees = {};
  const BASE = 'tournette', MAGASIN = 'listes', CLE = 'tournette';
  D.MAX_ELEMENTS = 200; D.MAX_TEXTE = 60; D.MAX_NOM = 60;

  /* ---------- Petits évènements internes ---------- */
  const abonnes = {};
  D.ecouter = (quoi, fn) => { (abonnes[quoi] = abonnes[quoi] || []).push(fn); return () => { abonnes[quoi] = (abonnes[quoi] || []).filter(f => f !== fn); }; };
  D.signaler = quoi => (abonnes[quoi] || []).slice().forEach(fn => { try { fn(); } catch (e) { console.error(e); } });

  /* ---------- Réglages (localStorage) ---------- */
  const DEFAUT = () => ({ version: 1, sons: true, vibration: true, secousse: true, sensibilite: 'moyenne', filtre: 'tous', desType: 6, desNombre: 1 });
  let reglages = null;
  D.reglages = function () {
    if (reglages) return reglages;
    try { reglages = Object.assign(DEFAUT(), JSON.parse(localStorage.getItem(CLE) || '{}')); } catch (e) { reglages = DEFAUT(); }
    return reglages;
  };
  D.regler = function (champ, valeur) {
    D.reglages()[champ] = valeur;
    try { localStorage.setItem(CLE, JSON.stringify(reglages)); } catch (e) { /* stockage plein ou bloqué : réglage gardé pour la séance */ }
    D.signaler('reglages');
  };

  /* ---------- IndexedDB (repli en mémoire si le navigateur la refuse, ex. navigation privée ancienne) ---------- */
  let promesseBase = null, memoire = null;
  D.enMemoire = false;
  function base() {
    if (promesseBase) return promesseBase;
    promesseBase = new Promise(resolve => {
      let req;
      try { req = indexedDB.open(BASE, 1); } catch (e) { return resolve(null); }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(MAGASIN)) db.createObjectStore(MAGASIN, { keyPath: 'id' }).createIndex('utilise_le', 'utilise_le');
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    }).then(db => {
      if (!db) { D.enMemoire = true; memoire = new Map(); }
      return db;
    });
    return promesseBase;
  }
  function operation(mode, faire) {
    return base().then(db => {
      if (!db) return faire(null);
      return new Promise((resolve, reject) => {
        const tx = db.transaction(MAGASIN, mode), m = tx.objectStore(MAGASIN);
        let resultat;
        const req = faire(m);
        if (req) req.onsuccess = () => { resultat = req.result; };
        tx.oncomplete = () => resolve(resultat);
        tx.onerror = () => reject(new Error("Impossible d'enregistrer sur ce téléphone (stockage plein ou désactivé)."));
        tx.onabort = tx.onerror;
      });
    });
  }

  D.nouvelId = prefixe => prefixe + '-' + Date.now().toString(36) + T.hasard.entier(1679616).toString(36);
  const maintenant = () => new Date().toISOString();

  /** Toutes les listes, la plus récemment utilisée en premier. */
  D.listes = () => operation('readonly', m => (m ? m.getAll() : null)).then(r => (r || [...memoire.values()]).map(propre).sort((a, b) => (b.utilise_le || '').localeCompare(a.utilise_le || '')));
  D.liste = id => operation('readonly', m => (m ? m.get(id) : null)).then(r => { const l = r !== undefined && r !== null ? r : (memoire ? memoire.get(id) : null); return l ? propre(l) : null; });
  D.compter = () => D.listes().then(l => l.length);

  /** Nettoie une liste (lecture d'une sauvegarde, d'une vieille version…). */
  function propre(l) {
    const elements = (Array.isArray(l.elements) ? l.elements : []).filter(e => e && typeof e.texte === 'string' && e.texte.trim())
      .slice(0, D.MAX_ELEMENTS).map(e => ({ id: String(e.id || D.nouvelId('e')), texte: e.texte.trim().slice(0, D.MAX_TEXTE), niveau: [1, 2, 3].includes(e.niveau) ? e.niveau : 1 }));
    const ids = new Set(elements.map(e => e.id));
    return {
      id: String(l.id || D.nouvelId('l')), nom: String(l.nom || 'Liste').trim().slice(0, D.MAX_NOM) || 'Liste', elements,
      niveaux: l.niveaux === true,
      restants: Array.isArray(l.restants) ? l.restants.filter(id => ids.has(id)) : null,
      cree_le: l.cree_le || maintenant(), modifie_le: l.modifie_le || maintenant(), utilise_le: l.utilise_le || l.modifie_le || maintenant()
    };
  }

  /** Enregistre (création ou modification). utiliser : met aussi à jour la date d'usage. */
  D.enregistrer = function (liste, utiliser) {
    const l = propre(liste);
    l.modifie_le = maintenant();
    if (utiliser) l.utilise_le = l.modifie_le;
    if (!l.elements.length) return Promise.reject(new Error('La liste doit contenir au moins un élément.'));
    return operation('readwrite', m => (m ? m.put(l) : (memoire.set(l.id, l), null))).then(() => { D.signaler('listes'); return l; });
  };
  /** Marque une liste comme utilisée (remonte en tête). */
  D.utiliser = l => D.enregistrer(l, true);

  /** Supprime ; renvoie une fonction qui annule la suppression. */
  D.supprimer = function (id) {
    return D.liste(id).then(l => operation('readwrite', m => (m ? m.delete(id) : (memoire.delete(id), null))).then(() => {
      D.signaler('listes');
      return () => (l ? operation('readwrite', m => (m ? m.put(l) : (memoire.set(l.id, l), null))).then(() => D.signaler('listes')) : Promise.resolve());
    }));
  };

  D.toutEffacer = function () {
    try { localStorage.removeItem(CLE); } catch (e) { /* rien */ }
    reglages = null;
    return operation('readwrite', m => (m ? m.clear() : (memoire.clear(), null))).then(() => { D.signaler('listes'); D.signaler('reglages'); });
  };

  /** Découpe un texte collé en éléments : une ligne par élément (ou séparés par ; ou tabulation), vides ignorés. */
  D.lignes = texte => String(texte || '').split(/[\r\n;\t]+/).map(s => s.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim()).filter(Boolean).map(s => s.slice(0, D.MAX_TEXTE));
  D.element = (texte, niveau) => ({ id: D.nouvelId('e'), texte: String(texte).trim().slice(0, D.MAX_TEXTE), niveau: niveau || 1 });
  D.nouvelleListe = (nom, textes) => ({ id: D.nouvelId('l'), nom: String(nom || 'Nouvelle liste').trim().slice(0, D.MAX_NOM), elements: textes.slice(0, D.MAX_ELEMENTS).map(t => D.element(t)), niveaux: false, restants: null });

  /* ---------- Tirage sans remise : état gardé dans la liste ---------- */
  D.restants = l => (Array.isArray(l.restants) ? l.restants : l.elements.map(e => e.id));

  /* ---------- Modèles prêts ---------- */
  D.MODELES = [
    { nom: 'Oui ou non', elements: ['Oui', 'Non'] },
    { nom: 'Jours de la semaine', elements: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'] },
    { nom: 'Chiffres de 1 à 10', elements: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'] },
    { nom: 'Corvées de la maison', elements: ['Vaisselle', 'Aspirateur', 'Poubelles', 'Linge', 'Mettre la table', 'Courses'] },
    { nom: 'Repas du soir', elements: ['Pâtes', 'Pizza', 'Soupe', 'Salade composée', 'Omelette', 'Gratin', 'Crêpes'] },
    { nom: 'Activités du week-end', elements: ['Balade', 'Cinéma', 'Jeux de société', 'Piscine', 'Musée', 'Pique-nique', 'Vélo'] }
  ];

  /* ---------- Sauvegarde et restauration (fichier .json : rien n'est sur un serveur) ---------- */
  D.exporter = () => D.listes().then(listes => JSON.stringify({ app: 'tournette', version: 1, exporte_le: maintenant(), listes }, null, 2));
  /** Restaure : ajoute les listes du fichier ; une liste de même identifiant est remplacée. Renvoie le nombre de listes. */
  D.importer = function (texte) {
    let d;
    try { d = JSON.parse(texte); } catch (e) { return Promise.reject(new Error("Ce fichier n'est pas une sauvegarde Tournette.")); }
    const listes = d && d.app === 'tournette' && Array.isArray(d.listes) ? d.listes.map(propre).filter(l => l.elements.length) : null;
    if (!listes) return Promise.reject(new Error("Ce fichier n'est pas une sauvegarde Tournette."));
    return listes.reduce((p, l) => p.then(() => operation('readwrite', m => (m ? m.put(l) : (memoire.set(l.id, l), null)))), Promise.resolve())
      .then(() => { D.signaler('listes'); return listes.length; });
  };
})();
