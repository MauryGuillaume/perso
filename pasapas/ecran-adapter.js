/* ecran-adapter.js — PasAPas : « Adapter mon programme ». Choix du kiné qui priment sur l'app : masquer un exercice,
   changer un dosage, ajouter une consigne ; plus une note libre. */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;
  window.ECRANS_APP.adapter = {
    titre: 'Adapter mon programme', parent: 'reglages',
    rendre(racine) {
      const pap = window.pap, ad = pap.adaptations();
      // Exercices du programme actuel (toutes blessures), plus ceux déjà adaptés
      const ids = new Set(Object.keys(ad.dosages).concat(Object.keys(ad.consignes), ad.masques));
      pap.actives().forEach(b => pap.PA[b.pathologie].phases[b.phase].exercices.forEach(o => ids.add((b.substitutions || {})[o] || o)));
      pap.routinesDuJour().forEach(r => pap.PR[r].exercices.forEach(id => ids.add(id)));
      const liste = [...ids].map(id => pap.EX[id]).filter(Boolean);
      racine.innerHTML = `${ui.retour('#/reglages', 'Réglages')}<h1>Adapter mon programme</h1>
        <p class="sous-titre">À remplir avec votre kiné : ses choix priment sur les propositions de PasAPas.</p>
        <form id="f">${liste.length ? liste.map(e => {
          const d = ad.dosages[e.id] || {};
          return `<details class="carte adapter" ${ad.masques.includes(e.id) || ad.dosages[e.id] || ad.consignes[e.id] ? 'open' : ''}><summary>${ui.picto(e.categorie)} <b>${esc(e.nom)}</b></summary>
            <p class="doux">Base : ${esc(ui.dosage(e.dosage))}</p>
            <label class="case"><input type="checkbox" name="m-${esc(e.id)}" ${ad.masques.includes(e.id) ? 'checked' : ''}> <span>Masquer cet exercice</span></label>
            <div class="trois"><label class="champ"><span>Séries</span><input name="s-${esc(e.id)}" inputmode="numeric" value="${esc(d.series || '')}" placeholder="${esc(e.dosage.series || '')}"></label>
              <label class="champ"><span>Répétitions</span><input name="r-${esc(e.id)}" value="${esc(d.repetitions || '')}" placeholder="${esc(e.dosage.repetitions || '')}"></label>
              <label class="champ"><span>Durée (s)</span><input name="t-${esc(e.id)}" inputmode="numeric" value="${esc(d.duree_s || '')}" placeholder="${esc(typeof e.dosage.duree_s === 'number' ? e.dosage.duree_s : '')}"></label></div>
            <label class="champ"><span>Consigne de mon kiné</span><input name="c-${esc(e.id)}" maxlength="200" value="${esc(ad.consignes[e.id] || '')}"></label></details>`;
        }).join('') : ui.vide('Aucun exercice', 'Ajoutez une blessure : ses exercices apparaîtront ici.')}
          <label class="champ carte"><span>Note de mon kiné (imprimée sur « Montrer à mon kiné »)</span><textarea name="note" rows="3" maxlength="600">${esc(ad.note || '')}</textarea></label>
          <button class="btn btn-large">Enregistrer</button></form>${ui.rappel()}`;
      racine.querySelector('#f').onsubmit = async e => {
        e.preventDefault();
        const f = e.target, n = { masques: [], dosages: {}, consignes: {}, note: f.note.value.trim() };
        const val = nom => (f.elements[nom] && f.elements[nom].value || '').trim();
        liste.forEach(x => {
          if (f.elements['m-' + x.id].checked) n.masques.push(x.id);
          const d = {};
          if (Number(val('s-' + x.id)) > 0) d.series = Number(val('s-' + x.id));
          if (val('r-' + x.id)) d.repetitions = val('r-' + x.id);
          if (Number(val('t-' + x.id)) > 0) { d.duree_s = Number(val('t-' + x.id)); if (!d.repetitions) d.repetitions = null; }
          if (Object.keys(d).length) n.dosages[x.id] = d;
          if (val('c-' + x.id)) n.consignes[x.id] = val('c-' + x.id);
        });
        await pap.enregistrerAdaptations(n);
        A.toast('Programme adapté : les choix de votre kiné s’appliquent dès la séance du jour.');
        location.hash = '#/reglages';
      };
    }
  };
})();
