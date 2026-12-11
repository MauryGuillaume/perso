/* ecran-profil.js — PasAPas : mon profil (âge, conditions qui écartent des exercices : ostéoporose, grossesse, prothèse… ; matériel disponible). */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;
  window.ECRANS_APP.profil = {
    titre: 'Mon profil', parent: 'reglages',
    rendre(racine) {
      const pap = window.pap, p = pap.profil() || {};
      racine.innerHTML = `${ui.retour('#/reglages', 'Réglages')}<h1>Mon profil</h1>
        <form class="carte" id="f"><p class="doux">Ces informations restent sur votre téléphone. Elles servent à écarter les exercices déconseillés.</p>
          ${Object.entries(ui.PROFIL).map(([k, t]) => `<label class="case"><input type="checkbox" name="cond" value="${esc(k)}" ${(p.conditions || []).includes(k) ? 'checked' : ''}> <span>${esc(t)}</span></label>`).join('')}
          <fieldset class="materiel"><legend><b>Mon matériel</b></legend>
            <p class="doux">Cochez tout ce que vous avez. Les exercices qui demandent un autre matériel sont remplacés dans la séance du jour. Tapis, chaise, mur, serviette, bouteille d’eau et balle sont considérés comme présents partout.</p>
            ${Object.entries(pap.C.MATERIEL).map(([k, m]) => `<label class="case"><input type="checkbox" name="mat" value="${esc(k)}" ${!Array.isArray(p.materiel) || p.materiel.includes(k) ? 'checked' : ''}> <span>${esc(m.nom.replace(/^./, c => c.toUpperCase()))}</span></label>`).join('')}
            ${Array.isArray(p.materiel) ? '' : '<p class="doux">Vous ne l’avez pas encore indiqué : tout est coché pour l’instant.</p>'}</fieldset>
          <p class="doux">${p.age15 === false ? 'Moins de 15 ans : PasAPas s’utilise avec un adulte.' : '15 ans ou plus.'}</p>
          <button class="btn">Enregistrer</button></form>${ui.rappel()}`;
      racine.querySelector('#f').onsubmit = async e => {
        e.preventDefault();
        await pap.enregistrerProfil({ conditions: [...e.target.querySelectorAll('[name=cond]:checked')].map(i => i.value), materiel: [...e.target.querySelectorAll('[name=mat]:checked')].map(i => i.value) });
        A.toast('Profil enregistré : la séance du jour en tient compte.'); location.hash = '#/reglages';
      };
    }
  };
})();
