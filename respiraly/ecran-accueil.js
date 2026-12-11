/* ecran-accueil.js — Accueil (onglet) : objectif du jour, programme en cours, moments, séance sur mesure, fiches. */
(function () {
  'use strict';
  const R = window.respi;
  const ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/></svg>';
  const PICTOS = {
    stress: '<path d="M4 12h3l2-5 3 10 2-5h6"/>',
    examen: '<path d="M4 6h16v12H4zM8 10h8M8 14h5"/>',
    travail: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M11 3v3"/>',
    sommeil: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    matin: '<circle cx="12" cy="13" r="4"/><path d="M12 3v3M4.9 7.9l2 2M19.1 7.9l-2 2M3 17h18M7 21h10"/>',
    coherence: '<path d="M3 12c2.5-6 5.5-6 9 0s6.5 6 9 0"/>'
  };
  const picto = id => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PICTOS[id] || ''}</svg>`;

  (window.ECRANS_APP = window.ECRANS_APP || {}).accueil = {
    titre: 'Respiraly', onglet: 'Accueil', icone: ICONE,
    async rendre(racine) {
      const A = window.appli, jeton = A.jeton;
      const [reglages, seances] = await Promise.all([R.reglages.lire(), R.seances.toutes()]);
      if (!A.actif(jeton)) return;
      const stats = R.stats(seances);
      const objectif = R.objectifDuJour(stats, reglages);
      const rappel = R.rappels.enAttente(reglages, seances);
      const h = new Date().getHours();
      const salut = h >= 5 && h < 12 ? 'Bonjour' : h >= 12 && h < 18 ? 'Bon après-midi' : 'Bonsoir';
      const prog = reglages.programmeActif && R.programme(reglages.programmeActif);
      const etat = prog && R.etatProgramme(prog, reglages);
      const jourProg = etat && !etat.termine ? prog.jours[etat.prochain - 1] : null;
      // Suggestion selon l'heure : le soir, « S'endormir » passe en premier
      const moments = h >= 21 || h < 4 ? [R.moment('sommeil'), ...R.MOMENTS.filter(m => m.id !== 'sommeil')] : R.MOMENTS;

      racine.innerHTML = `
        <p class="salut">${A.esc(salut)}</p>
        <h1 class="titre">Prenez le temps de respirer</h1>
        ${rappel ? `<div class="carte rappel-du" role="note"><p>Rappel de ${A.esc(rappel.replace(':', ' h '))} : c'est le moment d'une pause.</p></div>` : ''}
        <a class="carte objectif" href="#/historique">
          ${R.anneau(objectif.pct, `${objectif.fait}/${objectif.valeur}`, `Objectif du jour : ${objectif.fait} sur ${objectif.valeur} ${objectif.unite}`)}
          <div><b>${objectif.atteint ? 'Objectif du jour atteint' : 'Objectif du jour'}</b>
            <span class="doux">${A.esc(objectif.fait)} sur ${A.esc(objectif.valeur)} ${A.esc(objectif.unite)}${objectif.valeur > 1 && objectif.unite === 'séance' ? 's' : ''}</span>
            ${stats.serie ? `<span class="badge">${A.esc(R.pluriel(stats.serie, 'jour'))} d'affilée</span>` : '<span class="doux">Une séance aujourd’hui lance votre série.</span>'}
          </div>
        </a>
        ${jourProg ? `<div class="carte programme-cours">
            <p class="surtitre">${A.esc(prog.nom)} · jour ${A.esc(etat.prochain)} sur ${A.esc(prog.jours.length)}</p>
            <b>${A.esc(jourProg.titre)}</b>
            <p class="doux">${A.esc(R.EXERCICES[jourProg.exercice].nom)} · ${A.esc(jourProg.minutes)} min</p>
            ${etat.disponible ? `<button class="btn" type="button" id="jour-prog">Commencer le jour ${A.esc(etat.prochain)}</button>`
              : '<p class="doux"><b>Jour du programme fait aujourd’hui.</b> Le suivant sera disponible demain.</p>'}
          </div>` : ''}
        <h2 class="sous-titre">Quel moment ?</h2>
        <div class="moments">
          ${moments.map(m => `<a class="moment ${A.esc(m.couleur)}" href="#/seance/${A.esc(m.exercice)}/${A.esc(m.minutes)}/m-${A.esc(m.id)}">
            <span class="moment-picto">${picto(m.id)}</span><b>${A.esc(m.nom)}</b><span>${A.esc(m.texte)}</span></a>`).join('')}
        </div>
        <a class="carte lien-carte" href="#/exercices"><div><b>Séance sur mesure</b><span class="doux">8 techniques, durée, animation, ambiance</span></div><span aria-hidden="true">›</span></a>
        <a class="carte lien-carte" href="#/comprendre"><div><b>Comprendre la respiration</b><span class="doux">Fiches courtes pour bien pratiquer</span></div><span aria-hidden="true">›</span></a>
        ${!prog ? '<a class="carte lien-carte" href="#/programmes"><div><b>Suivre un programme</b><span class="doux">Découvrir, examens, sommeil</span></div><span aria-hidden="true">›</span></a>' : ''}`;

      // Le son et la voix ne peuvent démarrer qu'après un geste : on les déverrouille au toucher d'un moment
      racine.querySelectorAll('.moment').forEach(a => { a.onclick = () => R.son.deverrouiller(); });
      const b = racine.querySelector('#jour-prog');
      if (b) b.onclick = () => {
        R.son.deverrouiller();
        location.hash = `#/seance/${jourProg.exercice}/${jourProg.minutes}/p-${prog.id}-${etat.prochain}`;
      };
    }
  };
})();
