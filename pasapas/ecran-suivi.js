/* ecran-suivi.js — PasAPas : Suivi. Douleur par blessure (courbe et feu tricolore), séances faites, derniers tests. */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;
  window.ECRANS_APP.suivi = {
    titre: 'Suivi', onglet: 'Suivi', icone: 'suivi',
    rendre(racine) {
      const pap = window.pap, auj = pap.jour();
      const seances = pap.seances().filter(s => s.terminee);
      const n7 = seances.filter(s => pap.ecart(s.date, auj) < 7).length, n30 = seances.filter(s => pap.ecart(s.date, auj) < 30).length;
      const exos = seances.reduce((t, s) => t + s.blocs.filter(b => b.fait).length, 0);
      const suivies = pap.blessures().filter(b => b.statut !== 'bloquee' || pap.courbe(b.id).length);
      const tests = pap.tests().slice(-5).reverse();
      racine.innerHTML = `<h1>Suivi</h1><p class="sous-titre">Chaque blessure garde sa propre courbe, même avec une séance commune.</p>
        <div class="chiffres chiffres-3">
          <div class="carte"><span class="doux">7 jours</span><span class="chiffre">${n7}</span><span class="doux">séance${n7 > 1 ? 's' : ''}</span></div>
          <div class="carte"><span class="doux">30 jours</span><span class="chiffre">${n30}</span><span class="doux">séance${n30 > 1 ? 's' : ''}</span></div>
          <div class="carte"><span class="doux">En tout</span><span class="chiffre">${exos}</span><span class="doux">exercices</span></div></div>
        ${suivies.length ? suivies.map(b => {
          const c = pap.courbe(b.id, 28), der = c[c.length - 1];
          return `<section class="carte"><div class="entete-liste"><h2>${esc(pap.nomZone(b).replace(/^./, x => x.toUpperCase()))}</h2>${der ? ui.pastilleFeu(der.douleur) : ''}</div>
            <p class="doux">${esc(pap.PA[b.pathologie].nom)}${b.statut === 'active' ? ' · phase ' + (b.phase + 1) + ' : ' + esc(pap.PA[b.pathologie].phases[b.phase].nom) : ' · ' + esc(ui.STATUTS[b.statut].texte)}</p>
            ${ui.courbe(c, 28)}<a href="#/blessure/${esc(b.id)}">Voir la fiche</a></section>`;
        }).join('') : ui.vide('Pas encore de suivi', 'Vos courbes de douleur apparaîtront après vos premières séances.', '<a class="btn" href="#/ajout">Ajouter une blessure</a>')}
        <section class="carte"><div class="entete-liste"><h2>Tests de retour au sport</h2><a href="#/tests">Tous les tests</a></div>
          ${tests.length ? `<ul class="liste">${tests.map(t => `<li><b>${esc(pap.TE[t.test] ? pap.TE[t.test].nom : t.test)}</b><br><span class="doux">${esc(pap.dateCourte(t.date))} · ${esc(t.resume)}</span></li>`).join('')}</ul>`
          : '<p class="doux">Sauts, équilibre, montées sur pointe… pour mesurer la symétrie entre vos deux côtés avant de reprendre le sport.</p>'}
          <a class="btn btn-secondaire" href="#/tests">${A.icone('test')}Faire un test</a></section>
        <section class="carte"><h2>Séances récentes</h2>${seances.length ? `<ul class="liste">${seances.slice(-8).reverse().map(s => `<li>${esc(pap.dateLongue(s.date))}${s.heure ? ' · ' + esc(s.heure) : ''}<br><span class="doux">${s.blocs.filter(b => b.fait).length} exercice(s) sur ${s.blocs.length}${s.arret && s.arret !== 'quittée' ? ' · arrêtée : ' + esc(s.arret) : ''}</span></li>`).join('')}</ul>` : '<p class="doux">Aucune séance pour l’instant.</p>'}</section>
        <a class="btn btn-large btn-secondaire" href="#/kine">${A.icone('kine')}Montrer à mon kiné</a>
        ${ui.rappel()}`;
    }
  };
})();
