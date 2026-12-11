/* cairn-gpx.js — Cairn : lecture (trk, rte, wpt) et écriture (GPX 1.1) des fichiers GPX, sans dépendance. */
(function () {
  'use strict';
  const C = window.cairn = window.cairn || {};
  const gpx = C.gpx = {};
  const MAX_POINTS = 5000;

  const enfants = (el, nom) => Array.from(el.getElementsByTagNameNS('*', nom));
  const texte = (el, nom) => { const e = Array.from(el.children).find(x => x.localName === nom); return e ? e.textContent.trim() : ''; };
  function point(el) {
    const lat = parseFloat(el.getAttribute('lat')), lon = parseFloat(el.getAttribute('lon'));
    if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
    const e = parseFloat(texte(el, 'ele'));
    const t = texte(el, 'time');
    return { lat, lon, ele: isFinite(e) ? e : null, t: t || null };
  }

  /** Lit un GPX : renvoie une liste d'itinéraires { nom, points, description } (un par trace ou route). */
  gpx.lire = function (xml, nomFichier) {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length || !doc.documentElement || doc.documentElement.localName !== 'gpx') throw new Error("Ce fichier n'est pas un GPX lisible.");
    const base = (nomFichier || 'Itinéraire').replace(/\.gpx$/i, '').replace(/[_-]+/g, ' ').trim();
    const meta = enfants(doc, 'metadata')[0];
    const nomMeta = meta ? texte(meta, 'name') : '';
    const res = [];
    enfants(doc, 'trk').forEach(trk => {
      const pts = enfants(trk, 'trkpt').map(point).filter(Boolean);
      if (pts.length >= 2) res.push({ nom: texte(trk, 'name') || nomMeta || base, description: texte(trk, 'desc'), points: pts });
    });
    enfants(doc, 'rte').forEach(rte => {
      const pts = enfants(rte, 'rtept').map(point).filter(Boolean);
      if (pts.length >= 2) res.push({ nom: texte(rte, 'name') || nomMeta || base, description: texte(rte, 'desc'), points: pts });
    });
    if (!res.length) {
      const wpts = enfants(doc, 'wpt').map(point).filter(Boolean);
      if (wpts.length >= 2) res.push({ nom: nomMeta || base, description: '', points: wpts });
    }
    if (!res.length) throw new Error("Aucune trace dans ce fichier (il faut au moins 2 points).");
    const noms = new Map();
    res.forEach(r => {
      // Points répétés au même endroit retirés ; traces très longues simplifiées (3 m près)
      r.points = r.points.filter((p, i, l) => !i || p.lat !== l[i - 1].lat || p.lon !== l[i - 1].lon);
      if (r.points.length > MAX_POINTS) { let tol = 2; let s = r.points; while (s.length > MAX_POINTS && tol < 50) { s = C.geo.simplifier(r.points, tol); tol *= 1.6; } r.points = s; }
      const n = noms.get(r.nom) || 0; noms.set(r.nom, n + 1);
      if (n) r.nom += ` (${n + 1})`;
    });
    return res;
  };

  const x = v => String(v == null ? '' : v).replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
  /** Écrit un GPX 1.1 avec une trace (itinéraire ou sortie). */
  gpx.ecrire = function (nom, points, description) {
    const pts = points.map(p => `      <trkpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}">${p.ele != null ? `<ele>${Number(p.ele).toFixed(1)}</ele>` : ''}${p.t ? `<time>${x(new Date(p.t).toISOString())}</time>` : ''}</trkpt>`).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Cairn" xmlns="http://www.topografix.com/GPX/1/1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.topografix.com/GPX/1/1 http://www.topografix.com/GPX/1/1/gpx.xsd">
  <metadata><name>${x(nom)}</name><time>${new Date().toISOString()}</time></metadata>
  <trk>
    <name>${x(nom)}</name>${description ? `\n    <desc>${x(description)}</desc>` : ''}
    <trkseg>
${pts}
    </trkseg>
  </trk>
</gpx>
`;
  };

  /** Exporte un itinéraire ou une sortie en fichier .gpx. */
  gpx.exporter = (nom, points, description) => C.donnerFichier(C.nomFichier(nom) + '.gpx', gpx.ecrire(nom, points, description), 'application/gpx+xml');
})();
