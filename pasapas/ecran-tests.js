/* ecran-tests.js — PasAPas : tests de retour au sport guidés (base tests-evaluation.json) et indice de symétrie.
   #/tests : la liste ; #/tests/<id> : protocole, saisie gauche / droite (ou valeur unique), résultats précédents. */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;
  // Saisie de chaque test : des deux côtés (indice de symétrie) ou une valeur ; unité affichée
  const SAISIE = {
    'test-hop-unipodal': { cotes: true, unite: 'cm' }, 'test-triple-hop': { cotes: true, unite: 'cm' }, 'test-crossover-hop': { cotes: true, unite: 'cm' },
    'test-6m-hop': { cotes: true, unite: 's', moinsMieux: true }, 'test-y-balance': { cotes: true, unite: 'cm (vers l’avant)', ecart: 4 },
    'test-calf-raise': { cotes: true, unite: 'montées' }, 'test-squat-unipodal': { cotes: true, unite: 'squats bien contrôlés sur 5' },
    'test-knee-to-wall': { cotes: true, unite: 'cm', ecart: 2 }, 'test-force-symetrie': { cotes: true, unite: 'kg ou N' },
    'test-assis-debout-30s': { unite: 'levers en 30 s' }, 'test-tug': { unite: 's' }, 'test-acl-rsi': { unite: 'score sur 100' }
  };
  const indice = (g, d) => Math.round(Math.min(g, d) / Math.max(g, d) * 100);

  window.ECRANS_APP.tests = {
    titre: 'Tests de retour au sport', parent: 'suivi',
    rendre(racine, [id]) {
      const pap = window.pap;
      if (!id || !pap.TE[id] || !SAISIE[id]) {
        racine.innerHTML = `${ui.retour('#/suivi', 'Suivi')}<h1>Tests de retour au sport</h1>
          <p class="sous-titre">À faire quand votre blessure le permet, idéalement avec votre kiné. Arrêtez si la douleur dépasse 3 sur 10.</p>
          <ul class="liste carte">${pap.B.tests.filter(t => SAISIE[t.id]).map(t => `<li><a class="ligne-exo" href="#/tests/${esc(t.id)}">${ui.picto(SAISIE[t.id].cotes ? 'proprioception' : 'controle-moteur')}
            <span class="pousse"><b>${esc(t.nom)}</b><br><span class="doux">${esc(t.but)}</span></span>${A.icone('droite')}</a></li>`).join('')}</ul>${ui.rappel()}`;
        return;
      }
      const t = pap.TE[id], s = SAISIE[id], anciens = pap.tests().filter(x => x.test === id).reverse();
      racine.innerHTML = `${ui.retour('#/tests', 'Tous les tests')}<h1>${esc(t.nom)}</h1><p class="sous-titre">${esc(t.but)}</p>
        <section class="carte"><h2>Comment faire</h2><p>${esc(t.protocole)}</p><p class="doux">Matériel : ${esc(t.materiel.join(', ') || 'aucun')}</p>
          <p><b>Repère :</b> ${esc(t.interpretation)}</p>${s.cotes ? '<p class="doux">Indice de symétrie = côté le plus faible ÷ côté le plus fort × 100. Un repère souvent utilisé pour reprendre le sport : 90 % ou plus, à confirmer avec votre kiné.</p>' : ''}</section>
        <form class="carte" id="ft" novalidate><h2>Mon résultat</h2>
          ${s.cotes ? `<div class="deux"><label class="champ"><span>Gauche (${esc(s.unite)})</span><input name="g" inputmode="decimal" required></label>
            <label class="champ"><span>Droite (${esc(s.unite)})</span><input name="d" inputmode="decimal" required></label></div>`
          : `<label class="champ"><span>Résultat (${esc(s.unite)})</span><input name="v" inputmode="decimal" required></label>`}
          <p class="erreur" id="err" role="alert"></p><p id="res" aria-live="polite"></p>
          <button class="btn btn-large">Enregistrer</button></form>
        ${anciens.length ? `<section class="carte"><h2>Résultats précédents</h2><ul class="liste">${anciens.map(x => `<li class="entete-liste"><span>${esc(pap.dateCourte(x.date))} · ${esc(x.resume)}</span><button type="button" class="btn-rond" data-suppr="${esc(x.id)}" aria-label="Supprimer ce résultat">${A.icone('corbeille')}</button></li>`).join('')}</ul></section>` : ''}
        ${ui.sources([t.source])}${ui.rappel()}`;
      const f = racine.querySelector('#ft');
      const nb = v => Number(String(v).replace(',', '.'));
      f.onsubmit = async e => {
        e.preventDefault();
        const err = racine.querySelector('#err');
        let r;
        if (s.cotes) {
          const g = nb(f.g.value), d = nb(f.d.value);
          if (!(g > 0) || !(d > 0)) { err.textContent = 'Indiquez un nombre positif pour chaque côté.'; return; }
          const ind = indice(g, d);
          r = { test: id, gauche: g, droite: d, indice: ind, resume: `gauche ${g}, droite ${d} ${s.unite.split(' ')[0]} · symétrie ${ind} %${s.ecart && Math.abs(g - d) > s.ecart ? ` · écart ${Math.abs(g - d)} (au-delà de ${s.ecart})` : ''}` };
        } else {
          const v = nb(f.v.value);
          if (!(v >= 0) || f.v.value === '') { err.textContent = 'Indiquez votre résultat.'; return; }
          r = { test: id, valeur: v, resume: `${v} ${s.unite}` };
        }
        err.textContent = '';
        await pap.ajouterTest(r);
        A.toast('Résultat enregistré.');
        A.rafraichir();
      };
      racine.querySelectorAll('[data-suppr]').forEach(b => { b.onclick = async () => { if (await A.confirmer('Supprimer ce résultat', 'Ce résultat sera effacé.', 'Supprimer', true)) { await pap.supprimerTest(b.dataset.suppr); A.rafraichir(); } }; });
    }
  };
})();
