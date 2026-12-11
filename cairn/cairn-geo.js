/* cairn-geo.js — Cairn : calculs sur les traces (distances, dénivelés lissés, durée de Naismith, écart à la trace,
   densification, simplification, cadres) et mise en forme des nombres. Sans dépendance. */
(function () {
  'use strict';
  const C = window.cairn = window.cairn || {};
  const g = C.geo = {};
  const R = 6371008.8, RAD = Math.PI / 180;

  g.arrondi = (x, n) => { const f = Math.pow(10, n); return Math.round(Number(x) * f) / f; };

  /** Distance en mètres entre deux points {lat, lon} (haversine). */
  g.distance = function (a, b) {
    const dLat = (b.lat - a.lat) * RAD, dLon = (b.lon - a.lon) * RAD;
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
  };

  /** Distances cumulées (m) le long des points. */
  g.cumuls = function (pts) {
    const c = new Array(pts.length);
    let d = 0;
    for (let i = 0; i < pts.length; i++) { if (i) d += g.distance(pts[i - 1], pts[i]); c[i] = d; }
    return c;
  };

  /** Dénivelés lissés : on ne compte une montée ou une descente qu'au-delà d'un seuil (le bruit du GPS gonfle le D+). */
  g.denivele = function (pts, seuil = 4) {
    let plus = 0, moins = 0, ref = null;
    for (const p of pts) {
      if (p.ele == null || !isFinite(p.ele)) continue;
      if (ref == null) { ref = p.ele; continue; }
      const d = p.ele - ref;
      if (d >= seuil) { plus += d; ref = p.ele; } else if (d <= -seuil) { moins -= d; ref = p.ele; }
    }
    return { plus: Math.round(plus), moins: Math.round(moins) };
  };

  /** Résumé d'une trace : distance (m), dénivelés, altitudes extrêmes, présence d'altitudes. */
  g.resume = function (pts) {
    const c = pts.length ? g.cumuls(pts) : [0];
    const eles = pts.map(p => p.ele).filter(e => e != null && isFinite(e));
    return {
      distance: Math.round(c[c.length - 1] || 0),
      denivele: g.denivele(pts),
      alt_min: eles.length ? Math.round(Math.min(...eles)) : null,
      alt_max: eles.length ? Math.round(Math.max(...eles)) : null,
      altitudes: pts.length ? eles.length / pts.length : 0
    };
  };

  /** Règle de Naismith : 5 km/h + 1 h par 600 m de montée, multipliée par le rythme. Renvoie des minutes (pauses non comprises). */
  g.RYTHMES = { famille: { nom: 'Famille', facteur: 1.5 }, normal: { nom: 'Normal', facteur: 1 }, sportif: { nom: 'Sportif', facteur: 0.8 } };
  g.naismith = function (distanceM, dPlus, rythme) {
    const h = distanceM / 5000 + (dPlus || 0) / 600;
    return Math.round(h * 60 * ((g.RYTHMES[rythme] || g.RYTHMES.normal).facteur));
  };

  /* ---------- Projection locale (mètres) pour l'écart à la trace ---------- */
  function versXY(p, ref) { return { x: (p.lon - ref.lon) * RAD * R * Math.cos(ref.lat * RAD), y: (p.lat - ref.lat) * RAD * R }; }

  /** Point le plus proche sur le segment [a, b] depuis p : { d (m), t (0–1) }. */
  g.versSegment = function (p, a, b) {
    const A = versXY(a, p), B = versXY(b, p);
    const dx = B.x - A.x, dy = B.y - A.y, l2 = dx * dx + dy * dy;
    let t = l2 ? -(A.x * dx + A.y * dy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    const x = A.x + t * dx, y = A.y + t * dy;
    return { d: Math.sqrt(x * x + y * y), t };
  };

  /** Position sur la trace : segment le plus proche (en cherchant d'abord autour du dernier segment connu, pour les boucles et les allers-retours).
      Renvoie { ecart (m), index, fait (m le long de la trace) }. */
  g.surTrace = function (p, pts, cumuls, dernier) {
    const chercher = (de, a) => {
      let mieux = null;
      for (let i = Math.max(0, de); i < Math.min(pts.length - 1, a); i++) {
        const r = g.versSegment(p, pts[i], pts[i + 1]);
        if (!mieux || r.d < mieux.d) mieux = { d: r.d, i, t: r.t };
      }
      return mieux;
    };
    let m = dernier != null ? chercher(dernier - 20, dernier + 200) : null;
    if (!m || m.d > 60) { const tout = chercher(0, pts.length); if (!m || (tout && tout.d < m.d - 20)) m = tout; }
    if (!m) return { ecart: Infinity, index: 0, fait: 0 };
    const seg = cumuls[m.i + 1] - cumuls[m.i];
    return { ecart: m.d, index: m.i, fait: cumuls[m.i] + seg * m.t };
  };

  /** Ajoute des points intermédiaires tous les « pas » mètres (tracé à la main → profil). */
  g.densifier = function (reperes, pas = 25) {
    const out = [];
    for (let i = 0; i < reperes.length; i++) {
      const a = reperes[i];
      out.push({ lat: a.lat, lon: a.lon, ele: null });
      if (i === reperes.length - 1) break;
      const b = reperes[i + 1], d = g.distance(a, b), n = Math.floor(d / pas);
      for (let k = 1; k < n; k++) { const t = k / n; out.push({ lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t, ele: null }); }
    }
    return out;
  };

  /** Simplification de Douglas-Peucker (tolérance en mètres), pour les GPX très longs. */
  g.simplifier = function (pts, tol = 3) {
    if (pts.length < 3) return pts.slice();
    const garder = new Uint8Array(pts.length); garder[0] = garder[pts.length - 1] = 1;
    const pile = [[0, pts.length - 1]];
    while (pile.length) {
      const [d, f] = pile.pop();
      let max = 0, idx = -1;
      for (let i = d + 1; i < f; i++) { const r = g.versSegment(pts[i], pts[d], pts[f]).d; if (r > max) { max = r; idx = i; } }
      if (max > tol && idx > 0) { garder[idx] = 1; pile.push([d, idx], [idx, f]); }
    }
    return pts.filter((_, i) => garder[i]);
  };

  /** Cadre [ouest, sud, est, nord], élargi de « marge » mètres. */
  g.cadre = function (pts, marge = 0) {
    let o = 180, s = 90, e = -180, n = -90;
    for (const p of pts) { o = Math.min(o, p.lon); e = Math.max(e, p.lon); s = Math.min(s, p.lat); n = Math.max(n, p.lat); }
    const dLat = marge / (RAD * R), dLon = marge / (RAD * R * Math.cos(((s + n) / 2) * RAD));
    return [o - dLon, s - dLat, e + dLon, n + dLat];
  };

  /* ---------- Mise en forme ---------- */
  const nb = (x, d) => x.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });
  g.km = m => m == null ? '–' : m < 1000 ? `${Math.round(m)} m` : `${nb(m / 1000, m < 10000 ? 1 : 0)} km`;
  g.metres = m => m == null ? '–' : `${nb(Math.round(m), 0)} m`;
  g.duree = min => { if (min == null || !isFinite(min)) return '–'; min = Math.round(min); const h = Math.floor(min / 60), m = min % 60; return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`; };
  g.chrono = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return `${h}:${String(m).padStart(2, '0')}:${String(x).padStart(2, '0')}`; };
  g.vitesse = (m, s) => s > 0 ? `${nb(m / s * 3.6, 1)} km/h` : '–';
  g.date = iso => iso ? new Date(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
  g.dateLongue = iso => iso ? new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
  g.heure = iso => iso ? new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '';
  g.octets = o => o < 1e6 ? `${nb(o / 1e3, 0)} Ko` : o < 1e9 ? `${nb(o / 1e6, 1)} Mo` : `${nb(o / 1e9, 2)} Go`;
})();
