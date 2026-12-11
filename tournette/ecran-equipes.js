/* ecran-equipes.js — Tournette : équipes au hasard, tailles égales à une personne près.
   Par défaut tout le monde a le même niveau ; « Équilibrer par niveau » se coche seulement si la liste a ses niveaux activés. */
(function () {
  'use strict';
  const T = window.tournette = window.tournette || {};
  const ECRANS = window.ECRANS_APP = window.ECRANS_APP || {};
  const A = window.appli = window.appli || {};
  // Réglages de la séance, par liste (absents, mode, valeur)
  const seance = {};

  ECRANS.equipes = {
    titre: 'Équipes', parent: 'accueil',
    async rendre(racine, [idListe]) {
      const D = T.donnees, H = T.hasard, E = T.effets, moi = A.jeton();
      if (!idListe) {
        const listes = await D.listes();
        if (moi === A.jeton()) T.choixListe(racine, 'Équipes', 'Des équipes au hasard, de tailles égales, en un geste.', 'equipes', listes);
        return;
      }
      const liste = await D.liste(idListe);
      if (moi !== A.jeton()) return;
      if (!liste) { racine.innerHTML = `<h1>Équipes</h1><p class="carte" role="alert">Cette liste n'existe plus. <a href="#/equipes">Choisir une autre liste</a></p>`; return; }
      const s = seance[liste.id] = seance[liste.id] || { mode: 'nombre', valeur: 2, absents: new Set(), parNiveau: false };
      if (!liste.niveaux) s.parNiveau = false;
      let resultat = null, minuteur = 0;

      racine.innerHTML = `<h1>Équipes</h1>
        <p class="sous-titre"><a href="#/liste/${encodeURIComponent(liste.id)}">${A.esc(liste.nom)}</a> · <a href="#/equipes">changer de liste</a></p>
        <div class="carte">
          <div class="segments" role="group" aria-label="Former les équipes par">
            <button type="button" data-mode="nombre" aria-pressed="${s.mode === 'nombre'}">Nombre d'équipes</button>
            <button type="button" data-mode="taille" aria-pressed="${s.mode === 'taille'}">Personnes par équipe</button>
          </div>
          <div class="compteur" role="group" aria-label="Valeur">
            <button type="button" class="btn-rond" id="moins" aria-label="Moins">−</button>
            <span id="valeur" class="compteur-valeur"></span>
            <button type="button" class="btn-rond" id="plus" aria-label="Plus">+</button>
          </div>
          <label class="case"><input type="checkbox" id="niveau"${s.parNiveau ? ' checked' : ''}${liste.niveaux ? '' : ' disabled'}><span>Équilibrer par niveau</span></label>
          <p class="doux aide-niveau">${liste.niveaux ? 'Les niveaux (1 à 3 étoiles) se règlent dans la liste.' : `Tout le monde a le même niveau. Pour équilibrer, activez les niveaux dans <a href="#/liste/${encodeURIComponent(liste.id)}">la liste</a>.`}</p>
          <details class="presents"><summary id="resume-presents"></summary>
            <ul class="liste liste-cases" id="presents">${liste.elements.map(e => `<li><label class="case"><input type="checkbox" data-present="${A.esc(e.id)}"${s.absents.has(e.id) ? '' : ' checked'}><span>${A.esc(e.texte)}</span></label></li>`).join('')}</ul>
          </details>
        </div>
        <button type="button" class="btn btn-large" id="faire">${A.icone('equipes')}Faire les équipes</button>
        ${E.bandeauSecousse()}
        <div id="resultat" aria-live="polite"></div>`;

      const presents = () => liste.elements.filter(e => !s.absents.has(e.id));
      const zone = racine.querySelector('#resultat'), btn = racine.querySelector('#faire');

      const maj = () => {
        const n = presents().length;
        const max = Math.max(1, s.mode === 'nombre' ? Math.min(n, 20) : Math.max(1, n - 1));
        s.valeur = Math.min(Math.max(s.mode === 'nombre' ? 2 : 1, s.valeur), Math.max(max, 1));
        const nbEquipes = s.mode === 'nombre' ? Math.min(s.valeur, n) : Math.ceil(n / s.valeur);
        racine.querySelector('#valeur').textContent = s.mode === 'nombre' ? `${s.valeur} équipes` : `${s.valeur} par équipe`;
        racine.querySelector('#moins').disabled = s.valeur <= (s.mode === 'nombre' ? 2 : 1);
        racine.querySelector('#plus').disabled = s.valeur >= max;
        racine.querySelector('#resume-presents').textContent = `Présents : ${n} sur ${liste.elements.length}`;
        btn.disabled = n < 2 || nbEquipes < 2;
        if (btn.disabled && !resultat) zone.innerHTML = `<p class="doux">Il faut au moins 2 personnes présentes et 2 équipes.</p>`;
        else if (!resultat) zone.innerHTML = `<p class="doux">${nbEquipes} équipes avec ${n} personnes : ${Math.floor(n / nbEquipes)}${n % nbEquipes ? ' ou ' + Math.ceil(n / nbEquipes) : ''} par équipe.</p>`;
      };

      const texteResultat = () => resultat.equipes.map((eq, i) => `Équipe ${i + 1} : ${eq.map(p => p.texte).join(', ')}`).join('\n');
      const afficher = () => {
        const etoiles = s.parNiveau;
        zone.innerHTML = `<div class="entete-section"><h2>${resultat.equipes.length} équipes</h2>${etoiles ? `<span class="pastille${resultat.ecart <= 1 ? ' pastille-succes' : ''}">Écart : ${resultat.ecart} ★</span>` : ''}</div>
          <div class="equipes">${resultat.equipes.map((eq, i) => `<section class="carte equipe equipe-${i % 4}">
            <h3><span>Équipe ${i + 1}</span>${etoiles ? `<span class="montant">${resultat.totaux[i]} ★</span>` : `<span class="montant">${eq.length}</span>`}</h3>
            <ul class="liste">${eq.map(p => `<li>${A.esc(p.texte)}${etoiles ? ` <span class="doux">${'★'.repeat(p.niveau || 1)}</span>` : ''}</li>`).join('')}</ul></section>`).join('')}</div>
          <div class="actions"><button type="button" class="btn btn-secondaire" id="partager">${A.icone('partager')}Partager</button><button type="button" class="btn btn-discret" id="refaire">${A.icone('relancer')}Refaire</button></div>`;
        zone.querySelector('#partager').onclick = () => A.partager('Équipes · ' + liste.nom, texteResultat());
        zone.querySelector('#refaire').onclick = faire;
      };

      function faire() {
        const p = presents();
        if (btn.disabled) return;
        E.debloquer();
        resultat = H.equipes(p, s.mode === 'nombre' ? { nombre: s.valeur, parNiveau: s.parNiveau } : { taille: s.valeur, parNiveau: s.parNiveau });
        D.utiliser(liste).catch(() => {});
        zone.classList.remove('apparait'); void zone.offsetWidth; zone.classList.add('apparait');
        afficher();
        E.son('gagne'); E.vibrer([30, 50, 80]);
        A.annoncer(`${resultat.equipes.length} équipes formées. ` + texteResultat());
        clearTimeout(minuteur);
        minuteur = setTimeout(() => { const h = zone.querySelector('h2'); if (h) h.scrollIntoView({ behavior: E.reduit() ? 'auto' : 'smooth', block: 'start' }); }, 50);
      }

      racine.querySelectorAll('[data-mode]').forEach(b => {
        b.onclick = () => {
          s.mode = b.dataset.mode; s.valeur = s.mode === 'nombre' ? 2 : Math.min(4, Math.max(2, Math.ceil(presents().length / 2)));
          racine.querySelectorAll('[data-mode]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
          resultat = null; maj();
        };
      });
      racine.querySelector('#moins').onclick = () => { s.valeur--; resultat = null; maj(); };
      racine.querySelector('#plus').onclick = () => { s.valeur++; resultat = null; maj(); };
      racine.querySelector('#niveau').onchange = e => { s.parNiveau = e.target.checked; };
      racine.querySelectorAll('[data-present]').forEach(c => {
        c.onchange = () => { if (c.checked) s.absents.delete(c.dataset.present); else s.absents.add(c.dataset.present); resultat = null; maj(); };
      });
      btn.onclick = faire;
      E.brancherBandeau(racine);
      maj();
      const stop = E.surSecousse(faire);
      return () => { stop(); clearTimeout(minuteur); };
    }
  };
})();
