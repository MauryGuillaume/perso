/* ecran-seance.js — PasAPas : lecteur de séance. Un bloc à la fois : étapes, côté, séries, minuteur, repos ;
   douleur 0-10 après chaque exercice (une question par blessure concernée) ; bouton « J'ai mal / je ne me sens pas bien » toujours visible.
   Utilisable d'une main et en sueur : grands boutons (56 px), gros chiffres. Jamais de publicité ici. */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;
  const SECTIONS = { echauffement: 'Échauffement', principal: 'Exercice', calme: 'Retour au calme' };

  window.ECRANS_APP.seance = {
    titre: 'Séance', parent: 'accueil', sansOnglets: true,
    rendre(racine) {
      const pap = window.pap, prefs = pap.prefs();
      const seance = pap.seanceDuJour(prefs.duree);
      if (!seance.blocs.length) { racine.innerHTML = `<h1>Pas de séance</h1><p class="carte">Aucun exercice aujourd’hui. <a href="#/accueil">Retour</a></p>`; return; }
      const etat = { i: 0, serie: 1, mode: 'exo', mesures: [], faits: [], passes: [], fin: null, minuteur: null, arret: null, debut: new Date() };
      let tic = null, verrou = null;
      const seanceId = 's' + Date.now().toString(36);
      if (navigator.wakeLock) navigator.wakeLock.request('screen').then(v => { verrou = v; }).catch(() => {});

      const bloc = () => seance.blocs[etat.i];
      const exo = () => pap.EX[bloc().id];
      const series = () => (bloc().section === 'principal' ? bloc().dosage.series : 1) || 1;
      const duree = () => typeof bloc().dosage.duree_s === 'number' ? bloc().dosage.duree_s : null;
      function arreterMinuteur() { clearInterval(tic); tic = null; }
      function minuteur(secondes, fini) {
        arreterMinuteur();
        etat.minuteur = { total: secondes, reste: secondes, marche: true, dernier: Date.now(), fini };
        tic = setInterval(() => {
          const m = etat.minuteur; if (!m || !m.marche) return;
          const now = Date.now(); m.reste -= (now - m.dernier) / 1000; m.dernier = now;
          const el = racine.querySelector('[data-temps]');
          if (el) el.textContent = format(Math.max(0, Math.ceil(m.reste)));
          const barre = racine.querySelector('.minuteur-barre i'); if (barre) barre.style.width = (100 - Math.max(0, m.reste) / m.total * 100) + '%';
          if (m.reste <= 0) { arreterMinuteur(); if (navigator.vibrate) navigator.vibrate([200, 100, 200]); etat.minuteur = null; fini(); }
        }, 250);
      }
      const format = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

      function suivantSerie() {
        if (etat.serie < series()) {
          const repos = bloc().dosage.repos_s;
          etat.serie++;
          if (repos) { etat.mode = 'repos'; dessiner(); minuteur(repos, () => { etat.mode = 'exo'; dessiner(); }); return; }
          dessiner(); return;
        }
        finExercice();
      }
      function finExercice() {
        arreterMinuteur(); etat.minuteur = null;
        if (!etat.faits.includes(etat.i)) etat.faits.push(etat.i);
        if (bloc().section === 'principal' && bloc().pour.length) { etat.mode = 'douleur'; dessiner(); return; }
        suivantBloc();
      }
      function suivantBloc() {
        arreterMinuteur(); etat.minuteur = null;
        if (etat.i < seance.blocs.length - 1) { etat.i++; etat.serie = 1; etat.mode = 'exo'; dessiner(); window.scrollTo(0, 0); }
        else terminer();
      }
      async function terminer(arret) {
        arreterMinuteur();
        etat.mode = 'fin'; etat.arret = arret || null;
        const s = {
          id: seanceId, date: pap.jour(), heure: etat.debut.toTimeString().slice(0, 5), duree: seance.duree, terminee: etat.faits.length > 0,
          arret: arret || null, blocs: seance.blocs.map((b, i) => ({ id: b.id, pour: b.pour, section: b.section, fait: etat.faits.includes(i) })),
          blessures: seance.blessures.map(b => b.id)
        };
        let messages = [];
        try { await pap.enregistrerSeance(s); messages = await pap.terminerSeance(s, etat.mesures); }
        catch (e) { console.error(e); A.toast('Séance non enregistrée : ' + e.message); }
        dessinerFin(messages);
      }

      function dessiner() {
        const b = bloc(), e = exo(), n = seance.blocs.length;
        const haut = `<div class="lecteur-haut"><button type="button" class="btn-rond" id="quitter" aria-label="Quitter la séance">${A.icone('fermer')}</button>
          <span class="pousse"><span class="doux">${esc(SECTIONS[b.section])} · ${etat.i + 1} sur ${n}</span><span class="progres"><i data-largeur="${Math.round(etat.i / n * 100)}"></i></span></span></div>`;
        let corps = '';
        if (etat.mode === 'douleur') {
          corps = `<h1 class="lecteur-titre">${esc(e.nom)}</h1><p class="sous-titre">Exercice terminé. Bravo !</p>
            <form id="fd" class="carte">${b.pour.map(id => ui.curseur('d-' + id, `Douleur de votre ${pap.nomZone(pap.blessure(id))} pendant cet exercice`, 0)).join('')}
            <p class="doux">0 à 2 : tout va bien · 3 à 5 : acceptable si c’est revenu demain matin · plus de 5 : trop, on allégera.</p>
            <button class="btn btn-large">${etat.i < n - 1 ? 'Exercice suivant' : 'Terminer la séance'}</button></form>`;
        } else if (etat.mode === 'repos') {
          corps = `<h1 class="lecteur-titre">Repos</h1><p class="sous-titre">Prochaine série : ${etat.serie} sur ${series()} · ${esc(e.nom)}</p>
            <div class="minuteur" role="timer" aria-live="off"><span data-temps>${format(Math.ceil((etat.minuteur || {}).reste || 0))}</span></div>
            <div class="minuteur-barre"><i></i></div>
            <button type="button" class="btn btn-large btn-secondaire" id="passerRepos">${A.icone('passer')}Passer le repos</button>`;
        } else {
          const d = duree(), parSerie = b.section === 'principal';
          corps = `<div class="lecteur-titre-ligne">${ui.picto(e.categorie, true)}<div><h1 class="lecteur-titre">${esc(e.nom)}</h1>${ui.pour(b.pourNoms)}</div></div>
            ${b.consigneCote ? `<p class="consigne-cote">${esc(b.consigneCote)}${b.cotes === 'deux' ? ' : chaque série d’un côté puis de l’autre' : ''}</p>` : ''}
            ${b.consigneKine ? `<p class="carte carte-teinte"><b>Consigne de votre kiné :</b> ${esc(b.consigneKine)}</p>` : ''}
            <div class="carte lecteur-action">
              ${parSerie && series() > 1 ? `<p class="serie-compteur">Série <b>${etat.serie}</b> sur ${series()}</p>` : ''}
              ${d ? `<div class="minuteur" role="timer"><span data-temps>${format(Math.ceil(etat.minuteur ? etat.minuteur.reste : d))}</span></div><div class="minuteur-barre"><i></i></div>
                <button type="button" class="btn btn-large" id="chrono">${A.icone(etat.minuteur && etat.minuteur.marche ? 'pause' : 'lecture')}${etat.minuteur ? (etat.minuteur.marche ? 'Pause' : 'Reprendre') : 'Démarrer le minuteur'}</button>
                <button type="button" class="btn btn-discret" id="fait">${A.icone('coche')}C’est fait</button>`
              : `<p class="repetitions">${esc(b.dosage.repetitions || '')}${/\d$/.test(String(b.dosage.repetitions)) ? ' répétitions' : ''}</p>
                <button type="button" class="btn btn-large" id="fait">${A.icone('coche')}${parSerie && series() > 1 ? 'Série faite' : 'C’est fait'}</button>`}
            </div>
            ${b.entretien ? `<p class="doux">${esc(b.entretien)}</p>` : ''}
            ${b.raccourci ? `<p class="doux">${esc(b.raccourci)}</p>` : ''}
            <section class="carte"><h2>Comment faire</h2>${e.position_depart ? `<p><b>Position :</b> ${esc(e.position_depart)}</p>` : ''}
              <ol class="etapes">${e.etapes.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
              ${e.erreurs_frequentes.length ? `<p class="doux"><b>À éviter :</b> ${esc(e.erreurs_frequentes.join(' ; '))}</p>` : ''}
              ${e.precautions.length ? `<p class="doux"><b>Précautions :</b> ${esc(e.precautions.join(' ; '))}</p>` : ''}
              <p class="doux">Douleur tolérée pendant l’exercice : ${e.douleur_max_toleree} sur 10 au plus.</p></section>
            <button type="button" class="btn btn-discret" id="passer">${A.icone('passer')}Passer cet exercice</button>`;
        }
        racine.innerHTML = `<div class="lecteur">${haut}${corps}${ui.rappel()}</div>
          <div class="bouton-mal"><button type="button" class="btn btn-large btn-mal" id="mal">${A.icone('alerte')}J’ai mal / je ne me sens pas bien</button></div>`;
        const lg = racine.querySelector('.progres i'); if (lg) lg.style.width = lg.dataset.largeur + '%';
        brancher();
      }
      function brancher() {
        const q = s => racine.querySelector(s);
        q('#quitter').onclick = async () => {
          if (!await A.confirmer('Quitter la séance', 'Les exercices déjà faits et vos douleurs seront enregistrés.', 'Quitter')) return;
          await terminer('quittée');
        };
        q('#mal').onclick = jaiMal;
        if (q('#fait')) q('#fait').onclick = () => { arreterMinuteur(); etat.minuteur = null; suivantSerie(); };
        if (q('#passer')) q('#passer').onclick = () => { etat.passes.push(etat.i); suivantBloc(); };
        if (q('#passerRepos')) q('#passerRepos').onclick = () => { arreterMinuteur(); etat.minuteur = null; etat.mode = 'exo'; dessiner(); };
        if (q('#chrono')) q('#chrono').onclick = () => {
          const m = etat.minuteur;
          if (!m) minuteur(duree(), () => suivantSerie());
          else { m.marche = !m.marche; m.dernier = Date.now(); }
          dessiner();
        };
        if (q('#fd')) {
          ui.brancherCurseurs(racine);
          q('#fd').onsubmit = e => {
            e.preventDefault();
            bloc().pour.forEach(id => etat.mesures.push({ blessure: id, exo: bloc().id, douleur: Number(e.target['d-' + id].value) }));
            const rouge = bloc().pour.some(id => ui.feu(Number(e.target['d-' + id].value)) === 'rouge');
            if (rouge) A.toast('Douleur au-delà de 5 : la prochaine séance sera allégée pour cet exercice. Si la douleur est vive, utilisez « J’ai mal ».');
            suivantBloc();
          };
        }
      }
      /** Règles d'arrêt (01-securite.md § 2). */
      function jaiMal() {
        const enPause = etat.minuteur; if (enPause) enPause.marche = false;
        A.feuille('Qu’est-ce qui se passe ?', `<p>Arrêtez l’effort. Choisissez ce qui vous ressemble :</p>
          <div class="choix-arret">${ui.ARRET.map(a => `<button type="button" class="btn btn-secondaire btn-large" data-arret="${a.id}">${esc(a.texte)}</button>`).join('')}</div>`, f => {
          f.querySelectorAll('[data-arret]').forEach(btn => {
            btn.onclick = () => {
              const a = ui.ARRET.find(x => x.id === btn.dataset.arret);
              const urg = a.niveau === 'urgence-15';
              A.feuille(urg ? 'Arrêtez et appelez' : 'Arrêtez l’exercice', `<div class="carte carte-alerte" role="alert"><p class="alerte-titre">${A.icone('alerte')} ${esc(a.texte)}</p><p>${esc(a.conseil)}</p>
                ${urg ? ui.appels('urgence-15') : ''}</div>
                <div class="actions"><button type="button" class="btn btn-large" data-stop>Arrêter la séance</button>
                ${urg ? '' : '<button type="button" class="btn btn-secondaire" data-saute>Passer cet exercice et continuer doucement</button>'}</div>`, g => {
                const noter = () => { if (!urg && bloc().section === 'principal') bloc().pour.forEach(id => etat.mesures.push({ blessure: id, exo: bloc().id, douleur: a.id === 'vive' || a.id === 'articulation' ? 8 : 6 })); };
                g.querySelector('[data-stop]').onclick = async () => { noter(); A.fermerFeuille(); await terminer(a.texte); };
                const s = g.querySelector('[data-saute]');
                if (s) s.onclick = () => { noter(); A.fermerFeuille(); etat.passes.push(etat.i); suivantBloc(); };
              }, { alerte: true });
            };
          });
        }, { alerte: true, apres: () => { if (enPause && etat.minuteur === enPause && etat.mode !== 'fin') { /* reste en pause : l'utilisateur reprend */ dessiner(); } } });
      }
      function dessinerFin(messages) {
        const parB = seance.blessures.map(b => {
          const m = etat.mesures.filter(x => x.blessure === b.id).map(x => x.douleur);
          return { b, max: m.length ? Math.max(...m) : null };
        });
        racine.innerHTML = `<div class="lecteur">
          <h1>${etat.arret && etat.arret !== 'quittée' ? 'Séance arrêtée' : etat.faits.length ? 'Séance terminée !' : 'Séance interrompue'}</h1>
          ${etat.arret && etat.arret !== 'quittée' ? `<div class="carte carte-alerte" role="alert"><p>Vous avez arrêté pour : ${esc(etat.arret)}. Reposez-vous. Si cela ne passe pas, ou au moindre doute, consultez ; en cas de douleur de poitrine ou de malaise, appelez le 15.</p>${ui.ARRET.some(x => x.texte === etat.arret && x.niveau === 'urgence-15') ? ui.appels('urgence-15') : ''}</div>` : ''}
          <p class="sous-titre">${etat.faits.length} exercice${etat.faits.length > 1 ? 's' : ''} fait${etat.faits.length > 1 ? 's' : ''} sur ${seance.blocs.length} · ${Math.max(1, Math.round((Date.now() - etat.debut) / 60000))} min</p>
          ${parB.map(({ b, max }) => `<div class="carte"><b>Votre ${esc(b.nom)}</b> · ${esc(b.phase)}<br>${max == null ? '<span class="doux">Pas de mesure de douleur.</span>' : ui.pastilleFeu(max)}</div>`).join('')}
          ${messages.map(m => `<p class="carte carte-teinte">${esc(m.texte)}${m.annuler ? ` <button type="button" class="btn btn-discret" data-annuler='${esc(JSON.stringify(m.annuler))}'>Annuler ce changement</button>` : ''}</p>`).join('')}
          ${etat.mesures.length ? `<p>Demain matin, PasAPas vous demandera comment vont ${seance.blessures.length > 1 ? 'vos blessures' : 'votre ' + esc(seance.blessures[0] ? seance.blessures[0].nom : 'blessure')} : c’est ce qui décide de la suite.</p>` : ''}
          <a class="btn btn-large" href="#/accueil">Retour à Aujourd’hui</a>${ui.rappel()}</div>`;
        racine.querySelectorAll('[data-annuler]').forEach(b => { b.onclick = async () => { const x = JSON.parse(b.dataset.annuler); await pap.annulerSubstitution(x.blessure, x.de, x.par); b.replaceWith(document.createTextNode(' Annulé.')); }; });
        if (verrou) { verrou.release().catch(() => {}); verrou = null; }
      }
      dessiner();
      return () => { arreterMinuteur(); if (verrou) verrou.release().catch(() => {}); };
    }
  };
})();
