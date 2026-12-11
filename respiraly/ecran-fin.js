/* ecran-fin.js — Fin de séance (sans onglet). Adresse : #/fin/<id de la séance>
   Ressenti après, objectif du jour, nouveaux jalons, avancement du programme. Version sombre et minimale après une séance du soir. */
(function () {
  'use strict';
  const R = window.respi;
  const ICONE = '<svg class="fin-icone" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="44" class="fin-halo"/><circle cx="48" cy="48" r="30" class="fin-rond"/><circle cx="48" cy="48" r="13" class="fin-coeur"/></svg>';
  const MEDAILLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/></svg>';

  (window.ECRANS_APP = window.ECRANS_APP || {}).fin = {
    titre: 'Fin de séance',
    async rendre(racine, params) {
      const A = window.appli, jeton = A.jeton;
      const [seance, seances, reglages] = await Promise.all([R.seances.lire(params[0]), R.seances.toutes(), R.reglages.lire()]);
      if (!A.actif(jeton)) return;
      if (!seance) { location.replace('#/accueil'); return; }
      const minutes = Math.max(1, Math.min(10, Math.round(seance.dureePrevue / 60)));
      const origine = seance.moment ? `m-${seance.moment}` : seance.programme ? `p-${seance.programme}-${seance.jour}` : seance.sommeil ? 's' : '';

      /* Après une séance du soir : écran sombre, sans chiffres, pour ne pas se réveiller */
      if (seance.sommeil) {
        document.body.classList.add('plein-ecran', 'sommeil');
        racine.innerHTML = `<section class="seance seance-sommeil fin-nuit">
            <div></div>
            <div><p class="seance-consigne">Bonne nuit</p><p class="seance-sec">${A.esc(R.duree(seance.duree))} de respiration. Vous pouvez poser le téléphone.</p></div>
            <a class="btn-lien" href="#/accueil">Fermer</a></section>`;
        return () => document.body.classList.remove('plein-ecran', 'sommeil');
      }

      const stats = R.stats(seances);
      const objectif = R.objectifDuJour(stats, reglages);
      const autres = seances.filter(s => s.id !== seance.id);
      const avant = new Set(R.jalonsAtteints(autres, reglages));
      const nouveaux = R.JALONS.filter(j => R.jalonsAtteints(seances, reglages).includes(j.id) && !avant.has(j.id));
      const prog = seance.programme && R.programme(seance.programme);
      const etatProg = prog && R.etatProgramme(prog, reglages);
      const demanderRessenti = reglages.ressenti || Number.isInteger(seance.ressentiAvant);

      racine.innerHTML = `
        <div class="fin">
          ${ICONE}
          <h1 class="titre">${seance.terminee ? 'Séance terminée' : 'Séance arrêtée'}</h1>
          <p>${seance.terminee ? 'Vous avez pris' : 'Vous avez tout de même pris'} <b>${A.esc(R.duree(seance.duree))}</b> pour vous. Prenez quelques secondes avant de reprendre votre journée.</p>
          ${demanderRessenti ? `<div class="carte">
            <p class="sous-titre">Et maintenant, comment vous sentez-vous ?</p>
            ${R.echelleRessenti('apres', seance.ressentiApres)}
            <p class="doux" id="ecart" aria-live="polite"></p></div>` : ''}
          ${nouveaux.map(j => `<div class="carte jalon-nouveau"><span class="jalon-icone">${MEDAILLE}</span><div><b>Nouveau jalon : ${A.esc(j.nom)}</b><span class="doux">${A.esc(j.texte)}</span></div></div>`).join('')}
          ${prog ? `<div class="carte"><b>${A.esc(prog.nom)}</b><p class="doux">${seance.terminee ? `Jour ${A.esc(seance.jour)} terminé · ${A.esc(etatProg.nbFaits)} sur ${A.esc(prog.jours.length)}` : 'Séance arrêtée : le jour n’est pas validé, vous pourrez le refaire.'}${etatProg.termine ? ' · Programme terminé, bravo !' : ''}</p>
            <div class="progres progres-clair"><div id="prog-prog"></div></div></div>` : ''}
          <div class="fin-objectif carte">
            ${R.anneau(objectif.pct, `${objectif.fait}/${objectif.valeur}`, `Objectif du jour : ${objectif.fait} sur ${objectif.valeur} ${objectif.unite}`)}
            <div><b>${objectif.atteint ? 'Objectif du jour atteint' : 'Objectif du jour'}</b>
              <span class="doux">${A.esc(objectif.fait)} sur ${A.esc(objectif.valeur)} ${A.esc(objectif.unite)}${objectif.valeur > 1 && objectif.unite === 'séance' ? 's' : ''}${stats.serie ? ` · série de ${A.esc(R.pluriel(stats.serie, 'jour'))}` : ''}</span></div>
          </div>
          <div class="btn-ligne">
            <button class="btn" id="encore" type="button">Recommencer</button>
            <a class="btn btn-secondaire" href="#/accueil">Accueil</a>
          </div>
          <p><a class="btn btn-secondaire btn-large" href="#/historique">Voir l’historique</a></p>
        </div>`;

      if (prog) racine.querySelector('#prog-prog').style.width = Math.round(etatProg.nbFaits / prog.jours.length * 100) + '%';
      const ecart = racine.querySelector('#ecart');
      const montrerEcart = v => {
        if (!ecart) return;
        if (Number.isInteger(seance.ressentiAvant)) {
          const d = v - seance.ressentiAvant;
          ecart.textContent = `Avant : ${seance.ressentiAvant} · après : ${v}` + (d > 0 ? ` · +${d}, plus détendu qu’au début` : d === 0 ? ' · stable' : '');
        } else ecart.textContent = 'Merci, c’est noté dans votre historique.';
      };
      if (Number.isInteger(seance.ressentiApres)) montrerEcart(seance.ressentiApres);
      racine.querySelectorAll('[data-nom="apres"]').forEach(b => {
        b.onclick = async () => {
          const v = Number(b.dataset.ressenti);
          racine.querySelectorAll('[data-nom="apres"]').forEach(x => x.setAttribute('aria-checked', String(x === b)));
          try { await R.seances.modifier(seance.id, { ressentiApres: v }); seance.ressentiApres = v; montrerEcart(v); }
          catch (e) { A.toast('Ressenti non enregistré. Réessayez.'); }
        };
      });
      racine.querySelector('#encore').onclick = () => {
        R.son.deverrouiller();
        // Un jour de programme déjà validé se refait en séance libre
        const o = seance.programme ? '' : origine;
        location.hash = `#/seance/${encodeURIComponent(seance.exercice)}/${minutes}${o ? '/' + o : ''}`;
      };
    }
  };
})();
