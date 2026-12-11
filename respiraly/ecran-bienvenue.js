/* ecran-bienvenue.js — Première ouverture (#/bienvenue) : présentation, objectif, rappels, séance d'essai d'une minute.
   Affichée automatiquement tant que reglages.bienvenue est faux ; revoir depuis Réglages. */
(function () {
  'use strict';
  const R = window.respi;
  const BUTS = [
    { id: 'stress', nom: 'Gérer les moments de stress', programme: 'decouvrir' },
    { id: 'examens', nom: 'Préparer mes examens', programme: 'examens' },
    { id: 'sommeil', nom: 'M’endormir plus sereinement', programme: 'sommeil' },
    { id: 'pause', nom: 'Faire des pauses dans ma journée', programme: null }
  ];
  const LOGO = '<svg class="bienvenue-logo" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="44" class="fin-halo"/><circle cx="48" cy="48" r="30" class="fin-rond"/><circle cx="48" cy="48" r="13" class="fin-coeur"/></svg>';

  (window.ECRANS_APP = window.ECRANS_APP || {}).bienvenue = {
    titre: 'Bienvenue', sansOnglets: true,
    async rendre(racine) {
      const A = window.appli, jeton = A.jeton;
      let r = await R.reglages.lire();
      if (!A.actif(jeton)) return;
      let etape = 0;
      const but = { valeur: r.but };

      const ETAPES = [
        () => `${LOGO}<h1 class="titre">Bienvenue sur Respiraly</h1><p class="accroche">Prenez le temps de respirer.</p>
          <ul class="liste-avantages"><li>Des exercices guidés par une animation, un son doux, une voix ou la vibration.</li>
          <li>Un moment pour chaque situation : stress, examen, travail, coucher.</li><li>Tout reste sur votre téléphone : pas de compte, pas de publicité.</li></ul>
          <p class="note">Respiraly accompagne des pauses de respiration. Ce n’est pas un dispositif médical.</p>`,
        () => `<h1 class="titre">Qu’est-ce qui vous amène ?</h1><p class="doux">Nous vous proposerons un programme adapté. Vous pourrez changer plus tard.</p>
          <div class="choix-buts" role="radiogroup" aria-label="Votre objectif">${BUTS.map(b => `<button type="button" class="carte choix-but" role="radio" data-but="${b.id}" aria-checked="${but.valeur === b.id}">${A.esc(b.nom)}</button>`).join('')}</div>`,
        () => `<h1 class="titre">Des rappels pour prendre l’habitude</h1><p class="doux">Trois pauses par jour, aux heures qui vous conviennent.</p>
          <div class="carte"><label class="interrupteur"><span>Activer les rappels</span><input type="checkbox" role="switch" id="rappels"${r.rappels ? ' checked' : ''}></label>
          <div class="heures">${r.heures.map((h, i) => `<label class="champ"><span>Rappel ${i + 1}</span><input type="time" id="h${i}" value="${A.esc(h)}"></label>`).join('')}</div>
          <button class="btn btn-secondaire" type="button" id="agenda">Ajouter à mon agenda</button>
          <p class="note">Les notifications s’affichent quand l’app est ouverte ou en arrière-plan ; l’agenda vous prévient même app fermée.</p></div>`,
        () => `${LOGO}<h1 class="titre">Essayons une minute</h1><p>Installez-vous, relâchez les épaules et suivez le cercle : il grandit quand vous inspirez, il diminue quand vous expirez.</p>
          <button class="btn btn-large" type="button" id="essai">Essayer 1 minute</button>`
      ];

      async function enregistrerEtape() {
        if (etape === 1 && but.valeur) {
          const b = BUTS.find(x => x.id === but.valeur);
          r = await R.reglages.ecrire({ but: b.id, programmeActif: b.programme || r.programmeActif });
        }
        if (etape === 2) {
          const heures = [0, 1, 2].map(i => racine.querySelector('#h' + i).value);
          const modif = { rappels: racine.querySelector('#rappels').checked };
          if (heures.every(R.rappels.heureValide)) modif.heures = heures;
          r = await R.reglages.ecrire(modif);
          R.rappels.planifier(r);
        }
      }
      async function terminer(vers) {
        try { await enregistrerEtape(); r = await R.reglages.ecrire({ bienvenue: true }); } catch (e) { /* on avance quand même */ }
        location.hash = vers;
      }

      function dessiner() {
        racine.innerHTML = `<section class="bienvenue">
            <div class="points" aria-label="Étape ${etape + 1} sur ${ETAPES.length}">${ETAPES.map((_, i) => `<span class="${i === etape ? 'actif' : ''}"></span>`).join('')}</div>
            <div class="bienvenue-corps">${ETAPES[etape]()}</div>
            <div class="btn-ligne">
              ${etape < ETAPES.length - 1 ? `<button class="btn" type="button" id="suivant">${etape === 0 ? 'Commencer' : 'Continuer'}</button>` : ''}
              <button class="btn-lien" type="button" id="passer">${etape === ETAPES.length - 1 ? 'Plus tard' : 'Passer'}</button>
            </div></section>`;
        const $ = s => racine.querySelector(s);
        racine.querySelectorAll('[data-but]').forEach(b => {
          b.onclick = () => { but.valeur = b.dataset.but; racine.querySelectorAll('[data-but]').forEach(x => x.setAttribute('aria-checked', String(x === b))); };
        });
        if ($('#rappels')) $('#rappels').onchange = async e => {
          if (e.target.checked && R.rappels.notificationsPossibles()) {
            const ok = await R.rappels.autoriser();
            if (!ok) A.toast('Notifications refusées : l’agenda reste possible.');
          }
        };
        if ($('#agenda')) $('#agenda').onclick = () => {
          const heures = [0, 1, 2].map(i => $('#h' + i).value).filter(R.rappels.heureValide);
          if (heures.length) { R.rappels.telechargerIcs(heures); A.toast('Ouvrez le fichier téléchargé pour l’ajouter à votre agenda'); }
        };
        if ($('#suivant')) $('#suivant').onclick = async () => {
          try { await enregistrerEtape(); } catch (e) { A.toast('Choix non enregistré.'); }
          etape++; dessiner(); racine.focus();
        };
        $('#passer').onclick = () => terminer('#/accueil');
        if ($('#essai')) $('#essai').onclick = () => { R.son.deverrouiller(); terminer('#/seance/coherence/1'); };
        const titre = racine.querySelector('h1'); if (titre) titre.setAttribute('tabindex', '-1');
      }
      dessiner();
    }
  };
})();
