/* soleilis-calculs.js — Soleilis : soleil, lune et heures, tout calculé sur le téléphone avec SunCalc (lib/suncalc.js).
   Définitions : heure dorée = soleil entre −4° et +6° ; heure bleue = entre −6° et −4° ; nuit noire = sous −18°.
   Les heures sont calculées et affichées à l'heure du lieu (fuseau IANA du lieu). */
(function () {
  'use strict';
  const S = window.soleilis = window.soleilis || {};
  const SC = window.SunCalc;
  const DEG = 180 / Math.PI, MIN = 60000, HEURE = 3600000, JOUR = 86400000;

  /* ---------- Fuseaux horaires ---------- */
  const formats = {};
  function parties(t, tz) {
    const f = formats[tz] || (formats[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short' }));
    const o = {};
    f.formatToParts(new Date(t)).forEach(p => { o[p.type] = p.value; });
    return { a: +o.year, m: +o.month, j: +o.day, h: +o.hour % 24, mi: +o.minute, s: +o.second };
  }
  const decalage = (t, tz) => { const p = parties(t, tz); return Date.UTC(p.a, p.m - 1, p.j, p.h, p.mi, p.s) - Math.floor(t / 1000) * 1000; };
  /** Instant (ms) de minuit du jour a-m-j dans le fuseau tz. */
  function minuit(a, m, j, tz) {
    const base = Date.UTC(a, m - 1, j);
    let t = base - decalage(base, tz);
    t = base - decalage(t, tz);
    return t;
  }
  const deux = n => String(n).padStart(2, '0');
  const cleDe = (a, m, j) => { const d = new Date(Date.UTC(a, m - 1, j)); return `${d.getUTCFullYear()}-${deux(d.getUTCMonth() + 1)}-${deux(d.getUTCDate())}`; };
  /** Clé AAAA-MM-JJ du jour de l'instant t dans le fuseau tz. */
  S.jourDe = (t, tz) => { const p = parties(t, tz); return cleDe(p.a, p.m, p.j); };
  S.decalerJour = (cle, n) => { const [a, m, j] = cle.split('-').map(Number); return cleDe(a, m, j + n); };
  S.cleValide = cle => /^\d{4}-\d{2}-\d{2}$/.test(cle || '') && !isNaN(Date.parse(cle + 'T00:00:00Z'));
  S.fuseauAppareil = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Paris'; } catch (e) { return 'Europe/Paris'; } };
  S.fuseauValide = tz => { try { new Intl.DateTimeFormat('fr-FR', { timeZone: tz }); return true; } catch (e) { return false; } };

  /* ---------- Mise en forme ---------- */
  const fmt = {};
  const intl = (cle, opts) => fmt[cle] || (fmt[cle] = new Intl.DateTimeFormat('fr-FR', opts));
  S.heure = (t, tz) => (t == null || isNaN(t)) ? '—' : intl('h' + tz, { hour: '2-digit', minute: '2-digit', timeZone: tz }).format(new Date(t));
  S.dateLongue = (cle) => { const [a, m, j] = cle.split('-').map(Number); return intl('dl', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(a, m - 1, j, 12))); };
  S.dateCourte = (t, tz) => intl('dc' + tz, { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz }).format(new Date(t));
  S.moisLong = (a, m) => intl('ml', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(a, m - 1, 15)));
  S.duree = ms => {
    const min = Math.round(Math.abs(ms) / MIN), h = Math.floor(min / 60), r = min % 60;
    return h ? `${h} h${r ? ' ' + deux(r) : ''}` : `${r} min`;
  };
  S.dans = ms => ms < MIN ? 'maintenant' : 'dans ' + S.duree(ms);
  const POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
  S.cardinal = deg => POINTS[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16];
  S.degres = deg => `${Math.round(((deg % 360) + 360) % 360)}°`;
  S.coord = (lat, lon) => `${Math.abs(lat).toFixed(3).replace('.', ',')}° ${lat >= 0 ? 'N' : 'S'} · ${Math.abs(lon).toFixed(3).replace('.', ',')}° ${lon >= 0 ? 'E' : 'O'}`;

  /* ---------- Positions (azimut en degrés depuis le nord, sens horaire) ---------- */
  S.soleil = (t, lat, lon) => { const p = SC.getPosition(new Date(t), lat, lon); return { azimut: (p.azimuth * DEG + 180 + 360) % 360, hauteur: p.altitude * DEG }; };
  S.lune = (t, lat, lon) => { const p = SC.getMoonPosition(new Date(t), lat, lon); return { azimut: (p.azimuth * DEG + 180 + 360) % 360, hauteur: p.altitude * DEG }; };

  /** Instants où f(t) franchit le seuil entre t0 et t1 (échantillons de 5 min, affinés à la seconde). */
  function croisements(f, seuil, t0, t1) {
    const pas = 5 * MIN, res = [];
    let ta = t0, va = f(ta) - seuil;
    for (let tb = t0 + pas; ta < t1; tb += pas) {
      if (tb > t1) tb = t1;
      const vb = f(tb) - seuil;
      if ((va < 0) !== (vb < 0)) {
        let a = ta, b = tb, fa = va;
        for (let i = 0; i < 12; i++) { const c = (a + b) / 2, fc = f(c) - seuil; if ((fa < 0) === (fc < 0)) { a = c; fa = fc; } else b = c; }
        res.push({ t: Math.round((a + b) / 2), monte: va < 0 });
      }
      ta = tb; va = vb;
      if (tb === t1) break;
    }
    return res;
  }

  /* ---------- Une journée en un lieu ---------- */
  const PHASES = [[0, 'Nouvelle lune'], [0.25, 'Premier quartier'], [0.5, 'Pleine lune'], [0.75, 'Dernier quartier']];
  S.nomPhase = phase => {
    const p = ((phase % 1) + 1) % 1, fen = 0.034; // environ un jour de part et d'autre
    for (const [v, nom] of PHASES) if (Math.abs(p - v) < fen || Math.abs(p - v - 1) < fen) return nom;
    if (p < 0.25) return 'Premier croissant';
    if (p < 0.5) return 'Gibbeuse croissante';
    if (p < 0.75) return 'Gibbeuse décroissante';
    return 'Dernier croissant';
  };

  const cache = new Map();
  /** Tout ce qu'il faut savoir d'un jour (clé AAAA-MM-JJ) pour un lieu { latitude, longitude, fuseau }. */
  S.journee = function (lieu, cle) {
    const lat = lieu.latitude, lon = lieu.longitude, tz = lieu.fuseau;
    const id = [lat.toFixed(4), lon.toFixed(4), tz, cle].join('|');
    if (cache.has(id)) return cache.get(id);
    const [a, m, j] = cle.split('-').map(Number);
    const t0 = minuit(a, m, j, tz), t1 = minuit(a, m, j + 1, tz);
    const haut = t => S.soleil(t, lat, lon).hauteur;
    const passages = seuil => croisements(haut, seuil, t0, t1);

    // Lever, coucher et durée du jour (soleil à −0,833° : réfraction et rayon du disque)
    const horizon = passages(-0.833);
    const lever = horizon.find(c => c.monte), coucher = [...horizon].reverse().find(c => !c.monte);
    let jour = 0, debut = haut(t0) > -0.833 ? t0 : null;
    horizon.forEach(c => { if (c.monte) debut = c.t; else if (debut != null) { jour += c.t - debut; debut = null; } });
    if (debut != null) jour += t1 - debut;
    const etat = horizon.length ? 'normal' : (haut(t0 + (t1 - t0) / 2) > -0.833 ? 'jour-polaire' : 'nuit-polaire');

    // Midi solaire : hauteur maximale
    const midi = SC.getTimes(new Date(Date.UTC(a, m - 1, j, 12) - lon * 240000), lat, lon).solarNoon.getTime();
    const hauteurMidi = haut(midi);

    // Bandes de la frise et moments (bleue, dorée), au fil des seuils −18, −6, −4, +6
    const categorie = h => h < -18 ? 'nuit' : h < -6 ? 'crepuscule' : h < -4 ? 'bleue' : h < 6 ? 'doree' : 'jour';
    const bords = [-18, -6, -4, 6].flatMap(s => passages(s).map(c => c.t)).sort((x, y) => x - y);
    const bandes = [];
    let prec = t0;
    [...bords, t1].forEach(t => {
      if (t <= prec) return;
      const cat = categorie(haut((prec + t) / 2));
      const der = bandes[bandes.length - 1];
      if (der && der.type === cat) der.fin = t; else bandes.push({ type: cat, debut: prec, fin: t });
      prec = t;
    });
    const moments = bandes.filter(b => b.type === 'bleue' || b.type === 'doree').map(b => ({ ...b, matin: (b.debut + b.fin) / 2 < midi }));
    const nuitNoire = passages(-18).find(c => !c.monte);
    const finNuitNoire = passages(-18).find(c => c.monte);

    // Lune : lever, coucher (0,133°, comme SunCalc), illumination à midi du jour
    const hautLune = t => S.lune(t, lat, lon).hauteur;
    const lunePass = croisements(hautLune, 0.133, t0, t1);
    const illu = SC.getMoonIllumination(new Date(midi));
    const res = {
      cle, t0, t1, fuseau: tz, etat, lever: lever && lever.t, coucher: coucher && coucher.t, dureeJour: jour, midi, hauteurMidi,
      bandes, moments, nuitNoire: nuitNoire && nuitNoire.t, finNuitNoire: finNuitNoire && finNuitNoire.t,
      lune: { lever: (lunePass.find(c => c.monte) || {}).t, coucher: (lunePass.find(c => !c.monte) || {}).t, phase: illu.phase, fraction: illu.fraction, nom: S.nomPhase(illu.phase) },
      azLever: lever ? S.soleil(lever.t, lat, lon).azimut : null, azCoucher: coucher ? S.soleil(coucher.t, lat, lon).azimut : null
    };
    if (cache.size > 400) cache.clear();
    cache.set(id, res);
    return res;
  };

  /* ---------- Phases à venir (Meeus, « Astronomical Algorithms », chap. 49 : précision de l'ordre de la minute) ---------- */
  function instantPhase(k) {
    const r = Math.PI / 180, T = k / 1236.85, q = ((k % 1) + 1) % 1;
    let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T * T * T + 0.00000000073 * T * T * T * T;
    const E = 1 - 0.002516 * T - 0.0000074 * T * T;
    const M = (2.5534 + 29.1053567 * k - 0.0000014 * T * T - 0.00000011 * T * T * T) * r;
    const Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T * T + 0.00001238 * T * T * T - 0.000000058 * T * T * T * T) * r;
    const F = (160.7108 + 390.67050284 * k - 0.0016118 * T * T - 0.00000227 * T * T * T + 0.000000011 * T * T * T * T) * r;
    const O = (124.7746 - 1.56375588 * k + 0.0020672 * T * T + 0.00000215 * T * T * T) * r;
    const sin = Math.sin, cos = Math.cos;
    if (q < 0.01 || Math.abs(q - 0.5) < 0.01) {
      const plein = q > 0.25;
      jde += (plein ? -0.40614 : -0.40720) * sin(Mp) + (plein ? 0.17302 : 0.17241) * E * sin(M) + (plein ? 0.01614 : 0.01608) * sin(2 * Mp)
        + (plein ? 0.01043 : 0.01039) * sin(2 * F) + (plein ? 0.00734 : 0.00739) * E * sin(Mp - M) - (plein ? 0.00515 : 0.00514) * E * sin(Mp + M)
        + (plein ? 0.00209 : 0.00208) * E * E * sin(2 * M) - 0.00111 * sin(Mp - 2 * F) - 0.00057 * sin(Mp + 2 * F) + 0.00056 * E * sin(2 * Mp + M)
        - 0.00042 * sin(3 * Mp) + 0.00042 * E * sin(M + 2 * F) + 0.00038 * E * sin(M - 2 * F) - 0.00024 * E * sin(2 * Mp - M) - 0.00017 * sin(O)
        - 0.00007 * sin(Mp + 2 * M) + 0.00004 * sin(2 * Mp - 2 * F) + 0.00004 * sin(3 * M) + 0.00003 * sin(Mp + M - 2 * F) + 0.00003 * sin(2 * Mp + 2 * F)
        - 0.00003 * sin(Mp + M + 2 * F) + 0.00003 * sin(Mp - M + 2 * F) - 0.00002 * sin(Mp - M - 2 * F) - 0.00002 * sin(3 * Mp + M) + 0.00002 * sin(4 * Mp);
    } else {
      jde += -0.62801 * sin(Mp) + 0.17172 * E * sin(M) - 0.01183 * E * sin(Mp + M) + 0.00862 * sin(2 * Mp) + 0.00804 * sin(2 * F) + 0.00454 * E * sin(Mp - M)
        + 0.00204 * E * E * sin(2 * M) - 0.0018 * sin(Mp - 2 * F) - 0.0007 * sin(Mp + 2 * F) - 0.0004 * sin(3 * Mp) - 0.00034 * E * sin(2 * Mp - M)
        + 0.00032 * E * sin(M + 2 * F) + 0.00032 * E * sin(M - 2 * F) - 0.00028 * E * E * sin(Mp + 2 * M) + 0.00027 * E * sin(2 * Mp + M) - 0.00017 * sin(O)
        - 0.00005 * sin(Mp - M - 2 * F) + 0.00004 * sin(2 * Mp + 2 * F) - 0.00004 * sin(Mp + M + 2 * F) + 0.00004 * sin(Mp - 2 * M) + 0.00003 * sin(Mp + M - 2 * F)
        + 0.00003 * sin(3 * M) + 0.00002 * sin(2 * Mp - 2 * F) + 0.00002 * sin(Mp - M + 2 * F) - 0.00002 * sin(3 * Mp + M);
      const W = 0.00306 - 0.00038 * E * cos(M) + 0.00026 * cos(Mp) - 0.00002 * cos(Mp - M) + 0.00002 * cos(Mp + M) + 0.00002 * cos(2 * F);
      jde += q < 0.5 ? W : -W;
    }
    return Math.round((jde - 2440587.5) * JOUR - 69000); // temps terrestre → temps universel (ΔT ≈ 69 s)
  }
  /** Prochain instant (après t) où la lune atteint la phase cible (0 nouvelle, 0,25, 0,5 pleine, 0,75). */
  S.prochainePhase = function (cible, t) {
    let k = Math.floor((t / JOUR / 365.2425 + 1970 - 2000) * 12.3685) - 2 + cible;
    for (let i = 0; i < 6; i++, k++) { const x = instantPhase(k); if (x > t) return x; }
    return null;
  };
  /** Phases principales d'une période, triées. */
  S.phasesEntre = function (t0, t1) {
    const res = [];
    PHASES.forEach(([v, nom]) => { let t = t0 - 1; for (;;) { t = S.prochainePhase(v, t + 1); if (!t || t >= t1) break; res.push({ t, nom, phase: v }); t += 20 * JOUR; } });
    return res.sort((x, y) => x.t - y.t);
  };

  /* ---------- Dessin de la lune (SVG, classes de style.css) ---------- */
  S.svgLune = function (phase, taille, sud, libelle) {
    const r = 10, c = 12, p = ((phase % 1) + 1) % 1;
    const k = Math.cos(2 * Math.PI * p), rx = Math.abs(k) * r;
    let droite = p < 0.5; // croissante : éclairée à droite (hémisphère nord)
    if (sud) droite = !droite;
    const gibbeuse = k < 0;
    const s1 = droite ? 1 : 0;
    const s2 = droite ? (gibbeuse ? 1 : 0) : (gibbeuse ? 0 : 1);
    const d = `M${c} ${c - r}A${r} ${r} 0 0 ${s1} ${c} ${c + r}A${rx.toFixed(2)} ${r} 0 0 ${s2} ${c} ${c - r}Z`;
    const aria = libelle ? `role="img" aria-label="${libelle}"` : 'aria-hidden="true"';
    return `<svg class="lune" viewBox="0 0 24 24" width="${taille}" height="${taille}" ${aria}><circle class="lune-ombre" cx="${c}" cy="${c}" r="${r}"/>` +
      (p < 0.017 || p > 0.983 ? '' : `<path class="lune-claire" d="${d}"/>`) + '</svg>';
  };

  S.CONSTANTES = { MIN, HEURE, JOUR };
})();
