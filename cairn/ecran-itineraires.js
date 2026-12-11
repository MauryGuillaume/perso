/* ecran-itineraires.js — Cairn : Mes itinéraires (et mes sorties), import GPX, tracé. */
(function () {
  'use strict';
  const C = window.cairn, A = window.appli;
  const E = window.ECRANS_APP = window.ECRANS_APP || {};

  E.itineraires = {
    titre: 'Mes itinéraires', onglet: 'Itinéraires', icone: 'liste',
    async rendre(racine, [vue]) {
      const tour = A.tour();
      const sortiesVue = vue === 'sorties';
      const [its, sorties, zones] = await Promise.all([C.itineraires(), C.sorties(), C.zones()]);
      if (A.tour() !== tour) return;
      const finies = sorties.filter(s => !s.en_cours);
      const r = C.reglages();
      racine.innerHTML = `<h1>Mes itinéraires</h1>
        <div class="segments" role="group" aria-label="Afficher">
          <a href="#/itineraires"${sortiesVue ? '' : ' aria-current="page"'}>Itinéraires (${its.length})</a>
          <a href="#/itineraires/sorties"${sortiesVue ? ' aria-current="page"' : ''}>Sorties (${finies.length})</a>
        </div>
        ${sortiesVue ? (finies.length ? finies.map(C.ui.carteSortie).join('') : `<div class="carte vide">
            <p>Aucune sortie enregistrée. Lance « Démarrer » sur un itinéraire ou pars en sortie libre : ta trace s'enregistre toute seule.</p>
            <a class="btn" href="#/rando/libre">${A.icone('sport')}Sortie libre</a></div>`)
        : `<div class="actions"><button type="button" class="btn" data-importer>${A.icone('importer')}Importer un GPX</button><a class="btn btn-secondaire" href="#/carte/trace">${A.icone('crayon')}Tracer</a></div>
           ${its.length ? its.map(it => C.ui.carteItineraire(it, !!C.ign.zonePour(zones, it), r.prochaine === it.id)).join('')
           : `<div class="carte vide"><p>Pas encore d'itinéraire. Importe un GPX (depuis ta montre, Visorando, Komoot…) ou trace le tien point par point.</p></div>`}`}
        ${C.ui.pub()}`;
      C.ui.brancherAjout(racine);
      // Glisser-déposer un GPX (ordinateur)
      const deposer = e => { e.preventDefault(); if (e.type === 'drop' && e.dataTransfer.files.length) C.ui.importer(Array.from(e.dataTransfer.files), l => { if (l.length) A.router(); }); };
      racine.addEventListener('dragover', deposer); racine.addEventListener('drop', deposer);
    }
  };
})();
