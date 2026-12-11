/* pap-donnees.js — PasAPas : données sur le téléphone (IndexedDB) et règles de suivi (séance du jour, douleur, progression, phases).
   Données de santé : rien ne quitte l'appareil. localStorage ne garde que des préférences non sensibles (durée de séance, routines du jour).
   Magasins : profil, blessures, seances, douleurs, tests, adaptations. */
(function () {
  'use strict';
  const CONF = self.PAP_CONFIG;
  const B = self.PAP_BASE, C = self.PAP_COMBINER, P = self.PAP_PROGRESSION;
  const NOM_BASE = 'pasapas', VERSION_BASE = 1;
  const MAGASINS = ['profil', 'blessures', 'seances', 'douleurs', 'tests', 'adaptations'];
  let db = null;
  const cache = { profil: null, blessures: [], seances: [], douleurs: [], tests: [], adaptations: null };

  /* ---------- Index de la base kiné ---------- */
  const index = l => Object.fromEntries(l.map(x => [x.id, x]));
  const EX = index(B.exercices), PA = index(B.pathologies), DR = index(B.drapeaux), TE = index(B.tests), PR = index(B.programmes), SO = index(B.sources);

  /* ---------- IndexedDB ---------- */
  function ouvrir() {
    return new Promise((ok, ko) => {
      const r = indexedDB.open(NOM_BASE, VERSION_BASE);
      r.onupgradeneeded = () => {
        const d = r.result;
        MAGASINS.forEach(m => { if (!d.objectStoreNames.contains(m)) d.createObjectStore(m, { keyPath: 'id' }); });
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
  }
  const tx = (magasin, mode, f) => new Promise((ok, ko) => {
    const t = db.transaction(magasin, mode), s = t.objectStore(magasin);
    let res;
    const req = f(s);
    if (req) req.onsuccess = () => { res = req.result; };
    t.oncomplete = () => ok(res);
    t.onerror = () => ko(t.error);
    t.onabort = () => ko(t.error || new Error('Écriture annulée'));
  });
  const tout = m => tx(m, 'readonly', s => s.getAll());
  const mettre = (m, v) => tx(m, 'readwrite', s => s.put(v));
  const enlever = (m, id) => tx(m, 'readwrite', s => s.delete(id));
  const vider = m => tx(m, 'readwrite', s => s.clear());
  const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- Dates (jour local) ---------- */
  const jour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const ajouterJours = (iso, n) => { const [a, m, j] = iso.split('-').map(Number); return jour(new Date(a, m - 1, j + n)); };
  const ecart = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const dateLongue = iso => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const dateCourte = iso => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

  /* ---------- Préférences non sensibles (localStorage) ---------- */
  function prefs() { try { return Object.assign({ duree: CONF.DUREE_DEFAUT, routines: { date: '', ids: [] } }, JSON.parse(localStorage.getItem('pasapas-prefs') || '{}')); } catch (e) { return { duree: CONF.DUREE_DEFAUT, routines: { date: '', ids: [] } }; } }
  function enregistrerPrefs(p) { try { localStorage.setItem('pasapas-prefs', JSON.stringify(Object.assign(prefs(), p))); } catch (e) { /* stockage plein : sans gravité */ } }
  function routinesDuJour() { const p = prefs(); return p.routines.date === jour() ? p.routines.ids.filter(id => PR[id]) : []; }
  function choisirRoutines(ids) { enregistrerPrefs({ routines: { date: jour(), ids } }); }

  /* ---------- Démarrage ---------- */
  async function demarrer() {
    db = await ouvrir();
    await recharger();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  async function recharger() {
    const [pr, bl, se, dou, te, ad] = await Promise.all(MAGASINS.map(tout));
    cache.profil = pr.find(x => x.id === 'moi') || null;
    cache.blessures = bl.sort((a, b) => (a.creeLe || '').localeCompare(b.creeLe || ''));
    cache.seances = se.sort((a, b) => a.date.localeCompare(b.date) || (a.heure || '').localeCompare(b.heure || ''));
    cache.douleurs = dou.sort((a, b) => a.date.localeCompare(b.date));
    cache.tests = te.sort((a, b) => a.date.localeCompare(b.date));
    cache.adaptations = ad.find(x => x.id === 'kine') || { id: 'kine', masques: [], dosages: {}, consignes: {}, note: '' };
  }

  /* ---------- Profil ---------- */
  const accepte = () => !!(cache.profil && cache.profil.accepteLe);
  async function enregistrerProfil(p) { cache.profil = Object.assign({ id: 'moi', conditions: [] }, cache.profil || {}, p, { id: 'moi' }); await mettre('profil', cache.profil); }

  /* ---------- Blessures ---------- */
  const blessures = () => cache.blessures.slice();
  const blessure = id => cache.blessures.find(b => b.id === id) || null;
  const actives = () => cache.blessures.filter(b => b.statut === 'active');
  async function enregistrerBlessure(b) {
    if (!b.id) { b.id = nouvelId(); b.creeLe = new Date().toISOString(); }
    b.modifieLe = new Date().toISOString();
    await mettre('blessures', b);
    const i = cache.blessures.findIndex(x => x.id === b.id);
    if (i < 0) cache.blessures.push(b); else cache.blessures[i] = b;
    return b;
  }
  async function supprimerBlessure(id) {
    await enlever('blessures', id);
    for (const d of cache.douleurs.filter(x => x.blessure === id)) await enlever('douleurs', d.id);
    await recharger();
  }
  /** Nom court d'une blessure : « coude droit », « tibia ». */
  const nomZone = b => C.zoneBlessure(b, PA[b.pathologie]);
  /** Drapeaux rouges à demander pour une pathologie : ceux de la fiche et ceux de sa zone, les plus urgents d'abord. */
  const URGENCE = { 'urgence-15': 0, urgences: 1, 'medecin-rapide': 2, medecin: 3 };
  // Régions du corps : un signal propre à une région (ex. phlébite du mollet) n'est demandé que pour une blessure de cette région.
  const REGIONS = {
    'membre-sup': ['epaule', 'bras', 'coude', 'poignet', 'main', 'rachis-cervical'],
    'membre-inf': ['hanche', 'aine', 'cuisse', 'genou', 'jambe', 'mollet', 'cheville', 'pied', 'ischio-jambiers', 'rachis-lombaire'],
    tronc: ['rachis-lombaire', 'rachis-thoracique', 'rachis-cervical', 'epaule']
  };
  // Signes qui touchent aussi d'autres régions que celles notées dans la base (le syndrome des loges vaut pour la jambe ET l'avant-bras)
  const ZONES_EN_PLUS = { 'rf-syndrome-loges': ['coude', 'poignet', 'bras', 'cuisse'] };
  const regionsDe = z => Object.keys(REGIONS).filter(r => REGIONS[r].includes(z));
  /** Le signal concerne-t-il cette zone ? Oui s'il est général (aucune zone précise), ou si une de ses zones est dans la même région. */
  function drapeauConcerne(d, zone) {
    if (zone === 'general') return true;
    const zones = d.zones.concat(ZONES_EN_PLUS[d.id] || []).filter(z => z !== 'general');
    if (!zones.length || zones.includes(zone)) return true;
    const mes = regionsDe(zone);
    return zones.some(z => regionsDe(z).some(r => mes.includes(r)));
  }
  function drapeauxPour(pathoId) {
    const p = PA[pathoId];
    const ids = new Set(p.drapeaux_rouges || []);
    if (p.zone !== 'general') B.drapeaux.forEach(d => { if (d.zones.includes(p.zone)) ids.add(d.id); });
    return [...ids].map(id => DR[id]).filter(d => d && drapeauConcerne(d, p.zone)).sort((a, b) => URGENCE[a.niveau_urgence] - URGENCE[b.niveau_urgence]);
  }
  /** Phase proposée d'après le temps écoulé depuis le début (pathologies « oui » et « après avis » ; jamais pour « non »). */
  function phaseProposee(pathoId, debut) {
    const p = PA[pathoId], semaines = ecart(debut, jour()) / 7;
    for (let i = 0; i < p.phases.length; i++) {
      const fin = P.semainesFin(p.phases[i].duree_indicative);
      if (fin == null || semaines < fin) return i;
    }
    return p.phases.length - 1;
  }

  /* ---------- Séance du jour ---------- */
  function entreeCombiner(date, duree, routines) {
    return { base: B, blessures: actives(), profil: cache.profil || { conditions: [] }, routines: routines || routinesDuJour(), duree: duree || prefs().duree, date: date || jour(), adaptations: cache.adaptations };
  }
  const seanceDuJour = (duree, routines) => C.combiner(entreeCombiner(jour(), duree, routines));
  const semaine = duree => C.semaine(entreeCombiner(jour(), duree));
  const seances = () => cache.seances.slice();
  async function enregistrerSeance(s) { if (!s.id) s.id = nouvelId(); await mettre('seances', s); const i = cache.seances.findIndex(x => x.id === s.id); if (i < 0) cache.seances.push(s); else cache.seances[i] = s; return s; }

  /* ---------- Douleurs ---------- */
  const douleurs = () => cache.douleurs.slice();
  async function ajouterDouleur(d) { d.id = d.id || nouvelId(); d.date = d.date || jour(); await mettre('douleurs', d); cache.douleurs.push(d); return d; }
  /** Douleur la plus forte par jour pour une blessure (courbes) : [{ date, douleur }]. */
  function courbe(blessureId, jours = 42) {
    const depuis = ajouterJours(jour(), -jours), parJour = {};
    cache.douleurs.filter(d => d.blessure === blessureId && d.type !== 'lendemain' && typeof d.douleur === 'number' && d.date >= depuis)
      .forEach(d => { parJour[d.date] = Math.max(parJour[d.date] ?? 0, d.douleur); });
    return Object.entries(parJour).sort().map(([date, douleur]) => ({ date, douleur }));
  }
  /** Historique (exercice, blessure) avec la réponse du lendemain de chaque séance. */
  function historique(blessureId, exoId) {
    const lend = {};
    cache.douleurs.filter(d => d.blessure === blessureId && d.type === 'lendemain').forEach(d => { lend[d.seanceDate] = d.reponse; });
    return cache.douleurs.filter(d => d.blessure === blessureId && d.exo === exoId && d.type === 'exercice')
      .map(d => ({ date: d.date, douleur: d.douleur, lendemain: lend[d.date] || null }));
  }

  /** Après une séance : douleurs enregistrées, régressions en zone rouge, compteur de séances rouges. Renvoie les messages. */
  async function terminerSeance(seance, mesures) {
    const messages = [];
    for (const m of mesures) await ajouterDouleur({ type: 'exercice', blessure: m.blessure, exo: m.exo, douleur: m.douleur, date: seance.date, seance: seance.id });
    for (const b of actives()) {
      const sienne = mesures.filter(m => m.blessure === b.id);
      if (!sienne.length) continue;
      const maxi = Math.max(...sienne.map(m => m.douleur));
      if (P.feu(maxi) === 'rouge') {
        b.rouges = (b.rouges || 0) + 1;
        const pire = sienne.reduce((a, x) => x.douleur > a.douleur ? x : a, sienne[0]);
        const r = regresser(b, pire.exo);
        if (r) messages.push({ blessure: b.id, texte: `Votre ${nomZone(b)} a eu mal pendant ${EX[pire.exo].nom} : prochaine séance avec ${EX[r].nom}, plus simple.`, annuler: { blessure: b.id, de: pire.exo, par: r } });
        if (b.rouges >= CONF.ROUGES_AVANT_QUESTIONNAIRE) { b.questionnaireARefaire = true; messages.push({ blessure: b.id, texte: `Deux séances douloureuses pour votre ${nomZone(b)} : refaites le questionnaire de sécurité avant la prochaine séance.` }); }
        await enregistrerBlessure(b);
      }
    }
    return messages;
  }
  /** Remplace un exercice par sa régression (même famille) dans les substitutions d'une blessure. Renvoie l'id choisi ou null. */
  function regresser(b, exoId) {
    const r = EX[exoId] && EX[exoId].regression;
    if (!r || !EX[r]) return null;
    b.substitutions = b.substitutions || {};
    const origine = Object.keys(b.substitutions).find(k => b.substitutions[k] === exoId) || exoId;
    if (!PA[b.pathologie].phases[b.phase].exercices.includes(origine)) return null;
    b.substitutions[origine] = r;
    return r;
  }
  async function annulerSubstitution(blessureId, de, par) {
    const b = blessure(blessureId); if (!b || !b.substitutions) return;
    const origine = Object.keys(b.substitutions).find(k => b.substitutions[k] === par);
    if (origine) { if (origine === de) delete b.substitutions[origine]; else b.substitutions[origine] = de; }
    await enregistrerBlessure(b);
  }

  /* ---------- Cartes de suivi (Aujourd'hui) ---------- */
  /** Questions du lendemain : la dernière séance (hier ou avant-hier) sans réponse, une question par blessure travaillée. */
  function questionsLendemain() {
    const auj = jour(), res = [];
    actives().forEach(b => {
      const dates = [...new Set(cache.douleurs.filter(d => d.blessure === b.id && d.type === 'exercice' && d.date < auj).map(d => d.date))].sort();
      const der = dates[dates.length - 1];
      if (!der || ecart(der, auj) > 3) return;
      if (cache.douleurs.some(d => d.blessure === b.id && d.type === 'lendemain' && d.seanceDate === der)) return;
      res.push({ blessure: b, seanceDate: der, hier: ecart(der, auj) === 1 });
    });
    return res;
  }
  async function repondreLendemain(b, seanceDate, reponse) {
    await ajouterDouleur({ type: 'lendemain', blessure: b.id, seanceDate, reponse, date: jour() });
    if (reponse !== 'pire') return null;
    // Pire le lendemain : zone rouge → régression de l'exercice le plus douloureux de cette séance
    b.rouges = (b.rouges || 0) + 1;
    const mesures = cache.douleurs.filter(d => d.blessure === b.id && d.type === 'exercice' && d.date === seanceDate).sort((x, y) => y.douleur - x.douleur);
    let msg = `Votre ${nomZone(b)} va moins bien : la prochaine séance est allégée.`;
    let annuler = null;
    for (const m of mesures) {
      const r = regresser(b, m.exo);
      if (r) { msg = `Votre ${nomZone(b)} va moins bien : ${EX[m.exo].nom} remplacé par ${EX[r].nom} à la prochaine séance.`; annuler = { blessure: b.id, de: m.exo, par: r }; break; }
    }
    if (b.rouges >= CONF.ROUGES_AVANT_QUESTIONNAIRE) b.questionnaireARefaire = true;
    await enregistrerBlessure(b);
    return { texte: msg, annuler };
  }
  /** Progressions proposées : 2 séances vertes de suite sur un exercice qui a une progression de la même famille. */
  function propositions() {
    const res = [];
    actives().forEach(b => {
      const ph = PA[b.pathologie].phases[b.phase];
      ph.exercices.forEach(origine => {
        const courant = (b.substitutions || {})[origine] || origine, e = EX[courant];
        if (!e || !e.progression || !EX[e.progression] || EX[e.progression].categorie !== e.categorie) return;
        if (b.refus && b.refus[courant] && ecart(b.refus[courant], jour()) < 7) return;
        const h = historique(b.id, courant).filter(x => !b.progresseLe || !b.progresseLe[courant] || x.date > b.progresseLe[courant]);
        if (P.decision(h) === 'progression') res.push({ blessure: b, origine, de: courant, vers: e.progression });
      });
    });
    return res;
  }
  async function accepterProgression(p) {
    const b = p.blessure;
    b.substitutions = Object.assign({}, b.substitutions, { [p.origine]: p.vers });
    b.progresseLe = Object.assign({}, b.progresseLe, { [p.vers]: jour() });
    await enregistrerBlessure(b);
  }
  async function refuserProgression(p) { const b = p.blessure; b.refus = Object.assign({}, b.refus, { [p.de]: jour() }); await enregistrerBlessure(b); }
  /** Fin de la durée indicative de la phase atteinte (et une phase suivante existe). */
  function phasesAProposer() {
    return actives().filter(b => {
      const p = PA[b.pathologie], ph = p.phases[b.phase];
      if (b.phase >= p.phases.length - 1) return false;
      const fin = P.semainesFin(ph.duree_indicative);
      if (fin == null) return false;
      // Les durées indicatives de la base comptent depuis le début de la blessure (« Reprise : 2 à 6 semaines ») ; au moins 7 jours dans la phase
      if (b.phaseReporteeLe && ecart(b.phaseReporteeLe, jour()) < 7) return false;
      if (b.debutPhase && ecart(b.debutPhase, jour()) < 7) return false;
      return ecart(b.debut, jour()) >= fin * 7;
    });
  }
  async function changerPhase(b, phase) {
    b.phase = phase; b.debutPhase = jour(); b.substitutions = {}; b.rouges = 0; b.phaseReporteeLe = null;
    await enregistrerBlessure(b);
  }
  /** Non-amélioration : la douleur ne baisse pas après le délai de la pathologie. */
  function nonAmeliorees() {
    return actives().filter(b => {
      if (b.avisConseilleLe && ecart(b.avisConseilleLe, jour()) < 14) return false;
      const debut = (b.creeLe || '').slice(0, 10) || b.debut;
      return P.nonAmelioration({ debut, aujourdhui: jour(), delaiSemaines: P.delaiAmelioration(PA[b.pathologie].evolution_habituelle), douleurInitiale: b.douleurInitiale,
        mesures: courbe(b.id, 120) });
    });
  }

  /* ---------- Tests ---------- */
  const tests = () => cache.tests.slice();
  async function ajouterTest(t) { t.id = nouvelId(); t.date = t.date || jour(); await mettre('tests', t); cache.tests.push(t); return t; }
  async function supprimerTest(id) { await enlever('tests', id); cache.tests = cache.tests.filter(t => t.id !== id); }

  /* ---------- Adaptations du kiné ---------- */
  const adaptations = () => JSON.parse(JSON.stringify(cache.adaptations));
  async function enregistrerAdaptations(a) { cache.adaptations = Object.assign({ id: 'kine' }, a, { id: 'kine' }); await mettre('adaptations', cache.adaptations); }

  /* ---------- Sauvegarde ---------- */
  async function exporter() {
    const d = { app: 'pasapas', version: CONF.VERSION, date: new Date().toISOString() };
    for (const m of MAGASINS) d[m] = await tout(m);
    return d;
  }
  async function importer(d) {
    if (!d || d.app !== 'pasapas') throw new Error('Ce fichier n’est pas une sauvegarde PasAPas.');
    for (const m of MAGASINS) if (d[m] && !Array.isArray(d[m])) throw new Error('Sauvegarde abîmée (' + m + ').');
    for (const m of MAGASINS) { await vider(m); for (const v of d[m] || []) if (v && v.id) await mettre(m, v); }
    await recharger();
  }
  async function toutEffacer() { for (const m of MAGASINS) await vider(m); try { localStorage.removeItem('pasapas-prefs'); } catch (e) { /* rien */ } await recharger(); }

  window.pap = {
    B, EX, PA, DR, TE, PR, SO, C, P, CONF,
    demarrer, recharger, accepte, profil: () => cache.profil, enregistrerProfil,
    blessures, blessure, actives, enregistrerBlessure, supprimerBlessure, nomZone, drapeauxPour, drapeauConcerne, phaseProposee, URGENCE,
    prefs, enregistrerPrefs, routinesDuJour, choisirRoutines,
    seanceDuJour, semaine, seances, enregistrerSeance, terminerSeance, annulerSubstitution,
    douleurs, ajouterDouleur, courbe, historique, questionsLendemain, repondreLendemain,
    propositions, accepterProgression, refuserProgression, phasesAProposer, changerPhase, nonAmeliorees,
    tests, ajouterTest, supprimerTest, adaptations, enregistrerAdaptations,
    exporter, importer, toutEffacer,
    jour, ajouterJours, ecart, dateLongue, dateCourte
  };
})();
