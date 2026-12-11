/* cairn-carte.js — Cairn : cartes Leaflet 1.9.4 (lib/leaflet, copié tel quel) sur les fonds de l'IGN.
   Couleurs des tracés par classes CSS (style.css, variables de la charte) : aucune couleur en dur ici. */
(function () {
  'use strict';
  const C = window.cairn = window.cairn || {};
  const carte = C.carte = {};
  const K = window.CAIRN_CONFIG;

  const CoucheIGN = L.TileLayer.extend({
    getTileUrl(c) { return C.ign.urlTuile(this.options.fond, c.z, c.x, c.y); }
  });
  const couche = fond => new CoucheIGN('', {
    fond, maxZoom: 18, maxNativeZoom: K.FONDS[fond].zoomMax, minZoom: 5, tileSize: 256, keepBuffer: 3,
    attribution: '© <a href="https://www.ign.fr/" rel="noopener" target="_blank">IGN</a> · Licence Ouverte'
  });

  /** Crée une carte dans el. options : { fond, statique, centre:[lat,lon], zoom } */
  carte.creer = function (el, options = {}) {
    const fond = options.fond || C.reglages().fond || 'plan';
    const m = L.map(el, {
      zoomControl: !options.statique, attributionControl: true, dragging: !options.statique, scrollWheelZoom: !options.statique,
      touchZoom: !options.statique, doubleClickZoom: !options.statique, boxZoom: false, keyboard: !options.statique, tap: false,
      center: options.centre || [46.6, 2.4], zoom: options.zoom || 6, zoomSnap: 0.5
    });
    m.attributionControl.setPrefix('<a href="https://leafletjs.com" rel="noopener" target="_blank">Leaflet</a>');
    if (!options.statique) L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(m);
    m._cairnFond = fond;
    m._cairnCouche = couche(fond).addTo(m);
    // Le conteneur peut changer de taille (écran qui s'affiche) : on recalcule
    setTimeout(() => m.invalidateSize(), 50);
    return m;
  };
  /** Change de fond (plan ↔ photos) ; renvoie le nouveau fond. */
  carte.basculer = function (m) {
    const fond = m._cairnFond === 'plan' ? 'photo' : 'plan';
    m.removeLayer(m._cairnCouche);
    m._cairnCouche = couche(fond).addTo(m);
    m._cairnFond = fond;
    m.getContainer().classList.toggle('fond-photo', fond === 'photo');
    return fond;
  };
  carte.nomFond = fond => K.FONDS[fond].nom;

  /** Trace une ligne (classe : trace-itineraire, trace-sortie, trace-faite). */
  carte.ligne = (m, points, classe) => L.polyline(points.map(p => [p.lat, p.lon]), { className: classe || 'trace-itineraire', weight: 5, opacity: 1, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(m);
  carte.cadrer = (m, points, marge) => { if (points.length) m.fitBounds(L.latLngBounds(points.map(p => [p.lat, p.lon])), { padding: [marge || 28, marge || 28], maxZoom: 16 }); };
  /** Repères de départ et d'arrivée. */
  carte.extremites = function (m, points) {
    if (points.length < 2) return [];
    const a = points[0], b = points[points.length - 1];
    const boucle = C.geo.distance(a, b) < 40;
    const l = [L.marker([a.lat, a.lon], { icon: L.divIcon({ className: 'repere repere-depart', html: boucle ? '⟲' : 'D', iconSize: [28, 28] }), keyboard: false, interactive: false, title: 'Départ' }).addTo(m)];
    if (!boucle) l.push(L.marker([b.lat, b.lon], { icon: L.divIcon({ className: 'repere repere-arrivee', html: 'A', iconSize: [28, 28] }), keyboard: false, interactive: false, title: 'Arrivée' }).addTo(m));
    return l;
  };

  /** Point « ma position » avec cercle de précision. Renvoie { maj(p), retirer() }. */
  carte.position = function (m) {
    let point = null, cercle = null;
    return {
      maj(p) {
        const ll = [p.lat, p.lon];
        if (!point) {
          cercle = L.circle(ll, { radius: p.precision || 20, className: 'pos-precision', weight: 1, interactive: false }).addTo(m);
          point = L.marker(ll, { icon: L.divIcon({ className: 'pos-point', iconSize: [22, 22] }), keyboard: false, interactive: false, zIndexOffset: 1000, title: 'Ma position' }).addTo(m);
        } else { point.setLatLng(ll); cercle.setLatLng(ll); cercle.setRadius(p.precision || 20); }
      },
      retirer() { if (point) { m.removeLayer(point); m.removeLayer(cercle); point = cercle = null; } }
    };
  };

  /** Cadre affiché [ouest, sud, est, nord]. */
  carte.cadreVu = m => { const b = m.getBounds(); return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()]; };
})();
