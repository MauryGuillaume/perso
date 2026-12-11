/* ecran-historique.js — Scoreo : historique des parties (filtre par jeu) et quelques chiffres. */
(function () {
  'use strict';
  const S = window.scoreo, A = window.appli, ui = S.ui;

  window.ECRANS_APP.historique = {
    titre: 'Historique', onglet: 'Historique', icone: 'agenda',
    async rendre(racine, params, actif) {
      let filtre = params[0] || '';
      const dessiner = async () => {
        const parties = await S.parties();
        if (!actif()) return;
        if (!parties.length) {
          racine.innerHTML = `<h1>Historique</h1>${ui.vide('Tes parties apparaîtront ici, avec le gagnant et les scores.', '<div class="actions actions-centre"><a class="btn" href="#/accueil">' + A.icone('ajouter') + 'Nouvelle partie</a></div>')}`;
          return;
        }
        const jeux = {};
        parties.forEach(p => { jeux[p.jeu] = jeux[p.jeu] || { nom: p.modele.nom, n: 0 }; jeux[p.jeu].n++; });
        if (filtre && !jeux[filtre]) filtre = '';
        const liste = filtre ? parties.filter(p => p.jeu === filtre) : parties;
        const favori = Object.values(jeux).sort((a, b) => b.n - a.n)[0];
        const manches = parties.reduce((t, p) => t + p.manches.length, 0);

        racine.innerHTML = `<h1>Historique</h1>
          <div class="chiffres">
            <div class="carte"><span class="doux">Parties</span><span class="chiffre">${ui.nombre(parties.length)}</span></div>
            <div class="carte"><span class="doux">Manches comptées</span><span class="chiffre">${ui.nombre(manches)}</span></div>
            <div class="carte"><span class="doux">Jeu préféré</span><span class="chiffre chiffre-texte">${A.esc(favori.nom)}</span></div>
          </div>
          <label class="champ"><span>Jeu</span><select name="filtre">
            <option value="">Tous les jeux (${parties.length})</option>
            ${Object.entries(jeux).sort((a, b) => a[1].nom.localeCompare(b[1].nom, 'fr')).map(([id, j]) => `<option value="${A.esc(id)}" ${id === filtre ? 'selected' : ''}>${A.esc(j.nom)} (${j.n})</option>`).join('')}
          </select></label>
          <ul class="liste-parties">${liste.map(cartePartie).join('')}</ul>`;
        racine.querySelector('[name="filtre"]').onchange = e => { filtre = e.target.value; history.replaceState(null, '', '#/historique' + (filtre ? '/' + encodeURIComponent(filtre) : '')); dessiner(); };
      };
      await dessiner();
      return S.ecouter('parties', dessiner);
    }
  };

  function cartePartie(p) {
    const calc = S.calculer(p);
    const parts = calc.participants;
    const gagnants = (p.gagnant || []).map(id => parts.find(x => x.id === id)).filter(Boolean);
    return `<li><a class="carte carte-cliquable carte-partie" href="#/partie/${A.esc(p.id)}">
      <span class="carte-partie-tete"><span class="carte-jeu-icone">${A.icone(p.modele.icone || 'crayon')}</span>
        <span class="pousse"><b>${A.esc(p.modele.nom)}</b><span class="doux">${A.esc(ui.date(p.date))} · ${ui.pluriel(p.manches.length, 'manche')}</span></span>
        ${p.statut === 'en-cours' ? '<span class="pastille">En cours</span>' : gagnants.length ? `<span class="pastille pastille-2">${A.icone('trophee')}${A.esc(gagnants.map(g => g.nom).join(' et '))}</span>` : ''}</span>
      <span class="scores">${calc.classement.map(c => { const x = parts.find(y => y.id === c.id); return `<span class="score">${ui.puce(x.couleur)}${A.esc(x.court)} <b>${ui.nombre(c.total)}</b></span>`; }).join('')}</span>
    </a></li>`;
  }
})();
