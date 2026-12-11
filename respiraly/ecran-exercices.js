/* ecran-exercices.js — Séance sur mesure (sans onglet, depuis l'accueil) : technique, rythme perso, durée,
   animation, ambiance, voix, mode sommeil. */
(function () {
  'use strict';
  const R = window.respi;

  (window.ECRANS_APP = window.ECRANS_APP || {}).exercices = {
    titre: 'Séance sur mesure',
    async rendre(racine) {
      const A = window.appli, jeton = A.jeton;
      const reglages = await R.reglages.lire();
      if (!A.actif(jeton)) return;
      const choisi = R.EXERCICES[reglages.dernier] ? reglages.dernier : 'coherence';
      const options = n => Array.from({ length: 11 }, (_, i) => `<option value="${i}"${i === n ? ' selected' : ''}>${i} s</option>`).join('');
      const liste = (obj, valeur) => Object.entries(obj).map(([k, v]) => `<option value="${A.esc(k)}"${k === valeur ? ' selected' : ''}>${A.esc(v)}</option>`).join('');

      racine.innerHTML = `
        <a class="retour" href="#/accueil">‹ Accueil</a>
        <h1 class="titre">Séance sur mesure</h1>
        <form id="form" novalidate>
          <fieldset class="choix">
            <legend>Technique</legend>
            ${R.ORDRE_EXERCICES.map(cle => {
              const ex = R.EXERCICES[cle];
              return `<label class="carte exercice">
                <input type="radio" name="exercice" value="${A.esc(cle)}"${cle === choisi ? ' checked' : ''}>
                <span class="exercice-nom"><span>${A.esc(ex.nom)}</span><span class="exercice-rythme" ${cle === 'perso' ? 'id="rythme-perso-texte"' : ''}>${A.esc(R.etiquetteExercice(cle, reglages.perso))}</span></span>
                <span class="exercice-texte">${A.esc(ex.texte)}</span>
                ${cle === 'perso' ? `<span class="rythme-perso" id="perso" ${choisi === 'perso' ? '' : 'hidden'}>
                  ${R.NOMS_PHASES.map((nom, i) => `<span class="champ"><span id="lp${i}">${A.esc(nom)}</span><select name="p${i}" aria-labelledby="lp${i}">${options(reglages.perso[i])}</select></span>`).join('')}
                </span>` : ''}
              </label>`;
            }).join('')}
          </fieldset>
          <p class="erreur" id="err" role="alert"></p>
          <div class="carte">
            <label for="duree" class="duree-tete"><b>Durée</b><span class="duree-valeur" id="duree-valeur"></span></label>
            <input type="range" id="duree" name="duree" min="1" max="10" step="1" value="${A.esc(reglages.duree)}" aria-describedby="duree-valeur">
          </div>
          <div class="carte">
            <div class="deux-colonnes">
              <label class="champ"><span>Animation</span><select name="animation">${liste(R.ANIMATIONS, reglages.animation)}</select></label>
              <label class="champ"><span>Ambiance</span><select name="ambiance">${liste(R.AMBIANCES, reglages.ambiance)}</select></label>
            </div>
            <label class="interrupteur"><span>Voix qui guide</span><input type="checkbox" role="switch" name="voix"${reglages.voix ? ' checked' : ''}${R.voix.disponible() ? '' : ' disabled'}></label>
            <label class="interrupteur"><span>Mode sommeil <small class="doux">écran sombre, son qui s’estompe</small></span><input type="checkbox" role="switch" name="sommeil"></label>
          </div>
          <button class="btn btn-large">Commencer</button>
        </form>`;

      const form = racine.querySelector('#form'), perso = racine.querySelector('#perso');
      const duree = form.duree, valeur = racine.querySelector('#duree-valeur');
      const majDuree = () => { valeur.textContent = `${duree.value} min`; };
      majDuree();
      duree.oninput = majDuree;
      const lirePerso = () => [0, 1, 2, 3].map(i => Number(form['p' + i].value));
      form.onchange = () => {
        perso.hidden = form.exercice.value !== 'perso';
        racine.querySelector('#rythme-perso-texte').textContent = R.rythmeTexte(lirePerso());
        racine.querySelector('#err').textContent = '';
      };

      form.onsubmit = async e => {
        e.preventDefault();
        const exercice = form.exercice.value;
        const err = racine.querySelector('#err');
        const modif = { dernier: exercice, animation: form.animation.value, ambiance: form.ambiance.value, voix: form.voix.checked };
        if (exercice === 'perso') {
          const r = lirePerso();
          if (!R.rythmeValide(r)) { err.textContent = 'L’inspiration et l’expiration durent au moins 1 seconde.'; return; }
          modif.perso = r;
        }
        R.son.deverrouiller(); // dans le geste de l'utilisateur : le son et la voix pourront jouer pendant la séance
        const bouton = form.querySelector('.btn-large');
        bouton.disabled = true;
        try { await R.reglages.ecrire(modif); } catch (x) { /* la séance démarre quand même */ }
        location.hash = `#/seance/${encodeURIComponent(exercice)}/${encodeURIComponent(duree.value)}${form.sommeil.checked ? '/s' : ''}`;
      };
    }
  };
})();
