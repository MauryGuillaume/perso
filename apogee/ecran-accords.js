/* ecran-accords.js — Apogée : accords mets-vins simples. Segments « Un plat » (le plat → le style conseillé et
   les bouteilles de votre cave qui vont bien, à boire d'abord) · « Un vin » (une bouteille de la cave → 3 plats). */
(function () {
  'use strict';
  const A = window.appli, P = window.apogee, G = window.APOGEE_GARDE, AC = window.APOGEE_ACCORDS, ui = window.ui;

  window.ECRANS_APP.accords = {
    titre: 'Accords', onglet: 'Accords', icone: 'coeur',
    rendre(racine, params) {
      const mode = params[0] === 'vin' ? 'vin' : 'plat';
      racine.innerHTML = `<h1>Accords mets-vins</h1>
        ${ui.segments('mode', [['plat', 'J’ai un plat'], ['vin', 'J’ai un vin']], mode, 'Point de départ')}
        <div data-contenu></div>`;
      const zone = racine.querySelector('[data-contenu]');
      ui.brancherSegments(racine, 'mode', m => { history.replaceState(null, '', '#/accords/' + m); afficher(m, null); });
      function afficher(m, platId) { if (m === 'vin') parVin(zone); else parPlat(zone, platId); }
      afficher(mode, params[0] === 'plat' ? params[1] : null);
    }
  };

  function parPlat(zone, platId) {
    zone.innerHTML = `<label class="champ"><span>Votre plat</span><select data-plat><option value="">Choisissez un plat…</option>
      ${AC.CATEGORIES.map(c => `<optgroup label="${A.esc(c)}">${AC.PLATS.filter(p => p.categorie === c).map(p => `<option value="${A.esc(p.id)}"${p.id === platId ? ' selected' : ''}>${A.esc(p.nom)}</option>`).join('')}</optgroup>`).join('')}
      </select></label><div data-resultat aria-live="polite"></div>`;
    const sel = zone.querySelector('[data-plat]');
    const res = zone.querySelector('[data-resultat]');
    function montrer() {
      const p = AC.parId(sel.value);
      if (!p) {
        res.innerHTML = `<div class="puces-plats">${AC.PLATS.filter((x, i) => i % 4 === 0).map(x => `<button type="button" class="puce" data-choix="${A.esc(x.id)}">${A.esc(x.nom.split(',')[0])}</button>`).join('')}</div>`;
        res.querySelectorAll('[data-choix]').forEach(b => { b.onclick = () => { sel.value = b.dataset.choix; montrer(); }; });
        return;
      }
      history.replaceState(null, '', '#/accords/plat/' + encodeURIComponent(p.id));
      const styles = Object.entries(p.styles).sort((a, b) => b[1] - a[1]);
      const cave = P.garde.vinsPourPlat(p, P.vinsEnCave()).slice(0, 6);
      res.innerHTML = `<section class="carte"><h2>${A.esc(p.nom)}</h2><p>${A.esc(p.conseil)}</p>
          <ul class="liste styles">${styles.map(([s, poids]) => `<li><span class="pousse">${A.esc(P.garde.libelleStyle(s))}</span><span class="montant">${poids === 3 ? 'idéal' : poids === 2 ? 'très bien' : 'possible'}</span></li>`).join('')}</ul>
          ${p.appellations.length ? `<p class="doux">Par exemple : ${p.appellations.map(id => G.parId(id)).filter(Boolean).map(a => A.esc(a.nom)).join(', ')}.</p>` : ''}</section>
        <section class="carte"><h2>Dans votre cave</h2>${cave.length
          ? `<ul class="liste">${cave.map(x => ui.ligneVin(x.vin, x.note >= 30 ? 'idéal' : 'bien', `× ${P.quantite(x.vin.id)}`)).join('')}</ul><p class="doux">Les meilleures d’abord ; à égalité, celle qu’il faut boire le plus vite.</p>`
          : `<p class="doux">${P.vinsEnCave().length ? 'Aucune bouteille prête de ce style dans votre cave.' : 'Ajoutez vos bouteilles : Apogée vous dira laquelle ouvrir.'}</p>`}</section>`;
    }
    sel.onchange = montrer;
    montrer();
  }

  function parVin(zone) {
    const vins = P.vinsEnCave().filter(v => P.garde.etat(v).code !== 'jeune').sort(P.garde.parUrgence);
    const jeunes = P.vinsEnCave().length - vins.length;
    zone.innerHTML = vins.length ? `<p class="doux">Touchez une bouteille prête à boire pour voir 3 plats.${jeunes ? ` ${jeunes} vin${jeunes > 1 ? 's' : ''} trop jeune${jeunes > 1 ? 's' : ''} masqué${jeunes > 1 ? 's' : ''}.` : ''}</p>
      <ul class="liste carte">${vins.map(v => `<li><a class="ligne-vin" href="#/vin/${encodeURIComponent(v.id)}/plats">${ui.vignette(v)}<span class="pousse"><b class="ligne-nom">${A.esc(P.nomVin(v))}</b>
        <span class="doux">${A.esc(P.garde.libelleStyle(P.garde.style(v)))}</span>${ui.pastilleEtat(v)}</span><span class="ligne-droite">${A.icone('droite')}</span></a></li>`).join('')}</ul>`
      : `<p class="carte vide">${P.vinsEnCave().length ? 'Toutes vos bouteilles sont encore trop jeunes.' : 'Votre cave est vide pour l’instant.'}</p>`;
  }
})();
