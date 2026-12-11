/* apogee-garde.js — Apogée : fenêtre de garde d'un vin, état du jour (trop jeune, prête, apogée, à boire vite, passée),
   période « à boire » et accords mets-vins (3 plats pour un vin, les vins de la cave pour un plat). Calculs purs, sans stockage. */
(function () {
  'use strict';
  const P = window.apogee = window.apogee || {};
  const G = window.APOGEE_GARDE, AC = window.APOGEE_ACCORDS, K = window.APOGEE_CONFIG;
  const garde = P.garde = {};

  /** Base de la fenêtre : le millésime, ou l'année d'entrée en cave pour un vin sans année (brut sans année, porto tawny…). */
  function anneeBase(v) {
    if (v.millesime) return v.millesime;
    const a = parseInt(String(v.entree_le || '').slice(0, 4), 10);
    return isFinite(a) ? a : new Date().getFullYear();
  }
  /** Durées [début, apogée, fin, style] de la base pour une appellation et une couleur, ou par défaut. */
  garde.durees = function (appellationId, couleur) {
    const a = appellationId ? G.parId(appellationId) : null;
    if (a && a.couleurs[couleur]) return { valeurs: a.couleurs[couleur], source: 'base', appellation: a };
    return { valeurs: G.DEFAUTS[couleur] || G.DEFAUTS.r, source: 'defaut', appellation: a };
  };
  /** Fenêtre en années civiles : { debut, apogee, fin, style, source: 'base' | 'defaut' | 'libre', base }. */
  garde.fenetre = function (v) {
    const base = anneeBase(v);
    const d = garde.durees(v.appellation_id, v.couleur);
    const style = d.valeurs[3];
    if (v.garde_libre) return { debut: v.garde_libre.debut, apogee: v.garde_libre.apogee, fin: v.garde_libre.fin, style, source: 'libre', base };
    const k = v.garde_reglage === 'moins' ? K.REGLAGE_MOINS : v.garde_reglage === 'plus' ? K.REGLAGE_PLUS : 1;
    const [dd, pp, ff] = d.valeurs;
    const debut = base + Math.round(dd * k), apogee = Math.max(debut, base + Math.round(pp * k)), fin = Math.max(apogee, base + Math.round(ff * k));
    return { debut, apogee, fin, style, source: d.source, base };
  };
  garde.style = v => garde.durees(v.appellation_id, v.couleur).valeurs[3];

  const ETATS = {
    passee: { libelle: 'Passée', long: 'Après la fin de garde estimée', classe: 'etat-passee', rang: 0 },
    vite: { libelle: 'À boire vite', long: 'Dernière année de garde', classe: 'etat-vite', rang: 1 },
    apogee: { libelle: 'À son apogée', long: 'Au meilleur de sa forme', classe: 'etat-apogee', rang: 2 },
    prete: { libelle: 'Prête', long: 'Se boit déjà, peut encore gagner', classe: 'etat-prete', rang: 3 },
    jeune: { libelle: 'Trop jeune', long: 'À garder encore', classe: 'etat-jeune', rang: 4 }
  };
  garde.ETATS = ETATS;
  /** Mois restants avant le 31 décembre de l'année de fin (négatif si passée). */
  garde.moisRestants = function (v, date) {
    const d = date || new Date();
    return (v.fin_garde - d.getFullYear()) * 12 + (11 - d.getMonth());
  };
  /** État d'un vin aujourd'hui. */
  garde.etat = function (v, date) {
    const d = date || new Date(), A = d.getFullYear();
    const reste = garde.moisRestants(v, d);
    let code;
    if (reste < 0) code = 'passee';
    else if (reste < K.MOIS_A_BOIRE_VITE) code = 'vite';
    else if (A >= v.apogee) code = 'apogee';
    else if (A >= v.debut_garde) code = 'prete';
    else code = 'jeune';
    return Object.assign({ code }, ETATS[code]);
  };
  /** Tri par urgence : passées puis à boire vite, apogée, prêtes, jeunes ; à égalité, la fin la plus proche d'abord. */
  garde.parUrgence = (a, b) => garde.etat(a).rang - garde.etat(b).rang || a.fin_garde - b.fin_garde || a.apogee - b.apogee;
  /** À boire dans la période (mois) : passées, à boire vite, à l'apogée, ou fin de garde avant la fin de la période. */
  garde.aBoireDans = function (v, mois) {
    const e = garde.etat(v).code;
    if (e === 'passee' || e === 'vite' || e === 'apogee') return true;
    return garde.moisRestants(v) < mois;
  };
  garde.urgent = v => { const e = garde.etat(v).code; return e === 'passee' || e === 'vite'; };

  /* ---------- Accords ---------- */
  /** Note d'un plat pour un vin : style (×10), appellation conseillée (+6), région conseillée (+3). */
  function note(plat, v) {
    const style = garde.style(v);
    const a = v.appellation_id ? G.parId(v.appellation_id) : null;
    let n = (plat.styles[style] || 0) * 10;
    if (!n) return 0;
    if (v.appellation_id && plat.appellations.includes(v.appellation_id)) n += 6;
    if (a && plat.regions.includes(a.region)) n += 3;
    return n;
  }
  /** Les meilleurs plats pour un vin. decalage : page suivante (« Autres idées »). Varie d'un vin à l'autre à note égale. */
  garde.plats = function (v, n, decalage) {
    const graine = [...String(v.id)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) >>> 0, 7);
    const notes = AC.PLATS.map((p, i) => ({ plat: p, note: note(p, v), alea: (graine ^ (i * 2654435761)) >>> 0 }))
      .filter(x => x.note > 0).sort((a, b) => b.note - a.note || a.alea - b.alea);
    // Pas deux plats de la même catégorie dans les 3 premiers quand c'est possible
    const choisis = [], reste = [];
    notes.forEach(x => { if (choisis.length < 3 && x.note >= 20 && !choisis.some(c => c.plat.categorie === x.plat.categorie)) choisis.push(x); else reste.push(x); });
    // Si la diversité ne suffit pas, on complète par les meilleures notes restantes
    while (choisis.length < 3 && reste.length && reste[0].note >= 20) choisis.push(reste.shift());
    const ordre = choisis.concat(reste).map(x => x.plat);
    const k = Math.min(n || 3, ordre.length);
    if (!k) return [];
    const s = ((decalage || 0) * k) % ordre.length;
    return ordre.concat(ordre).slice(s, s + k);
  };
  garde.nombrePlats = v => AC.PLATS.filter(p => note(p, v) > 0).length;
  /** Les vins de la cave (en cave, buvables) qui vont avec un plat : les mieux notés, puis les plus urgents. */
  garde.vinsPourPlat = function (plat, vins) {
    return vins.map(v => ({ vin: v, note: note(plat, v), etat: garde.etat(v) }))
      .filter(x => x.note > 0 && x.etat.code !== 'jeune')
      .sort((a, b) => b.note - a.note || a.etat.rang - b.etat.rang || a.vin.fin_garde - b.vin.fin_garde);
  };
  garde.libelleStyle = style => AC.STYLES[style] || '';
})();
