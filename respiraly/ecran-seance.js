/* ecran-seance.js — Séance guidée (plein écran, sans onglet). Adresse : #/seance/<exercice>/<minutes>/<origine>
   origine : m-<moment>, p-<programme>-<jour>, s (mode sommeil) ou vide.
   Ressenti avant (facultatif), préparation, animation, son, voix, ambiance, vibration, écran gardé allumé, mode sommeil. */
(function () {
  'use strict';
  const R = window.respi;
  const SVG = {
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    lecture: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
    son: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
    muet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6M22 9l-6 6"/></svg>',
    stop: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>'
  };
  const PREPARATION = 3000; // 3 s pour s'installer (5 s en mode sommeil)
  const MINIMUM = 30;       // une séance de moins de 30 s n'est pas enregistrée
  R.RESSENTIS = ['Très tendu', 'Tendu', 'Neutre', 'Calme', 'Très calme'];

  /** HTML de l'échelle de ressenti (1 à 5) ; « nom » distingue avant et après. */
  R.echelleRessenti = (nom, valeur) => `<div class="ressenti" role="radiogroup" aria-label="Votre ressenti, de très tendu à très calme">
      ${R.RESSENTIS.map((t, i) => `<button type="button" class="ressenti-btn" role="radio" data-ressenti="${i + 1}" data-nom="${nom}" aria-checked="${valeur === i + 1}" aria-label="${t}"><b>${i + 1}</b></button>`).join('')}
    </div><div class="ressenti-bornes" aria-hidden="true"><span>Tendu</span><span>Calme</span></div>`;

  (window.ECRANS_APP = window.ECRANS_APP || {}).seance = {
    titre: 'Séance', pleinEcran: true,
    async rendre(racine, params) {
      const A = window.appli, jeton = A.jeton;
      const [exercice, minutesTexte, origineTexte] = params;
      const reglages = await R.reglages.lire();
      if (!A.actif(jeton)) return;
      const ex = R.EXERCICES[exercice];
      const minutes = Math.min(10, Math.max(1, Math.round(Number(minutesTexte)) || reglages.duree));
      const plan = ex && R.chronologie(exercice, minutes, reglages.perso);
      if (!plan) { location.replace('#/accueil'); return; }
      const origine = R.origine(origineTexte);
      const sommeil = !!origine.sommeil;
      const { phases, totalMs, cycles } = plan;
      const animation = R.animationPour(reglages.animation, exercice);
      const contexte = origine.moment ? R.moment(origine.moment).nom : origine.programme ? `${R.programme(origine.programme).nom} · jour ${origine.jour}` : ex.nom;
      let son = reglages.son, ressentiAvant = null;
      document.body.classList.toggle('sommeil', sommeil);

      racine.innerHTML = `
        <section class="seance${sommeil ? ' seance-sommeil' : ''}" aria-label="Séance de respiration">
          <p class="seance-ex">${A.esc(contexte)} · ${A.esc(R.etiquetteExercice(exercice, reglages.perso))} · ${A.esc(R.duree(totalMs / 1000))}</p>
          <div class="seance-centre">
            <div id="anim" aria-hidden="true"></div>
            <p class="seance-consigne" id="consigne" aria-live="assertive">${sommeil ? 'Installez-vous' : 'Prêt ?'}</p>
            <p class="seance-sec" id="sec"></p>
          </div>
          <div class="seance-bas">
            <div id="avant" class="seance-avant"${reglages.ressenti && !sommeil ? '' : ' hidden'}>
              <p class="seance-question">Comment vous sentez-vous maintenant ?</p>
              ${R.echelleRessenti('avant', null)}
              <button class="btn-lien" type="button" id="passer">Passer</button>
            </div>
            <div id="commandes"${reglages.ressenti && !sommeil ? ' hidden' : ''}>
              <div class="seance-temps"><div class="progres" role="progressbar" aria-label="Avancement" aria-valuemin="0" aria-valuemax="100" id="barre"><div id="prog"></div></div><span id="reste">${A.esc(R.chrono(totalMs / 1000))}</span></div>
              <div class="seance-actions">
                <button class="btn-rond" id="son" type="button" aria-pressed="${son}" aria-label="Son">${son ? SVG.son : SVG.muet}</button>
                <button class="btn-rond btn-pause" id="pause" type="button" aria-label="Mettre en pause">${SVG.pause}</button>
                <button class="btn-rond" id="stop" type="button" aria-label="Arrêter la séance">${SVG.stop}</button>
              </div>
            </div>
          </div>
        </section>`;

      const $ = s => racine.querySelector(s);
      const maj = R.creerAnimation($('#anim'), animation);
      maj(0, 0, 0);
      const consigne = $('#consigne'), sec = $('#sec'), prog = $('#prog'), reste = $('#reste'), barre = $('#barre');
      const btnPause = $('#pause'), btnSon = $('#son');
      const preparation = sommeil ? 5000 : PREPARATION;

      let ecoule = -preparation, dernier = 0, enPause = false, demarree = false, finie = false, raf = 0, verrou = null;
      let indexCourant = -1, secAffichee = null, resteAffiche = null, fonduLance = false;
      let debut = new Date();

      async function garderEcranAllume() {
        try { if ('wakeLock' in navigator && document.visibilityState === 'visible' && !verrou) { verrou = await navigator.wakeLock.request('screen'); verrou.addEventListener('release', () => { verrou = null; }); } }
        catch (e) { verrou = null; }
      }
      function lacherEcran() { if (verrou) { verrou.release().catch(() => {}); verrou = null; } }
      const visibilite = () => { if (document.visibilityState === 'visible' && demarree && !finie && !enPause) garderEcranAllume(); };
      document.addEventListener('visibilitychange', visibilite);

      const volumeVoix = () => Math.round(reglages.volume * (sommeil ? 0.6 : 1));
      function entrerPhase(index, restantMs) {
        const p = phases[index];
        consigne.textContent = R.PHASES[p.type];
        if (son) {
          R.son.phase(p.type, restantMs / 1000, reglages.volume);
          if (reglages.voix && (p.ms >= 1500 || p.type === 4)) R.voix.dire(p.type === 4 ? 'Encore' : R.VOIX_PHASES[p.type], volumeVoix(), sommeil);
        }
        if (reglages.vibration && !sommeil) R.vibration.phase(p.type);
      }

      function image(t) {
        if (!dernier) dernier = t;
        if (!enPause) ecoule += t - dernier;
        dernier = t;
        if (ecoule < 0) { // préparation
          const s = Math.ceil(-ecoule / 1000);
          if (secAffichee !== 'p' + s) { secAffichee = 'p' + s; sec.textContent = `Début dans ${s} s`; }
          raf = requestAnimationFrame(image); return;
        }
        if (ecoule >= totalMs) return terminer(true);
        while (indexCourant + 1 < phases.length && ecoule >= phases[indexCourant + 1].debut) indexCourant++;
        if (indexCourant < 0) indexCourant = 0;
        const p = phases[indexCourant];
        if (p.annonce !== true) { p.annonce = true; entrerPhase(indexCourant, p.debut + p.ms - ecoule); }
        const avance = Math.min(1, (ecoule - p.debut) / p.ms);
        const suivant = phases[indexCourant + 1], precedent = phases[indexCourant - 1];
        const debutCycle = phases.find(x => x.cycle === p.cycle).debut;
        const finCycle = (phases.find(x => x.cycle === p.cycle + 1) || { debut: totalMs }).debut;
        maj(R.niveau(p.type, avance, suivant && suivant.type, precedent && precedent.type), (ecoule - debutCycle) / (finCycle - debutCycle), t);
        const s = Math.ceil((p.debut + p.ms - ecoule) / 1000);
        if (secAffichee !== s) { secAffichee = s; sec.textContent = `${s} s`; }
        const r = R.chrono((totalMs - ecoule) / 1000);
        if (r !== resteAffiche) {
          resteAffiche = r; reste.textContent = r;
          const pct = Math.round(ecoule / totalMs * 100);
          barre.setAttribute('aria-valuenow', pct); prog.style.width = pct + '%';
        }
        // Mode sommeil : le volume baisse doucement sur le dernier tiers de la séance
        if (sommeil && !fonduLance && ecoule > totalMs * 2 / 3) { fonduLance = true; R.son.fondu(0.25, (totalMs - ecoule) / 1000); }
        raf = requestAnimationFrame(image);
      }

      function demarrer() {
        if (demarree) return;
        demarree = true;
        R.son.deverrouiller();
        $('#avant').hidden = true; $('#commandes').hidden = false;
        debut = new Date();
        R.son.fondu(1, 0.05);
        if (son) {
          R.son.ambiance(reglages.ambiance, reglages.volumeAmbiance);
          if (reglages.voix) R.voix.dire(sommeil ? 'Installez-vous confortablement. Laissez venir le souffle.' : 'Installez-vous confortablement.', volumeVoix(), sommeil);
        }
        consigne.textContent = 'Installez-vous';
        garderEcranAllume();
        raf = requestAnimationFrame(image);
        btnPause.focus({ preventScroll: true });
      }

      function basculerPause() {
        enPause = !enPause;
        btnPause.innerHTML = enPause ? SVG.lecture : SVG.pause;
        btnPause.setAttribute('aria-label', enPause ? 'Reprendre' : 'Mettre en pause');
        if (enPause) { R.son.arreter(); R.voix.arreter(); R.vibration.arreter(); R.son.fondu(0.0001, 0.4); consigne.textContent = 'En pause'; lacherEcran(); }
        else {
          R.son.fondu(sommeil && fonduLance ? 0.25 : 1, 0.4);
          if (indexCourant >= 0) phases[indexCourant].annonce = false; // rejoue la phase en cours
          secAffichee = null; garderEcranAllume();
        }
      }

      async function terminer(complete) {
        if (finie) return;
        finie = true;
        cancelAnimationFrame(raf);
        R.son.arreter();
        lacherEcran();
        const duree = Math.round(Math.max(0, Math.min(ecoule, totalMs)) / 1000);
        if (!complete && duree < MINIMUM) {
          R.son.toutArreter();
          A.toast('Séance de moins de 30 s : elle n’est pas enregistrée.');
          location.replace('#/accueil'); return;
        }
        if (complete && son && !sommeil) R.son.fin(reglages.volume);
        if (complete && son && reglages.voix) R.voix.dire(sommeil ? 'Bonne nuit.' : 'Séance terminée.', volumeVoix(), sommeil);
        if (complete && reglages.vibration && !sommeil) R.vibration.fin();
        // L'ambiance s'éteint lentement (20 s en mode sommeil)
        R.son.arreterAmbiance(sommeil ? 20 : 3);
        const premier = phases.filter(p => p.cycle === 0);
        const rythme = [0, 1, 2, 3].map(type => premier.filter(p => p.type === type || (type === 0 && p.type === 4)).reduce((t, p) => t + p.ms / 1000, 0));
        const fait = complete ? cycles : (phases.filter(p => p.debut + p.ms <= ecoule).pop() || { cycle: -1 }).cycle + 1;
        const seance = { exercice, rythme, dureePrevue: Math.round(totalMs / 1000), duree, cycles: Math.max(0, fait), date: debut.toISOString(), terminee: !!complete };
        if (origine.moment) seance.moment = origine.moment;
        if (origine.programme) { seance.programme = origine.programme; seance.jour = origine.jour; }
        if (sommeil) seance.sommeil = true;
        if (ressentiAvant) seance.ressentiAvant = ressentiAvant;
        try {
          const id = await R.seances.ajouter(seance);
          if (origine.programme && complete) await R.validerJourProgramme(origine.programme, origine.jour, seance.date);
          location.replace(`#/fin/${id}`);
        } catch (e) {
          A.toast('La séance n’a pas pu être enregistrée sur ce téléphone.');
          location.replace('#/accueil');
        }
      }

      racine.querySelectorAll('[data-nom="avant"]').forEach(b => {
        b.onclick = () => { ressentiAvant = Number(b.dataset.ressenti); demarrer(); };
      });
      $('#passer').onclick = demarrer;
      btnPause.onclick = basculerPause;
      btnSon.onclick = () => {
        son = !son;
        R.son.deverrouiller();
        if (!son) { R.son.arreter(); R.voix.arreter(); R.son.arreterAmbiance(0.5); }
        else { if (indexCourant >= 0) phases[indexCourant].annonce = false; if (demarree) R.son.ambiance(reglages.ambiance, reglages.volumeAmbiance); }
        btnSon.setAttribute('aria-pressed', String(son));
        btnSon.innerHTML = son ? SVG.son : SVG.muet;
        R.reglages.ecrire({ son }).catch(() => {});
      };
      $('#stop').onclick = () => terminer(false);

      if (!(reglages.ressenti && !sommeil)) demarrer();
      else racine.querySelector('.ressenti-btn').focus({ preventScroll: true });

      return () => {
        if (!finie) { R.son.toutArreter(); }
        finie = true;
        cancelAnimationFrame(raf);
        R.son.arreter();
        R.vibration.arreter();
        lacherEcran();
        document.removeEventListener('visibilitychange', visibilite);
        document.body.classList.remove('sommeil');
      };
    }
  };
})();
