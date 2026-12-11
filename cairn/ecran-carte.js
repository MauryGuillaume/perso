/* ecran-carte.js — Cairn : Carte IGN (plan ou photos), itinéraires, ma position, tracé point par point, zone hors ligne.
   Adresses : #/carte · #/carte/<id> · #/carte/trace · #/carte/trace/<id> (modifier un tracé à la main). */
(function () {
  'use strict';
  const C = window.cairn, A = window.appli;
  const g = () => C.geo;
  const K = window.CAIRN_CONFIG;
  const E = window.ECRANS_APP = window.ECRANS_APP || {};
  let derniereVue = null;      // centre et zoom gardés d'une visite à l'autre
  let brouillon = null;        // tracé en cours { id?, nom?, reperes[] } gardé si on change d'onglet

  E.carte = {
    titre: 'Carte', onglet: 'Carte', icone: 'carte', plein: true,
    async rendre(racine, params) {
      const tour = A.tour();
      const modeTrace = params[0] === 'trace';
      const idChoisi = modeTrace ? params[1] : params[0];
      const [its, zones] = await Promise.all([C.itineraires(), C.zones()]);
      if (A.tour() !== tour) return;
      let choisi = its.find(i => i.id === idChoisi) || null;
      if (!choisi && !modeTrace) choisi = await C.prochaine();
      if (modeTrace) {
        if (idChoisi && (!brouillon || brouillon.id !== idChoisi)) {
          const it = its.find(i => i.id === idChoisi);
          brouillon = it ? { id: it.id, nom: it.nom, cree_le: it.cree_le, reperes: (it.reperes || g().simplifier(it.points, 15)).map(p => ({ lat: p.lat, lon: p.lon })) } : null;
        }
        if (!brouillon || (!idChoisi && brouillon.id)) brouillon = { reperes: [] };
      }

      racine.innerHTML = `<h1 class="sr">${modeTrace ? 'Tracer un itinéraire' : 'Carte'}</h1>
        <div class="carte-ecran">
          <div class="carte-leaflet" data-carte role="region" aria-label="Carte IGN"></div>
          <div class="carte-outils">
            <button type="button" class="btn-rond" data-fond aria-label="Changer de fond de carte" title="Fond de carte">${A.icone('couches')}</button>
            <button type="button" class="btn-rond" data-localiser aria-label="Me localiser" title="Me localiser">${A.icone('viseur')}</button>
            ${modeTrace ? '' : `<button type="button" class="btn-rond" data-zone aria-label="Télécharger cette zone pour le hors ligne" title="Hors ligne">${A.icone('zone')}</button>
            <a class="btn-rond" href="#/carte/trace" aria-label="Tracer un itinéraire" title="Tracer">${A.icone('crayon')}</a>`}
          </div>
          <div class="carte-panneau" data-panneau></div>
        </div>`;
      const m = C.carte.creer(racine.querySelector('[data-carte]'));
      const pos = C.carte.position(m);
      const couches = [];
      const panneau = racine.querySelector('[data-panneau]');

      /* ---------- Itinéraires affichés ---------- */
      function dessiner() {
        couches.splice(0).forEach(c => m.removeLayer(c));
        if (modeTrace) return;
        its.forEach(it => {
          if (choisi && it.id === choisi.id) return;
          const l = L.polyline(it.points.map(p => [p.lat, p.lon]), { className: 'trace-autre', weight: 5, interactive: true }).addTo(m);
          l.on('click', () => { choisi = it; dessiner(); panneauItineraire(); });
          couches.push(l);
        });
        if (choisi) { couches.push(C.carte.ligne(m, choisi.points, 'trace-itineraire')); couches.push(...C.carte.extremites(m, choisi.points)); }
      }
      function panneauItineraire() {
        if (!choisi) {
          panneau.innerHTML = `<div class="carte panneau-carte"><p class="doux">Importe un GPX ou trace ton itinéraire, il s'affichera ici.</p>
            <div class="actions"><a class="btn" href="#/carte/trace">${A.icone('crayon')}Tracer</a><a class="btn btn-secondaire" href="#/itineraires">${A.icone('importer')}Importer</a></div></div>`;
          return;
        }
        const hl = C.ign.zonePour(zones, choisi);
        panneau.innerHTML = `<div class="carte panneau-carte">
          <a class="it-nom" href="#/itineraire/${encodeURIComponent(choisi.id)}">${A.esc(choisi.nom)}</a>
          <span class="it-chiffres">${A.icone('sport')}<b>${g().km(choisi.distance)}</b><span aria-hidden="true">·</span>${A.icone('montagne')}<b>${choisi.denivele.plus} m</b><span aria-hidden="true">·</span>${A.icone('horloge')}<b>${g().duree(choisi.duree_estimee)}</b>${hl ? '<span class="pastille pastille-2">Hors ligne</span>' : ''}</span>
          <div class="actions"><a class="btn" href="#/rando/${encodeURIComponent(choisi.id)}">${A.icone('jouer')}Démarrer</a><a class="btn btn-secondaire" href="#/itineraire/${encodeURIComponent(choisi.id)}">Profil et détails</a></div></div>`;
      }

      /* ---------- Tracé point par point ---------- */
      let ligneTrace = null; const marqueurs = [];
      function majTrace() {
        const pts = brouillon.reperes;
        if (ligneTrace) ligneTrace.setLatLngs(pts.map(p => [p.lat, p.lon]));
        let d = 0; for (let i = 1; i < pts.length; i++) d += g().distance(pts[i - 1], pts[i]);
        const boucle = pts.length > 2 && g().distance(pts[0], pts[pts.length - 1]) < 1;
        panneau.innerHTML = `<div class="carte panneau-carte">
          <p class="trace-etat" aria-live="polite"><b>${pts.length} point${pts.length > 1 ? 's' : ''}</b> · ${g().km(d)}${pts.length < 2 ? ' · Touche la carte pour poser tes points.' : ''}</p>
          <div class="actions actions-trace">
            <button type="button" class="btn btn-secondaire btn-petit" data-annuler ${pts.length ? '' : 'disabled'}>${A.icone('annuler')}Annuler</button>
            <button type="button" class="btn btn-secondaire btn-petit" data-boucler ${pts.length > 2 && !boucle ? '' : 'disabled'}>${A.icone('boucle')}Boucler</button>
            <button type="button" class="btn btn-discret btn-petit" data-effacer ${pts.length ? '' : 'disabled'}>${A.icone('corbeille')}Effacer</button>
            <button type="button" class="btn btn-petit" data-enregistrer ${pts.length > 1 ? '' : 'disabled'}>${A.icone('enregistrer')}Enregistrer</button>
          </div></div>`;
        panneau.querySelector('[data-annuler]').onclick = () => { brouillon.reperes.pop(); reconstruire(); };
        panneau.querySelector('[data-boucler]').onclick = () => { brouillon.reperes.push(Object.assign({}, brouillon.reperes[0])); reconstruire(); };
        panneau.querySelector('[data-effacer]').onclick = async () => { if (await A.confirmer('Effacer le tracé ?', 'Tous les points posés seront retirés.', 'Effacer', true)) { brouillon.reperes = []; reconstruire(); } };
        panneau.querySelector('[data-enregistrer]').onclick = enregistrer;
      }
      function reconstruire() {
        marqueurs.splice(0).forEach(mk => m.removeLayer(mk));
        brouillon.reperes.forEach((p, i) => {
          const mk = L.marker([p.lat, p.lon], { draggable: true, keyboard: false, title: `Point ${i + 1} (glisse pour déplacer)`,
            icon: L.divIcon({ className: 'repere-trace' + (i === 0 ? ' repere-premier' : ''), iconSize: [22, 22] }) }).addTo(m);
          mk.on('drag', e => { const ll = e.target.getLatLng(); brouillon.reperes[i] = { lat: ll.lat, lon: ll.lng }; ligneTrace.setLatLngs(brouillon.reperes.map(q => [q.lat, q.lon])); });
          mk.on('dragend', majTrace);
          marqueurs.push(mk);
        });
        majTrace();
      }
      async function enregistrer() {
        const nomDefaut = brouillon.nom || `Mon tracé du ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
        const nom = await A.demander('Enregistrer le tracé', "Nom de l'itinéraire", nomDefaut, 80);
        if (!nom) return;
        const b = panneau.querySelector('[data-enregistrer]'); if (b) b.disabled = true;
        const points = g().densifier(brouillon.reperes, 25);
        try { A.toast('Altitudes demandées à l’IGN…'); await C.ign.completerAltitudes(points); } catch (e) { A.toast(e.message); }
        try {
          const it = await C.enregistrerItineraire({ id: brouillon.id, cree_le: brouillon.cree_le, nom, points, reperes: brouillon.reperes, source: 'trace' });
          brouillon = null;
          A.toast('Itinéraire enregistré. Bien joué !');
          location.hash = '#/itineraire/' + encodeURIComponent(it.id);
        } catch (e) { A.toast(e.message); if (b) b.disabled = false; }
      }

      /* ---------- Vue de départ ---------- */
      if (modeTrace) {
        ligneTrace = L.polyline([], { className: 'trace-encours', weight: 4, dashArray: '2 8', interactive: false }).addTo(m);
        m.on('click', e => { brouillon.reperes.push({ lat: e.latlng.lat, lon: e.latlng.lng }); reconstruire(); });
        reconstruire();
        if (brouillon.reperes.length > 1) C.carte.cadrer(m, brouillon.reperes, 40);
        else if (derniereVue) m.setView(derniereVue.centre, derniereVue.zoom);
        else C.gps.une().then(p => m.setView([p.lat, p.lon], 14)).catch(() => {});
        if (!brouillon.reperes.length) A.toast('Touche la carte pour poser ton départ.');
      } else {
        dessiner(); panneauItineraire();
        if (idChoisi && choisi) C.carte.cadrer(m, choisi.points, 40);
        else if (derniereVue) m.setView(derniereVue.centre, derniereVue.zoom);
        else if (choisi) C.carte.cadrer(m, choisi.points, 40);
        else C.gps.une().then(p => { pos.maj(p); m.setView([p.lat, p.lon], 14); }).catch(() => {});
      }

      /* ---------- Outils ---------- */
      const bFond = racine.querySelector('[data-fond]');
      bFond.onclick = () => { const f = C.carte.basculer(m); C.regler({ fond: f }); A.toast(C.carte.nomFond(f)); };
      racine.querySelector('[data-localiser]').onclick = async () => {
        try { const p = await C.gps.une(); pos.maj(p); m.setView([p.lat, p.lon], Math.max(m.getZoom(), 15)); } catch (e) { A.toast(e.message); }
      };
      const bZone = racine.querySelector('[data-zone]');
      if (bZone) bZone.onclick = () => {
        const vu = C.carte.cadreVu(m);
        const surChoisi = choisi && m.getBounds().intersects(L.latLngBounds(choisi.points.map(p => [p.lat, p.lon])));
        C.ui.proposerZone(surChoisi
          ? { nom: choisi.nom, itineraire_id: choisi.id, bbox: g().cadre(choisi.points, K.ZONE_MARGE_M) }
          : { nom: `Zone du ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`, itineraire_id: null, bbox: vu });
      };

      return () => { derniereVue = { centre: m.getCenter(), zoom: m.getZoom() }; m.remove(); };
    }
  };
})();
