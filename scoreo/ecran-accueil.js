/* ecran-accueil.js — Scoreo : écran « Jouer » (accueil) : joueurs en cercles, parties en cours, jeux et règles perso. */
(function () {
  'use strict';
  const S = window.scoreo, A = window.appli, ui = S.ui;

  window.ECRANS_APP.accueil = {
    titre: 'Jouer', onglet: 'Jouer', icone: 'accueil',
    async rendre(racine, params, actif) {
      const dessiner = async () => {
        const parties = await S.parties();
        if (!actif()) return;
        ui.avertirStockage();
        const enCours = parties.filter(p => p.statut === 'en-cours');
        const joueurs = S.joueurs();
        // Jeux les plus joués (sinon : libre, tarot, belote)
        const compte = {};
        parties.forEach(p => { if (S.modele(p.jeu)) compte[p.jeu] = (compte[p.jeu] || 0) + 1; });
        const favoris = Object.keys(compte).sort((a, b) => compte[b] - compte[a]);
        ['libre', 'tarot', 'belote'].forEach(id => { if (!favoris.includes(id)) favoris.push(id); });
        const top = favoris.slice(0, 3).map(id => S.modele(id)).filter(Boolean);
        const regles = S.regles();

        racine.innerHTML = `<h1>On joue à quoi ?</h1>
          <p class="sous-titre">Comptez chaque manche sans prise de tête</p>
          <nav class="cercles" aria-label="Tes joueurs">
            ${joueurs.map(j => `<a href="#/joueur/${A.esc(j.id)}"><i class="${ui.c(j.couleur)}">${A.esc(ui.initiale(j.nom))}</i>${A.esc(j.nom)}</a>`).join('')}
            <button type="button" class="ajout" data-ajouter-joueur><i>${A.icone('plus')}</i>Ajouter</button>
          </nav>
          ${enCours.length ? `<h2>Parties en cours</h2>${enCours.map(carteEnCours).join('')}` : ''}
          <h2>Les plus joués</h2>
          <div class="photos jeux-favoris">${top.map((m, i) => `<a href="#/nouvelle/${A.esc(m.id)}" class="tuile-jeu tuile-${i + 1}">${A.icone(m.icone || 'crayon')}<b>${A.esc(m.nom)}</b></a>`).join('')}</div>
          <h2>Tous les jeux</h2>
          <div class="grille-jeux">${S.JEUX.map(carteJeu).join('')}</div>
          <h2>Mes règles</h2>
          ${regles.length ? `<div class="grille-jeux">${regles.map(carteJeu).join('')}</div>` : `<p class="doux">Tu joues à ta façon ? Crée ta propre règle : nom, façon de compter, objectif… Elle sera enregistrée ici.</p>`}
          <div class="actions"><a class="btn btn-secondaire" href="#/regle/nouvelle">${A.icone('ajouter')}Créer une règle</a></div>`;
        racine.querySelector('[data-ajouter-joueur]').onclick = () => ui.feuilleJoueur(null);
      };
      await dessiner();
      const stops = [S.ecouter('joueurs', dessiner), S.ecouter('regles', dessiner), S.ecouter('parties', dessiner)];
      return () => stops.forEach(s => s());
    }
  };

  function carteJeu(m) {
    return `<a class="carte carte-jeu" href="#/nouvelle/${A.esc(m.id)}">
      <span class="carte-jeu-icone">${A.icone(m.icone || 'crayon')}</span>
      <span class="pousse"><b>${A.esc(m.nom)}</b><span class="doux">${A.esc(m.court || '')}</span></span></a>`;
  }

  function carteEnCours(p) {
    const calc = S.calculer(p);
    const meneur = calc.classement[0] && calc.participants.find(x => x.id === calc.classement[0].id);
    return `<a class="carte carte-cliquable carte-en-cours" href="#/partie/${A.esc(p.id)}">
      <span class="carte-jeu-icone">${A.icone(p.modele.icone || 'crayon')}</span>
      <span class="pousse"><b>${A.esc(p.modele.nom)}</b>
        <span class="doux">${ui.pluriel(p.manches.length, 'manche')}${meneur && p.manches.length ? ' · en tête : ' + A.esc(meneur.nom) + ' (' + ui.nombre(calc.totaux[meneur.id]) + ')' : ''}</span>
        <span class="avatars">${calc.participants.slice(0, 8).map(x => ui.avatar(x, 'petit')).join('')}</span></span>
      ${A.icone('droite')}</a>`;
  }
})();
