/* ecran-itineraire.js — Cairn : Profil et détails d'un itinéraire (#/itineraire/<id>). */
(function () {
  'use strict';
  const C = window.cairn, A = window.appli;
  const g = () => C.geo;
  const K = window.CAIRN_CONFIG;
  const E = window.ECRANS_APP = window.ECRANS_APP || {};

  E.itineraire = {
    titre: 'Profil et détails', parent: 'itineraires',
    async rendre(racine, [id]) {
      const tour = A.tour();
      const [it, zones] = await Promise.all([C.itineraire(id), C.zones()]);
      if (A.tour() !== tour) return;
      if (!it) { racine.innerHTML = `<h1>Introuvable</h1><p class="carte">Cet itinéraire n'existe plus. <a href="#/itineraires">Retour à mes itinéraires</a></p>`; return; }
      const r = C.reglages();
      const zone = C.ign.zonePour(zones, it);
      const rythme = g().RYTHMES[r.rythme] || g().RYTHMES.normal;
      const epingle = r.prochaine === it.id;
      racine.innerHTML = `<p><a class="lien-retour" href="#/itineraires">${A.icone('gauche')}Mes itinéraires</a></p>
        <h1>${A.esc(it.nom)}</h1>
        ${it.description ? `<p class="sous-titre">${A.esc(it.description)}</p>` : ''}
        <div class="chiffres">
          <div class="carte"><span class="doux">Distance</span><span class="chiffre">${g().km(it.distance)}</span></div>
          <div class="carte"><span class="doux">Durée estimée</span><span class="chiffre">${g().duree(it.duree_estimee)}</span><span class="doux">rythme ${A.esc(rythme.nom.toLowerCase())}, sans les pauses</span></div>
          <div class="carte"><span class="doux">Dénivelé +</span><span class="chiffre">${g().metres(it.denivele.plus)}</span></div>
          <div class="carte"><span class="doux">Dénivelé −</span><span class="chiffre">${g().metres(it.denivele.moins)}</span></div>
          <div class="carte"><span class="doux">Altitude min.</span><span class="chiffre">${g().metres(it.alt_min)}</span></div>
          <div class="carte"><span class="doux">Altitude max.</span><span class="chiffre">${g().metres(it.alt_max)}</span></div>
        </div>
        <section class="carte"><h2>Profil de dénivelé</h2><div data-profil></div>
          ${it.altitudes < 0.9 ? `<button type="button" class="btn btn-secondaire" data-altitudes>${A.icone('montagne')}Compléter les altitudes</button>` : ''}</section>
        <div class="carte carte-mini" data-mini aria-label="Aperçu sur la carte" role="img"></div>
        <a class="btn btn-large" href="#/rando/${encodeURIComponent(it.id)}">${A.icone('jouer')}Démarrer</a>
        <div class="actions actions-grille">
          <a class="btn btn-secondaire" href="#/carte/${encodeURIComponent(it.id)}">${A.icone('carte')}Voir sur la carte</a>
          <button type="button" class="btn btn-secondaire" data-zone>${A.icone('zone')}${zone ? 'Carte hors ligne ✓' : 'Télécharger la zone'}</button>
          <button type="button" class="btn btn-secondaire" data-epingle ${epingle ? 'aria-pressed="true"' : 'aria-pressed="false"'}>${A.icone('epingle')}${epingle ? 'Prochaine rando ✓' : 'Prochaine rando'}</button>
          <button type="button" class="btn btn-secondaire" data-gpx>${A.icone('exporter')}Exporter le GPX</button>
          <button type="button" class="btn btn-discret" data-renommer>${A.icone('crayon')}Renommer</button>
          ${it.source === 'trace' ? `<a class="btn btn-discret" href="#/carte/trace/${encodeURIComponent(it.id)}">${A.icone('crayon')}Modifier le tracé</a>` : ''}
          <button type="button" class="btn btn-discret btn-alerte" data-supprimer>${A.icone('corbeille')}Supprimer</button>
        </div>
        <p class="doux">Durée selon la règle de Naismith : 5 km/h, plus 1 h par 600 m de montée${rythme.facteur !== 1 ? `, × ${String(rythme.facteur).replace('.', ',')} (rythme ${A.esc(rythme.nom.toLowerCase())})` : ''}. Change ton rythme dans les <a href="#/reglages">réglages</a>.</p>`;

      const mini = C.carte.creer(racine.querySelector('[data-mini]'), { statique: true });
      C.carte.ligne(mini, it.points, 'trace-itineraire');
      C.carte.extremites(mini, it.points);
      C.carte.cadrer(mini, it.points, 16);
      const curseur = L.circleMarker([it.points[0].lat, it.points[0].lon], { radius: 7, className: 'pos-curseur', interactive: false });
      C.ui.profil(racine.querySelector('[data-profil]'), it.points, {
        surCurseur: i => { if (i == null) { mini.removeLayer(curseur); return; } curseur.setLatLng([it.points[i].lat, it.points[i].lon]); if (!mini.hasLayer(curseur)) curseur.addTo(mini); }
      });

      const bAlt = racine.querySelector('[data-altitudes]');
      if (bAlt) bAlt.onclick = async () => {
        bAlt.disabled = true;
        try {
          await C.ign.completerAltitudes(it.points, (f, t) => { bAlt.textContent = `Altitudes : ${Math.round(f / t * 100)} %`; });
          await C.enregistrerItineraire(it); A.toast('Altitudes ajoutées.'); A.router();
        } catch (e) { A.toast(e.message); bAlt.disabled = false; }
      };
      racine.querySelector('[data-zone]').onclick = () => {
        if (zone) { location.hash = '#/zones'; return; }
        C.ui.proposerZone({ nom: it.nom, itineraire_id: it.id, bbox: g().cadre(it.points, K.ZONE_MARGE_M) });
      };
      racine.querySelector('[data-epingle]').onclick = async () => { await C.regler({ prochaine: epingle ? null : it.id }); A.toast(epingle ? 'Rando retirée de l’accueil.' : 'C’est ta prochaine rando !'); A.router(); };
      racine.querySelector('[data-gpx]').onclick = () => C.gpx.exporter(it.nom, it.points, it.description);
      racine.querySelector('[data-renommer]').onclick = async () => {
        const nom = await A.demander('Renommer', "Nom de l'itinéraire", it.nom, 80);
        if (nom) { it.nom = nom; await C.enregistrerItineraire(it); A.router(); }
      };
      racine.querySelector('[data-supprimer]').onclick = async () => {
        if (!await A.confirmer('Supprimer cet itinéraire ?', `« ${it.nom} » sera retiré. Ses sorties et sa carte hors ligne restent.`, 'Supprimer', true)) return;
        const annuler = await C.supprimerItineraire(it.id);
        location.hash = '#/itineraires';
        A.toast('Itinéraire supprimé.', { libelle: 'Annuler', faire: async () => { await annuler(); location.hash = '#/itineraire/' + encodeURIComponent(it.id); } });
      };
      return () => mini.remove();
    }
  };
})();
