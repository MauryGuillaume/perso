/* ecran-accueil.js — Tournette : accueil des outils (ambiance « Gestion » adaptée, sans historique).
   Chiffre clé = nombre de listes enregistrées ; segments = filtre des outils (Tous · Hasard · Groupes) ;
   « Mes listes » avec le nombre d'éléments aligné à droite (classe montant). */
(function () {
  'use strict';
  const T = window.tournette = window.tournette || {};
  const ECRANS = window.ECRANS_APP = window.ECRANS_APP || {};
  const A = window.appli = window.appli || {};

  const OUTILS = [
    { cle: 'roue', groupe: 'hasard', titre: 'Roue', texte: 'Vos choix sur une roue', lien: '#/roue', icone: 'roue', fond: 'tuile-1' },
    { cle: 'piece', groupe: 'hasard', titre: 'Pile ou face', texte: 'Une pièce, un verdict', lien: '#/des/piece', icone: 'piece', fond: 'tuile-2' },
    { cle: 'des', groupe: 'hasard', titre: 'Dés', texte: 'D4, D6, D8, D10, D12, D20', lien: '#/des', icone: 'de', fond: 'tuile-3' },
    { cle: 'noms', groupe: 'groupes', titre: 'Tirage de noms', texte: 'Chacun son tour, sans remise', lien: '#/noms', icone: 'noms', fond: 'tuile-2' },
    { cle: 'equipes', groupe: 'groupes', titre: 'Équipes', texte: 'Des équipes en un geste', lien: '#/equipes', icone: 'equipes', fond: 'tuile-3' }
  ];
  const FILTRES = [['tous', 'Tous'], ['hasard', 'Hasard'], ['groupes', 'Groupes']];

  ECRANS.accueil = {
    titre: 'Accueil', onglet: 'Accueil', icone: 'accueil', pub: true,
    rendre(racine) {
      const D = T.donnees, moi = A.jeton();
      let listes = [];
      const dessiner = () => {
        if (moi !== A.jeton()) return;
        const filtre = D.reglages().filtre || 'tous';
        const n = listes.length;
        racine.innerHTML = `<h1>Tournette</h1>
          <p class="sous-titre">Lancez la roue, tranchez sans hésiter.</p>
          <div class="carte carte-teinte cle-carte">
            <p class="chiffre-cle">${n}</p>
            <p class="cle-libelle">${n > 1 ? 'listes enregistrées' : 'liste enregistrée'}</p>
            <p class="doux">Une liste sert à la roue, au tirage de noms et aux équipes.</p>
          </div>
          <div class="segments" role="group" aria-label="Afficher les outils">
            ${FILTRES.map(([v, l]) => `<button type="button" data-filtre="${v}" aria-pressed="${filtre === v}">${l}</button>`).join('')}
          </div>
          <h2 class="lecteur">Outils</h2>
          <div class="tuiles">
            ${OUTILS.filter(o => filtre === 'tous' || o.groupe === filtre).map(o => `<a class="carte carte-cliquable tuile ${o.fond}" href="${o.lien}">
              <span class="tuile-icone">${A.icone(o.icone)}</span><b>${A.esc(o.titre)}</b><span class="doux">${A.esc(o.texte)}</span></a>`).join('')}
          </div>
          <div class="entete-section"><h2>Mes listes</h2>${n ? '<a class="btn btn-discret btn-petit" href="#/listes">Tout voir</a>' : ''}</div>
          ${n ? `<ul class="carte liste liste-montants">${listes.slice(0, 4).map(l => `<li><a href="#/liste/${encodeURIComponent(l.id)}">
              <span class="pousse">${A.esc(l.nom)}</span><span class="montant">${l.elements.length}</span>${A.icone('droite', 'ic-doux')}</a></li>`).join('')}</ul>
              <p class="doux legende-montant">Nombre d'éléments par liste.</p>`
            : `<div class="carte vide-carte"><span class="illustration" aria-hidden="true"></span>
              <p>Aucune liste pour l'instant. Enregistrez vos prénoms, vos idées de repas ou vos corvées : elles seront prêtes pour le prochain tirage.</p>
              <div class="actions actions-centre"><a class="btn" href="#/listes/nouvelle">${A.icone('ajouter')}Créer une liste</a><a class="btn btn-secondaire" href="#/listes">Voir les modèles</a></div></div>`}`;
        racine.querySelectorAll('[data-filtre]').forEach(b => {
          b.onclick = () => { D.regler('filtre', b.dataset.filtre); dessiner(); racine.querySelector(`[data-filtre="${b.dataset.filtre}"]`).focus(); };
        });
        A.pub('accueil', racine);
      };
      const charger = () => D.listes().then(l => { listes = l; dessiner(); });
      const stop = D.ecouter('listes', charger);
      return charger().then(() => stop, e => { stop(); throw e; });
    }
  };
})();
