/* ecran-roue.js — Tournette : roue personnalisable (liste enregistrée ou saisie rapide).
   Le gagnant est tiré AVANT l'animation (crypto.getRandomValues), la roue s'arrête dessus. Lancer : bouton, toucher la roue, secousse. */
(function () {
  'use strict';
  const T = window.tournette = window.tournette || {};
  const ECRANS = window.ECRANS_APP = window.ECRANS_APP || {};
  const A = window.appli = window.appli || {};

  // Saisie rapide et éléments retirés : gardés le temps de la séance (rien n'est enregistré sans le demander).
  let saisie = ['Pizza', 'Burger', 'Sushis', 'Salade', 'Crêpes', 'Curry'];
  let retires = { source: null, ids: new Set() };
  let retirerGagnant = false;
  let rotation = 0;
  const TOURS = 5, DUREE = 4200, MAX = 60;

  const point = (a, r) => [r * Math.sin(a * Math.PI / 180), -r * Math.cos(a * Math.PI / 180)];
  const f = v => v.toFixed(2);

  function svgRoue(elements) {
    const n = elements.length, pas = 360 / n, R = 112;
    const taille = n <= 6 ? 12 : n <= 10 ? 10.5 : n <= 16 ? 9 : n <= 30 ? 7 : 5.5;
    const maxCar = n <= 6 ? 14 : n <= 16 ? 16 : 18;
    const secteurs = elements.map((e, i) => {
      let c = i % 4;
      if (n > 1 && i === n - 1 && c === 0) c = 1; // jamais deux secteurs voisins de la même couleur
      const a0 = i * pas, a1 = (i + 1) * pas, mi = a0 + pas / 2;
      const [x0, y0] = point(a0, R), [x1, y1] = point(a1, R);
      const forme = n === 1 ? `<circle r="${R}" class="seg seg-${c}"/>` : `<path class="seg seg-${c}" d="M0 0L${f(x0)} ${f(y0)}A${R} ${R} 0 ${pas > 180 ? 1 : 0} 1 ${f(x1)} ${f(y1)}Z"/>`;
      const txt = e.texte.length > maxCar ? e.texte.slice(0, maxCar - 1) + '…' : e.texte;
      return `${forme}<text class="seg-texte seg-texte-${c}" font-size="${taille}" transform="${mi > 180 ? `rotate(${f(mi + 90)}) translate(${-R * 0.6} 0)` : `rotate(${f(mi - 90)}) translate(${R * 0.6} 0)`}">${A.esc(txt)}</text>`;
    }).join('');
    return `<svg class="roue" viewBox="-124 -124 248 248" aria-hidden="true" focusable="false">
      <circle r="121" class="roue-bord"/>
      <g class="rotor" transform="rotate(${f(rotation)})">${secteurs}</g>
      ${Array.from({ length: Math.min(n, 60) }, (_, i) => { const [x, y] = point(i * 360 / Math.min(n, 60), 116.5); return `<circle class="roue-clou" cx="${f(x)}" cy="${f(y)}" r="2.2"/>`; }).join('')}
      <circle r="17" class="roue-moyeu"/><circle r="7" class="roue-moyeu-centre"/>
    </svg><svg class="roue-fleche" viewBox="0 0 30 34" aria-hidden="true" focusable="false"><path d="M3 2h24L15 32z"/></svg>`;
  }

  ECRANS.roue = {
    titre: 'Roue', onglet: 'Roue', icone: 'roue',
    async rendre(racine, [idListe]) {
      const D = T.donnees, H = T.hasard, E = T.effets, moi = A.jeton();
      const listes = await D.listes();
      if (moi !== A.jeton()) return;
      let liste = idListe ? listes.find(l => l.id === idListe) : null;
      if (idListe && !liste) { A.toast('Cette liste n’existe plus.'); }
      const source = liste ? liste.id : 'saisie';
      if (retires.source !== source) retires = { source, ids: new Set() };
      let enCours = false, raf = 0, timer = 0, resultat = null;

      const tous = () => (liste ? liste.elements : saisie.map((t, i) => ({ id: 's' + i, texte: t })));
      const visibles = () => tous().filter(e => !retires.ids.has(e.id)).slice(0, MAX);

      racine.innerHTML = `<h1>Roue</h1>
        <label class="champ"><span>Éléments de la roue</span>
          <select id="source">
            <option value="saisie">Saisie rapide (${saisie.length})</option>
            ${listes.map(l => `<option value="${A.esc(l.id)}"${l.id === source ? ' selected' : ''}>${A.esc(l.nom)} (${l.elements.length})</option>`).join('')}
          </select></label>
        <div class="actions roue-outils">
          ${liste ? `<a class="btn btn-discret btn-petit" href="#/liste/${encodeURIComponent(liste.id)}">${A.icone('crayon')}Modifier la liste</a>`
            : `<button type="button" class="btn btn-discret btn-petit" id="modifier">${A.icone('crayon')}Modifier les éléments</button>`}
        </div>
        <div class="carte roue-carte">
          <button type="button" class="roue-zone" id="zone" aria-label="Lancer la roue"></button>
          <p class="resultat" id="resultat" aria-live="polite"></p>
        </div>
        <button type="button" class="btn btn-large" id="lancer">${A.icone('roue')}Lancer la roue</button>
        ${E.bandeauSecousse()}
        <label class="case"><input type="checkbox" id="retirer"${retirerGagnant ? ' checked' : ''}><span>Retirer le gagnant après chaque tour</span></label>
        <p class="doux" id="etat-retires"></p>`;

      const zone = racine.querySelector('#zone'), res = racine.querySelector('#resultat'), btn = racine.querySelector('#lancer');
      const etatRetires = racine.querySelector('#etat-retires');

      const dessiner = () => {
        const v = visibles();
        zone.innerHTML = svgRoue(v.length ? v : [{ id: '-', texte: '—' }]);
        const n = retires.ids.size;
        etatRetires.innerHTML = n ? `${n} retiré${n > 1 ? 's' : ''} de la roue. <button type="button" class="lien-bouton" id="remettre">Tout remettre</button>` : '';
        const r = etatRetires.querySelector('#remettre');
        if (r) r.onclick = () => { retires.ids.clear(); res.textContent = ''; dessiner(); A.toast('Tous les éléments sont de retour.'); };
        btn.disabled = v.length < 2;
        if (v.length < 2 && !enCours) res.innerHTML = v.length === 1 ? `Il ne reste que <b>${A.esc(v[0].texte)}</b>.` : 'Ajoutez au moins deux éléments.';
      };

      const appliquer = r => { const g = zone.querySelector('.rotor'); if (g) g.setAttribute('transform', `rotate(${f(r)})`); };

      const lancer = () => {
        const v = visibles();
        if (enCours || v.length < 2) return;
        E.debloquer();
        enCours = true; btn.disabled = true; res.textContent = 'La roue tourne…'; res.classList.remove('resultat-gagne');
        const n = v.length, pas = 360 / n;
        const gagnant = H.entier(n);
        const cible = gagnant * pas + pas * (0.15 + 0.7 * H.entier(1000) / 1000); // point du secteur qui finira sous la flèche
        const depart = rotation;
        let fin = depart + TOURS * 360 + (((-cible - depart) % 360) + 360) % 360;
        const terminer = () => {
          rotation = fin % 360; appliquer(rotation);
          enCours = false;
          const e = v[gagnant];
          resultat = e;
          res.innerHTML = `<span class="doux">Résultat</span><b>${A.esc(e.texte)}</b>`;
          res.classList.add('resultat-gagne');
          A.annoncer('Résultat : ' + e.texte);
          E.son('gagne'); E.vibrer([30, 50, 80]);
          if (liste) D.utiliser(liste).catch(() => {});
          if (retirerGagnant) { retires.ids.add(e.id); timer = setTimeout(dessiner, 1400); } else dessiner();
          btn.disabled = visibles().length < 2;
        };
        if (E.reduit()) { fin = depart + (((-cible - depart) % 360) + 360) % 360; terminer(); return; }
        const t0 = performance.now();
        let dernierSecteur = Math.floor(((((-depart) % 360) + 360) % 360) / pas);
        const pasAnim = t => {
          const p = Math.min(1, (t - t0) / DUREE), ease = 1 - Math.pow(1 - p, 4);
          const r = depart + (fin - depart) * ease;
          appliquer(r);
          const s = Math.floor(((((-r) % 360) + 360) % 360) / pas);
          if (s !== dernierSecteur) { dernierSecteur = s; E.son('tic'); }
          if (p < 1) raf = requestAnimationFrame(pasAnim); else terminer();
        };
        raf = requestAnimationFrame(pasAnim);
      };

      btn.onclick = lancer;
      zone.onclick = lancer;
      racine.querySelector('#retirer').onchange = e => { retirerGagnant = e.target.checked; };
      racine.querySelector('#source').onchange = e => A.aller(e.target.value === 'saisie' ? '#/roue' : '#/roue/' + encodeURIComponent(e.target.value));
      const mod = racine.querySelector('#modifier');
      if (mod) mod.onclick = () => modifierSaisie(() => { retires.ids.clear(); rotation = 0; res.textContent = ''; A.router(); });
      E.brancherBandeau(racine);
      dessiner();
      if (resultat === null) res.textContent = btn.disabled ? res.textContent : 'Touchez la roue ou secouez le téléphone.';
      const stopSecousse = E.surSecousse(lancer);
      return () => { cancelAnimationFrame(raf); clearTimeout(timer); stopSecousse(); if (enCours) rotation = rotation % 360; };
    }
  };

  /** Feuille de saisie rapide : un élément par ligne ; enregistrer comme liste au besoin. */
  function modifierSaisie(apres) {
    const D = T.donnees;
    A.feuille('Éléments de la roue', `<label class="champ"><span>Un élément par ligne (2 à ${MAX})</span>
        <textarea id="lignes" rows="8">${A.esc(saisie.join('\n'))}</textarea></label>
      <label class="champ"><span>Nom de la liste (pour l'enregistrer)</span><input id="nom" maxlength="60" placeholder="Ex. Restos du vendredi"></label>
      <p class="erreur" id="err" role="alert"></p>
      <div class="actions"><button type="button" class="btn" id="valider">Valider</button><button type="button" class="btn btn-secondaire" id="garder">Enregistrer comme liste</button></div>`, fe => {
      const lire = () => D.lignes(fe.querySelector('#lignes').value).slice(0, MAX);
      const err = fe.querySelector('#err');
      fe.querySelector('#valider').onclick = () => {
        const l = lire();
        if (l.length < 2) { err.textContent = 'Ajoutez au moins deux éléments.'; return; }
        saisie = l; A.fermerFeuille(); apres();
      };
      fe.querySelector('#garder').onclick = e => {
        const l = lire(), nom = fe.querySelector('#nom').value.trim();
        if (l.length < 2) { err.textContent = 'Ajoutez au moins deux éléments.'; return; }
        if (!nom) { err.textContent = 'Donnez un nom à la liste.'; fe.querySelector('#nom').focus(); return; }
        e.target.disabled = true;
        D.enregistrer(D.nouvelleListe(nom, l), true).then(liste => {
          saisie = l; A.fermerFeuille(); A.toast('Liste « ' + liste.nom + ' » enregistrée.');
          A.aller('#/roue/' + encodeURIComponent(liste.id));
        }, x => { e.target.disabled = false; err.textContent = x.message; });
      };
    });
  }
})();
