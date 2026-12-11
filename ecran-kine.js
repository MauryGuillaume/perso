/* ecran-kine.js — PasAPas : « Montrer à mon kiné ». Page imprimable (et PDF par l'impression du navigateur) :
   blessures, phases, exercices et dosages, adaptations du kiné, courbes de douleur, séances faites. */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;
  window.ECRANS_APP.kine = {
    titre: 'Montrer à mon kiné', parent: 'suivi',
    rendre(racine) {
      const pap = window.pap, ad = pap.adaptations(), p = pap.profil() || {};
      const bl = pap.blessures().filter(b => b.statut !== 'terminee');
      const seances = pap.seances().filter(s => s.terminee && pap.ecart(s.date, pap.jour()) < 42);
      racine.innerHTML = `<div class="ecran-seul">${ui.retour('#/suivi', 'Suivi')}
        <div class="actions"><button type="button" class="btn" id="imprimer">${A.icone('imprimer')}Imprimer ou enregistrer en PDF</button><a class="btn btn-secondaire" href="#/adapter">${A.icone('crayon')}Adapter mon programme</a></div></div>
        <article class="impression">
          <header class="impression-entete"><img src="icone-192.png" alt="" width="48" height="48"><div><h1>Mon suivi PasAPas</h1>
            <p class="doux">Édité le ${esc(pap.dateLongue(pap.jour()))} · carnet d’exercices tenu par le patient, sans valeur de diagnostic</p></div></header>
          ${(p.conditions || []).length ? `<p><b>Profil :</b> ${esc(p.conditions.map(c => ui.PROFIL[c]).join(', '))}</p>` : ''}
          <p><b>Séances faites (6 dernières semaines) :</b> ${seances.length}</p>
          ${bl.map(b => {
            const pa = pap.PA[b.pathologie], ph = pa.phases[b.phase];
            const exos = ph.exercices.map(o => ({ o, id: (b.substitutions || {})[o] || o })).filter(x => pap.EX[x.id]);
            return `<section class="carte impression-bloc"><h2>${esc(pap.nomZone(b).replace(/^./, c => c.toUpperCase()))} : ${esc(pa.nom)}</h2>
              <p>Depuis le ${esc(pap.dateCourte(b.debut))} · ${esc(ui.STATUTS[b.statut].texte)}${b.statut === 'active' ? ` · phase ${b.phase + 1}/${pa.phases.length} « ${esc(ph.nom)} » depuis le ${esc(pap.dateCourte(b.debutPhase || b.debut))}` : ''}
              ${b.diagnostic ? ' · diagnostic déclaré' : ''}${b.autorisation ? ' · accord du chirurgien ou du kiné déclaré' : ''}${typeof b.douleurInitiale === 'number' ? ` · douleur au départ ${b.douleurInitiale}/10` : ''}</p>
              ${b.statut === 'active' ? `<table class="tableau"><thead><tr><th>Exercice</th><th>Dosage</th><th>Note</th></tr></thead><tbody>
                ${exos.map(x => `<tr><td>${esc(pap.EX[x.id].nom)}${x.id !== x.o ? `<br><span class="doux">à la place de ${esc(pap.EX[x.o].nom)}</span>` : ''}</td>
                  <td>${esc(ui.dosage(Object.assign({}, pap.EX[x.id].dosage, ad.dosages[x.id] || {})))}</td>
                  <td>${ad.masques.includes(x.id) ? 'masqué par le kiné' : ''}${ad.consignes[x.id] ? esc(ad.consignes[x.id]) : ''}</td></tr>`).join('')}</tbody></table>` : ''}
              ${ui.courbe(pap.courbe(b.id, 28), 28)}</section>`;
          }).join('') || '<p>Aucune blessure en cours.</p>'}
          ${ad.note ? `<section class="carte"><h2>Note du kiné</h2><p>${esc(ad.note)}</p></section>` : ''}
          <p class="doux">PasAPas est un carnet d’accompagnement et de suivi d’exercices. Les choix du professionnel (Adapter mon programme) priment sur les propositions de l’app. Exercices issus d’une base sourcée (HAS, NICE, JOSPT…), non relue individuellement.</p>
        </article>`;
      racine.querySelector('#imprimer').onclick = () => window.print();
    }
  };
})();
