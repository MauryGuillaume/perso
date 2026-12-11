/* ecran-blessure.js — PasAPas : fiche d'une blessure. Phase et objectifs, critères de passage, conseils, à éviter, quand consulter,
   sources, courbe de douleur. #/blessure/<id>/phase : passage de phase avec les critères en questions oui/non (jamais automatique). */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;

  function passage(racine, b) {
    const pap = window.pap, p = pap.PA[b.pathologie], ph = p.phases[b.phase], suiv = p.phases[b.phase + 1];
    const non = p.auto_gestion_possible === 'non';
    const qs = non ? ['Votre chirurgien ou votre kiné vous a-t-il autorisé la phase suivante ?'] : pap.P.questionsPassage(ph.criteres_passage);
    racine.innerHTML = `${ui.retour('#/blessure/' + b.id, 'Fiche de la blessure')}<h1>Passer à la phase suivante ?</h1>
      <p class="sous-titre">${esc(pap.nomZone(b))} · ${esc(ph.nom)} → ${esc(suiv.nom)}</p>
      ${ph.criteres_passage ? `<p class="carte carte-teinte"><b>Critères de la base :</b> ${esc(ph.criteres_passage)}</p>` : ''}
      <form id="fp" novalidate>${qs.map((q, i) => `<fieldset class="carte question"><legend>${esc(q)}</legend><div class="segments">
        <label class="segment"><input type="radio" name="q${i}" value="oui"><span>Oui</span></label><label class="segment"><input type="radio" name="q${i}" value="non"><span>Non</span></label></div></fieldset>`).join('')}
        <p class="erreur" id="err" role="alert"></p><button class="btn btn-large">Valider</button></form>`;
    racine.querySelector('#fp').onsubmit = async e => {
      e.preventDefault();
      const rep = qs.map((q, i) => (e.target.querySelector(`[name=q${i}]:checked`) || {}).value);
      if (rep.includes(undefined)) { racine.querySelector('#err').textContent = 'Répondez à chaque question.'; return; }
      if (rep.every(r => r === 'oui')) {
        const ok = await A.confirmer('Passer à la phase suivante', `Votre ${pap.nomZone(b)} passe à la phase « ${suiv.nom} ». Les exercices changent dès la prochaine séance.`, 'Passer à la suite');
        if (!ok) return;
        await pap.changerPhase(b, b.phase + 1);
        A.toast(`Nouvelle phase : ${suiv.nom}. Bravo !`);
        location.hash = '#/blessure/' + b.id;
      } else {
        b.phaseReporteeLe = pap.jour(); await pap.enregistrerBlessure(b);
        racine.innerHTML = `<h1>On continue la phase actuelle</h1><section class="carte"><p>Tous les critères ne sont pas encore remplis : c’est normal, chaque corps a son rythme. Continuez « ${esc(ph.nom)} » ; la question reviendra dans une semaine.</p>
          <p class="doux">Si rien ne bouge depuis plusieurs semaines, demandez l’avis de votre médecin ou de votre kiné.</p>
          <div class="actions"><a class="btn" href="#/accueil">Aujourd’hui</a><a class="btn btn-discret" href="#/blessure/${esc(b.id)}">Fiche</a></div></section>`;
      }
    };
  }

  window.ECRANS_APP.blessure = {
    titre: 'Ma blessure', parent: 'blessures',
    rendre(racine, [id, sous]) {
      const pap = window.pap, b = pap.blessure(id);
      if (!b) { racine.innerHTML = `<h1>Blessure introuvable</h1><p><a href="#/blessures">Mes blessures</a></p>`; return; }
      const p = pap.PA[b.pathologie];
      if (sous === 'phase' && b.statut === 'active' && p.phases[b.phase + 1]) return passage(racine, b);
      const ph = p.phases[b.phase], non = p.auto_gestion_possible === 'non';
      const dr = pap.drapeauxPour(b.pathologie);
      const exos = ph.exercices.map(o => (b.substitutions || {})[o] || o).map(x => pap.EX[x]).filter(Boolean);
      racine.innerHTML = `${ui.retour('#/blessures', 'Mes blessures')}
        <h1>${esc(pap.nomZone(b).replace(/^./, c => c.toUpperCase()))}</h1>
        <p class="sous-titre">${esc(p.nom)} · depuis le ${esc(pap.dateCourte(b.debut))} <span class="pastille ${ui.STATUTS[b.statut].classe}">${esc(ui.STATUTS[b.statut].texte)}</span></p>
        ${b.statut === 'bloquee' && b.blocage ? ui.conduite(b.blocage.niveau, b.blocage.drapeaux.map(x => pap.DR[x]).filter(Boolean)) + `<a class="btn btn-secondaire btn-large" href="#/securite/${esc(b.id)}">Un médecin m’a examiné : refaire le questionnaire</a>` : ''}
        ${b.statut === 'attente-avis' ? `<section class="carte carte-teinte"><h2>En attente d’un avis</h2>
          <p>${non ? 'Le programme suit le protocole de votre chirurgien ou de votre kiné.' : 'Un médecin ou un kiné doit d’abord confirmer cette blessure.'}</p>
          ${non ? `<label class="case"><input type="checkbox" id="autorise"> <span>Mon chirurgien ou mon kiné m’a autorisé cette phase</span></label>` : ''}
          <label class="champ"><span>Phase ${non ? 'autorisée par votre équipe' : 'conseillée'}</span><select id="ph">${p.phases.map((x, i) => `<option value="${i}" ${i === (non ? 0 : pap.phaseProposee(b.pathologie, b.debut)) ? 'selected' : ''}>Phase ${i + 1} : ${esc(x.nom)}</option>`).join('')}</select></label>
          <p class="erreur" id="erra" role="alert"></p>
          <button type="button" class="btn" id="debloquer">${non ? 'J’ai l’accord : commencer' : 'J’ai mon diagnostic : commencer'}</button></section>` : ''}
        ${b.statut === 'active' ? `<section class="carte carte-relief">
          <div class="entete-liste"><h2>Phase ${b.phase + 1} sur ${p.phases.length} : ${esc(ph.nom)}</h2></div>
          <p class="doux">Durée habituelle : ${esc(ph.duree_indicative)} · ${non ? 'phase choisie selon votre protocole' : 'depuis le ' + esc(pap.dateCourte(b.debutPhase || b.debut))}</p>
          <div class="progres" aria-hidden="true"><i style-largeur="${Math.round((b.phase + 1) / p.phases.length * 100)}"></i></div>
          <p><b>Objectifs :</b> ${esc(ph.objectifs.join(' · '))}</p>
          ${ph.criteres_passage ? `<p><b>Pour passer à la suite :</b> ${esc(ph.criteres_passage)}</p>` : ''}
          <h3>Exercices de cette phase</h3><ul class="liste">${exos.map(e => `<li><a class="ligne-exo" href="#/exercice/${esc(e.id)}">${ui.picto(e.categorie)}<span class="pousse">${esc(e.nom)}<br><span class="doux">${esc(ui.dosage(e.dosage))}</span></span></a></li>`).join('')}</ul>
          <div class="actions">${p.phases[b.phase + 1] ? `<a class="btn btn-secondaire" href="#/blessure/${esc(b.id)}/phase">Passer à la phase suivante</a>` : ''}
            ${b.phase > 0 ? `<button type="button" class="btn btn-discret" id="phaseAvant">Revenir à la phase précédente</button>` : ''}</div></section>
          <section class="carte"><h2>Votre douleur</h2>${ui.courbe(pap.courbe(b.id, 28), 28)}</section>` : ''}
        <section class="carte"><h2>Ce que c’est</h2><p>${esc(p.description)}</p><p class="doux"><b>Évolution habituelle :</b> ${esc(p.evolution_habituelle)}</p>
          <p class="doux">Signes typiques : ${esc(p.signes_typiques.join(' ; '))}</p></section>
        ${ui.liste('Conseils', p.conseils)}
        ${ui.liste('À éviter', p.a_eviter, 'carte-eviter')}
        <section class="carte"><h2>Quand consulter</h2>
          ${p.orientation_professionnel ? `<p><b>${esc(p.orientation_professionnel)}</b></p>` : ''}
          <p class="doux">Consultez si l’un de ces signes apparaît :</p>
          <ul class="puces">${dr.map(d => `<li><b>${esc(d.nom)}</b> : ${esc(d.signes.join(', '))}. <span class="doux">${esc(ui.NIVEAUX_URGENCE[d.niveau_urgence].titre)}.</span></li>`).join('')}</ul></section>
        ${ui.sources(p.sources)}
        <section class="carte"><h2>Gérer</h2><div class="actions">
          <a class="btn btn-secondaire" href="#/securite/${esc(b.id)}">Refaire le questionnaire de sécurité</a>
          ${b.statut === 'active' ? `<button type="button" class="btn btn-secondaire" id="terminer">${A.icone('coche')}Blessure guérie : terminer</button>` : ''}
          ${b.statut === 'terminee' ? `<button type="button" class="btn btn-secondaire" id="reprendre">Reprendre le suivi</button>` : ''}
          <button type="button" class="btn btn-discret btn-alerte" id="suppr">${A.icone('corbeille')}Supprimer</button></div></section>
        ${ui.rappel()}`;
      const pr = racine.querySelector('.progres i'); if (pr) pr.style.width = pr.getAttribute('style-largeur') + '%';
      const q = s => racine.querySelector(s);
      if (q('#debloquer')) q('#debloquer').onclick = async () => {
        if (non && !q('#autorise').checked) { q('#erra').textContent = 'Cochez la case si votre chirurgien ou votre kiné vous a autorisé cette phase.'; return; }
        b.statut = 'active'; b.diagnostic = true; b.autorisation = non; b.phase = Number(q('#ph').value); b.debutPhase = pap.jour();
        await pap.enregistrerBlessure(b); A.toast('Programme débloqué : votre séance du jour est prête.'); A.rafraichir();
      };
      if (q('#phaseAvant')) q('#phaseAvant').onclick = async () => {
        if (!await A.confirmer('Revenir en arrière', `Revenir à la phase « ${p.phases[b.phase - 1].nom} » ? C’est parfois utile après une rechute.`, 'Revenir')) return;
        await pap.changerPhase(b, b.phase - 1); A.rafraichir();
      };
      if (q('#terminer')) q('#terminer').onclick = async () => {
        if (!await A.confirmer('Terminer le suivi', 'Votre blessure ne fera plus partie de la séance du jour. Pensez aux routines de prévention pour éviter une récidive.', 'Terminer')) return;
        b.statut = 'terminee'; b.termineeLe = pap.jour(); await pap.enregistrerBlessure(b); A.toast('Bravo pour ce retour !'); A.rafraichir();
      };
      if (q('#reprendre')) q('#reprendre').onclick = () => { b.statut = 'bloquee'; b.blocage = null; location.hash = '#/securite/' + b.id; };
      q('#suppr').onclick = async () => {
        if (!await A.confirmer('Supprimer cette blessure', 'La blessure et ses mesures de douleur seront effacées de ce téléphone.', 'Supprimer', true)) return;
        await pap.supprimerBlessure(b.id); A.toast('Blessure supprimée.'); location.hash = '#/blessures';
      };
    }
  };
})();
