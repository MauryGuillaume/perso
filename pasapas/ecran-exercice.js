/* ecran-exercice.js — PasAPas : fiche d'un exercice. Étapes, dosage, matériel, précautions, erreurs fréquentes, progression / régression, sources. */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;
  window.ECRANS_APP.exercice = {
    titre: 'Exercice', parent: 'exercices',
    rendre(racine, [id]) {
      const pap = window.pap, e = pap.EX[id];
      if (!e) { racine.innerHTML = `<h1>Exercice introuvable</h1><p><a href="#/exercices">Tous les exercices</a></p>`; return; }
      const c = pap.B.combinaison.exercices[id], ad = pap.adaptations();
      const lien = x => x && pap.EX[x] ? `<a href="#/exercice/${esc(x)}">${esc(pap.EX[x].nom)}</a>` : '—';
      const pour = pap.actives().filter(b => pap.PA[b.pathologie].phases[b.phase].exercices.some(o => ((b.substitutions || {})[o] || o) === id));
      racine.innerHTML = `<button type="button" class="lien-retour btn-discret" id="retour">${A.icone('gauche')}Retour</button>
        <div class="lecteur-titre-ligne">${ui.picto(e.categorie, true)}<div><h1>${esc(e.nom)}</h1><p class="sous-titre">${esc(ui.CATEGORIES[e.categorie])} · ${esc(ui.NIVEAUX[e.niveau])} · ${esc(e.zones.filter(z => z !== 'general').map(z => ui.ZONES[z]).join(', ') || 'corps entier')}</p></div></div>
        ${pour.length ? `<p class="carte carte-teinte">Dans votre programme pour : <b>${esc(pour.map(b => pap.nomZone(b)).join(', '))}</b></p>` : ''}
        ${ad.masques.includes(id) ? '<p class="carte carte-alerte">Masqué par votre kiné : cet exercice n’apparaît plus dans vos séances.</p>' : ''}
        ${ad.consignes[id] ? `<p class="carte carte-teinte"><b>Consigne de votre kiné :</b> ${esc(ad.consignes[id])}</p>` : ''}
        <section class="carte"><p><b>Objectif :</b> ${esc(e.objectif)}</p>
          <div class="chiffres chiffres-3"><div class="carte"><span class="doux">Dosage</span><b>${esc(ui.dosage(Object.assign({}, e.dosage, ad.dosages[id] || {}, { frequence: '' })))}</b></div>
          <div class="carte"><span class="doux">Fréquence</span><b>${esc(e.dosage.frequence || '—')}</b></div>
          <div class="carte"><span class="doux">Durée</span><b>${c.duree_min} min${c.cote === 'unilateral' ? ' par côté' : ''}</b></div></div>
          <p class="doux">Matériel : ${esc(e.materiel.join(', ') || 'aucun')}${c.cote === 'unilateral' ? ' · un côté à la fois' : ''}</p></section>
        <section class="carte"><h2>Comment faire</h2>${e.position_depart ? `<p><b>Position de départ :</b> ${esc(e.position_depart)}</p>` : ''}
          <ol class="etapes">${e.etapes.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
          <p class="doux">Douleur tolérée pendant l’exercice : ${e.douleur_max_toleree} sur 10 au plus. Au-delà, arrêtez et passez à la version plus simple.</p></section>
        ${ui.liste('Erreurs fréquentes', e.erreurs_frequentes)}
        ${ui.liste('Précautions', e.precautions)}
        ${ui.liste('Contre-indications', e.contre_indications, 'carte-eviter')}
        <section class="carte"><h2>Adapter la difficulté</h2><p>Plus simple : ${lien(e.regression)}</p><p>Plus difficile : ${lien(e.progression)}</p></section>
        ${ui.sources(e.sources)}
        ${ui.rappel()}`;
      racine.querySelector('#retour').onclick = () => { if (history.length > 1) history.back(); else location.hash = '#/exercices'; };
    }
  };
})();
