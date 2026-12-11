/* donnees.js — Respiraly : techniques, moments, programmes, jalons, stockage local (IndexedDB) et calculs.
   Rien ne quitte le téléphone : base « respiraly », magasins « seances » et « reglages ». */
(function () {
  'use strict';
  const R = window.respi = window.respi || {};

  /* ---------- Phases ---------- */
  // Types de phase : 0 inspiration, 1 rétention poumons pleins, 2 expiration, 3 pause poumons vides, 4 seconde inspiration (soupir)
  R.PHASES = ['Inspirez', 'Bloquez', 'Expirez', 'Pause', 'Encore un peu'];
  R.NOMS_PHASES = ['Inspiration', 'Rétention', 'Expiration', 'Pause'];
  R.VOIX_PHASES = ['Inspirez', 'Bloquez', 'Expirez', 'Pause', 'Encore un peu'];

  /* ---------- Techniques ----------
     rythme = [inspiration, rétention, expiration, pause] en secondes, ou sequence = [[type, s], …] pour un cycle libre,
     ou progressif = { de: rythme, a: rythme } : le rythme glisse de « de » à « a » pendant les 2 premiers tiers. */
  R.EXERCICES = {
    coherence: { nom: 'Cohérence cardiaque', rythme: [5, 0, 5, 0], texte: 'Inspirez 5 s, expirez 5 s : six respirations par minute.' },
    apaisante: { nom: 'Respiration apaisante', rythme: [4, 0, 6, 0], texte: 'Une expiration plus longue que l’inspiration, pour ralentir en douceur.' },
    carre: { nom: 'Respiration carrée', rythme: [4, 4, 4, 4], texte: 'Inspirez, bloquez, expirez, bloquez : 4 s chacun. Pour se recentrer.' },
    r478: { nom: 'Respiration 4-7-8', rythme: [4, 7, 8, 0], texte: 'Inspirez 4 s, bloquez 7 s, expirez 8 s. Un rythme lent, souvent pratiqué le soir.' },
    soupir: { nom: 'Soupir physiologique', sequence: [[0, 2], [4, 1], [2, 6]], texte: 'Deux inspirations par le nez, puis une longue expiration par la bouche. Court et efficace pour souffler.' },
    progressif: { nom: 'Rythme progressif', progressif: { de: [4, 0, 4, 0], a: [4, 0, 8, 0] }, texte: 'Commence à 4-4 et allonge peu à peu l’expiration jusqu’à 4-8.' },
    dynamisante: { nom: 'Respiration dynamisante', rythme: [4, 0, 2, 0], texte: 'Inspiration ample, expiration courte : un réveil en douceur. Restez à un rythme confortable.' },
    perso: { nom: 'Personnalisé', rythme: null, texte: 'Votre propre rythme, de 0 à 10 s par phase.' }
  };
  R.ORDRE_EXERCICES = ['coherence', 'apaisante', 'carre', 'r478', 'soupir', 'progressif', 'dynamisante', 'perso'];

  /** Rythme lisible : « 5-5 », « 4-4-4-4 », « 2+1-6 », « 4-4 → 4-8 ». */
  R.rythmeTexte = r => (r || []).filter(v => v > 0).join('-');
  R.etiquetteExercice = (cle, perso) => {
    const ex = R.EXERCICES[cle];
    if (!ex) return '';
    if (ex.sequence) return '2+1-6';
    if (ex.progressif) return `${R.rythmeTexte(ex.progressif.de)} → ${R.rythmeTexte(ex.progressif.a)}`;
    return R.rythmeTexte(cle === 'perso' ? perso : ex.rythme);
  };
  /** Rythme valide : 4 entiers de 0 à 10, inspiration et expiration d'au moins 1 s. */
  R.rythmeValide = r => Array.isArray(r) && r.length === 4 && r.every(v => Number.isInteger(v) && v >= 0 && v <= 10) && r[0] >= 1 && r[2] >= 1;
  R.nomExercice = s => (R.EXERCICES[s.exercice] || R.EXERCICES.perso).nom;

  /** Phases d'un cycle à partir d'un rythme [in, ret, ex, pause]. */
  const phasesDe = r => r.map((s, type) => ({ type, ms: Math.round(s * 1000) })).filter(p => p.ms > 0);

  /** Chronologie complète d'une séance : [{ type, debut, ms, cycle }], durée totale, cycles. Nombre entier de cycles. */
  R.chronologie = (cle, minutes, perso) => {
    const ex = R.EXERCICES[cle];
    if (!ex) return null;
    const cible = minutes * 60000;
    const cycleDe = n => {
      if (ex.sequence) return ex.sequence.map(([type, s]) => ({ type, ms: s * 1000 }));
      if (ex.progressif) {
        // Le rythme glisse sur les deux premiers tiers de la séance (estimés sur le cycle moyen), puis reste au rythme final
        const moyen = (ex.progressif.de.reduce((a, b) => a + b) + ex.progressif.a.reduce((a, b) => a + b)) / 2 * 1000;
        const t = Math.min(1, n / Math.max(1, (cible * 2 / 3) / moyen));
        return phasesDe(ex.progressif.de.map((v, i) => Math.round((v + (ex.progressif.a[i] - v) * t) * 2) / 2));
      }
      const r = cle === 'perso' ? perso : ex.rythme;
      return R.rythmeValide(r) ? phasesDe(r) : null;
    };
    const phases = [];
    let t = 0, cycles = 0;
    while (t < cible || cycles === 0) {
      const cycle = cycleDe(cycles);
      if (!cycle) return null;
      const duree = cycle.reduce((a, p) => a + p.ms, 0);
      if (cycles > 0 && t + duree / 2 > cible) break; // on s'arrête au cycle le plus proche de la durée choisie
      cycle.forEach(p => { phases.push({ type: p.type, ms: p.ms, debut: t, cycle: cycles }); t += p.ms; });
      cycles++;
    }
    return { phases, totalMs: t, cycles };
  };

  /* ---------- Moments (accueil) ---------- */
  R.MOMENTS = [
    { id: 'stress', nom: 'Coup de stress', texte: '1 minute pour souffler', exercice: 'soupir', minutes: 1, couleur: 'm1' },
    { id: 'examen', nom: 'Avant un examen', texte: '3 min de cohérence', exercice: 'coherence', minutes: 3, couleur: 'm2' },
    { id: 'travail', nom: 'Pause au travail', texte: '3 min pour se recentrer', exercice: 'carre', minutes: 3, couleur: 'm3' },
    { id: 'sommeil', nom: 'S’endormir', texte: '8 min, écran éteint', exercice: 'progressif', minutes: 8, couleur: 'm4', sommeil: true },
    { id: 'matin', nom: 'Bien démarrer', texte: '3 min pour se réveiller', exercice: 'dynamisante', minutes: 3, couleur: 'm5' },
    { id: 'coherence', nom: 'Cohérence du jour', texte: 'Le classique, 5 min', exercice: 'coherence', minutes: 5, couleur: 'm6' }
  ];
  R.moment = id => R.MOMENTS.find(m => m.id === id) || null;

  /* ---------- Programmes ---------- */
  const jour = (titre, exercice, minutes, conseil, sommeil) => ({ titre, exercice, minutes, conseil, sommeil: !!sommeil });
  R.PROGRAMMES = [
    { id: 'decouvrir', nom: 'Découvrir en 7 jours', duree: '7 jours · 2 à 5 min', texte: 'Une technique par jour pour trouver celle qui vous convient.', jours: [
      jour('La cohérence cardiaque', 'coherence', 2, 'Asseyez-vous le dos droit, les pieds à plat. Suivez simplement le cercle.'),
      jour('L’expiration longue', 'apaisante', 3, 'Laissez l’expiration s’allonger sans forcer, comme un soupir lent.'),
      jour('La respiration carrée', 'carre', 3, 'Chaque côté du carré est une phase. Gardez les épaules relâchées pendant les rétentions.'),
      jour('Le soupir', 'soupir', 2, 'Deux petites inspirations par le nez, puis tout relâcher par la bouche.'),
      jour('Le 4-7-8', 'r478', 3, 'Si la rétention de 7 s est inconfortable, revenez à la respiration apaisante.'),
      jour('Le rythme progressif', 'progressif', 4, 'Le rythme ralentit tout seul : laissez-vous porter.'),
      jour('Votre séance', 'coherence', 5, 'Cinq minutes complètes. Notez votre ressenti avant et après.')
    ] },
    { id: 'examens', nom: 'Préparer ses examens', duree: '14 jours · 3 à 5 min', texte: 'Une routine courte pour aborder révisions et épreuves plus sereinement.', jours: [
      jour('Premier rendez-vous', 'coherence', 3, 'Choisissez un moment fixe, par exemple avant de commencer vos révisions.'),
      jour('Avant de réviser', 'coherence', 3, 'Faites cette séance juste avant d’ouvrir vos cours.'),
      jour('Se recentrer', 'carre', 3, 'La respiration carrée aide à revenir à la tâche quand l’esprit s’éparpille.'),
      jour('Pause entre deux chapitres', 'soupir', 2, 'Un soupir ou deux entre deux chapitres, puis on reprend.'),
      jour('La cohérence, 4 min', 'coherence', 4, 'Allongez un peu la séance : la régularité compte plus que la durée.'),
      jour('Le soir des révisions', 'apaisante', 4, 'Pour couper avec les cours avant le repas ou la soirée.'),
      jour('Bilan de la semaine', 'coherence', 5, 'Regardez votre historique : combien de séances cette semaine ?'),
      jour('Reprendre le rythme', 'coherence', 3, 'Deuxième semaine : même heure, même endroit si possible.'),
      jour('Respirer avant de répondre', 'soupir', 2, 'À l’oral comme à l’écrit, un soupir avant de commencer aide à poser sa voix.'),
      jour('Se recentrer, 4 min', 'carre', 4, 'Imaginez la salle d’examen pendant la séance, calmement.'),
      jour('Bien dormir avant l’épreuve', 'r478', 4, 'À faire au coucher, lumière éteinte.', true),
      jour('La cohérence, 5 min', 'coherence', 5, 'Une séance complète, comme le matin d’un examen.'),
      jour('Le matin de l’épreuve', 'dynamisante', 2, 'Un réveil en douceur, puis la cohérence en arrivant.'),
      jour('Dans la salle', 'soupir', 1, 'Une minute avant de retourner la copie : c’est tout ce qu’il faut.')
    ] },
    { id: 'sommeil', nom: 'Mieux dormir en 7 soirs', duree: '7 soirs · 5 à 10 min', texte: 'Un rituel du coucher, écran éteint, pour laisser la journée derrière soi.', jours: [
      jour('Le rituel du soir', 'apaisante', 5, 'Au lit, lumière éteinte, téléphone posé à côté de vous.', true),
      jour('Allonger l’expiration', 'progressif', 6, 'Le rythme ralentit tout seul. Fermez les yeux et suivez la voix.', true),
      jour('Le 4-7-8', 'r478', 5, 'Restez confortable : la rétention ne doit jamais forcer.', true),
      jour('Le corps qui se relâche', 'apaisante', 8, 'À chaque expiration, relâchez une partie du corps : mâchoire, épaules, ventre.', true),
      jour('Une ambiance douce', 'progressif', 8, 'Choisissez une ambiance (pluie, océan) dans les réglages de la séance.', true),
      jour('Sans regarder l’heure', 'r478', 8, 'Si vous vous réveillez la nuit, une séance courte suffit.', true),
      jour('Votre rituel', 'progressif', 10, 'Gardez ce rituel autant de soirs que vous le souhaitez.', true)
    ] }
  ];
  R.programme = id => R.PROGRAMMES.find(p => p.id === id) || null;

  /** État d'un programme : jours faits, prochain jour, disponible aujourd'hui, terminé. */
  R.etatProgramme = (prog, reglages) => {
    const suivi = (reglages.programmes || {})[prog.id] || { faits: {} };
    const faits = suivi.faits || {};
    const nbFaits = Object.keys(faits).length;
    const prochain = prog.jours.findIndex((_, i) => !faits[i + 1]) + 1; // 0 si tout est fait
    const dernierFait = Object.values(faits).sort().pop();
    const disponible = prochain > 0 && (!dernierFait || R.jour(dernierFait) !== R.jour(new Date()));
    return { faits, nbFaits, prochain, disponible, termine: prochain === 0, commence: nbFaits > 0, actif: reglages.programmeActif === prog.id };
  };

  /* ---------- Origine d'une séance (moment, programme) dans l'adresse ---------- */
  R.origine = texte => {
    const [genre, id, n] = String(texte || '').split('-');
    if (genre === 'm' && R.moment(id)) return { moment: id, sommeil: !!R.moment(id).sommeil };
    if (genre === 'p' && R.programme(id)) {
      const j = R.programme(id).jours[Number(n) - 1];
      if (j) return { programme: id, jour: Number(n), sommeil: j.sommeil };
    }
    if (genre === 's') return { sommeil: true };
    return {};
  };

  /* ---------- IndexedDB ---------- */
  let ouverture = null;
  function ouvrir() {
    if (!ouverture) ouverture = new Promise((ok, ko) => {
      if (!('indexedDB' in window)) return ko(new Error('Stockage indisponible sur ce navigateur.'));
      const req = indexedDB.open('respiraly', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('seances')) db.createObjectStore('seances', { keyPath: 'id', autoIncrement: true }).createIndex('date', 'date');
        if (!db.objectStoreNames.contains('reglages')) db.createObjectStore('reglages');
      };
      req.onsuccess = () => ok(req.result);
      req.onerror = () => { ouverture = null; ko(req.error); };
    });
    return ouverture;
  }
  async function transaction(magasin, mode, action) {
    const db = await ouvrir();
    return new Promise((ok, ko) => {
      const t = db.transaction(magasin, mode);
      const req = action(t.objectStore(magasin));
      let resultat;
      if (req) req.onsuccess = () => { resultat = req.result; };
      t.oncomplete = () => ok(resultat);
      t.onerror = () => ko(t.error);
      t.onabort = () => ko(t.error || new Error('Enregistrement annulé'));
    });
  }

  /* Séance : { id, exercice, rythme[4] (premier cycle), dureePrevue (s), duree (s), cycles, date (ISO), terminee,
     moment?, programme?, jour?, sommeil?, ressentiAvant? (1-5), ressentiApres? (1-5) } */
  R.seances = {
    ajouter: s => transaction('seances', 'readwrite', m => m.add(s)),
    lire: id => transaction('seances', 'readonly', m => m.get(Number(id))),
    modifier: async (id, modif) => {
      const s = await R.seances.lire(id);
      if (!s) throw new Error('Séance introuvable');
      return transaction('seances', 'readwrite', m => m.put(Object.assign(s, modif)));
    },
    toutes: () => transaction('seances', 'readonly', m => m.getAll()).then(l => (l || []).sort((a, b) => b.date.localeCompare(a.date))),
    supprimer: id => transaction('seances', 'readwrite', m => m.delete(Number(id))),
    vider: () => transaction('seances', 'readwrite', m => m.clear())
  };

  const DEFAUTS = { son: true, volume: 60, vibration: true, voix: false, ambiance: 'aucune', volumeAmbiance: 40, animation: 'auto',
    duree: 5, perso: [4, 2, 6, 2], dernier: 'coherence', ressenti: true, theme: 'auto',
    objectif: { type: 'minutes', valeur: 10 }, rappels: false, heures: ['08:00', '13:00', '20:00'],
    bienvenue: false, but: null, programmeActif: null, programmes: {} };
  R.reglages = {
    defauts: () => JSON.parse(JSON.stringify(DEFAUTS)),
    async lire() {
      const r = await transaction('reglages', 'readonly', m => m.get('reglages'));
      const fusion = Object.assign(R.reglages.defauts(), r || {});
      // Installation de la 1.0 : l'accueil de bienvenue n'est pas imposé à qui a déjà des réglages
      if (r && r.bienvenue === undefined) fusion.bienvenue = true;
      return fusion;
    },
    async ecrire(modif) {
      const r = Object.assign(await R.reglages.lire(), modif);
      await transaction('reglages', 'readwrite', m => m.put(r, 'reglages'));
      return r;
    }
  };

  /** Note un jour de programme comme fait. */
  R.validerJourProgramme = async (id, n, date) => {
    const r = await R.reglages.lire();
    const programmes = r.programmes || {};
    const suivi = programmes[id] || { debut: date, faits: {} };
    if (!suivi.faits[n]) suivi.faits[n] = date;
    programmes[id] = suivi;
    return R.reglages.ecrire({ programmes, programmeActif: id });
  };

  /* ---------- Sauvegarde ---------- */
  R.sauvegarde = {
    async exporter() {
      const [seances, reglages] = await Promise.all([R.seances.toutes(), R.reglages.lire()]);
      return { app: 'respiraly', format: 1, exporteLe: new Date().toISOString(), seances: seances.map(s => { const c = Object.assign({}, s); delete c.id; return c; }), reglages };
    },
    /** Fusionne une sauvegarde : ajoute les séances absentes (même date et même exercice = doublon), reprend les réglages. */
    async importer(donnees) {
      if (!donnees || donnees.app !== 'respiraly' || !Array.isArray(donnees.seances)) throw new Error('Ce fichier n’est pas une sauvegarde Respiraly.');
      const existantes = new Set((await R.seances.toutes()).map(s => s.date + '|' + s.exercice));
      let ajoutees = 0;
      for (const s of donnees.seances) {
        const ok = s && typeof s.date === 'string' && !isNaN(Date.parse(s.date)) && R.EXERCICES[s.exercice] && Number.isFinite(s.duree) && s.duree >= 0 && s.duree <= 3600;
        if (!ok || existantes.has(s.date + '|' + s.exercice)) continue;
        const propre = { exercice: s.exercice, rythme: Array.isArray(s.rythme) ? s.rythme.slice(0, 4).map(Number) : [], dureePrevue: Number(s.dureePrevue) || s.duree,
          duree: s.duree, cycles: Number(s.cycles) || 0, date: s.date, terminee: !!s.terminee };
        ['moment', 'programme'].forEach(k => { if (typeof s[k] === 'string') propre[k] = s[k].slice(0, 30); });
        ['jour', 'ressentiAvant', 'ressentiApres'].forEach(k => { if (Number.isInteger(s[k])) propre[k] = s[k]; });
        if (s.sommeil) propre.sommeil = true;
        await R.seances.ajouter(propre);
        existantes.add(s.date + '|' + s.exercice); ajoutees++;
      }
      if (donnees.reglages && typeof donnees.reglages === 'object') {
        const permis = Object.keys(DEFAUTS);
        const modif = {};
        permis.forEach(k => { if (k in donnees.reglages && typeof donnees.reglages[k] === typeof DEFAUTS[k] || (k in donnees.reglages && DEFAUTS[k] === null)) modif[k] = donnees.reglages[k]; });
        if (!R.rythmeValide(modif.perso)) delete modif.perso;
        if (modif.heures && !(Array.isArray(modif.heures) && modif.heures.length === 3)) delete modif.heures;
        await R.reglages.ecrire(modif);
      }
      return ajoutees;
    }
  };

  /* ---------- Dates et durées ---------- */
  const deux = n => String(n).padStart(2, '0');
  /** Jour local « AAAA-MM-JJ ». */
  R.jour = d => { const x = new Date(d); return `${x.getFullYear()}-${deux(x.getMonth() + 1)}-${deux(x.getDate())}`; };
  /** « 45 s », « 5 min », « 5 min 04 s ». */
  R.duree = s => { s = Math.round(s); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ' ' + deux(s % 60) + ' s' : ''}`; };
  /** « 4:59 » */
  R.chrono = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${deux(s % 60)}`; };
  R.dateLongue = d => new Date(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  R.heure = d => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  R.pluriel = (n, mot, motPluriel) => `${n} ${n > 1 ? (motPluriel || mot + 's') : mot}`;
  R.decimal = n => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

  /** Série, record, séances et minutes du jour, 7 derniers jours, totaux, ressenti moyen, répartition par exercice. */
  R.stats = seances => {
    const jours = new Set(seances.map(s => R.jour(s.date)));
    const d = new Date();
    if (!jours.has(R.jour(d))) d.setDate(d.getDate() - 1);
    let serie = 0;
    while (jours.has(R.jour(d))) { serie++; d.setDate(d.getDate() - 1); }
    let record = 0, suite = 0, precedent = null;
    [...jours].sort().forEach(j => {
      const dj = new Date(j + 'T12:00:00');
      suite = precedent && (dj - precedent) / 864e5 < 1.5 ? suite + 1 : 1;
      record = Math.max(record, suite); precedent = dj;
    });
    const auj = R.jour(new Date());
    const duJour = seances.filter(s => R.jour(s.date) === auj);
    const semaine = [];
    for (let i = 6; i >= 0; i--) {
      const x = new Date(); x.setDate(x.getDate() - i);
      const j = R.jour(x);
      semaine.push({ jour: j, date: x, secondes: seances.filter(s => R.jour(s.date) === j).reduce((t, s) => t + s.duree, 0) });
    }
    const avecRessenti = seances.filter(s => Number.isInteger(s.ressentiAvant) && Number.isInteger(s.ressentiApres));
    const parExercice = {};
    seances.forEach(s => { const p = parExercice[s.exercice] = parExercice[s.exercice] || { nb: 0, secondes: 0 }; p.nb++; p.secondes += s.duree; });
    return { serie, record, aujourdhui: duJour.length, minutesAujourdhui: duJour.reduce((t, s) => t + s.duree, 0) / 60, semaine,
      minutesSemaine: Math.round(semaine.reduce((t, j) => t + j.secondes, 0) / 60),
      total: seances.length, minutesTotal: Math.round(seances.reduce((t, s) => t + s.duree, 0) / 60), joursPratiques: jours.size,
      ressenti: avecRessenti.length ? { nb: avecRessenti.length, ecart: avecRessenti.reduce((t, s) => t + s.ressentiApres - s.ressentiAvant, 0) / avecRessenti.length } : null,
      parExercice };
  };

  /** Avancement de l'objectif du jour : { fait, valeur, unite, pct, atteint }. */
  R.objectifDuJour = (stats, reglages) => {
    const o = reglages.objectif || DEFAUTS.objectif;
    const fait = o.type === 'seances' ? stats.aujourdhui : Math.floor(stats.minutesAujourdhui);
    return { fait, valeur: o.valeur, unite: o.type === 'seances' ? 'séance' : 'min', pct: Math.min(100, Math.round(fait / o.valeur * 100)), atteint: fait >= o.valeur };
  };

  /* ---------- Jalons ---------- */
  R.JALONS = [
    { id: 'premiere', nom: 'Première séance', texte: 'Le plus dur est fait.', test: (s) => s.total >= 1 },
    { id: 'serie3', nom: '3 jours d’affilée', texte: 'L’habitude commence.', test: (s) => s.record >= 3 },
    { id: 'serie7', nom: '7 jours d’affilée', texte: 'Une semaine complète.', test: (s) => s.record >= 7 },
    { id: 'serie30', nom: '30 jours d’affilée', texte: 'Un mois sans interruption.', test: (s) => s.record >= 30 },
    { id: 'seances10', nom: '10 séances', texte: 'Dix pauses pour vous.', test: (s) => s.total >= 10 },
    { id: 'seances50', nom: '50 séances', texte: 'Une vraie routine.', test: (s) => s.total >= 50 },
    { id: 'minutes100', nom: '100 minutes', texte: 'Plus d’une heure et demie à respirer.', test: (s) => s.minutesTotal >= 100 },
    { id: 'minutes500', nom: '500 minutes', texte: 'Plus de 8 heures au total.', test: (s) => s.minutesTotal >= 500 },
    { id: 'explorateur', nom: 'Explorateur', texte: 'Toutes les techniques essayées.', test: (s) => R.ORDRE_EXERCICES.filter(e => e !== 'perso').every(e => s.parExercice[e]) },
    { id: 'nuit5', nom: '5 séances du soir', texte: 'Le rituel du coucher s’installe.', test: (s, l) => l.filter(x => x.sommeil).length >= 5 },
    { id: 'programme', nom: 'Programme terminé', texte: 'Un programme suivi jusqu’au bout.', test: (s, l, r) => R.PROGRAMMES.some(p => R.etatProgramme(p, r).termine) }
  ];
  R.jalonsAtteints = (seances, reglages) => {
    const s = R.stats(seances);
    return R.JALONS.filter(j => j.test(s, seances, reglages)).map(j => j.id);
  };
})();
