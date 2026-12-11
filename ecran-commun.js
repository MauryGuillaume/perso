/* ecran-commun.js — PasAPas : morceaux d'écran partagés (pictogrammes, dosage, curseur de douleur, courbe, conduite à tenir, rappel).
   Toute donnée affichée passe par appli.esc. */
(function () {
  'use strict';
  const A = window.appli = window.appli || {};
  window.ECRANS_APP = window.ECRANS_APP || {};
  const esc = v => A.esc(v);
  const ui = window.ui = {};

  ui.CATEGORIES = self.PAP_COMBINER.CATEGORIES;
  ui.ZONES = self.PAP_COMBINER.ZONES;
  ui.ZONES_ORDRE = self.PAP_COMBINER.ZONES_ORDRE;
  ui.NIVEAUX = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé' };
  ui.AUTOGESTION = {
    oui: { texte: 'Accompagnement possible après le questionnaire', classe: 'pastille-succes' },
    'apres-avis': { texte: 'Diagnostic d’un médecin ou d’un kiné d’abord', classe: 'pastille-alerte' },
    non: { texte: 'Seulement avec l’accord de votre chirurgien ou kiné', classe: 'pastille-danger' }
  };
  ui.STATUTS = {
    active: { texte: 'En cours', classe: 'pastille-succes' },
    'attente-avis': { texte: 'En attente d’un avis', classe: 'pastille-alerte' },
    bloquee: { texte: 'Programme bloqué : consultez', classe: 'pastille-danger' },
    terminee: { texte: 'Terminée', classe: '' }
  };
  ui.FEUX = { vert: 'Zone verte', orange: 'Zone orange', rouge: 'Zone rouge' };
  /** Matériel déclaré, en texte court : « élastique, vélo d’appartement », « sans matériel », « tout (non précisé) ». */
  ui.materielTexte = function () {
    const p = window.pap.profil() || {}, M = window.pap.C.MATERIEL;
    if (!Array.isArray(p.materiel)) return 'tout (non précisé)';
    return p.materiel.length ? p.materiel.filter(k => M[k]).map(k => M[k].nom.split(' (')[0]).join(', ') : 'sans matériel';
  };
  ui.PROFIL = {
    osteoporose: 'Ostéoporose', grossesse: 'Grossesse ou post-partum récent', 'prothese-hanche': 'Prothèse de hanche (voie postérieure ou récente)',
    'prothese-genou': 'Prothèse de genou récente', hypertension: 'Hypertension non contrôlée', 'troubles-equilibre': 'Troubles de l’équilibre connus',
    'diabete-pied': 'Diabète avec perte de sensibilité des pieds'
  };
  ui.ARRET = [
    { id: 'poitrine', texte: 'Douleur de poitrine, essoufflement anormal, malaise', niveau: 'urgence-15', conseil: 'Arrêtez tout effort et appelez le 15 (ou le 112). Ne restez pas seul.' },
    { id: 'vertiges', texte: 'Vertiges, vision troublée, difficulté à parler', niveau: 'urgence-15', conseil: 'Arrêtez, asseyez-vous ou allongez-vous. Si cela ne passe pas en quelques minutes, ou au moindre doute, appelez le 15.' },
    { id: 'vive', texte: 'Douleur vive, en coup de poignard, ou qui monte au-delà de 5 sur 10', niveau: 'arret', conseil: 'Arrêtez cet exercice. Ne reprenez pas aujourd’hui. Si la douleur reste forte demain, demandez l’avis de votre médecin ou de votre kiné.' },
    { id: 'fourmillements', texte: 'Fourmillements, engourdissement ou décharge qui persistent', niveau: 'arret', conseil: 'Arrêtez la séance. Si cela persiste ou revient, demandez un avis médical avant de reprendre.' },
    { id: 'articulation', texte: 'Articulation qui lâche, se bloque ou se déboîte', niveau: 'arret', conseil: 'Arrêtez la séance et ne forcez pas. Un avis médical ou kiné est nécessaire avant de reprendre cet exercice.' },
    { id: 'gonflement', texte: 'Gonflement qui augmente nettement', niveau: 'arret', conseil: 'Arrêtez, surélevez le membre. Demandez un avis si le gonflement ne diminue pas d’ici demain.' }
  ];

  const nombre = v => v == null || v === '' ? '' : String(v);
  /** « 3 × 10 à 15 répétitions · repos 60 s » */
  ui.dosage = function (d) {
    if (!d) return '';
    const parts = [];
    const s = d.series || 1;
    if (d.repetitions) parts.push(`${s > 1 ? s + ' × ' : ''}${nombre(d.repetitions)}${/\d$/.test(String(d.repetitions)) ? ' répétitions' : ''}`);
    else if (d.duree_s) parts.push(`${s > 1 ? s + ' × ' : ''}${ui.duree(d.duree_s)}`);
    if (d.repos_s) parts.push(`repos ${ui.duree(d.repos_s)}`);
    if (d.frequence) parts.push(d.frequence);
    return parts.join(' · ');
  };
  ui.duree = function (s) {
    if (typeof s !== 'number') return nombre(s) + ' s';
    if (s < 60) return `${s} s`;
    const m = Math.floor(s / 60), r = s % 60;
    return r ? `${m} min ${r} s` : `${m} min`;
  };
  ui.picto = (categorie, grand) => `<span class="picto${grand ? ' picto-grand' : ''}" title="${esc(ui.CATEGORIES[categorie] || categorie)}">${A.icone(categorie)}</span>`;
  ui.feu = d => self.PAP_PROGRESSION.feu(d);
  ui.pastilleFeu = d => `<span class="pastille feu-${ui.feu(d)}">${esc(d)}/10 · ${esc(ui.FEUX[ui.feu(d)])}</span>`;

  /** Curseur de douleur 0 à 10, avec la valeur et sa zone en clair. */
  ui.curseur = (nom, libelle, valeur = 0) => `<label class="champ curseur" data-curseur>
      <span>${esc(libelle)}</span>
      <input type="range" name="${esc(nom)}" min="0" max="10" step="1" value="${Number(valeur) || 0}" aria-describedby="${esc(nom)}-val">
      <span class="curseur-echelle" aria-hidden="true"><b>0</b><b>5</b><b>10</b></span>
      <output id="${esc(nom)}-val" class="curseur-valeur"></output></label>`;
  ui.brancherCurseurs = function (racine) {
    racine.querySelectorAll('[data-curseur]').forEach(l => {
      const i = l.querySelector('input'), o = l.querySelector('output');
      const maj = () => {
        const v = Number(i.value), f = ui.feu(v);
        o.innerHTML = `<b>${v}/10</b> ${esc(ui.FEUX[f])}${f === 'vert' ? ' : tout va bien' : f === 'orange' ? ' : acceptable si c’est revenu demain' : ' : trop, on allège'}`;
        l.dataset.feu = f;
        i.setAttribute('aria-valuetext', `${v} sur 10, ${ui.FEUX[f]}`);
      };
      i.oninput = maj; maj();
    });
  };

  /** Courbe de douleur (SVG) : [{ date, douleur }] sur les derniers jours, bandes vert / orange / rouge. */
  ui.courbe = function (points, jours = 42, libelle = 'Douleur') {
    const L = 320, H = 120, g = 26, d = 6;
    const fin = window.pap.jour(), debut = window.pap.ajouterJours(fin, -jours);
    const x = date => g + (window.pap.ecart(debut, date) / jours) * (L - g - d);
    const y = v => d + (1 - v / 10) * (H - 2 * d);
    const [s1, s2] = self.PAP_CONFIG.SEUILS_DOULEUR;
    const bandes = `<rect class="bande-rouge" x="${g}" y="${y(10)}" width="${L - g - d}" height="${y(s2) - y(10)}"/>
      <rect class="bande-orange" x="${g}" y="${y(s2)}" width="${L - g - d}" height="${y(s1) - y(s2)}"/>
      <rect class="bande-vert" x="${g}" y="${y(s1)}" width="${L - g - d}" height="${y(0) - y(s1)}"/>`;
    const axes = [0, 5, 10].map(v => `<text x="${g - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('');
    const pts = points.filter(p => p.date >= debut);
    const ligne = pts.length > 1 ? `<polyline class="courbe-ligne" points="${pts.map(p => `${x(p.date).toFixed(1)},${y(p.douleur).toFixed(1)}`).join(' ')}"/>` : '';
    const ronds = pts.map(p => `<circle class="courbe-point feu-${ui.feu(p.douleur)}" cx="${x(p.date).toFixed(1)}" cy="${y(p.douleur).toFixed(1)}" r="4"><title>${esc(window.pap.dateCourte(p.date))} : ${p.douleur}/10</title></circle>`).join('');
    const texte = pts.length ? `${libelle} sur ${jours} jours : ${pts.map(p => `${window.pap.dateCourte(p.date)} ${p.douleur}/10`).join(', ')}` : `${libelle} : pas encore de mesure`;
    return `<figure class="courbe"><svg viewBox="0 0 ${L} ${H}" role="img" aria-label="${esc(texte)}">${bandes}${axes}${ligne}${ronds}</svg>
      <figcaption class="doux">${pts.length ? `${esc(window.pap.dateCourte(debut))} → aujourd’hui · douleur la plus forte de chaque séance` : 'Pas encore de mesure : la courbe se remplit après vos séances.'}</figcaption></figure>`;
  };

  /** Conduite à tenir selon le niveau d'urgence, avec les boutons d'appel. Jamais de formulation qui minimise. */
  ui.NIVEAUX_URGENCE = {
    'urgence-15': { titre: 'Appelez le 15 maintenant', sous: 'Ces signes peuvent être graves : n’attendez pas, ne faites pas d’exercice.' },
    urgences: { titre: 'Allez aux urgences aujourd’hui', sous: 'Ces signes demandent un examen le jour même. Ne faites pas d’exercice.' },
    'medecin-rapide': { titre: 'Consultez un médecin dans les 24 à 48 heures', sous: 'Ne commencez pas le programme pour cette blessure avant cet avis.' },
    medecin: { titre: 'Consultez un médecin avant de commencer', sous: 'Le programme reste bloqué pour cette blessure jusqu’à cet avis.' }
  };
  ui.appels = niveau => `<div class="actions appels">
      <a class="btn btn-danger btn-large" href="tel:15">${A.icone('telephone')}Appeler le 15 (SAMU)</a>
      <a class="btn btn-secondaire" href="tel:112">${A.icone('telephone')}Appeler le 112</a>${niveau !== 'urgence-15' ? '' : ''}</div>`;
  ui.conduite = function (niveau, drapeaux) {
    const n = ui.NIVEAUX_URGENCE[niveau] || ui.NIVEAUX_URGENCE.medecin;
    return `<div class="carte carte-alerte" role="alert"><p class="alerte-titre">${A.icone('alerte')} ${esc(n.titre)}</p><p>${esc(n.sous)}</p>
      ${(drapeaux || []).map(d => `<p><b>${esc(d.nom)}</b> : ${esc(d.conduite_a_tenir)}</p>`).join('')}
      ${niveau === 'urgence-15' || niveau === 'urgences' ? ui.appels(niveau) : ''}</div>`;
  };

  ui.rappel = () => `<p class="rappel">${A.icone('alerte')} PasAPas ne remplace pas un médecin ni un kinésithérapeute. Au moindre doute, consultez ; suivez leurs consignes si elles diffèrent de l’app.</p>`;
  ui.retour = (href, libelle) => `<a class="lien-retour" href="${esc(href)}">${A.icone('gauche')}${esc(libelle)}</a>`;
  ui.sources = function (ids) {
    const l = (ids || []).map(id => window.pap.SO[id]).filter(Boolean);
    if (!l.length) return '';
    return `<details class="carte sources"><summary>D’où vient ce conseil ?</summary><ul class="liste">${l.map(s => `<li><b>${esc(s.titre)}</b><br><span class="doux">${esc(s.auteurs)}, ${esc(s.annee)} · ${esc(s.type)}</span>${s.url ? `<br><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.url.replace(/^https?:\/\//, '').slice(0, 60))}</a>` : ''}</li>`).join('')}</ul></details>`;
  };
  ui.liste = (titre, items, classe) => items && items.length ? `<section class="carte ${classe || ''}"><h2>${esc(titre)}</h2><ul class="puces">${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></section>` : '';
  ui.nomBlessure = b => `${window.pap.PA[b.pathologie].nom}`;
  /** Pastille courte « pour : tibia, coude droit ». */
  ui.pour = noms => noms && noms.length ? `<span class="pour">pour : ${esc(noms.join(', '))}</span>` : '';
  ui.vide = (titre, texte, action) => `<div class="carte vide-carte"><span class="illustration" aria-hidden="true"></span><h2>${esc(titre)}</h2><p class="doux">${esc(texte)}</p>${action || ''}</div>`;
})();
