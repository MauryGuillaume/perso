/* ecran-bienvenue.js — PasAPas : premier lancement. Avertissement à lire et accepter (case à cocher), âge (15 ans), profil facultatif. */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v);
  window.ECRANS_APP.bienvenue = {
    titre: 'Bienvenue', sansOnglets: true,
    rendre(racine) {
      const p = window.pap.profil() || {};
      const CONF = window.pap.CONF;
      racine.innerHTML = `<div class="accueil-marque"><img src="icone-192.png" alt="" width="96" height="96"><p class="accroche">${esc(CONF.ACCROCHE)}</p></div>
        <h1>Bienvenue dans PasAPas</h1>
        <form id="f" novalidate>
          <section class="carte carte-avertissement">
            <h2>Avant de commencer</h2>
            <p><b>PasAPas vous aide à suivre vos exercices.</b> Elle ne pose pas de diagnostic et ne remplace pas un médecin ou un kinésithérapeute.
            Faites confirmer votre blessure par un professionnel, et suivez ses consignes si elles diffèrent de l’app.</p>
            <ul class="puces">
              <li>C’est un <b>carnet d’accompagnement et de suivi d’exercices</b>, pas un traitement : aucune promesse de guérison ni de délai.</li>
              <li>Au moindre signe inquiétant, l’app vous dira de consulter, parfois d’appeler le 15.</li>
              <li>Vos blessures et vos douleurs restent <b>sur ce téléphone</b> : pas de compte, rien n’est envoyé.</li>
            </ul>
            <label class="case"><input type="checkbox" name="accepte" required> <span>J’ai lu et j’accepte : PasAPas ne remplace pas un avis médical.</span></label>
          </section>
          <section class="carte">
            <h2>Votre âge</h2>
            <fieldset class="champ"><legend>Avez-vous ${CONF.AGE_MINIMUM_SEUL} ans ou plus ?</legend>
              <div class="segments" role="radiogroup">
                <label class="segment"><input type="radio" name="age" value="oui" ${p.age15 === true ? 'checked' : ''}><span>Oui</span></label>
                <label class="segment"><input type="radio" name="age" value="non" ${p.age15 === false ? 'checked' : ''}><span>Non</span></label>
              </div></fieldset>
            <div id="mineur" hidden>
              <p class="carte-teinte carte">Avant ${CONF.AGE_MINIMUM_SEUL} ans, les os grandissent encore : utilisez PasAPas <b>avec un adulte</b> (parent) et après l’avis d’un médecin. Un enfant qui boite ou a mal à la hanche ou au genou doit être examiné rapidement.</p>
              <label class="case"><input type="checkbox" name="adulte" ${p.adulte ? 'checked' : ''}> <span>Un adulte m’accompagne</span></label>
            </div>
          </section>
          <section class="carte">
            <h2>Votre santé (facultatif)</h2>
            <p class="doux">Cochez ce qui vous concerne : l’app écartera les exercices déconseillés. Vous pourrez le changer dans Réglages.</p>
            ${Object.entries(window.ui.PROFIL).map(([k, t]) => `<label class="case"><input type="checkbox" name="cond" value="${esc(k)}" ${(p.conditions || []).includes(k) ? 'checked' : ''}> <span>${esc(t)}</span></label>`).join('')}
            <p class="doux">Grossesse, maladie du cœur, des poumons ou diabète déséquilibré : demandez l’avis de votre médecin ou de votre sage-femme avant un programme.</p>
          </section>
          <p class="erreur" id="err" role="alert"></p>
          <button class="btn btn-large">Commencer</button>
        </form>
        <p class="centre"><a href="#/apropos">En savoir plus sur PasAPas</a></p>`;
      const f = racine.querySelector('#f'), mineur = racine.querySelector('#mineur');
      const majAge = () => { mineur.hidden = !(f.age.value === 'non'); };
      f.querySelectorAll('[name=age]').forEach(r => { r.onchange = majAge; }); majAge();
      f.onsubmit = async e => {
        e.preventDefault();
        const err = racine.querySelector('#err');
        if (!f.accepte.checked) { err.textContent = 'Cochez la case pour confirmer que vous avez lu l’avertissement.'; f.accepte.focus(); return; }
        if (!f.age.value) { err.textContent = 'Indiquez si vous avez 15 ans ou plus.'; f.querySelector('[name=age]').focus(); return; }
        if (f.age.value === 'non' && !f.adulte.checked) { err.textContent = 'Avant 15 ans, PasAPas s’utilise avec un adulte : cochez « Un adulte m’accompagne ».'; f.adulte.focus(); return; }
        const b = f.querySelector('button.btn'); b.disabled = true;
        try {
          await window.pap.enregistrerProfil({ accepteLe: new Date().toISOString(), age15: f.age.value === 'oui', adulte: f.age.value === 'non' && f.adulte.checked,
            conditions: [...f.querySelectorAll('[name=cond]:checked')].map(i => i.value) });
          location.hash = '#/accueil';
        } catch (x) { err.textContent = 'Enregistrement impossible sur ce téléphone : ' + x.message; b.disabled = false; }
      };
    }
  };
})();
