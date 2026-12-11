/* scoreo-jeux.js — Scoreo : modèles de jeux et moteur de calcul des scores.
   Aucun accès à l'écran ni aux données : fonctions pures, testées par outils/tester-regles.js (node).
   Noms de jeux génériques : aucune marque déposée, aucun logo ; les règles sont décrites avec nos mots. */
(function (racine) {
  'use strict';
  const S = racine.scoreo = racine.scoreo || {};

  /* ---------- Façons de saisir une manche (aussi proposées pour les règles perso) ---------- */
  S.SAISIES = {
    'points': { nom: 'Points de chacun', aide: 'À chaque manche, on note les points de chaque joueur (ou équipe).', perso: true },
    'gagnant-ramasse': { nom: 'Le gagnant ramasse', aide: 'On choisit qui a gagné la manche ; il marque la somme des points restés aux autres.', perso: true },
    'perdants-marquent': { nom: 'Les perdants marquent', aide: 'On choisit qui a gagné la manche ; les autres marquent les points qui leur restent.', perso: true },
    'un-seul': { nom: 'Un seul marque', aide: 'À chaque manche, un seul joueur (ou équipe) marque des points.', perso: true },
    'classement': { nom: 'Points selon la place', aide: 'On donne l’ordre d’arrivée ; chaque place rapporte des points.', perso: true },
    'tarot': { nom: 'Tarot' }, 'belote': { nom: 'Belote' }, 'coinche': { nom: 'Belote coinchée' },
    'retourner': { nom: 'Cartes à retourner' }, 'des': { nom: 'Grille de 5 dés' }
  };

  /* ---------- Modèles intégrés ---------- */
  const base = {
    integre: true, sens: 'haut', equipes: 0, parEquipe: 0, joueursMin: 1, joueursMax: 12,
    fin: 'main', objectif: null, manches: null, depart: 0, descendre: false, exact: false, retour: null,
    elimination: 0, negatifs: false, rapides: [], placePoints: null, bonusGagnant: 0, maxManche: null
  };
  const m = o => Object.assign({}, base, o);

  S.JEUX = [
    m({ id: 'libre', nom: 'Mode libre', icone: 'crayon', saisie: 'points', negatifs: true,
      court: 'Des points à chaque manche, pour n’importe quel jeu.',
      regles: 'À chaque manche, note les points de chaque joueur (les points négatifs sont permis).\nTu choisis qui gagne (le plus haut ou le plus bas total) et quand la partie s’arrête : à un objectif de points, après un nombre de manches, ou quand tu veux.' }),
    m({ id: 'tarot', nom: 'Tarot', icone: 'cartes', saisie: 'tarot', joueursMin: 3, joueursMax: 5, negatifs: true,
      court: '3 à 5 joueurs, barème officiel : contrat, bouts, petit au bout, poignées, chelem.',
      regles: 'Points à faire selon les bouts : 56 (aucun), 51 (1), 41 (2), 36 (3).\nManche = (25 + écart + petit au bout 10) × contrat : Prise ×1, Garde ×2, Garde sans ×4, Garde contre ×6. Le petit au bout va au camp qui l’a mené.\nPoignée (20, 30 ou 40) au camp qui gagne la manche. Chelem : annoncé et réussi 400, réussi sans annonce 200, annoncé et raté −200.\nÀ 4 joueurs, le preneur marque 3 fois la manche, chaque défenseur 1 fois en sens inverse ; à 3, le preneur 2 fois ; à 5, le preneur 2 fois et son partenaire appelé 1 fois (seul : 4 fois). La somme fait toujours zéro.' }),
    m({ id: 'belote', nom: 'Belote', icone: 'cartes', saisie: 'belote', equipes: 2, parEquipe: 2, joueursMin: 4, joueursMax: 4, fin: 'objectif', objectif: 1000,
      court: '2 équipes de 2 : contrat, belote-rebelote, annonces, capot, litige.',
      regles: 'On note les points de cartes de l’équipe qui a pris (162 en tout avec le dix de der).\nLe contrat est rempli si le preneur fait plus que la défense, annonces et belote comprises : chaque équipe marque ses points.\nSinon l’équipe preneuse est « dedans » : la défense marque 162 et toutes les annonces ; la belote-rebelote reste à l’équipe qui l’a.\nÉgalité (litige) : la défense marque ses points, ceux du preneur sont mis de côté et vont à l’équipe qui gagne la manche suivante.\nCapot : 250 et les annonces. Arrondi à la dizaine si tu l’actives (le total fait alors 160).\nAnnonces : tierce 20, cinquante 50, cent 100, carré de valets 200, de neuf 150, d’as, dix, rois ou dames 100.' }),
    m({ id: 'coinche', nom: 'Belote coinchée', icone: 'cartes', saisie: 'coinche', equipes: 2, parEquipe: 2, joueursMin: 4, joueursMax: 4, fin: 'objectif', objectif: 2000,
      court: 'Avec enchères de 80 à 160 ou capot, coinche et surcoinche.',
      regles: 'Contrat réussi si le preneur atteint son annonce (points de cartes + annonces + belote) avec au moins 82 points de cartes : il marque son contrat + ses points, la défense ses points.\nContrat coinché (×2) ou surcoinché (×4) réussi : le preneur marque 160 + contrat × 2 ou × 4 ; la défense 0.\nChute : la défense marque 160 + contrat (× 2 ou × 4 s’il est coinché) et les annonces ; le preneur 0.\nLa belote-rebelote (20) reste toujours à l’équipe qui l’a. Capot annoncé : 250, réussi seulement si l’équipe fait tous les plis.' }),
    m({ id: 'defausse', nom: 'Cartes à défausser', icone: 'cartes', saisie: 'gagnant-ramasse', joueursMin: 2, joueursMax: 10, fin: 'objectif', objectif: 500, rapides: [1, 5, 10, 20, 50],
      court: 'Le premier qui n’a plus de cartes ramasse les points des autres.',
      regles: 'Pour les jeux où il faut se débarrasser de ses cartes de couleur.\nQuand un joueur n’a plus de cartes, il marque la somme des cartes restées en main aux autres.\nValeurs courantes : chiffres à leur valeur, cartes d’action (+2, inversion, passer) 20, cartes spéciales et jokers 50.\nLe premier à atteindre l’objectif (500 par défaut) gagne.' }),
    m({ id: 'retourner', nom: 'Cartes à retourner', icone: 'grille', saisie: 'retourner', sens: 'bas', joueursMin: 2, joueursMax: 8, fin: 'objectif', objectif: 100, negatifs: true,
      court: 'Le plus petit total gagne ; celui qui finit est doublé s’il n’est pas le plus bas.',
      regles: 'Pour les jeux où l’on retourne une grille de cartes en visant le plus petit total.\nÀ chaque manche, chacun note la somme de ses cartes (les négatives comptent).\nCelui qui a tout retourné en premier voit son score doublé s’il n’a pas strictement le plus petit score de la manche (et seulement s’il est positif).\nQuand un joueur atteint l’objectif (100 par défaut), la partie s’arrête : le plus petit total gagne.' }),
    m({ id: 'des', nom: '5 dés', icone: 'de', saisie: 'des', joueursMin: 1, joueursMax: 8, fin: 'grille',
      court: 'Grille de 13 cases par joueur, bonus de 35 à partir de 63.',
      regles: 'Chaque joueur remplit sa grille de 13 cases, une case par tour (jusqu’à 3 lancers de 5 dés).\nHaut de la grille : as à six, la somme des dés de cette valeur. Bonus de 35 si le haut fait 63 ou plus.\nBas : brelan et carré (somme des 5 dés), full 25, petite suite (4 qui se suivent) 30, grande suite (5) 40, cinq identiques 50, chance (somme des 5 dés).\nUne case qu’on ne peut pas remplir est barrée (0). Le plus grand total gagne.' }),
    m({ id: 'rami', nom: 'Rami', icone: 'cartes', saisie: 'perdants-marquent', sens: 'bas', joueursMin: 2, joueursMax: 6, fin: 'objectif', objectif: 500, rapides: [1, 5, 10, 25],
      court: 'Ceux qui n’ont pas fini comptent leurs cartes ; le plus bas gagne.',
      regles: 'Quand un joueur a tout posé, les autres comptent les cartes qui leur restent en main.\nValeurs courantes : as 1 (ou 11), figures 10, joker 25, autres à leur valeur.\nQuand quelqu’un atteint l’objectif (500 par défaut), la partie s’arrête : le plus petit total gagne.' }),
    m({ id: 'huit', nom: 'Huit américain', icone: 'cartes', saisie: 'perdants-marquent', sens: 'bas', joueursMin: 2, joueursMax: 8, fin: 'objectif', objectif: 500, rapides: [1, 10, 50],
      court: 'Se débarrasser de ses cartes ; les huit coûtent cher.',
      regles: 'Quand un joueur n’a plus de cartes, les autres comptent ce qui leur reste.\nValeurs courantes : huit 50, figures 10, as 1, autres à leur valeur.\nQuand quelqu’un atteint l’objectif (500 par défaut), la partie s’arrête : le plus petit total gagne.' }),
    m({ id: 'president', nom: 'Président', icone: 'etoile', saisie: 'classement', joueursMin: 3, joueursMax: 10, fin: 'objectif', objectif: 20,
      court: 'L’ordre d’arrivée de chaque manche rapporte des points.',
      regles: 'À chaque manche, donne l’ordre dans lequel les joueurs ont fini.\nPar défaut, le premier marque autant de points qu’il y a d’autres joueurs, le suivant un de moins… le dernier 0.\nLe premier à atteindre l’objectif (20 par défaut) gagne.' }),
    m({ id: 'petanque', nom: 'Pétanque', icone: 'boule', saisie: 'un-seul', equipes: 2, joueursMin: 2, joueursMax: 6, fin: 'objectif', objectif: 13, rapides: [1, 2, 3, 4, 5, 6], maxManche: 6,
      court: '2 équipes, une seule marque à chaque mène, en 13 points.',
      regles: 'À chaque mène, seule l’équipe qui a la boule la plus proche du but marque : 1 point par boule mieux placée que la meilleure boule adverse (6 au plus).\nLa première équipe à 13 gagne.' }),
    m({ id: 'quilles', nom: 'Quilles finlandaises', icone: 'quille', saisie: 'points', joueursMin: 2, joueursMax: 12, fin: 'objectif', objectif: 50, exact: true, retour: 25, elimination: 3,
      rapides: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], maxManche: 12,
      court: '50 pile pour gagner ; au-delà, retour à 25.',
      regles: 'Une seule quille tombée : on marque son numéro. Plusieurs : on marque le nombre de quilles tombées.\nIl faut atteindre 50 exactement ; au-delà, on redescend à 25.\nTrois lancers manqués de suite (0) et on est éliminé.' }),
    m({ id: 'flechettes', nom: 'Fléchettes 501', icone: 'cible', saisie: 'points', sens: 'bas', joueursMin: 1, joueursMax: 8, fin: 'objectif', objectif: 501, descendre: true, exact: true, maxManche: 180,
      rapides: [20, 25, 26, 41, 45, 50, 60, 100],
      court: 'On part de 501 et on descend jusqu’à 0 pile.',
      regles: 'Chacun part du nombre de départ (501 ou 301) et retire les points de chaque volée de 3 fléchettes (180 au plus).\nIl faut finir à 0 exactement : une volée qui ferait passer sous 0 ne compte pas.\nLe premier à 0 gagne.' }),
    m({ id: 'dixmille', nom: 'Dix mille', icone: 'de', saisie: 'points', joueursMin: 2, joueursMax: 10, fin: 'objectif', objectif: 10000, rapides: [50, 100, 200, 500, 1000],
      court: 'Jeu de dés : le premier à 10 000 gagne.',
      regles: 'Chacun lance les dés et garde ses combinaisons ; il note ses points du tour (0 s’il a tout perdu).\nValeurs courantes : un 1 vaut 100, un 5 vaut 50, trois 1 valent 1 000, trois dés identiques 100 × leur valeur.\nLe premier à atteindre l’objectif (10 000 par défaut) gagne.' }),
    m({ id: 'lettres', nom: 'Jeu de lettres', icone: 'lettre', saisie: 'points', joueursMin: 2, joueursMax: 6, negatifs: true,
      court: 'Les points de chaque mot posé, tour après tour.',
      regles: 'À chaque tour, note les points du mot posé par chaque joueur.\nEn fin de partie, tu peux enlever à chacun la valeur des lettres qui lui restent (points négatifs).\nLe plus grand total gagne.' })
  ];
  S.jeuIntegre = id => S.JEUX.find(j => j.id === id) || null;

  /* ---------- Règles perso : forme complète d'un modèle ---------- */
  S.normaliserRegle = function (r) {
    const x = Object.assign({}, base, r || {});
    x.integre = false;
    if (!S.SAISIES[x.saisie]) x.saisie = 'points';
    const special = !S.SAISIES[x.saisie].perso; // copie adaptée d'un modèle intégré (tarot, belote…) : sa façon de compter est gardée
    x.icone = special && x.icone ? String(x.icone) : 'crayon';
    x.maxManche = nombreOuNull(x.maxManche);
    x.sens = x.descendre ? 'bas' : (x.sens === 'bas' ? 'bas' : 'haut');
    x.joueursMin = Math.max(1, Math.min(12, Math.round(+x.joueursMin) || 1));
    x.joueursMax = Math.max(x.joueursMin, Math.min(12, Math.round(+x.joueursMax) || 12));
    x.equipes = [0, 2, 3, 4].includes(+x.equipes) ? +x.equipes : 0;
    x.parEquipe = special ? Math.max(0, Math.round(+x.parEquipe) || 0) : 0;
    if (['belote', 'coinche'].includes(x.saisie)) { x.equipes = 2; x.parEquipe = 2; x.joueursMin = x.joueursMax = 4; }
    if (x.saisie === 'tarot') { x.equipes = 0; x.joueursMin = Math.max(3, Math.min(5, x.joueursMin)); x.joueursMax = Math.max(x.joueursMin, Math.min(5, x.joueursMax)); }
    if (x.saisie === 'des') x.fin = 'grille';
    if (!['objectif', 'manches', 'main', 'grille'].includes(x.fin) || (x.fin === 'grille' && x.saisie !== 'des')) x.fin = 'main';
    x.objectif = nombreOuNull(x.objectif);
    x.manches = nombreOuNull(x.manches);
    x.retour = nombreOuNull(x.retour);
    x.elimination = Math.max(0, Math.round(+x.elimination) || 0);
    x.bonusGagnant = Math.round(+x.bonusGagnant) || 0;
    x.rapides = (Array.isArray(x.rapides) ? x.rapides : []).map(Number).filter(n => Number.isFinite(n)).slice(0, 12);
    x.placePoints = Array.isArray(x.placePoints) && x.placePoints.length ? x.placePoints.map(n => Math.round(+n) || 0).slice(0, 12) : null;
    x.nom = String(x.nom || 'Ma règle').trim().slice(0, 40) || 'Ma règle';
    x.regles = String(x.regles || '').slice(0, 2000);
    x.court = x.court ? String(x.court).slice(0, 120) : S.SAISIES[x.saisie].nom;
    if (x.descendre) { x.fin = 'objectif'; x.exact = true; }
    return x;
  };
  function nombreOuNull(v) { if (v === '' || v == null) return null; const n = Math.round(+v); return Number.isFinite(n) ? n : null; }

  /* ---------- Tarot ---------- */
  S.TAROT = {
    contrats: [{ id: 'prise', nom: 'Prise', mult: 1 }, { id: 'garde', nom: 'Garde', mult: 2 }, { id: 'garde-sans', nom: 'Garde sans', mult: 4 }, { id: 'garde-contre', nom: 'Garde contre', mult: 6 }],
    requis: [56, 51, 41, 36],
    poignees: { '': 0, simple: 20, double: 30, triple: 40 },
    chelems: { '': 0, 'annonce-reussi': 400, 'reussi': 200, 'annonce-rate': -200, 'defense': -200 }
  };
  /** Valeur d'une donne de tarot pour un défenseur (le preneur marque l'inverse multiplié). */
  S.tarotDonne = function (s, n) {
    const T = S.TAROT;
    const contrat = T.contrats.find(c => c.id === s.contrat) || T.contrats[0];
    const bouts = Math.max(0, Math.min(3, +s.bouts || 0));
    const pts = Math.max(0, Math.min(91, +s.points || 0));
    const requis = T.requis[bouts];
    const reussi = pts >= requis;
    const signe = reussi ? 1 : -1;
    const ecart = Math.round(Math.abs(pts - requis));
    let manche = signe * (25 + ecart) * contrat.mult;
    if (s.petit === 'attaque') manche += 10 * contrat.mult;
    else if (s.petit === 'defense') manche -= 10 * contrat.mult;
    manche += signe * (T.poignees[s.poignee] || 0);
    manche += T.chelems[s.chelem] || 0;
    const parts = {};
    const appele = n === 5 && s.appele && s.appele !== s.preneur ? s.appele : null;
    const coefPreneur = n === 3 ? 2 : n === 4 ? 3 : appele ? 2 : 4;
    return { manche, reussi, requis, ecart, contrat, coefPreneur, appele };
  };

  /* ---------- Belote ---------- */
  const arrondir10 = v => Math.round(v / 10) * 10;
  function cartesBelote(points, arrondi) {
    const p = Math.max(0, Math.min(162, Math.round(+points || 0)));
    if (!arrondi) return { p, d: 162 - p, total: 162 };
    const pr = Math.min(160, arrondir10(p));
    return { p: pr, d: 160 - pr, total: 160 };
  }

  /* ---------- Grille des 5 dés ---------- */
  S.DES = {
    cases: [
      { id: 'c1', nom: 'As', haut: 1 }, { id: 'c2', nom: 'Deux', haut: 2 }, { id: 'c3', nom: 'Trois', haut: 3 },
      { id: 'c4', nom: 'Quatre', haut: 4 }, { id: 'c5', nom: 'Cinq', haut: 5 }, { id: 'c6', nom: 'Six', haut: 6 },
      { id: 'brelan', nom: 'Brelan', somme: true }, { id: 'carre', nom: 'Carré', somme: true },
      { id: 'full', nom: 'Full', fixe: 25 }, { id: 'petite', nom: 'Petite suite', fixe: 30 }, { id: 'grande', nom: 'Grande suite', fixe: 40 },
      { id: 'cinq', nom: 'Cinq identiques', fixe: 50 }, { id: 'chance', nom: 'Chance', somme: true }
    ],
    seuilBonus: 63, bonus: 35
  };
  /** Valeurs permises pour une case de la grille. */
  S.valeursCase = function (id) {
    const c = S.DES.cases.find(x => x.id === id);
    if (!c) return [];
    if (c.haut) return [0, 1, 2, 3, 4, 5].map(k => k * c.haut);
    if (c.fixe) return [0, c.fixe];
    const v = [0]; for (let i = 5; i <= 30; i++) v.push(i); return v;
  };

  /* ---------- Participants (joueurs ou équipes) ---------- */
  S.participants = function (partie) {
    const joueurs = partie.joueurs || [];
    if (partie.equipes && partie.equipes.length) {
      return partie.equipes.map((membres, i) => {
        const js = membres.map(id => joueurs.find(j => j.id === id)).filter(Boolean);
        return { id: 'e' + (i + 1), nom: js.map(j => j.nom).join(' et ') || 'Équipe ' + (i + 1), court: js.length === 1 ? js[0].nom : 'Équipe ' + (i + 1), couleur: js[0] ? js[0].couleur : i + 1, membres: js.map(j => j.id), equipe: true };
      });
    }
    return joueurs.map(j => ({ id: j.id, nom: j.nom, court: j.nom, couleur: j.couleur, membres: [j.id], equipe: false }));
  };

  /* ---------- Calcul d'une manche selon la façon de saisir ---------- */
  function calculManche(modele, reglages, parts, s, etat) {
    const ids = parts.map(p => p.id);
    const pts = {}; ids.forEach(id => { pts[id] = 0; });
    const nb = v => { const n = +v; return Number.isFinite(n) ? n : 0; };
    let note = '';
    let gagnantManche = null;
    switch (modele.saisie) {
      case 'points':
      case 'retourner':
        ids.forEach(id => { pts[id] = nb(s.points && s.points[id]); });
        if (modele.saisie === 'retourner' && s.finisseur && ids.includes(s.finisseur)) {
          const f = pts[s.finisseur];
          const autres = ids.filter(id => id !== s.finisseur && !etat.elimines.has(id));
          const plusBas = autres.every(id => pts[id] > f);
          if (!plusBas && f > 0) { pts[s.finisseur] = f * 2; note = 'doublé'; etat.notes.push({ id: s.finisseur, texte: 'Score doublé (pas le plus bas)' }); }
        }
        break;
      case 'gagnant-ramasse': {
        const g = ids.includes(s.gagnant) ? s.gagnant : null;
        if (g) { pts[g] = ids.filter(id => id !== g).reduce((t, id) => t + Math.abs(nb(s.points && s.points[id])), 0) + (modele.bonusGagnant || 0); gagnantManche = g; }
        break;
      }
      case 'perdants-marquent': {
        const g = ids.includes(s.gagnant) ? s.gagnant : null;
        ids.forEach(id => { pts[id] = id === g ? (modele.bonusGagnant || 0) : nb(s.points && s.points[id]); });
        gagnantManche = g;
        break;
      }
      case 'un-seul':
        if (ids.includes(s.qui)) { pts[s.qui] = nb(s.points); gagnantManche = s.qui; }
        break;
      case 'classement': {
        const ordre = (s.ordre || []).filter(id => ids.includes(id));
        const n = ordre.length;
        ordre.forEach((id, i) => { pts[id] = modele.placePoints && modele.placePoints.length ? nb(modele.placePoints[Math.min(i, modele.placePoints.length - 1)]) : n - 1 - i; });
        gagnantManche = ordre[0] || null;
        break;
      }
      case 'tarot': {
        const n = ids.length;
        if (!ids.includes(s.preneur)) break;
        const d = S.tarotDonne(s, n);
        ids.forEach(id => {
          if (id === s.preneur) pts[id] = d.manche * d.coefPreneur;
          else if (d.appele && id === d.appele) pts[id] = d.manche;
          else pts[id] = -d.manche;
        });
        note = (d.reussi ? 'Réussi' : 'Chuté') + ' de ' + d.ecart;
        gagnantManche = d.reussi ? s.preneur : null;
        break;
      }
      case 'belote': case 'coinche': {
        const P = ids.includes(s.preneur) ? s.preneur : null;
        if (!P) break;
        const D = ids.find(id => id !== P);
        const c = cartesBelote(s.points, !!reglages.arrondi);
        const ann = id => Math.max(0, nb(s.annonces && s.annonces[id]));
        const bel = id => (s.belote === id ? 20 : 0);
        let reussi;
        if (modele.saisie === 'belote') {
          if (s.capot === P) { pts[P] = 250 + ann(P) + bel(P); pts[D] = bel(D); reussi = true; note = 'Capot'; }
          else if (s.capot === D) { pts[D] = 250 + ann(P) + ann(D) + bel(D); pts[P] = bel(P); reussi = false; note = 'Capot de la défense'; }
          else {
            const tp = c.p + ann(P) + bel(P), td = c.d + ann(D) + bel(D);
            if (tp > td) { pts[P] = tp; pts[D] = td; reussi = true; }
            else if (tp < td) { pts[D] = c.total + ann(P) + ann(D) + bel(D); pts[P] = bel(P); reussi = false; note = 'Dedans'; }
            else { pts[D] = td; pts[P] = bel(P); etat.reserve += tp - bel(P); reussi = null; note = 'Litige : ' + (tp - bel(P)) + ' en réserve'; }
          }
        } else {
          const contrat = +s.contrat || 80;
          const mult = [1, 2, 4].includes(+s.coinche) ? +s.coinche : 1;
          reussi = contrat >= 250 ? s.capot === P : (Math.round(+s.points || 0) >= 82 && c.p + ann(P) + bel(P) >= contrat);
          if (reussi && mult === 1) { pts[P] = contrat + (contrat >= 250 ? c.total : c.p) + ann(P) + bel(P); pts[D] = (contrat >= 250 ? 0 : c.d) + ann(D) + bel(D); }
          else if (reussi) { pts[P] = 160 + contrat * mult + ann(P) + ann(D) + bel(P); pts[D] = bel(D); }
          else { pts[D] = 160 + contrat * mult + ann(P) + ann(D) + bel(D); pts[P] = bel(P); }
          note = (reussi ? 'Réussi' : 'Chuté') + (mult === 2 ? ', coinché' : mult === 4 ? ', surcoinché' : '');
        }
        if (reussi !== null && etat.reserve) {
          const qui = reussi ? P : D;
          pts[qui] += etat.reserve;
          etat.notes.push({ id: qui, texte: 'Réserve du litige : +' + etat.reserve });
          etat.reserve = 0;
        }
        gagnantManche = reussi === null ? null : reussi ? P : D;
        break;
      }
      case 'des': {
        if (!ids.includes(s.joueur)) break;
        const grille = etat.grilles[s.joueur] = etat.grilles[s.joueur] || {};
        const val = S.valeursCase(s.case).includes(nb(s.valeur)) ? nb(s.valeur) : 0;
        if (grille[s.case] !== undefined) break; // case déjà remplie : ignorée
        const avantHaut = sommeHaut(grille);
        grille[s.case] = val;
        pts[s.joueur] = val;
        if (avantHaut < S.DES.seuilBonus && sommeHaut(grille) >= S.DES.seuilBonus) { pts[s.joueur] += S.DES.bonus; note = 'Bonus +' + S.DES.bonus; etat.notes.push({ id: s.joueur, texte: 'Bonus de ' + S.DES.bonus }); }
        break;
      }
    }
    return { pts, note, gagnantManche };
  }
  function sommeHaut(g) { return S.DES.cases.filter(c => c.haut).reduce((t, c) => t + (g[c.id] || 0), 0); }

  /** Objectif effectif d'une partie (réglage de la partie, sinon celui du modèle). */
  S.objectif = p => (p.reglages && p.reglages.objectif != null ? p.reglages.objectif : p.modele.objectif);
  S.nbManches = p => (p.reglages && p.reglages.manches != null ? p.reglages.manches : p.modele.manches);
  S.typeFin = p => (p.modele.saisie === 'des' ? 'grille' : p.reglages && p.reglages.fin ? p.reglages.fin : p.modele.fin);

  /**
   * Déroule toute la partie : totaux, détail de chaque manche, éliminés, fin et gagnants.
   * Tout est recalculé depuis les saisies : corriger une manche ancienne met tout à jour.
   */
  S.calculer = function (partie) {
    const modele = partie.modele;
    const reglages = partie.reglages || {};
    const parts = S.participants(partie);
    const ids = parts.map(p => p.id);
    const objectif = S.objectif(partie);
    const fin = S.typeFin(partie);
    const depart = modele.descendre ? (objectif || 501) : 0;
    const cumul = {}; ids.forEach(id => { cumul[id] = 0; });
    const etat = { reserve: 0, elimines: new Set(), manques: {}, grilles: {}, notes: [] };
    const detail = [];
    let finiA = -1; let gagnantsExact = [];

    (partie.manches || []).forEach((manche, index) => {
      etat.notes = [];
      const r = calculManche(modele, reglages, parts, manche.saisie || {}, etat);
      const notesManche = {};
      ids.forEach(id => {
        if (etat.elimines.has(id)) { r.pts[id] = 0; return; }
        let d = r.pts[id];
        const avant = cumul[id];
        // compte à rebours : on retire ; il faut finir à 0 pile
        if (modele.descendre) {
          const reste = depart - avant - d;
          if (reste < 0) { notesManche[id] = 'Trop : volée annulée'; d = 0; }
        } else if (modele.exact && objectif != null && avant + d > objectif) {
          if (modele.retour != null) { notesManche[id] = 'Dépasse ' + objectif + ' : retour à ' + modele.retour; d = modele.retour - avant; }
          else { notesManche[id] = 'Dépasse ' + objectif + ' : ne compte pas'; d = 0; }
        }
        // éliminé après N manqués de suite
        if (modele.elimination > 0 && modele.saisie === 'points') {
          const manque = !(manche.saisie && manche.saisie.points) || +manche.saisie.points[id] === 0;
          etat.manques[id] = manque ? (etat.manques[id] || 0) + 1 : 0;
          if (etat.manques[id] >= modele.elimination) { etat.elimines.add(id); notesManche[id] = 'Éliminé (' + modele.elimination + ' manqués de suite)'; }
        }
        r.pts[id] = d;
        cumul[id] = avant + d;
      });
      etat.notes.forEach(n => { notesManche[n.id] = notesManche[n.id] ? notesManche[n.id] + ' · ' + n.texte : n.texte; });
      detail.push({ index, points: Object.assign({}, r.pts), note: r.note, notes: notesManche, cumul: Object.assign({}, cumul) });

      if (finiA < 0) {
        const vivants = ids.filter(id => !etat.elimines.has(id));
        if (modele.descendre) { const z = ids.filter(id => depart - cumul[id] === 0); if (z.length) { finiA = index; gagnantsExact = z; } }
        else if (modele.exact && objectif != null) { const z = ids.filter(id => cumul[id] === objectif); if (z.length) { finiA = index; gagnantsExact = z; } }
        else if (fin === 'objectif' && objectif != null) {
          if (ids.some(id => cumul[id] >= objectif)) finiA = index;
        } else if (fin === 'manches' && S.nbManches(partie)) { if (index + 1 >= S.nbManches(partie)) finiA = index; }
        if (finiA < 0 && modele.elimination > 0 && ids.length > 1 && vivants.length <= 1) { finiA = index; gagnantsExact = vivants; }
        if (finiA < 0 && fin === 'grille') {
          const nCases = S.DES.cases.length;
          if (ids.every(id => etat.grilles[id] && Object.keys(etat.grilles[id]).length >= nCases)) finiA = index;
        }
      }
    });

    // Affichage : en compte à rebours, on montre ce qui reste
    const affiche = {}; ids.forEach(id => { affiche[id] = modele.descendre ? depart - cumul[id] : cumul[id]; });
    const cle = id => (modele.sens === 'bas' ? affiche[id] : -affiche[id]);
    const ordre = ids.slice().sort((a, b) => {
      const ea = etat.elimines.has(a) ? 1 : 0, eb = etat.elimines.has(b) ? 1 : 0;
      if (ea !== eb) return ea - eb;
      const ga = gagnantsExact.includes(a) ? 0 : 1, gb = gagnantsExact.includes(b) ? 0 : 1;
      if (ga !== gb) return ga - gb;
      return cle(a) - cle(b);
    });
    const classement = [];
    ordre.forEach((id, i) => {
      const precedent = classement[i - 1];
      const ex = precedent && cle(precedent.id) === cle(id) && etat.elimines.has(precedent.id) === etat.elimines.has(id) && gagnantsExact.includes(precedent.id) === gagnantsExact.includes(id);
      classement.push({ id, rang: ex ? precedent.rang : i + 1, total: affiche[id], cumul: cumul[id], elimine: etat.elimines.has(id) });
    });
    const fini = finiA >= 0;
    const termine = fini || partie.statut === 'terminee';
    let gagnants = [];
    if (termine && classement.length) gagnants = gagnantsExact.length ? gagnantsExact.slice() : classement.filter(c => c.rang === 1 && !c.elimine).map(c => c.id);
    return { participants: parts, detail, totaux: affiche, cumul, classement, fini, finiA, gagnants, elimines: [...etat.elimines], reserve: etat.reserve, grilles: etat.grilles, objectif, fin, depart };
  };

  /** Progression vers l'objectif, de 0 à 1 (pour la barre). */
  S.progression = function (calc, partie, id) {
    const o = calc.objectif;
    if (partie.modele.descendre) return calc.depart ? Math.max(0, Math.min(1, 1 - calc.totaux[id] / calc.depart)) : 0;
    if (calc.fin === 'grille') { const g = calc.grilles[id] || {}; return Object.keys(g).length / S.DES.cases.length; }
    if (calc.fin === 'manches') return null; // la progression est celle de la partie, pas d'un joueur
    if (o == null || o <= 0) return null;
    return Math.max(0, Math.min(1, calc.cumul[id] / o));
  };

  /** 5 dés : à qui de jouer (celui qui a le moins de cases remplies, dans l'ordre de la table). */
  S.joueurSuivantDes = function (calc) {
    let meilleur = null, min = Infinity;
    calc.participants.forEach(x => { const n = Object.keys(calc.grilles[x.id] || {}).length; if (n < min) { min = n; meilleur = x.id; } });
    return meilleur;
  };

  /** Total de la grille de dés d'un joueur, avec le détail. */
  S.totalDes = function (grille) {
    const g = grille || {};
    const haut = sommeHaut(g);
    const bonus = haut >= S.DES.seuilBonus ? S.DES.bonus : 0;
    const bas = S.DES.cases.filter(c => !c.haut).reduce((t, c) => t + (g[c.id] || 0), 0);
    return { haut, bonus, bas, total: haut + bonus + bas };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
