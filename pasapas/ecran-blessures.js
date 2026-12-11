/* ecran-blessures.js — PasAPas : Mes blessures (liste). Chaque blessure garde sa phase, sa douleur et son statut. */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;
  window.ECRANS_APP.blessures = {
    titre: 'Mes blessures', onglet: 'Blessures', icone: 'blessures',
    rendre(racine) {
      const pap = window.pap, l = pap.blessures();
      const enCours = l.filter(b => b.statut !== 'terminee'), finies = l.filter(b => b.statut === 'terminee');
      const carte = b => {
        const p = pap.PA[b.pathologie], c = pap.courbe(b.id, 14), der = c[c.length - 1];
        return `<a class="carte carte-cliquable blessure" href="#/blessure/${esc(b.id)}">
          <span class="entete-liste"><b>${esc(pap.nomZone(b))}</b><span class="pastille ${ui.STATUTS[b.statut].classe}">${esc(ui.STATUTS[b.statut].texte)}</span></span>
          <span class="doux">${esc(p.nom)}</span>
          ${b.statut === 'active' ? `<span class="doux">Phase ${b.phase + 1} sur ${p.phases.length} : ${esc(p.phases[b.phase].nom)} · depuis le ${esc(pap.dateCourte(b.debut))}</span>` : ''}
          ${der ? `<span>${ui.pastilleFeu(der.douleur)}</span>` : ''}</a>`;
      };
      racine.innerHTML = `<h1>Mes blessures</h1>
        ${enCours.length ? `<p class="sous-titre">${enCours.length} en cours · une seule séance par jour pour toutes</p>${enCours.map(carte).join('')}` : ui.vide('Aucune blessure', 'Ajoutez une blessure pour recevoir votre séance du jour. Vous pouvez en déclarer plusieurs en même temps.')}
        <a class="btn btn-large" href="#/ajout">${A.icone('ajouter')}Ajouter une blessure</a>
        ${finies.length ? `<h2 class="espace">Terminées</h2>${finies.map(carte).join('')}` : ''}
        ${ui.rappel()}`;
    }
  };
})();
