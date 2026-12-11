/* ecran-routines.js — PasAPas : routines hors blessure (échauffement, retour au calme, auto-massage, prévention, coureur, bureau, seniors).
   Ajoutées à la séance du jour, elles sont filtrées par les restrictions des blessures. */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;
  window.ECRANS_APP.routines = {
    titre: 'Routines', parent: 'exercices',
    rendre(racine) {
      const pap = window.pap, choisies = new Set(pap.routinesDuJour());
      racine.innerHTML = `${ui.retour('#/exercices', 'Exercices')}<h1>Routines</h1>
        <p class="sous-titre">À ajouter à la séance du jour. Si un exercice est déconseillé pour une de vos blessures, il est retiré ou remplacé.</p>
        ${pap.B.programmes.map(p => `<section class="carte"><div class="entete-liste"><h2>${esc(p.nom)}</h2></div>
          <p class="doux">${esc(p.public)} · ${esc(p.principe)}</p>
          <ul class="liste">${p.exercices.map(id => pap.EX[id]).filter(Boolean).map(e => `<li><a class="ligne-exo" href="#/exercice/${esc(e.id)}">${ui.picto(e.categorie)}<span class="pousse">${esc(e.nom)}</span></a></li>`).join('')}</ul>
          <button type="button" class="btn ${choisies.has(p.id) ? 'btn-secondaire' : ''}" data-routine="${esc(p.id)}" aria-pressed="${choisies.has(p.id)}">${choisies.has(p.id) ? A.icone('coche') + 'Dans la séance du jour' : A.icone('ajouter') + 'Ajouter à la séance du jour'}</button>
          ${ui.sources(p.sources)}</section>`).join('')}
        ${ui.rappel()}`;
      racine.querySelectorAll('[data-routine]').forEach(b => {
        b.onclick = () => {
          const id = b.dataset.routine;
          if (choisies.has(id)) choisies.delete(id); else choisies.add(id);
          pap.choisirRoutines([...choisies]);
          A.toast(choisies.has(id) ? 'Ajoutée à la séance du jour.' : 'Retirée de la séance du jour.', choisies.has(id) ? { libelle: 'Voir la séance', faire: () => { location.hash = '#/accueil'; } } : null);
          A.rafraichir();
        };
      });
    }
  };
})();
