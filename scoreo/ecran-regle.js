/* ecran-regle.js — Scoreo : créer, adapter et enregistrer ses propres règles de calcul. */
(function () {
  'use strict';
  const S = window.scoreo, A = window.appli, ui = S.ui;

  window.ECRANS_APP.regle = {
    titre: 'Ma règle', parent: 'accueil',
    rendre(racine, params) {
      const cle = params[0] || 'nouvelle';
      let r; let existe = false;
      if (cle.startsWith('copie-')) {
        const src = S.jeuIntegre(cle.slice(6)) || S.regle(cle.slice(6));
        r = src ? Object.assign(JSON.parse(JSON.stringify(src)), { id: null, nom: src.nom + ' (à ma façon)' }) : null;
      } else if (cle !== 'nouvelle') { r = S.regle(cle); existe = !!r; }
      if (!r) r = { nom: '', saisie: 'points', sens: 'haut', fin: 'objectif', objectif: 100, joueursMin: 2, joueursMax: 8, equipes: 0, negatifs: true, rapides: [], regles: '' };
      r = S.normaliserRegle(r);
      if (cle === 'nouvelle') r.nom = '';
      const special = !S.SAISIES[r.saisie].perso;

      function dessiner() {
        const perso = Object.entries(S.SAISIES).filter(([, x]) => x.perso);
        const finObj = r.fin === 'objectif';
        racine.innerHTML = `<h1>${existe ? 'Modifier ma règle' : 'Créer une règle'}</h1>
          <p class="sous-titre">Ta façon de compter, enregistrée pour les prochaines parties.</p>
          <form id="form-regle" novalidate>
          <section class="carte">
            <label class="champ"><span>Nom du jeu</span><input name="nom" maxlength="40" required value="${A.esc(r.nom)}" placeholder="Ex. : Belote de mamie, Jeu du bouchon…" autocomplete="off"></label>
            <label class="champ"><span>Comment compter (affiché pendant la partie)</span><textarea name="regles" rows="5" maxlength="2000" placeholder="Ex. : le premier à 21 gagne ; un as vaut 11…">${A.esc(r.regles)}</textarea></label>
          </section>
          <section class="carte">
            <h2>Façon de saisir une manche</h2>
            ${special ? `<p><b>${A.esc(S.SAISIES[r.saisie].nom)}</b> <span class="doux">(comme le modèle d’origine)</span></p>` : `<div class="choix choix-colonne" role="group" aria-label="Façon de saisir une manche">${perso.map(([id, x]) => `<button type="button" data-saisie="${id}" aria-pressed="${r.saisie === id}"><span><b>${A.esc(x.nom)}</b><span class="doux">${A.esc(x.aide)}</span></span></button>`).join('')}</div>`}
            ${r.saisie === 'classement' ? `<label class="champ"><span>Points par place, du premier au dernier (séparés par des virgules ; vide = autant que de joueurs battus)</span><input name="placePoints" inputmode="numeric" value="${A.esc((r.placePoints || []).join(', '))}" placeholder="Ex. : 10, 6, 4, 2, 1"></label>` : ''}
            ${['gagnant-ramasse', 'perdants-marquent'].includes(r.saisie) ? `<label class="champ"><span>Points en plus pour le gagnant de la manche (facultatif)</span><input name="bonusGagnant" inputmode="numeric" value="${r.bonusGagnant || ''}" placeholder="0"></label>` : ''}
            ${!special ? `<label class="champ"><span>Boutons rapides pour saisir les points (facultatif, séparés par des virgules)</span><input name="rapides" inputmode="numeric" value="${A.esc(r.rapides.join(', '))}" placeholder="Ex. : 5, 10, 50"></label>
              <label class="interrupteur"><input type="checkbox" name="negatifs" ${r.negatifs ? 'checked' : ''}><span>Points négatifs permis</span></label>` : ''}
          </section>
          <section class="carte">
            <h2>Qui gagne et quand ça s’arrête</h2>
            ${r.saisie === 'points' ? `<label class="interrupteur"><input type="checkbox" name="descendre" ${r.descendre ? 'checked' : ''}><span>Compte à rebours <span class="doux">(on part d’un nombre et on descend jusqu’à 0 pile)</span></span></label>` : ''}
            ${r.descendre ? `<label class="champ"><span>Points de départ</span><input name="objectif" inputmode="numeric" value="${r.objectif || 501}"></label>`
              : `${r.saisie !== 'des' ? `<div class="segments" role="group" aria-label="Qui gagne"><button type="button" data-sens="haut" aria-pressed="${r.sens !== 'bas'}">Le plus haut total</button><button type="button" data-sens="bas" aria-pressed="${r.sens === 'bas'}">Le plus bas total</button></div>` : ''}
              ${r.saisie === 'des' ? '<p class="doux">La partie s’arrête quand toutes les grilles sont pleines.</p>' : `<div class="segments" role="group" aria-label="Fin de la partie">${[['objectif', 'Objectif'], ['manches', 'Manches'], ['main', 'Quand on veut']].map(([v, l]) => `<button type="button" data-fin="${v}" aria-pressed="${r.fin === v}">${l}</button>`).join('')}</div>`}
              ${finObj ? `<label class="champ"><span>${r.sens === 'bas' ? 'La partie s’arrête quand un joueur atteint' : 'Points à atteindre'}</span><input name="objectif" inputmode="numeric" value="${r.objectif == null ? '' : r.objectif}"></label>` : ''}
              ${r.fin === 'manches' ? `<label class="champ"><span>Nombre de manches</span><input name="manches" inputmode="numeric" value="${r.manches || 10}"></label>` : ''}
              ${finObj && r.sens !== 'bas' && r.saisie === 'points' ? `<label class="interrupteur"><input type="checkbox" name="exact" ${r.exact ? 'checked' : ''}><span>Il faut tomber pile sur l’objectif</span></label>
                ${r.exact ? `<label class="champ"><span>Si on dépasse, on retombe à (vide = la manche ne compte pas)</span><input name="retour" inputmode="numeric" value="${r.retour == null ? '' : r.retour}"></label>` : ''}` : ''}`}
            ${r.saisie === 'points' ? `<label class="champ"><span>Éliminé après ce nombre de manches à 0 de suite (vide = jamais)</span><input name="elimination" inputmode="numeric" value="${r.elimination || ''}"></label>` : ''}
          </section>
          ${['belote', 'coinche'].includes(r.saisie) ? '' : `<section class="carte">
            <h2>Joueurs</h2>
            <div class="deux-champs"><label class="champ"><span>Au moins</span><input name="joueursMin" inputmode="numeric" value="${r.joueursMin}"></label>
              <label class="champ"><span>Au plus</span><input name="joueursMax" inputmode="numeric" value="${r.joueursMax}"></label></div>
            ${special ? '' : `<label class="champ"><span>En équipes</span><select name="equipes">${[[0, 'Non, chacun pour soi'], [2, '2 équipes'], [3, '3 équipes'], [4, '4 équipes']].map(([v, l]) => `<option value="${v}" ${r.equipes === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`}
          </section>`}
          <p class="erreur" id="erreur" role="alert"></p>
          <button class="btn btn-large" data-jouer>${A.icone('ok')}Enregistrer et jouer</button>
          <div class="actions actions-centre"><button type="button" class="btn btn-secondaire" data-enregistrer>Enregistrer seulement</button>
            ${existe ? `<button type="button" class="btn btn-discret texte-danger" data-supprimer>${A.icone('corbeille')}Supprimer</button>` : ''}</div>
          </form>`;
        const q = s => racine.querySelector(s);
        racine.querySelectorAll('[data-saisie]').forEach(b => { b.onclick = () => { lire(); r.saisie = b.dataset.saisie; if (r.saisie !== 'points') { r.descendre = false; r.exact = false; } dessiner(); racine.querySelector(`[data-saisie="${b.dataset.saisie}"]`).focus(); }; });
        racine.querySelectorAll('[data-sens]').forEach(b => { b.onclick = () => { lire(); r.sens = b.dataset.sens; if (r.sens === 'bas') r.exact = false; dessiner(); racine.querySelector(`[data-sens="${b.dataset.sens}"]`).focus(); }; });
        racine.querySelectorAll('[data-fin]').forEach(b => { b.onclick = () => { lire(); r.fin = b.dataset.fin; if (r.fin === 'objectif' && r.objectif == null) r.objectif = 100; dessiner(); racine.querySelector(`[data-fin="${b.dataset.fin}"]`).focus(); }; });
        ['descendre', 'exact'].forEach(n => { const c = q(`[name="${n}"]`); if (c) c.onchange = () => { lire(); dessiner(); q(`[name="${n}"]`).focus(); }; });
        q('#form-regle').onsubmit = e => { e.preventDefault(); enregistrer(true); };
        q('[data-enregistrer]').onclick = () => enregistrer(false);
        const sup = q('[data-supprimer]');
        if (sup) sup.onclick = async () => {
          if (!await A.confirmer('Supprimer « ' + r.nom + ' » ?', 'Les parties déjà jouées avec cette règle restent dans l’historique.', 'Supprimer', true)) return;
          const sauve = S.supprimerRegle(r.id);
          location.hash = '#/accueil';
          A.toast('Règle supprimée.', { libelle: 'Annuler', faire: () => S.remettreRegle(sauve) });
        };
      }

      const liste = v => String(v || '').split(/[;,\s]+/).map(x => x.trim()).filter(Boolean).map(Number);
      /** Lit le formulaire dans r ; renvoie la première erreur (ou null). */
      function lire() {
        const v = n => { const i = racine.querySelector(`[name="${n}"]`); return i ? (i.type === 'checkbox' ? i.checked : i.value.trim()) : undefined; };
        const entier = n => { const x = v(n); if (x === undefined || x === '') return null; const k = Number(String(x).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(k) ? Math.round(k) : NaN; };
        let erreur = null;
        if (v('nom') !== undefined) r.nom = v('nom');
        if (v('regles') !== undefined) r.regles = v('regles');
        if (v('negatifs') !== undefined) r.negatifs = v('negatifs');
        if (v('descendre') !== undefined) r.descendre = v('descendre');
        if (v('exact') !== undefined) r.exact = v('exact');
        if (v('rapides') !== undefined) { const l = liste(v('rapides')); if (l.some(Number.isNaN)) erreur = erreur || ['rapides', 'Boutons rapides : des nombres séparés par des virgules.']; r.rapides = l.filter(n => !Number.isNaN(n)); }
        if (v('placePoints') !== undefined) { const l = liste(v('placePoints')); if (l.some(Number.isNaN)) erreur = erreur || ['placePoints', 'Points par place : des nombres séparés par des virgules.']; r.placePoints = l.filter(n => !Number.isNaN(n)); }
        [['objectif', 'L’objectif'], ['manches', 'Le nombre de manches'], ['retour', 'Le score de retour'], ['elimination', 'Le nombre de manches pour l’élimination'], ['joueursMin', 'Le nombre de joueurs'], ['joueursMax', 'Le nombre de joueurs'], ['bonusGagnant', 'Le bonus']].forEach(([n, l]) => {
          const x = entier(n);
          if (x === undefined) return;
          if (Number.isNaN(x)) { erreur = erreur || [n, l + ' doit être un nombre.']; return; }
          if (x !== null || ['retour', 'elimination', 'bonusGagnant'].includes(n)) r[n] = x;
        });
        const eq = v('equipes'); if (eq !== undefined) r.equipes = +eq;
        return erreur;
      }

      function enregistrer(jouer) {
        const err = racine.querySelector('#erreur');
        const e = lire();
        const dire = (champ, t) => { err.textContent = t; const i = champ && racine.querySelector(`[name="${champ}"]`); if (i) { i.setAttribute('aria-invalid', 'true'); i.focus(); } else err.scrollIntoView({ block: 'center' }); };
        racine.querySelectorAll('[aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
        if (!r.nom.trim()) return dire('nom', 'Donne un nom à ta règle.');
        if (e) return dire(e[0], e[1]);
        if ((r.fin === 'objectif' || r.descendre) && r.saisie !== 'des' && !(r.objectif > 0)) return dire('objectif', r.descendre ? 'Donne les points de départ.' : 'Donne l’objectif (un nombre supérieur à 0).');
        if (r.fin === 'manches' && !(r.manches >= 1)) return dire('manches', 'Donne un nombre de manches (1 ou plus).');
        if (r.joueursMin < 1 || r.joueursMax > 12 || r.joueursMin > r.joueursMax) return dire('joueursMin', 'Joueurs : de 1 à 12, le minimum avant le maximum.');
        if (r.equipes && r.joueursMax < r.equipes) return dire('joueursMax', 'Il faut au moins un joueur par équipe.');
        if (r.exact && r.retour != null && r.objectif != null && r.retour >= r.objectif) return dire('retour', 'Le score de retour doit être plus petit que l’objectif.');
        if (S.JEUX.some(j => j.nom.toLowerCase() === r.nom.trim().toLowerCase())) return dire('nom', 'Ce nom est déjà celui d’un jeu intégré : choisis-en un autre.');
        if (S.regles().some(x => x.id !== r.id && x.nom.toLowerCase() === r.nom.trim().toLowerCase())) return dire('nom', 'Tu as déjà une règle avec ce nom.');
        const sauve = S.enregistrerRegle(r);
        r.id = sauve.id; existe = true;
        A.toast('« ' + sauve.nom + ' » est enregistrée.');
        location.hash = jouer ? '#/nouvelle/' + sauve.id : '#/accueil';
      }
      dessiner();
    }
  };
})();
