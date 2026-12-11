/* ecran-ajout.js — PasAPas : ajout d'une blessure. Zone → blessure (« ressemble à… », jamais « vous avez… ») → côté → date
   → questionnaire de sécurité → diagnostic (après avis) ou autorisation du chirurgien / kiné (non) → phase → douleur actuelle. */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;

  window.ECRANS_APP.ajout = {
    titre: 'Ajouter une blessure', parent: 'blessures',
    rendre(racine) {
      const pap = window.pap;
      const e = { etape: 'zone', zone: null, patho: null, cote: null, debut: pap.jour() };
      const zones = ui.ZONES_ORDRE.filter(z => pap.B.pathologies.some(p => p.zone === z));
      const lateral = () => pap.C.LATERALES.has(e.zone);
      const P = () => pap.PA[e.patho];

      function aller(etape) { e.etape = etape; dessiner(); window.scrollTo(0, 0); const h = racine.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
      function entete(titre, retour, n) {
        return `${retour ? `<button type="button" class="lien-retour btn-discret" data-retour="${retour}">${A.icone('gauche')}Retour</button>` : ui.retour('#/blessures', 'Mes blessures')}
          <p class="etape doux">Étape ${n} sur 6</p><h1>${esc(titre)}</h1>`;
      }

      const sansAccent = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      function dessiner() {
        switch (e.etape) {
          case 'zone':
            racine.innerHTML = `${entete('Où avez-vous mal ?', null, 1)}
              <p class="sous-titre">Vous pourrez ajouter d’autres blessures ensuite : la séance du jour les combinera.</p>
              <label class="champ"><span>Rechercher une blessure</span><input type="search" id="rech-patho" placeholder="triceps, entorse, tendinite…" autocomplete="off"></label>
              <div id="res-patho"></div>
              <div class="grille-zones">${zones.map(z => `<button type="button" class="carte carte-cliquable zone" data-zone="${esc(z)}"><b>${esc(ui.ZONES[z].replace(/^./, c => c.toUpperCase()))}</b><span class="doux">${pap.B.pathologies.filter(p => p.zone === z).length} possibilité${pap.B.pathologies.filter(p => p.zone === z).length > 1 ? 's' : ''}</span></button>`).join('')}</div>`;
            racine.querySelectorAll('[data-zone]').forEach(b => { b.onclick = () => { e.zone = b.dataset.zone; aller('patho'); }; });
            // Recherche par nom (ex. « triceps », « élongation ») : nom et autres noms, sans tenir compte des accents
            racine.querySelector('#rech-patho').oninput = ev => {
              const q = sansAccent(ev.target.value.trim());
              const zr = racine.querySelector('#res-patho');
              if (q.length < 2) { zr.innerHTML = ''; return; }
              const l = pap.B.pathologies.filter(p => sansAccent([p.nom].concat(p.alias || []).join(' ')).includes(q)).slice(0, 12);
              zr.innerHTML = l.length ? l.map(p => `<button type="button" class="carte carte-cliquable patho" data-trouve="${esc(p.id)}"><b>${esc(p.nom)}</b><span class="doux">${esc(ui.ZONES[p.zone].replace(/^./, c => c.toUpperCase()))}</span></button>`).join('')
                : '<p class="doux">Aucune blessure trouvée : choisissez la zone ci-dessous.</p>';
              zr.querySelectorAll('[data-trouve]').forEach(b => { b.onclick = () => { e.patho = b.dataset.trouve; e.zone = pap.PA[e.patho].zone; aller(lateral() ? 'cote' : 'date'); }; });
            };
            break;
          case 'patho': {
            const l = pap.B.pathologies.filter(p => p.zone === e.zone);
            racine.innerHTML = `${entete('À quoi cela ressemble-t-il ?', 'zone', 2)}
              <p class="carte carte-teinte">Ce n’est <b>pas un diagnostic</b> : choisissez ce qu’un professionnel vous a dit, ou ce qui ressemble le plus à vos symptômes, puis faites-le confirmer.</p>
              ${l.map(p => `<button type="button" class="carte carte-cliquable patho" data-patho="${esc(p.id)}">
                <b>${esc(p.nom)}</b><span class="doux">${esc(p.description)}</span>
                <span class="ressemble"><b>Ressemble à :</b> ${esc(p.signes_typiques.slice(0, 3).join(' ; '))}</span>
                <span class="pastille ${ui.AUTOGESTION[p.auto_gestion_possible].classe}">${esc(ui.AUTOGESTION[p.auto_gestion_possible].texte)}</span></button>`).join('')}
              <p class="doux">Rien ne correspond ? Demandez l’avis d’un médecin ou d’un kiné : PasAPas ne propose que des blessures connues.</p>`;
            racine.querySelectorAll('[data-patho]').forEach(b => { b.onclick = () => { e.patho = b.dataset.patho; aller(lateral() ? 'cote' : 'date'); }; });
            break;
          }
          case 'cote':
            racine.innerHTML = `${entete('De quel côté ?', 'patho', 3)}<p class="sous-titre">${esc(P().nom)}</p>
              <div class="choix-cote">${[['droit', 'Droit'], ['gauche', 'Gauche'], ['deux', 'Les deux']].map(([v, t]) => `<button type="button" class="btn btn-secondaire btn-large" data-cote="${v}">${t}</button>`).join('')}</div>
              <p class="doux">Les exercices sur un seul bras ou une seule jambe se feront de ce côté.</p>`;
            racine.querySelectorAll('[data-cote]').forEach(b => { b.onclick = () => { e.cote = b.dataset.cote; aller('date'); }; });
            break;
          case 'date':
            racine.innerHTML = `${entete('Depuis quand ?', lateral() ? 'cote' : 'patho', 3)}<p class="sous-titre">${esc(P().nom)}</p>
              <form id="fd" class="carte" novalidate><label class="champ"><span>Date de début de la douleur (ou de l’opération)</span>
                <input type="date" name="debut" value="${esc(e.debut)}" max="${esc(pap.jour())}" required></label>
                <p class="erreur" id="errd" role="alert"></p><button class="btn btn-large">Continuer</button></form>`;
            racine.querySelector('#fd').onsubmit = ev => {
              ev.preventDefault();
              const v = ev.target.debut.value;
              if (!v || v > pap.jour()) { racine.querySelector('#errd').textContent = 'Indiquez une date passée ou aujourd’hui.'; return; }
              e.debut = v; aller('securite');
            };
            break;
          case 'securite':
            racine.innerHTML = `${entete('Questionnaire de sécurité', 'date', 4)}<p class="sous-titre">${esc(P().nom)}</p><div id="q"></div>`;
            ui.questionnaire(racine.querySelector('#q'), e.patho, async r => {
              if (r.oui.length) {
                const b = await pap.enregistrerBlessure(nouvelle({ statut: 'bloquee', blocage: { drapeaux: r.oui.map(d => d.id), niveau: r.niveau, le: pap.jour() } }));
                racine.innerHTML = ui.blocage(b);
                window.scrollTo(0, 0);
                return;
              }
              aller(P().auto_gestion_possible === 'oui' ? 'phase' : 'avis');
            });
            break;
          case 'avis': {
            const non = P().auto_gestion_possible === 'non';
            racine.innerHTML = `${entete(non ? 'Accord de votre équipe soignante' : 'Avez-vous un diagnostic ?', 'securite', 5)}<p class="sous-titre">${esc(P().nom)}</p>
              ${non ? `<section class="carte carte-teinte"><p>Pour cette blessure, le programme suit <b>le protocole de votre chirurgien ou de votre kiné</b>. ${esc(P().orientation_professionnel || '')}</p>
                <p>PasAPas ne choisit pas la phase : c’est vous qui l’indiquez, selon ce que votre équipe vous a autorisé.</p>
                <label class="case"><input type="checkbox" id="autorise"> <span>Mon chirurgien ou mon kiné m’a autorisé cette phase</span></label>
                <p class="erreur" id="erra" role="alert"></p>
                <div class="actions"><button type="button" class="btn btn-large" id="ok">Continuer</button></div>
                <button type="button" class="btn btn-discret" id="pas">Je n’ai pas encore cet accord</button></section>`
              : `<section class="carte carte-teinte"><p>Cette blessure se confond facilement avec d’autres : <b>un médecin ou un kiné doit d’abord la confirmer</b>. ${esc(P().orientation_professionnel || '')}</p>
                <p><b>Avez-vous un diagnostic d’un médecin ou d’un kiné ?</b></p>
                <div class="actions"><button type="button" class="btn" id="ok">Oui, j’ai un diagnostic</button><button type="button" class="btn btn-secondaire" id="pas">Pas encore</button></div></section>`}`;
            racine.querySelector('#ok').onclick = () => {
              if (non && !racine.querySelector('#autorise').checked) { racine.querySelector('#erra').textContent = 'Cochez la case si votre chirurgien ou votre kiné vous a autorisé : sinon, choisissez « Je n’ai pas encore cet accord ».'; return; }
              e.diagnostic = true; e.autorisation = non; aller('phase');
            };
            racine.querySelector('#pas').onclick = async () => {
              const b = await pap.enregistrerBlessure(nouvelle({ statut: 'attente-avis' }));
              racine.innerHTML = `<h1>Blessure enregistrée, en attente</h1><section class="carte carte-teinte">
                <p>Consultez d’abord ${non ? 'votre chirurgien ou votre kiné pour connaître votre protocole' : 'un médecin ou un kiné pour confirmer la blessure'}. Le programme se débloquera depuis la fiche de la blessure.</p>
                <p class="doux">En attendant, restez actif dans la limite de la douleur et évitez ce qui l’aggrave nettement.</p>
                <div class="actions"><a class="btn" href="#/blessure/${esc(b.id)}">Voir la fiche</a><a class="btn btn-discret" href="#/accueil">Aujourd’hui</a></div></section>`;
            };
            break;
          }
          case 'phase': {
            const non = P().auto_gestion_possible === 'non', prop = non ? null : pap.phaseProposee(e.patho, e.debut);
            if (e.phase == null) e.phase = prop == null ? null : prop;
            racine.innerHTML = `${entete('Où en êtes-vous ?', P().auto_gestion_possible === 'oui' ? 'securite' : 'avis', 6)}<p class="sous-titre">${esc(P().nom)}</p>
              <p class="doux">${non ? 'Choisissez la phase que votre chirurgien ou votre kiné vous a autorisée.' : 'Phase proposée d’après la date de début ; changez-la si votre kiné vous a dit autre chose.'}</p>
              <form id="fp" novalidate>${P().phases.map((ph, i) => `<label class="carte carte-cliquable phase-choix"><input type="radio" name="phase" value="${i}" ${e.phase === i ? 'checked' : ''}>
                <span><b>Phase ${i + 1} : ${esc(ph.nom)}</b> <span class="doux">(${esc(ph.duree_indicative)})</span>${i === prop ? ' <span class="pastille">Proposée</span>' : ''}<br><span class="doux">${esc(ph.objectifs.join(' · '))}</span></span></label>`).join('')}
                ${window.ui.curseur('douleur', 'Votre douleur en ce moment, dans les gestes du quotidien', 3)}
                <p class="erreur" id="errp" role="alert"></p>
                <button class="btn btn-large">Enregistrer la blessure</button></form>`;
            ui.brancherCurseurs(racine);
            racine.querySelector('#fp').onsubmit = async ev => {
              ev.preventDefault();
              const c = ev.target.querySelector('[name=phase]:checked');
              if (!c) { racine.querySelector('#errp').textContent = 'Choisissez une phase.'; return; }
              ev.target.querySelector('button.btn').disabled = true;
              const douleur = Number(ev.target.douleur.value);
              const b = await pap.enregistrerBlessure(nouvelle({ statut: 'active', phase: Number(c.value), douleurInitiale: douleur }));
              await pap.ajouterDouleur({ type: 'initiale', blessure: b.id, douleur });
              A.toast('Blessure ajoutée : votre séance du jour est prête.');
              location.hash = '#/accueil';
            };
            break;
          }
        }
        racine.querySelectorAll('[data-retour]').forEach(b => { b.onclick = () => aller(b.dataset.retour); });
      }
      function nouvelle(plus) {
        return Object.assign({ pathologie: e.patho, zone: pap.PA[e.patho].zone, cote: lateral() ? e.cote : null, debut: e.debut, phase: e.phase || 0, debutPhase: pap.jour(),
          diagnostic: !!e.diagnostic, autorisation: !!e.autorisation, questionnaireLe: pap.jour(), substitutions: {}, rouges: 0 }, plus);
      }
      dessiner();
    }
  };
})();
