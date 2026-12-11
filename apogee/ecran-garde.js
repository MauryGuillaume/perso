/* ecran-garde.js — Apogée : fenêtres de garde par appellation (guide de la base embarquée).
   #/garde : recherche, par région · #/garde/<appellation> : durées par couleur, exemple, vos bouteilles. */
(function () {
  'use strict';
  const A = window.appli, P = window.apogee, G = window.APOGEE_GARDE, ui = window.ui;
  const ORDRE = ['r', 'b', 'o', 'e', 'l', 'm'];

  window.ECRANS_APP.garde = {
    titre: 'Fenêtres de garde', parent: 'reglages',
    rendre(racine, params) {
      if (params[0]) return detail(racine, G.parId(params[0]));
      const regions = [...new Set(G.APPELLATIONS.map(a => a.region))];
      racine.innerHTML = `${ui.retour('#/reglages', 'Réglages')}
        <h1>Fenêtres de garde</h1>
        <p class="sous-titre">${G.APPELLATIONS.length} appellations · années après le millésime</p>
        <label class="champ champ-recherche"><span class="sr">Rechercher une appellation</span>${A.icone('recherche')}<input type="search" data-q placeholder="Pauillac, Chablis, Barolo…" autocomplete="off"></label>
        <div data-liste></div>
        <p class="doux">Estimations d’usage pour un vin de bon niveau bien conservé (cave fraîche, à l’abri de la lumière). Un grand domaine ou un grand millésime tiennent plus longtemps ; réglez-le sur chaque bouteille.</p>`;
      const q = racine.querySelector('[data-q]');
      function afficher() {
        const t = ui.normaliser(q.value);
        const html = regions.map(r => {
          const l = G.APPELLATIONS.filter(a => a.region === r && (!t || ui.normaliser(a.nom + ' ' + a.region).includes(t)));
          if (!l.length) return '';
          return `<section class="carte"><h2>${A.esc(r)}</h2><ul class="liste">${l.map(a => `<li><a class="ligne-garde" href="#/garde/${encodeURIComponent(a.id)}">
            <span class="pousse"><b>${A.esc(a.nom)}</b><span class="doux">${ORDRE.filter(c => a.couleurs[c]).map(c => G.COULEURS[c].split(' ')[0]).join(' · ')}</span></span>
            <span class="montant">${A.esc(resume(a))}</span></a></li>`).join('')}</ul></section>`;
        }).join('');
        racine.querySelector('[data-liste]').innerHTML = html || '<p class="vide">Aucune appellation ne correspond. Vous pouvez quand même l’ajouter : la fenêtre par défaut de la couleur s’applique.</p>';
      }
      q.oninput = afficher;
      afficher();
    }
  };
  /** Résumé pour la liste : la couleur principale, « 8–35 ans ». */
  function resume(a) {
    const c = ORDRE.find(x => a.couleurs[x]);
    const [d, , f] = a.couleurs[c];
    return `${d}–${f} ans`;
  }

  function detail(racine, a) {
    if (!a) { racine.innerHTML = `${ui.retour('#/garde', 'Fenêtres de garde')}<h1>Appellation inconnue</h1>`; return; }
    const ex = new Date().getFullYear() - 5;
    const mes = P.vinsEnCave().filter(v => v.appellation_id === a.id).sort(P.garde.parUrgence);
    racine.innerHTML = `${ui.retour('#/garde', 'Fenêtres de garde')}
      <h1>${A.esc(a.nom)}</h1><p class="sous-titre">${A.esc(a.region)}</p>
      ${ORDRE.filter(c => a.couleurs[c]).map(c => {
        const [d, p, f, style] = a.couleurs[c];
        return `<section class="carte"><div class="entete-liste"><h2>${A.esc(G.COULEURS[c])}</h2><span class="pastille">${A.esc(P.garde.libelleStyle(style))}</span></div>
          <div class="chiffres chiffres-3">
            <div class="carte"><span class="doux">Se boit dès</span><span class="chiffre">${d} an${d > 1 ? 's' : ''}</span></div>
            <div class="carte"><span class="doux">Apogée</span><span class="chiffre">${p} ans</span></div>
            <div class="carte"><span class="doux">Jusqu’à</span><span class="chiffre">${f} ans</span></div></div>
          <p class="doux">Exemple : un millésime ${ex} se boit de ${ex + d} à ${ex + f}, au mieux vers ${ex + p}.</p></section>`;
      }).join('')}
      <section class="carte"><h2>Vos bouteilles</h2>${mes.length ? `<ul class="liste">${mes.map(v => ui.ligneVin(v, `fin ${v.fin_garde}`, `× ${P.quantite(v.id)}`)).join('')}</ul>`
        : `<p class="doux">Aucune bouteille de cette appellation.</p><a class="btn btn-secondaire btn-petit" href="#/ajouter">${A.icone('ajouter')}Ajouter un vin</a>`}</section>
      <p class="doux">Estimation indicative, en années après le millésime.</p>`;
  }
})();
