/* ecran-accueil.js — PasAPas : Aujourd'hui. Question du lendemain, semaine, séance du jour combinée (toutes les blessures),
   ce qui a été adapté et pourquoi, cartes de progression, de passage de phase et de non-amélioration. */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;
  const SECTIONS = { echauffement: 'Échauffement', principal: 'Exercices', calme: 'Retour au calme' };

  function blocHtml(b) {
    const e = window.pap.EX[b.id];
    return `<li class="bloc"><a class="bloc-lien" href="#/exercice/${encodeURIComponent(b.id)}">${ui.picto(e.categorie)}
      <span class="pousse"><b>${esc(e.nom)}</b>${ui.pour(b.pourNoms)}
      <span class="doux">${esc(b.section === 'principal' ? ui.dosage(b.dosage).split(' · ').slice(0, 2).join(' · ') : ui.duree(b.dosage.duree_s || b.duree_min * 60))}${b.consigneCote ? ' · ' + esc(b.consigneCote) : ''}</span>
      ${b.remplace ? `<span class="doux adapte">Remplace ${esc(window.pap.EX[b.remplace.de].nom)} : ${esc(b.remplace.raison)}</span>` : ''}
      ${b.raccourci ? `<span class="doux adapte">${esc(b.raccourci)}</span>` : ''}
      ${b.consigneKine ? `<span class="doux adapte">Consigne de votre kiné : ${esc(b.consigneKine)}</span>` : ''}</span>
      <span class="duree-bloc">${b.duree_min} min</span></a></li>`;
  }

  window.ECRANS_APP.accueil = {
    titre: 'Aujourd’hui', onglet: 'Aujourd’hui', icone: 'accueil',
    rendre(racine) {
      const pap = window.pap, auj = pap.jour(), prefs = pap.prefs();
      const toutes = pap.blessures(), actives = pap.actives();
      const aRefaire = actives.filter(b => b.questionnaireARefaire);
      const seance = pap.seanceDuJour(prefs.duree);
      const faites = pap.seances().filter(s => s.date === auj && s.terminee);
      const sem = actives.length ? pap.semaine(prefs.duree) : [];
      const datesFaites = new Set(pap.seances().filter(s => s.terminee).map(s => s.date));
      const nbSemaine = sem.filter(j => datesFaites.has(j.date)).length;
      const lendemain = pap.questionsLendemain();
      const props = pap.propositions(), phases = pap.phasesAProposer(), nonAm = pap.nonAmeliorees();
      const attente = toutes.filter(b => b.statut === 'attente-avis' || b.statut === 'bloquee');
      const routines = pap.routinesDuJour();
      const parSection = s => seance.blocs.filter(b => b.section === s);
      const adaptations = seance.remplaces.length + seance.retires.length + (seance.fusions || []).length;

      racine.innerHTML = `<h1>Aujourd’hui</h1><p class="sous-titre">${esc(pap.dateLongue(auj))}</p>
        ${aRefaire.map(b => `<a class="carte carte-alerte carte-cliquable" href="#/securite/${esc(b.id)}"><p class="alerte-titre">${A.icone('alerte')} Questionnaire de sécurité à refaire</p>
          <p>Votre ${esc(pap.nomZone(b))} a été douloureux deux fois. Répondez à quelques questions avant la prochaine séance.</p></a>`).join('')}
        ${lendemain.map((q, i) => `<section class="carte carte-teinte lendemain" data-lendemain="${i}"><h2>Comment va votre ${esc(pap.nomZone(q.blessure))} ce matin par rapport à ${q.hier ? 'hier' : 'votre dernière séance'} ?</h2>
          <div class="humeurs"><button type="button" data-rep="mieux">Mieux</button><button type="button" data-rep="pareil">Pareil</button><button type="button" data-rep="pire">Pire</button></div></section>`).join('')}
        ${!toutes.length ? ui.vide('Votre première blessure', 'Déclarez votre blessure (ou plusieurs) : PasAPas prépare une seule séance par jour qui les combine toutes.', `<a class="btn btn-large" href="#/ajout">${A.icone('ajouter')}Ajouter une blessure</a><p><a href="#/routines">Ou faire une routine sans blessure (échauffement, prévention…)</a></p>`) : ''}
        ${sem.length ? `<p class="serie">${A.icone('suivi')} ${nbSemaine} séance${nbSemaine > 1 ? 's' : ''} cette semaine</p>
          <div class="semaine" aria-label="Votre semaine">${sem.map(j => `<span class="${datesFaites.has(j.date) ? 'fait' : ''}${j.date === auj ? ' auj' : ''}${j.renforcement ? ' renfo' : ''}" title="${esc(pap.dateLongue(j.date))} : ${j.blocs} exercice${j.blocs > 1 ? 's' : ''}${j.renforcement ? ', renforcement' : ''}">${j.initiale}<b>${j.numero}</b><i aria-hidden="true"></i></span>`).join('')}</div>
          <p class="doux legende-semaine"><i class="point" aria-hidden="true"></i> jours de renforcement (jamais deux jours de suite pour un tendon) ; les autres jours, mobilité et exercices doux.</p>` : ''}
        ${actives.length || routines.length ? `
          <div class="segments" role="group" aria-label="Durée de la séance">${pap.CONF.DUREES_SEANCE.map(d => `<button type="button" data-duree="${d}" aria-pressed="${d === prefs.duree}">${d} min</button>`).join('')}</div>
          <p class="doux materiel-ligne">Matériel : ${esc(ui.materielTexte())} · <a href="#/profil">modifier</a></p>
          <section class="carte carte-relief seance-jour">
            <div class="entete-liste"><h2>Séance du jour</h2><span class="pastille">${seance.duree_estimee} min</span></div>
            ${faites.length ? `<p class="succes">${A.icone('coche')} Séance faite aujourd’hui. Bravo ! Vous pouvez la refaire si votre kiné le conseille, sinon place à la récupération.</p>` : ''}
            ${seance.blocs.length ? Object.keys(SECTIONS).map(s => parSection(s).length ? `<h3>${SECTIONS[s]}</h3><ul class="blocs">${parSection(s).map(blocHtml).join('')}</ul>` : '').join('') : `<p class="doux">Aucun exercice aujourd’hui${attente.length && !actives.length ? ' : vos blessures attendent un avis' : ''}.</p>`}
            ${seance.repos.map(r => `<p class="doux">${esc(r.texte)}</p>`).join('')}
            ${adaptations || seance.reportes.length ? `<details class="adaptations"><summary>Ce qui a été adapté pour vous (${adaptations + seance.reportes.length})</summary><ul class="puces">
              ${seance.remplaces.map(x => `<li>${esc(x.texte)}</li>`).join('')}${seance.retires.map(x => `<li>${esc(x.texte)}</li>`).join('')}${(seance.fusions || []).map(x => `<li>${esc(x.texte)}</li>`).join('')}
              ${seance.reportes.map(x => `<li>${esc(x.texte)}</li>`).join('')}</ul></details>` : ''}
            ${seance.blocs.length ? `<a class="btn btn-large" href="#/seance">${A.icone('lecture')}${faites.length ? 'Refaire la séance' : 'Démarrer'}</a>` : ''}
            <div class="actions actions-centre"><button type="button" class="btn btn-discret" id="routines">${A.icone('ajouter')}${routines.length ? 'Routines : ' + esc(routines.map(id => pap.PR[id].nom.split(' (')[0]).join(', ')) : 'Ajouter une routine (échauffement, prévention…)'}</button></div>
          </section>` : ''}
        ${props.map((p, i) => `<section class="carte carte-teinte"><h2>${A.icone('suivi')} Prêt pour la suite ?</h2>
          <p>Deux séances en zone verte pour <b>${esc(pap.EX[p.de].nom)}</b> (votre ${esc(pap.nomZone(p.blessure))}). Vous pouvez passer à <b>${esc(pap.EX[p.vers].nom)}</b>.</p>
          <div class="actions"><button type="button" class="btn" data-prog="${i}">Passer à la suite</button><button type="button" class="btn btn-discret" data-refus="${i}">Pas encore</button></div></section>`).join('')}
        ${phases.map(b => `<a class="carte carte-cliquable carte-teinte" href="#/blessure/${esc(b.id)}/phase"><h2>Nouvelle étape pour votre ${esc(pap.nomZone(b))} ?</h2>
          <p>La phase « ${esc(pap.PA[b.pathologie].phases[b.phase].nom)} » arrive à sa durée habituelle. Répondez à quelques questions pour savoir si vous pouvez passer à la suivante.</p></a>`).join('')}
        ${nonAm.map(b => `<section class="carte carte-alerte" role="status"><p class="alerte-titre">${A.icone('alerte')} Votre ${esc(pap.nomZone(b))} ne s’améliore pas comme prévu</p>
          <p>Votre douleur ne baisse pas depuis le début du suivi : un avis médical ou kiné est conseillé. Montrez-lui votre suivi.</p>
          <div class="actions"><a class="btn btn-secondaire" href="#/kine">${A.icone('kine')}Montrer à mon kiné</a><button type="button" class="btn btn-discret" data-vu="${esc(b.id)}">J’ai compris</button></div></section>`).join('')}
        ${attente.length ? `<section class="carte"><h2>En attente</h2><ul class="liste">${attente.map(b => `<li><a href="#/blessure/${esc(b.id)}">${esc(pap.nomZone(b))} · ${esc(ui.nomBlessure(b))}</a> <span class="pastille ${ui.STATUTS[b.statut].classe}">${esc(ui.STATUTS[b.statut].texte)}</span></li>`).join('')}</ul></section>` : ''}
        ${toutes.length ? `<p class="centre"><a class="btn btn-secondaire" href="#/ajout">${A.icone('ajouter')}Ajouter une blessure</a></p>` : ''}
        ${ui.rappel()}`;

      racine.querySelectorAll('[data-duree]').forEach(b => { b.onclick = () => { pap.enregistrerPrefs({ duree: Number(b.dataset.duree) }); A.rafraichir(); }; });
      racine.querySelectorAll('[data-lendemain]').forEach(sec => sec.querySelectorAll('[data-rep]').forEach(btn => {
        btn.onclick = async () => {
          const q = lendemain[Number(sec.dataset.lendemain)];
          sec.querySelectorAll('button').forEach(x => { x.disabled = true; });
          const r = await pap.repondreLendemain(q.blessure, q.seanceDate, btn.dataset.rep);
          if (r) A.toast(r.texte, r.annuler ? { libelle: 'Annuler', faire: async () => { await pap.annulerSubstitution(r.annuler.blessure, r.annuler.de, r.annuler.par); A.rafraichir(); } } : null);
          else A.toast(btn.dataset.rep === 'mieux' ? 'Parfait, on continue.' : 'Noté : on garde le même niveau.');
          A.rafraichir();
        };
      }));
      racine.querySelectorAll('[data-prog]').forEach(b => { b.onclick = async () => { const p = props[Number(b.dataset.prog)]; await pap.accepterProgression(p); A.toast(`${pap.EX[p.vers].nom} remplace ${pap.EX[p.de].nom}.`); A.rafraichir(); }; });
      racine.querySelectorAll('[data-refus]').forEach(b => { b.onclick = async () => { await pap.refuserProgression(props[Number(b.dataset.refus)]); A.rafraichir(); }; });
      racine.querySelectorAll('[data-vu]').forEach(b => { b.onclick = async () => { const bl = pap.blessure(b.dataset.vu); bl.avisConseilleLe = pap.jour(); await pap.enregistrerBlessure(bl); A.rafraichir(); }; });
      const br = racine.querySelector('#routines');
      if (br) br.onclick = () => choisirRoutines();
    }
  };

  /** Feuille de choix des routines du jour (échauffement, prévention…) : elles rejoignent la séance, filtrées par les blessures. */
  function choisirRoutines() {
    const pap = window.pap, choisies = new Set(pap.routinesDuJour());
    A.feuille('Routines du jour', `<p class="doux">Elles s’ajoutent à la séance ; leurs exercices déconseillés pour vos blessures sont retirés ou remplacés.</p>
      <form id="fr">${pap.B.programmes.map(p => `<label class="case"><input type="checkbox" value="${esc(p.id)}" ${choisies.has(p.id) ? 'checked' : ''}> <span><b>${esc(p.nom)}</b><br><span class="doux">${esc(p.public)} · ${esc(p.principe)}</span></span></label>`).join('')}
      <div class="actions"><button class="btn">Valider</button><a class="btn btn-discret" href="#/routines">Voir le détail</a></div></form>`, f => {
      f.querySelector('#fr').onsubmit = e => {
        e.preventDefault();
        pap.choisirRoutines([...f.querySelectorAll('input:checked')].map(i => i.value));
        A.fermerFeuille(); A.rafraichir();
      };
    });
  }
  window.ui.choisirRoutines = choisirRoutines;
})();
