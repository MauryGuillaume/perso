/* ecran-profil.js — PasAPas : mon profil (âge, conditions qui écartent des exercices : ostéoporose, grossesse, prothèse…). */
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
          <p class="doux">${p.age15 === false ? 'Moins de 15 ans : PasAPas s’utilise avec un adulte.' : '15 ans ou plus.'}</p>
          <button class="btn">Enregistrer</button></form>${ui.rappel()}`;
      racine.querySelector('#f').onsubmit = async e => {
        e.preventDefault();
        await pap.enregistrerProfil({ conditions: [...e.target.querySelectorAll('[name=cond]:checked')].map(i => i.value) });
        A.toast('Profil enregistré : la séance du jour en tient compte.'); location.hash = '#/reglages';
      };
    }
  };
})();
