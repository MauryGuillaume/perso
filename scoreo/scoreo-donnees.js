/* scoreo-donnees.js — Scoreo : données sur le téléphone.
   Parties dans IndexedDB (base « scoreo », magasin « parties ») ; joueurs et règles perso dans localStorage (clé « scoreo »).
   Rien ne quitte l'appareil. */
(function () {
  'use strict';
  const S = window.scoreo = window.scoreo || {};
  const CLE = 'scoreo';
  S.COULEURS = 8;

  /* ---------- Petits événements entre écrans ---------- */
  const ecouteurs = {};
  S.ecouter = (nom, fn) => { (ecouteurs[nom] = ecouteurs[nom] || []).push(fn); return () => { ecouteurs[nom] = ecouteurs[nom].filter(f => f !== fn); }; };
  const prevenir = nom => (ecouteurs[nom] || []).slice().forEach(f => { try { f(); } catch (e) { console.error(e); } });

  S.id = prefixe => prefixe + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /* ---------- localStorage : joueurs et règles perso ---------- */
  function lire() {
    try {
      const d = JSON.parse(localStorage.getItem(CLE) || 'null');
      if (d && typeof d === 'object') return { version: 1, joueurs: Array.isArray(d.joueurs) ? d.joueurs : [], regles: Array.isArray(d.regles) ? d.regles : [] };
    } catch (e) { /* données illisibles : on repart de zéro */ }
    return { version: 1, joueurs: [], regles: [] };
  }
  let etat = lire();
  function ecrire(quoi) {
    try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch (e) { console.error(e); }
    prevenir(quoi);
  }
  window.addEventListener('storage', e => { if (e.key === CLE) { etat = lire(); prevenir('joueurs'); prevenir('regles'); } });

  const nettoyerNom = n => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 30);
  S.joueurs = () => etat.joueurs.slice();
  S.joueur = id => etat.joueurs.find(j => j.id === id) || null;
  S.couleurLibre = function () {
    const prises = etat.joueurs.map(j => j.couleur);
    for (let c = 1; c <= S.COULEURS; c++) if (!prises.includes(c)) return c;
    return (etat.joueurs.length % S.COULEURS) + 1;
  };
  S.ajouterJoueur = function (nom, couleur) {
    nom = nettoyerNom(nom);
    if (!nom) throw new Error('Donne un prénom.');
    if (etat.joueurs.some(j => j.nom.toLowerCase() === nom.toLowerCase())) throw new Error(nom + ' est déjà dans tes joueurs.');
    const j = { id: S.id('j'), nom, couleur: couleur >= 1 && couleur <= S.COULEURS ? couleur : S.couleurLibre() };
    etat.joueurs.push(j);
    ecrire('joueurs');
    return j;
  };
  S.modifierJoueur = function (id, champs) {
    const j = S.joueur(id);
    if (!j) throw new Error('Joueur introuvable.');
    if (champs.nom !== undefined) {
      const nom = nettoyerNom(champs.nom);
      if (!nom) throw new Error('Donne un prénom.');
      if (etat.joueurs.some(x => x.id !== id && x.nom.toLowerCase() === nom.toLowerCase())) throw new Error(nom + ' est déjà dans tes joueurs.');
      j.nom = nom;
    }
    if (champs.couleur >= 1 && champs.couleur <= S.COULEURS) j.couleur = champs.couleur;
    ecrire('joueurs');
    return j;
  };
  S.supprimerJoueur = function (id) {
    const i = etat.joueurs.findIndex(j => j.id === id);
    if (i < 0) return null;
    const [j] = etat.joueurs.splice(i, 1);
    ecrire('joueurs');
    return { joueur: j, position: i };
  };
  S.remettreJoueur = function (sauve) {
    etat.joueurs.splice(Math.min(sauve.position, etat.joueurs.length), 0, sauve.joueur);
    ecrire('joueurs');
  };

  S.regles = () => etat.regles.slice();
  S.regle = id => etat.regles.find(r => r.id === id) || null;
  S.enregistrerRegle = function (r) {
    const x = S.normaliserRegle(r);
    x.id = r.id && String(r.id).startsWith('r-') ? r.id : S.id('r');
    const i = etat.regles.findIndex(y => y.id === x.id);
    if (i >= 0) etat.regles[i] = x; else etat.regles.push(x);
    ecrire('regles');
    return x;
  };
  S.supprimerRegle = function (id) {
    const i = etat.regles.findIndex(r => r.id === id);
    if (i < 0) return null;
    const [r] = etat.regles.splice(i, 1);
    ecrire('regles');
    return { regle: r, position: i };
  };
  S.remettreRegle = function (sauve) { etat.regles.splice(Math.min(sauve.position, etat.regles.length), 0, sauve.regle); ecrire('regles'); };
  /** Modèle d'un jeu : intégré ou règle perso. */
  S.modele = id => S.jeuIntegre(id) || S.regle(id);

  /* ---------- IndexedDB : parties ---------- */
  let dbPromesse = null;
  const memoire = new Map(); // si IndexedDB est indisponible (navigation privée ancienne) : la partie vit le temps de l'ouverture
  S.sansStockage = false;
  function db() {
    if (dbPromesse) return dbPromesse;
    dbPromesse = new Promise(resolve => {
      if (!('indexedDB' in window)) { S.sansStockage = true; resolve(null); return; }
      let req;
      try { req = indexedDB.open('scoreo', 1); } catch (e) { S.sansStockage = true; resolve(null); return; }
      req.onupgradeneeded = () => {
        const base = req.result;
        if (!base.objectStoreNames.contains('parties')) {
          const st = base.createObjectStore('parties', { keyPath: 'id' });
          st.createIndex('date', 'date');
          st.createIndex('statut', 'statut');
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => { S.sansStockage = true; resolve(null); };
      req.onblocked = () => { S.sansStockage = true; resolve(null); };
    });
    return dbPromesse;
  }
  function transaction(mode, faire) {
    return db().then(base => new Promise((resolve, reject) => {
      if (!base) { resolve(faire(null)); return; }
      const tx = base.transaction('parties', mode);
      const st = tx.objectStore('parties');
      let resultat;
      const r = faire(st);
      if (r && 'onsuccess' in r) r.onsuccess = () => { resultat = r.result; };
      tx.oncomplete = () => resolve(resultat);
      tx.onerror = () => reject(new Error('Enregistrement impossible sur ce téléphone.'));
      tx.onabort = () => reject(new Error('Enregistrement impossible (mémoire pleine ?).'));
    }));
  }
  S.parties = async function () {
    const liste = await transaction('readonly', st => (st ? st.getAll() : null)) || [...memoire.values()];
    return liste.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  };
  S.partie = async function (id) {
    if (!id) return null;
    const p = await transaction('readonly', st => (st ? st.get(id) : null));
    return p || memoire.get(id) || null;
  };
  S.partiesEnCours = async () => (await S.parties()).filter(p => p.statut === 'en-cours');

  /** Enregistre la partie après avoir recalculé son résumé (totaux, gagnant, fin automatique). */
  S.enregistrerPartie = async function (p) {
    const calc = S.calculer(p);
    if (calc.fini && p.statut === 'en-cours') { p.statut = 'terminee'; p.fin = new Date().toISOString(); p.finAuto = true; }
    else if (!calc.fini && p.statut === 'terminee' && p.finAuto) { p.statut = 'en-cours'; p.fin = null; p.finAuto = false; }
    const calc2 = S.calculer(p);
    p.gagnant = p.statut === 'terminee' ? calc2.gagnants : [];
    p.resume = { totaux: calc2.totaux, classement: calc2.classement.map(c => c.id), manches: (p.manches || []).length };
    p.maj = new Date().toISOString();
    const copie = JSON.parse(JSON.stringify(p));
    await transaction('readwrite', st => (st ? st.put(copie) : memoire.set(copie.id, copie)));
    prevenir('parties');
    return p;
  };
  S.supprimerPartie = async function (id) {
    await transaction('readwrite', st => (st ? st.delete(id) : memoire.delete(id)));
    prevenir('parties');
  };

  /** Crée une partie : copie du modèle et des joueurs (les changements futurs ne touchent pas l'historique). */
  S.nouvellePartie = async function ({ jeu, joueurs, equipes, reglages }) {
    const modele = S.modele(jeu);
    if (!modele) throw new Error('Jeu introuvable.');
    const copieModele = JSON.parse(JSON.stringify(modele));
    if (reglages && ['haut', 'bas'].includes(reglages.sens) && !copieModele.descendre && copieModele.integre && copieModele.id === 'libre') copieModele.sens = reglages.sens;
    const js = joueurs.map(id => S.joueur(id)).filter(Boolean).map(j => ({ id: j.id, nom: j.nom, couleur: j.couleur }));
    const p = {
      id: S.id('p'), jeu: modele.id, modele: copieModele, reglages: Object.assign({}, reglages || {}),
      joueurs: js, equipes: equipes && equipes.length ? equipes.map(e => e.slice()) : null, manches: [],
      date: new Date().toISOString(), fin: null, statut: 'en-cours', gagnant: []
    };
    return S.enregistrerPartie(p);
  };

  /* ---------- Statistiques d'un joueur ---------- */
  S.statsJoueur = function (id, parties) {
    const terminees = parties.filter(p => p.statut === 'terminee' && (p.joueurs || []).some(j => j.id === id)).sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    const st = { parties: terminees.length, victoires: 0, parJeu: {}, meilleur: null, serie: 0, serieMax: 0, prises: 0, prisesReussies: 0, dernieres: terminees.slice(-5).reverse() };
    let serie = 0;
    terminees.forEach(p => {
      const calc = S.calculer(p);
      const part = calc.participants.find(x => x.membres.includes(id));
      const gagne = !!part && (p.gagnant || []).includes(part.id);
      const nom = p.modele.nom;
      const pj = st.parJeu[nom] = st.parJeu[nom] || { parties: 0, victoires: 0 };
      pj.parties++;
      if (gagne) { st.victoires++; pj.victoires++; serie++; } else serie = 0;
      st.serieMax = Math.max(st.serieMax, serie);
      if (part && !part.equipe && p.modele.sens === 'haut' && !p.modele.descendre) {
        const t = calc.totaux[part.id];
        if (st.meilleur == null || t > st.meilleur.total) st.meilleur = { total: t, jeu: nom };
      }
      if (p.modele.saisie === 'tarot') {
        calc.detail.forEach((d, i) => {
          const s = p.manches[i].saisie;
          if (s.preneur === id) { st.prises++; if (S.tarotDonne(s, calc.participants.length).reussi) st.prisesReussies++; }
        });
      }
    });
    st.serie = serie;
    return st;
  };

  /* ---------- Sauvegarde et restauration (fichier .json) ---------- */
  S.exporter = async function () {
    return { application: 'scoreo', version: 1, date: new Date().toISOString(), joueurs: etat.joueurs, regles: etat.regles, parties: await S.parties() };
  };
  S.importer = async function (d) {
    if (!d || d.application !== 'scoreo' || !Array.isArray(d.parties)) throw new Error('Ce fichier n’est pas une sauvegarde de Scoreo.');
    let nj = 0, nr = 0, np = 0;
    (d.joueurs || []).forEach(j => {
      if (!j || !j.id || !nettoyerNom(j.nom)) return;
      const ex = S.joueur(j.id);
      const propre = { id: String(j.id), nom: nettoyerNom(j.nom), couleur: j.couleur >= 1 && j.couleur <= S.COULEURS ? j.couleur : 1 };
      if (ex) Object.assign(ex, propre); else { etat.joueurs.push(propre); nj++; }
    });
    (d.regles || []).forEach(r => {
      if (!r || !r.id) return;
      const x = S.normaliserRegle(r); x.id = String(r.id);
      const i = etat.regles.findIndex(y => y.id === x.id);
      if (i >= 0) etat.regles[i] = x; else { etat.regles.push(x); nr++; }
    });
    ecrire('joueurs'); prevenir('regles');
    for (const p of d.parties) {
      if (!p || !p.id || !p.modele || !Array.isArray(p.joueurs) || !Array.isArray(p.manches)) continue;
      const deja = await S.partie(p.id);
      await S.enregistrerPartie(p);
      if (!deja) np++;
    }
    return { joueurs: nj, regles: nr, parties: np };
  };
})();
