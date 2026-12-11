/* ecran-sortie.js — Cairn : une sortie enregistrée (#/sortie/<id>) : trace, chiffres, profil, export GPX. */
(function () {
  'use strict';
  const C = window.cairn, A = window.appli;
  const g = () => C.geo;
  const E = window.ECRANS_APP = window.ECRANS_APP || {};

  E.sortie = {
    titre: 'Sortie', parent: 'itineraires',
    async rendre(racine, [id]) {
      const tour = A.tour();
      const s = await C.sortie(id);
      if (A.tour() !== tour) return;
      if (!s) { racine.innerHTML = `<h1>Introuvable</h1><p class="carte">Cette sortie n'existe plus. <a href="#/itineraires/sorties">Mes sorties</a></p>`; return; }
      const it = s.itineraire_id ? await C.itineraire(s.itineraire_id) : null;
      if (A.tour() !== tour) return;
      const duree = s.duree || s.duree_acc || 0;
      racine.innerHTML = `<p><a class="lien-retour" href="#/itineraires/sorties">${A.icone('gauche')}Mes sorties</a></p>
        <h1>${A.esc(s.nom)}</h1>
        <p class="sous-titre">${A.esc(g().dateLongue(s.debut))}, ${A.esc(g().heure(s.debut))}${s.fin ? ' – ' + A.esc(g().heure(s.fin)) : ''}${it ? ` · sur <a href="#/itineraire/${encodeURIComponent(it.id)}">${A.esc(it.nom)}</a>` : ''}</p>
        ${s.en_cours ? `<p class="carte carte-teinte">Sortie pas encore terminée. <a href="#/rando/${encodeURIComponent(s.itineraire_id || 'libre')}">La reprendre</a></p>` : ''}
        <div class="chiffres">
          <div class="carte"><span class="doux">Distance</span><span class="chiffre">${g().km(s.distance)}</span></div>
          <div class="carte"><span class="doux">Temps de marche</span><span class="chiffre">${g().duree(duree / 60)}</span></div>
          <div class="carte"><span class="doux">Dénivelé +</span><span class="chiffre">${g().metres(s.denivele ? s.denivele.plus : 0)}</span></div>
          <div class="carte"><span class="doux">Vitesse moyenne</span><span class="chiffre">${g().vitesse(s.distance, duree)}</span></div>
        </div>
        ${s.points.length > 1 ? `<div class="carte carte-mini" data-mini role="img" aria-label="Ta trace sur la carte"></div>
        <section class="carte"><h2>Profil</h2><div data-profil></div></section>` : '<p class="carte doux">Trop peu de points enregistrés pour tracer la sortie.</p>'}
        <div class="actions actions-grille">
          <button type="button" class="btn btn-secondaire" data-gpx ${s.points.length > 1 ? '' : 'disabled'}>${A.icone('exporter')}Exporter le GPX</button>
          <button type="button" class="btn btn-secondaire" data-itineraire ${s.points.length > 1 ? '' : 'disabled'}>${A.icone('ajouter')}En faire un itinéraire</button>
          <button type="button" class="btn btn-discret" data-renommer>${A.icone('crayon')}Renommer</button>
          <button type="button" class="btn btn-discret btn-alerte" data-supprimer>${A.icone('corbeille')}Supprimer</button>
        </div>`;
      let mini = null;
      if (s.points.length > 1) {
        mini = C.carte.creer(racine.querySelector('[data-mini]'), { statique: true });
        if (it) C.carte.ligne(mini, it.points, 'trace-autre');
        C.carte.ligne(mini, s.points, 'trace-sortie');
        C.carte.extremites(mini, s.points);
        C.carte.cadrer(mini, s.points, 16);
        C.ui.profil(racine.querySelector('[data-profil]'), s.points, {});
      }
      racine.querySelector('[data-gpx]').onclick = () => C.gpx.exporter(s.nom, s.points);
      racine.querySelector('[data-itineraire]').onclick = async () => {
        const points = g().simplifier(s.points, 3).map(p => ({ lat: p.lat, lon: p.lon, ele: p.ele }));
        const n = await C.enregistrerItineraire({ nom: s.nom, points, source: 'gpx' });
        A.toast('Itinéraire créé : refais-la quand tu veux !');
        location.hash = '#/itineraire/' + encodeURIComponent(n.id);
      };
      racine.querySelector('[data-renommer]').onclick = async () => {
        const nom = await A.demander('Renommer', 'Nom de la sortie', s.nom, 80);
        if (nom) { s.nom = nom; await C.enregistrerSortie(s); A.router(); }
      };
      racine.querySelector('[data-supprimer]').onclick = async () => {
        if (!await A.confirmer('Supprimer cette sortie ?', 'Sa trace sera effacée du téléphone.', 'Supprimer', true)) return;
        const annuler = await C.supprimerSortie(s.id);
        location.hash = '#/itineraires/sorties';
        A.toast('Sortie supprimée.', { libelle: 'Annuler', faire: async () => { await annuler(); location.hash = '#/sortie/' + encodeURIComponent(s.id); } });
      };
      return () => { if (mini) mini.remove(); };
    }
  };
})();
