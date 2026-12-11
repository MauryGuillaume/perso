/* ecran-reglages.js — Tournette : sons, vibration, secousse (et sa sensibilité), à propos, tout effacer. */
(function () {
  'use strict';
  const T = window.tournette = window.tournette || {};
  const ECRANS = window.ECRANS_APP = window.ECRANS_APP || {};
  const A = window.appli = window.appli || {};

  ECRANS.reglages = {
    titre: 'Réglages', parent: 'accueil',
    rendre(racine) {
      const D = T.donnees, E = T.effets;
      const dessiner = () => {
        const R = D.reglages();
        const sens = [['faible', 'Faible'], ['moyenne', 'Moyenne'], ['forte', 'Forte']];
        racine.innerHTML = `<h1>Réglages</h1>
          <div class="carte">
            <h2>Effets</h2>
            <label class="case"><input type="checkbox" data-reglage="sons"${R.sons ? ' checked' : ''}><span><b>Sons</b><span class="doux">Cliquetis de la roue, pièce, dés.</span></span></label>
            <label class="case"><input type="checkbox" data-reglage="vibration"${R.vibration ? ' checked' : ''}><span><b>Vibration</b><span class="doux">Au résultat (Android ; l'iPhone ne le permet pas aux apps web).</span></span></label>
            <label class="case"><input type="checkbox" data-reglage="secousse"${R.secousse ? ' checked' : ''}${E.capteurDispo ? '' : ' disabled'}><span><b>Secouer pour lancer</b><span class="doux">${E.capteurDispo ? 'Roue, dés, tirage de noms et équipes.' : 'Pas de capteur de mouvement sur cet appareil.'}</span></span></label>
            ${R.secousse && E.capteurDispo ? `<p class="doux etiquette">Sensibilité de la secousse</p>
              <div class="segments" role="group" aria-label="Sensibilité de la secousse">${sens.map(([v, l]) => `<button type="button" data-sens="${v}" aria-pressed="${R.sensibilite === v}">${l}</button>`).join('')}</div>
              ${E.permissionRequise && !E.secousseAutorisee() ? `<button type="button" class="btn btn-secondaire" id="autoriser">${A.icone('secousse')}Autoriser le capteur de mouvement</button>` : ''}` : ''}
          </div>
          <div class="carte">
            <h2>À propos</h2>
            <ul class="liste liste-montants liste-infos">
              <li><span class="pousse">Version</span><span class="montant">${A.esc(A.VERSION)}</span></li>
              <li><span class="pousse">Listes sur ce téléphone</span><span class="montant" id="nb">…</span></li>
            </ul>
            <p class="doux">Tournette fonctionne sans compte et sans serveur : vos listes restent sur ce téléphone. Les tirages utilisent le générateur cryptographique du navigateur (<code>crypto.getRandomValues</code>), sans biais.</p>
          </div>
          <div class="carte">
            <h2>Données</h2>
            <p class="doux">Pensez à sauvegarder vos listes (Mes listes › Sauvegarde) avant de tout effacer.</p>
            <button type="button" class="btn btn-danger" id="effacer">${A.icone('corbeille')}Tout effacer</button>
          </div>`;
        racine.querySelectorAll('[data-reglage]').forEach(c => {
          c.onchange = () => { D.regler(c.dataset.reglage, c.checked); if (c.dataset.reglage === 'sons' && c.checked) E.debloquer(); if (c.dataset.reglage === 'secousse') dessiner(); };
        });
        racine.querySelectorAll('[data-sens]').forEach(b => { b.onclick = () => { D.regler('sensibilite', b.dataset.sens); dessiner(); racine.querySelector(`[data-sens="${b.dataset.sens}"]`).focus(); }; });
        const aut = racine.querySelector('#autoriser');
        if (aut) aut.onclick = () => E.autoriserSecousse().then(ok => { A.toast(ok ? 'Capteur autorisé : secouez pour lancer.' : 'Accès au capteur refusé.'); dessiner(); });
        racine.querySelector('#effacer').onclick = () => A.confirmer('Tout effacer ?', 'Toutes vos listes et vos réglages seront supprimés de ce téléphone. Cette action est définitive.', 'Tout effacer').then(ok => {
          if (ok) D.toutEffacer().then(() => { A.toast('Tout est effacé.'); dessiner(); });
        });
        D.compter().then(n => { const z = racine.querySelector('#nb'); if (z) z.textContent = n; });
      };
      dessiner();
    }
  };
})();
