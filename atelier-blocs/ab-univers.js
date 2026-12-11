/* ==========================================================================
   ab-univers.js — charte commune des apps (v1.32) : une base, 4 ambiances, 2 couleurs
   Toutes les apps partagent la même charte (kit « App complète » 1.6, public/charte.css) : police Inter, grand titre sans
   barre, cartes et champs de « l'Épurée », ombres diffuses et bouton qui flotte de « la Ronde ». Chaque app choisit :
   - une AMBIANCE selon son type (gestion, sport, bien-être, famille) : graisse et style des titres, arrondis,
     espacements, rythme des animations, place des dégradés et contenu conseillé du haut de l'accueil ;
   - ses 2 COULEURS (principale et accent) : tout le reste est calculé (fond, cartes, textes, bordures, teintes,
     champs, dégradés, mode sombre), avec un contraste de 4,5:1 garanti.
   - AB.univers.deduire(texte) : les ambiances qui collent à la description, la meilleure d'abord ;
   - AB.univers.jetons(choix, couleursLogo, sombre) : les jetons calculés ;
   - AB.univers.css(...) → public/univers.css du kit « App complète » ; AB.univers.md(...) → UNIVERS.md ;
   - AB.univers.verifier(jetons) : les mêmes contrôles que verifier-app.js (règle 24).
   Choix (gardé dans l'identité de l'app) :
   { base: 'gestion' | 'sport' | 'bienetre' | 'famille', teintes: { primaire: '#RRGGBB', accent: '#RRGGBB' } | null,
     sombre: 'non' | 'auto', illustration, pourquoi, titre, source }
   Les choix de l'ancienne version (13 univers, polices, formes…) sont convertis par normaliser().
   Fichier utilisable aussi par Node (module.exports), pour les outils du mainteneur.
   ========================================================================== */
(function (racine) {
  const UV = {};

  /* ======================= Couleurs (OKLCH) ======================= */

  const HEX = /^#[0-9a-f]{6}$/i;
  const borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const lin = c => (c /= 255) <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const delin = c => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
  const versRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const versHex = rgb => '#' + rgb.map(v => Math.round(borne(v, 0, 255)).toString(16).padStart(2, '0')).join('').toUpperCase();
  function oklch(hex) {
    const [r, g, b] = versRgb(hex).map(lin);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
      s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return { L, C: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
  }
  function brut(L, C, h) {
    const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
    const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3), m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3), s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
    return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  }
  /** Couleur OKLCH → #RRGGBB, ramenée dans le gamut sRGB en baissant la saturation. */
  function c(L, C, h) {
    L = borne(L, 0, 1);
    let rgb = brut(L, C, h);
    while (rgb.some(v => v < -0.0005 || v > 1.0005) && C > 0.001) { C *= 0.94; rgb = brut(L, C, h); }
    return versHex(rgb.map(v => delin(borne(v, 0, 1))));
  }
  function luminance(hex) {
    if (!HEX.test(String(hex || '').trim())) return null;
    return versRgb(String(hex).trim()).map(lin).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0);
  }
  UV.contraste = function (a, b) { const x = luminance(a), y = luminance(b); return x === null || y === null ? null : (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /** Ajuste la luminosité (sens -1 : assombrit, +1 : éclaircit) jusqu'au contraste demandé sur chacun des fonds. */
  function lisible(L, C, h, fonds, ratio, sens) {
    let hex = c(L, C, h);
    for (let i = 0; i < 100 && fonds.some(f => UV.contraste(hex, f) < ratio); i++) { L += sens * 0.01; hex = c(L, C, h); }
    return hex;
  }
  const rgba = (hex, a) => { const [r, g, b] = versRgb(hex); return `rgba(${r}, ${g}, ${b}, ${a})`; };
  UV.oklch = oklch;
  UV.hsl = function (hex) {   // gardé pour les anciens appels
    const [r, g, b] = versRgb(hex).map(v => v / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    if (!d) return { h: 0, s: 0, l };
    const h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: h * 60, s: d / (1 - Math.abs(2 * l - 1)), l };
  };

  /**
   * Palette complète à partir de 2 couleurs. Clair : fond très clair légèrement teinté par la principale ; sombre : fond
   * profond. Tous les textes à 4,6:1 au moins sur leurs fonds ; les dégradés gardent le contraste avec leur texte.
   */
  UV.palette = function (primaireHex, accentHex, sombre) {
    const P = oklch(primaireHex), A = oklch(accentHex), h = P.h, ha = A.h;
    const neutre = Math.min(P.C, 0.03);   // les gris prennent une pointe de la couleur principale
    const t = {};
    if (!sombre) {
      t.fond = c(0.975, neutre * 0.35, h); t.carte = c(0.995, neutre * 0.12, h);
      t.texte = c(0.22, neutre * 0.7, h); t['champ-fond'] = c(0.955, neutre * 0.45, h);
      t.bordure = c(0.9, neutre * 0.6, h);
      t.doux = lisible(0.52, neutre * 0.8, h, [t.fond, t.carte, t['champ-fond']], 4.6, -1);
      t.teinte = c(0.95, Math.min(A.C * 0.35, 0.05), ha);
      t['couleur-2'] = c(0.93, Math.min(P.C * 0.4, 0.06), h); t['couleur-3'] = c(0.94, Math.min(A.C * 0.4, 0.06), ha + 40);
      t.primaire = lisible(Math.min(P.L, 0.62), P.C, h, ['#FFFFFF'], 1, -1);
      t.accent = lisible(Math.min(A.L, 0.68), A.C, ha, [t.fond, t.carte, t.teinte], 4.6, -1);
      t.danger = lisible(0.55, 0.17, 27, [t.carte, t.fond, t.teinte], 4.6, -1);
      t.succes = lisible(0.55, 0.13, 150, [t.carte, t.fond, t.teinte], 4.6, -1);
      t.alerte = lisible(0.6, 0.13, 65, [t.carte, t.fond, t.teinte], 4.6, -1);
    } else {
      t.fond = c(0.17, neutre * 0.5, h); t.carte = c(0.215, neutre * 0.55, h);
      t.texte = c(0.95, neutre * 0.25, h); t['champ-fond'] = c(0.25, neutre * 0.6, h);
      t.bordure = c(0.31, neutre * 0.7, h);
      t.doux = lisible(0.72, neutre * 0.5, h, [t.fond, t.carte, t['champ-fond']], 4.6, 1);
      t.teinte = c(0.29, Math.min(A.C * 0.45, 0.06), ha);
      t['couleur-2'] = c(0.3, Math.min(P.C * 0.5, 0.07), h); t['couleur-3'] = c(0.3, Math.min(A.C * 0.5, 0.07), ha + 40);
      t.primaire = c(0.3, Math.min(P.C, 0.09), h);
      t.accent = lisible(Math.max(A.L, 0.72), A.C, ha, [t.fond, t.carte, t.teinte], 4.6, 1);
      t.danger = lisible(0.72, 0.15, 27, [t.carte, t.fond, t.teinte], 4.6, 1);
      t.succes = lisible(0.75, 0.13, 150, [t.carte, t.fond, t.teinte], 4.6, 1);
      t.alerte = lisible(0.8, 0.13, 75, [t.carte, t.fond, t.teinte], 4.6, 1);
    }
    const sur = hex => UV.contraste(hex, '#FFFFFF') >= 4.5 ? '#FFFFFF' : (sombre ? t.fond : c(0.18, 0.02, h));
    t['sur-primaire'] = sur(t.primaire); t['sur-accent'] = sur(t.accent);
    // Fondus : la couleur pleine vers une voisine (teinte décalée), qui garde le contraste avec le même texte
    const voisine = (hex, texte, dl) => {
      const X = oklch(hex);
      for (const essai of [c(X.L + dl, X.C, X.h + 28), c(X.L, X.C, X.h + 28), c(X.L - dl, X.C, X.h + 20)]) if (UV.contraste(essai, texte) >= 4.5) return essai;
      return hex;
    };
    const pFin = voisine(t.primaire, t['sur-primaire'], sombre ? 0.03 : 0.06), aFin = voisine(t.accent, t['sur-accent'], sombre ? 0.04 : 0.05);
    t['degrade-primaire'] = `linear-gradient(135deg, ${t.primaire} 0%, ${pFin} 100%)`;
    t['degrade-accent'] = `linear-gradient(135deg, ${t.accent} 0%, ${aFin} 100%)`;
    t['degrade-teinte'] = `linear-gradient(160deg, ${t.teinte} 0%, ${t.carte} 85%)`;
    t['degrade-fond'] = `radial-gradient(120% 60% at 100% 0%, ${t.teinte} 0%, transparent 60%), radial-gradient(90% 50% at 0% 100%, ${t['couleur-2']} 0%, transparent 65%), ${t.fond}`;
    return t;
  };

  /* ======================= Base commune et ambiances ======================= */

  /** Valeurs de la base (charte commune) : l'ambiance n'en change que quelques-unes. */
  UV.BASE = {
    police: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    'police-titres': 'var(--police)', 'graisse-titres': '700', 'casse-titres': 'none', 'lettrage-titres': '-0.02em', 'style-titres': 'normal',
    't-petit': '14px', 't-normal': '16px', 't-titre': '18px', 't-grand-titre': '28px', 't-chiffre': '26px',
    rayon: '16px', 'rayon-btn': '12px', 'rayon-champ': '12px', 'rayon-pastille': '999px', trait: '1px',
    duree: '240ms', courbe: 'cubic-bezier(.2, .7, .2, 1)',
    e1: '4px', e2: '8px', e3: '12px', e4: '18px', e5: '24px', e6: '32px'
  };

  /* Illustrations des écrans vides (4:3) : formes simples aux couleurs de l'app */
  UV.ILLUSTRATIONS = {
    carnet: { label: 'Carnet', d: p => `<rect x='62' y='30' width='100' height='128' rx='10' fill='${p.c2}'/><rect x='72' y='30' width='90' height='128' rx='10' fill='${p.carte}' stroke='${p.primaire}' stroke-width='3'/><path d='M88 64 H146 M88 84 H146 M88 104 H126' stroke='${p.c3}' stroke-width='6' stroke-linecap='round'/><path d='M150 128 L186 92 L196 102 L160 138 L146 142 Z' fill='${p.accent}'/>` },
    boite: { label: 'Boîte', d: p => `<ellipse cx='120' cy='156' rx='72' ry='8' fill='${p.c2}'/><path d='M70 72 L120 52 L170 72 V136 L120 156 L70 136 Z' fill='${p.c3}'/><path d='M70 72 L120 92 L170 72' fill='none' stroke='${p.primaire}' stroke-width='4' stroke-linejoin='round'/><path d='M120 92 V156' stroke='${p.primaire}' stroke-width='4'/><path d='M95 62 L145 82' stroke='${p.accent}' stroke-width='8' stroke-linecap='round'/>` },
    trophee: { label: 'Trophée', d: p => `<ellipse cx='120' cy='158' rx='60' ry='7' fill='${p.c2}'/><path d='M88 40 H152 V70 A32 32 0 0 1 88 70 Z' fill='${p.accent}'/><path d='M88 50 H70 A18 18 0 0 0 92 82 M152 50 H170 A18 18 0 0 1 148 82' fill='none' stroke='${p.accent}' stroke-width='6'/><rect x='112' y='100' width='16' height='26' fill='${p.primaire}'/><rect x='92' y='126' width='56' height='16' rx='4' fill='${p.primaire}'/>` },
    fusee: { label: 'Fusée', d: p => `<circle cx='120' cy='96' r='64' fill='${p.c2}'/><path d='M120 36 C140 54 146 80 140 116 H100 C94 80 100 54 120 36 Z' fill='${p.primaire}'/><circle cx='120' cy='78' r='10' fill='${p.carte}'/><path d='M100 104 L84 128 L102 122 Z M140 104 L156 128 L138 122 Z' fill='${p.accent}'/><path d='M110 120 L120 146 L130 120 Z' fill='${p.c3}'/>` },
    paysage: { label: 'Paysage', d: p => `<circle cx='164' cy='54' r='20' fill='${p.c3}'/><path d='M20 150 L88 70 L130 118 L154 92 L220 150 Z' fill='${p.primaire}'/><path d='M76 84 L88 70 L100 84 Z' fill='${p.carte}'/><rect x='20' y='148' width='200' height='12' rx='6' fill='${p.c2}'/>` },
    coeur: { label: 'Cœur', d: p => `<circle cx='120' cy='90' r='62' fill='${p.c2}'/><path d='M120 132 C92 112 80 98 80 82 A20 20 0 0 1 120 74 A20 20 0 0 1 160 82 C160 98 148 112 120 132 Z' fill='${p.primaire}'/><path d='M176 40 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z' fill='${p.accent}'/>` },
    plante: { label: 'Plante', d: p => `<ellipse cx='120' cy='158' rx='70' ry='8' fill='${p.c2}'/><path d='M96 112 H144 L136 156 H104 Z' fill='${p.accent}'/><path d='M120 112 V70' stroke='${p.primaire}' stroke-width='5' stroke-linecap='round'/><path d='M120 84 C96 84 84 70 82 48 C104 48 120 60 120 84 Z' fill='${p.primaire}'/><path d='M120 74 C122 52 136 40 158 38 C158 60 142 74 120 74 Z' fill='${p.c3}'/>` },
    bulles: { label: 'Bulles', d: p => `<circle cx='86' cy='70' r='44' fill='${p.c2}'/><circle cx='150' cy='92' r='30' fill='${p.c3}'/><circle cx='120' cy='54' r='14' fill='${p.accent}'/><circle cx='60' cy='118' r='9' fill='${p.primaire}'/>` }
  };

  /*
   * Les 4 ambiances. couleurs : les 2 couleurs proposées par défaut ; jetons : ce que l'ambiance change à la base ;
   * btn / fond : place des dégradés ; accueil : ce que l'écran d'accueil met sous le grand titre.
   */
  UV.BASES = {
    gestion: { nom: 'Gestion', ambiance: 'Les chiffres d’abord : net, structuré, sûr de lui.', couleurs: ['#36568C', '#2E778A'],
      jetons: { rayon: '12px', 'rayon-btn': '10px', 'rayon-champ': '10px', 'rayon-pastille': '6px', 't-grand-titre': '26px', e4: '16px', duree: '180ms' },
      btn: 'plein', fond: 'uni', illustration: 'carnet',
      accueil: 'sous le grand titre, le montant ou le chiffre clé de la période (classe `chiffre-cle`) et un filtre de période en segments (`segments`) ; listes avec montants alignés à droite (`montant`).',
      icones: 'Traits réguliers de 1,75 px, angles légèrement arrondis.', images: 'Schémas et objets du métier (documents, tickets, dossiers), sobres, deux couleurs.',
      ton: 'Professionnel et direct, vouvoiement, chiffres en avant.',
      mots: /factur|devis|client|gestion|stock|planning|entreprise|artisan|crm|intervention|chantier|commande|fournisseur|equipe|salarie|tache|projet|pro\b|b2b|relance|budget|banque|epargn|garanti|assuran|impot|depense|ticket|contrat|administr|papier|document|argent|credit|abonnement|compta|cabinet|logiciel|tableau de bord|statist|outil|donnee|code|\bia\b/ },
    sport: { nom: 'Sport', ambiance: 'Énergique et motivant : ça avance vite, chaque progrès se voit.', couleurs: ['#1E2A44', '#E4572E'],
      jetons: { 'graisse-titres': '800', 'casse-titres': 'uppercase', 'lettrage-titres': '-0.03em', 'style-titres': 'italic', 't-grand-titre': '30px',
        rayon: '20px', 'rayon-btn': '999px', duree: '170ms', courbe: 'cubic-bezier(.3, 1.4, .5, 1)' },
      btn: 'degrade', fond: 'uni', illustration: 'trophee',
      accueil: 'sous le grand titre (« Salut Prénom »), la série en cours (`serie`) et la semaine (`semaine`, jours faits en `fait`, aujourd’hui en `auj`) ; la séance du jour avec une barre de progression (`progres`) et un grand bouton « Démarrer » (`btn btn-large`).',
      icones: 'Traits épais de 2,25 px, bouts arrondis, dynamiques.', images: 'Silhouettes en mouvement, chiffres en grand, trophées.',
      ton: 'Motivant et bref, tutoiement, verbes à l’impératif.',
      mots: /sport|course|muscu|entrain|fitness|velo|match|club|coach|seance|running|natation|foot|tennis|hand|perf|calorie|marathon|salle de sport|exercice|tibia|cardio|defi/ },
    bienetre: { nom: 'Bien-être', ambiance: 'Calme et rassurant : beaucoup d’air, rien ne presse.', couleurs: ['#2F7A78', '#3E8E9E'],
      jetons: { 'graisse-titres': '600', 'lettrage-titres': '-0.01em', 't-grand-titre': '30px', rayon: '24px', 'rayon-btn': '999px', 'rayon-champ': '18px',
        e3: '14px', e4: '22px', e5: '28px', duree: '380ms', courbe: 'cubic-bezier(.4, 0, .2, 1)' },
      btn: 'degrade', fond: 'degrade', illustration: 'paysage',
      accueil: 'sous le grand titre (« Bonjour Prénom »), une question douce (« Comment vous sentez-vous ? ») avec des choix en pastilles (`humeurs`) ; l’action principale mise en avant dans une carte centrée (`bulle` qui respire).',
      icones: 'Traits fins et arrondis, formes organiques.', images: 'Paysages simplifiés, ciels, plantes, dégradés pastel ; jamais d’image médicale crue.',
      ton: 'Bienveillant et posé, phrases courtes, jamais alarmiste.',
      mots: /sante|soin|medec|medic|patient|therap|kine|reeduc|podolo|psy|infirm|dentist|pharma|clinique|docteur|ordonnance|bien.?etre|medit|sommeil|dormir|yoga|respir|humeur|journal intime|gratitude|relax|stress|anxi|zen|sophro|emotion|douleur/ },
    famille: { nom: 'Famille et souvenirs', ambiance: 'Chaleureux et vivant : les proches, les animaux et les souvenirs d’abord.', couleurs: ['#C2493A', '#D4683F'],
      jetons: { 'graisse-titres': '800', rayon: '22px', 'rayon-btn': '999px', duree: '300ms', courbe: 'cubic-bezier(.34, 1.4, .64, 1)' },
      btn: 'plein', fond: 'degrade', illustration: 'coeur',
      accueil: 'sous le grand titre, une rangée de cercles pour les personnes, animaux ou albums (`cercles`, dernier cercle « Ajouter » en `ajout`) ; les photos mises en avant (`photos`).',
      icones: 'Traits ronds de 2 px, formes généreuses.', images: 'Photos de la personne mises en avant ; sinon personnages et animaux en aplats chaleureux.',
      ton: 'Chaleureux et simple, tutoiement.',
      mots: /enfant|famille|bebe|parent|anniversaire|animal|animaux|chien|chat\b|cheval|veto|photo|album|souvenir|mariage|evenement|fete|invite|jardin|plante|potager|legume|cuisin|recette|repas|courses|maison|voyage|vacance|voisin|quartier|associa|ecole|jeu\b|jeux|livre|lecture|musique/ }
  };
  /* Conversion des univers de la v1.30 (13 ambiances) vers les 4 ambiances */
  UV.ANCIENS = { pro: 'gestion', confiance: 'gestion', tech: 'gestion', energie: 'sport', soin: 'bienetre', zen: 'bienetre',
    ludique: 'famille', nature: 'famille', gourmand: 'famille', communaute: 'famille', culture: 'famille', evasion: 'famille', elegance: 'famille' };

  const sansAccent = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  /** Ambiances classées selon la description : [{ id, score }], la meilleure d'abord (toujours les 4). */
  UV.deduire = function (texte) {
    const t = sansAccent(texte);
    const res = Object.entries(UV.BASES).map(([id, b]) => ({ id, score: (t.match(new RegExp(b.mots.source, 'g')) || []).length }));
    const ordre = ['gestion', 'famille', 'bienetre', 'sport'];
    return res.sort((a, b) => b.score - a.score || ordre.indexOf(a.id) - ordre.indexOf(b.id));
  };

  /** Choix complet à partir d'une ambiance (valeurs par défaut, puis celles données). */
  UV.choix = function (base, plus) { return UV.normaliser(Object.assign({ base }, plus || {})); };

  /** Nettoie un choix venu de l'utilisateur, de Claude ou de l'ancienne version : tout ce qui est inconnu reprend la valeur par défaut. */
  UV.normaliser = function (x) {
    x = x || {};
    const base = UV.BASES[x.base] ? x.base : UV.ANCIENS[x.base] || 'gestion', b = UV.BASES[base];
    const t = x.teintes && typeof x.teintes === 'object' ? x.teintes : null;
    const teintes = t && HEX.test(t.primaire || '') && HEX.test(t.accent || '') ? { primaire: t.primaire.toUpperCase(), accent: t.accent.toUpperCase() } : null;
    return { base, teintes, sombre: x.sombre === 'auto' ? 'auto' : 'non', illustration: UV.ILLUSTRATIONS[x.illustration] ? x.illustration : b.illustration,
      pourquoi: String(x.pourquoi || '').slice(0, 240), titre: String(x.titre || '').slice(0, 80), source: x.source === 'claude' ? 'claude' : 'auto' };
  };

  /** Les 2 couleurs de l'app : celles du choix, sinon celles du logo, sinon celles de l'ambiance. */
  UV.couleurs = function (choix, couleursLogo) {
    const c0 = UV.normaliser(choix);
    if (c0.teintes) return c0.teintes;
    if (couleursLogo && HEX.test(couleursLogo.principale || '') && HEX.test(couleursLogo.accent || '')) return { primaire: couleursLogo.principale.toUpperCase(), accent: couleursLogo.accent.toUpperCase() };
    const [p, a] = UV.BASES[c0.base].couleurs;
    return { primaire: p, accent: a };
  };

  /* ======================= Calcul des jetons ======================= */

  /** Jetons de l'app (contrastes garantis). couleursLogo : { principale, accent } du logo (facultatif) ; sombre : jetons du mode sombre. */
  UV.jetons = function (choix, couleursLogo, sombre) {
    const ch = UV.normaliser(choix), b = UV.BASES[ch.base], coul = UV.couleurs(ch, couleursLogo);
    const p = UV.palette(coul.primaire, coul.accent, !!sombre);
    const ombreCouleur = sombre ? '#000000' : p.texte, k = sombre ? 3 : 1;
    const ill = { primaire: p.primaire, accent: p.accent, c2: p['couleur-2'], c3: p['couleur-3'], carte: p.carte };
    const svgUrl = s => `url("data:image/svg+xml,${encodeURIComponent(s).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29')}")`;
    const j = Object.assign({ univers: ch.base, mode: sombre ? 'sombre' : 'clair' }, p, {
      'barre-fond': p['degrade-primaire'],
      'btn-fond': b.btn === 'degrade' ? p['degrade-accent'] : p.accent,
      'fond-page': b.fond === 'degrade' ? p['degrade-fond'] : p.fond,
      ombre: `0 6px 20px -6px ${rgba(ombreCouleur, 0.12 * k)}`,
      'ombre-forte': `0 14px 30px -8px ${rgba(ombreCouleur, 0.18 * k)}`,
      'btn-ombre': `0 6px 14px -6px ${rgba(p.accent, sombre ? 0.6 : 0.9)}`,
      motif: 'none', 'motif-taille': '32px', 'fond-motif': 'none',
      illustration: svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 180'>${UV.ILLUSTRATIONS[ch.illustration].d(ill)}</svg>`)
    }, UV.BASE, b.jetons);
    return j;
  };

  /* Jetons attendus dans univers.css (verifier-app.js, règle 24, reprend la même liste) */
  UV.NOMS_COULEURS = ['primaire', 'sur-primaire', 'accent', 'sur-accent', 'fond', 'carte', 'texte', 'doux', 'bordure', 'teinte', 'couleur-2', 'couleur-3',
    'danger', 'succes', 'alerte', 'champ-fond', 'degrade-primaire', 'degrade-accent', 'degrade-teinte', 'degrade-fond', 'barre-fond', 'btn-fond', 'fond-page',
    'ombre', 'ombre-forte', 'btn-ombre', 'illustration'];
  UV.NOMS = UV.NOMS_COULEURS.concat(['police', 'police-titres', 'graisse-titres', 'casse-titres', 'lettrage-titres', 'style-titres', 't-petit', 't-normal', 't-titre', 't-grand-titre', 't-chiffre',
    'rayon', 'rayon-btn', 'rayon-champ', 'rayon-pastille', 'trait', 'motif', 'motif-taille', 'fond-motif', 'duree', 'courbe', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6']);

  /* Paires texte / fond contrôlées à 4,5:1 (les mêmes dans verifier-app.js) */
  UV.PAIRES = [['texte', 'fond'], ['texte', 'carte'], ['texte', 'teinte'], ['texte', 'couleur-2'], ['texte', 'couleur-3'], ['texte', 'champ-fond'], ['doux', 'fond'], ['doux', 'carte'],
    ['doux', 'champ-fond'], ['sur-primaire', 'primaire'], ['sur-accent', 'accent'], ['accent', 'carte'], ['accent', 'fond'], ['accent', 'teinte'], ['danger', 'carte'], ['succes', 'carte'], ['alerte', 'carte']];

  /** Contrôles de qualité d'un jeu de jetons : [{ ok, texte, recommande }]. */
  UV.verifier = function (j) {
    const out = [];
    const pire = UV.PAIRES.map(([t, f]) => ({ t, f, c: UV.contraste(j[t], j[f]) })).sort((a, b) => (a.c || 0) - (b.c || 0));
    const ko = pire.filter(x => x.c === null || x.c < 4.5);
    out.push({ ok: !ko.length, texte: ko.length ? 'Contraste trop faible : ' + ko.map(x => `${x.t} sur ${x.f} ${x.c ? x.c.toFixed(1) : '?'}`).join(', ') : `Lisible : tous les textes à ${pire[0].c.toFixed(1)}:1 ou plus (4,5 minimum)` });
    const deg = [['barre-fond', 'sur-primaire'], ['btn-fond', 'sur-accent']].flatMap(([f, t]) => (String(j[f] || '').match(/#[0-9a-f]{6}\b/gi) || []).filter(h => UV.contraste(h, j[t]) < 4.5));
    out.push({ ok: !deg.length, texte: deg.length ? 'Dégradé trop clair sous le texte : ' + deg.join(', ') : 'Dégradés lisibles' });
    const sat = Math.max(...['primaire', 'accent'].map(n => HEX.test(j[n] || '') ? oklch(j[n]).C : 0));
    out.push({ ok: sat >= 0.04, recommande: true, texte: sat >= 0.04 ? 'Coloré : l’app a une vraie couleur' : 'Très gris : choisis une couleur plus franche pour la principale ou l’accent' });
    const tn = parseFloat(j['t-normal']), tp = parseFloat(j['t-petit']);
    out.push({ ok: tn >= 16 && tp >= 13, texte: tn >= 16 && tp >= 13 ? `Texte à ${tn} px (16 minimum)` : 'Texte trop petit : 16 px minimum, 13 px pour les mentions' });
    const du = parseFloat(j.duree);
    out.push({ ok: du > 0 && du <= 400, texte: du <= 400 ? `Animations de ${du} ms (fluide, 400 ms maximum)` : 'Animations trop lentes : 400 ms maximum' });
    return out;
  };

  /* ======================= Fichiers ======================= */

  const GROUPES = [
    ['Couleurs, calculées depuis les 2 couleurs de l’app (contraste 4,5:1 contrôlé, règle 24)', ['primaire', 'sur-primaire', 'accent', 'sur-accent', 'fond', 'carte', 'texte', 'doux', 'bordure', 'teinte', 'couleur-2', 'couleur-3', 'danger', 'succes', 'alerte', 'champ-fond']],
    ['Dégradés et fonds', ['degrade-primaire', 'degrade-accent', 'degrade-teinte', 'degrade-fond', 'barre-fond', 'btn-fond', 'fond-page']],
    ['Relief (ombres diffuses communes) et illustration des écrans vides', ['ombre', 'ombre-forte', 'btn-ombre', 'motif', 'motif-taille', 'fond-motif', 'illustration']],
    ['Typographie (Inter, fichier public/polices/inter.woff2 ; jamais de CDN : la CSP les bloque)', ['police', 'police-titres', 'graisse-titres', 'casse-titres', 'lettrage-titres', 'style-titres', 't-petit', 't-normal', 't-titre', 't-grand-titre', 't-chiffre']],
    ['Formes, mouvement et rythme (base commune, réglée par l’ambiance)', ['rayon', 'rayon-btn', 'rayon-champ', 'rayon-pastille', 'trait', 'duree', 'courbe', 'e1', 'e2', 'e3', 'e4', 'e5', 'e6']]
  ];

  /** public/univers.css du kit « App complète » (avec le mode sombre si l'app le suit). */
  UV.css = function (choix, j, nom, couleursLogo) {
    const ch = UV.normaliser(choix), b = UV.BASES[ch.base], coul = UV.couleurs(ch, couleursLogo);
    j = j || UV.jetons(ch, couleursLogo);
    const ligne = (jj, n) => `  --${n}: ${jj[n]};`;
    let sortie = `/* univers.css — couleurs et ambiance de ${nom || 'l’app'} : ambiance « ${b.nom} », couleurs ${coul.primaire} et ${coul.accent}.
   Généré par l'Atelier de Blocs (charte commune v2). PROPRE À L'APP : les valeurs se changent, les noms restent (verifier-app.js, règle 24).
   Pour changer les couleurs : Atelier › l'app › Nom, logo et charte (2 couleurs), tout le reste est recalculé. Voir UNIVERS.md. */
:root {
  --univers: ${ch.base};
${GROUPES.map(([titre, noms]) => `  /* ${titre} */\n${noms.map(n => ligne(j, n)).join('\n')}`).join('\n')}
}
`;
    if (ch.sombre === 'auto') {
      const s = UV.jetons(ch, couleursLogo, true);
      sortie += `/* Mode sombre : suit le réglage de l'appareil */
@media (prefers-color-scheme: dark) {
  :root {
${UV.NOMS_COULEURS.map(n => '  ' + ligne(s, n)).join('\n')}
    color-scheme: dark;
  }
}
`;
    }
    return sortie;
  };

  /** UNIVERS.md : la direction artistique de l'app, pour Claude et pour la suite. */
  UV.md = function (choix, j, nom, couleursLogo) {
    const ch = UV.normaliser(choix), b = UV.BASES[ch.base];
    j = j || UV.jetons(ch, couleursLogo);
    const coul = n => `\`${j[n]}\``;
    return `# Charte de ${nom || 'l’app'} : ambiance ${ch.titre || b.nom}

${b.ambiance}${ch.pourquoi ? ` ${ch.pourquoi}` : ''}

Toutes les apps de l’Atelier partagent la **même charte** (\`public/charte.css\`, à ne pas modifier) : police Inter,
**grand titre sans barre** en haut de chaque écran, cartes sans bordure posées sur une **ombre diffuse**, champs sur fond
grisé (contour seulement au focus), bouton principal qui « flotte » sur une lueur de sa couleur, onglets avec icône et libellé.
Ce qui est propre à l’app est dans \`public/univers.css\` : ses **2 couleurs** (tout le reste en est calculé) et son **ambiance**.

## Couleurs

| Rôle | Jeton | Valeur |
| --- | --- | --- |
| Couleur principale (logo, \`theme-color\`, écrans d’accueil) | \`--primaire\` | ${coul('primaire')} |
| Accent (boutons, liens, onglet actif) | \`--accent\` | ${coul('accent')} |
| Fond / cartes / champs | \`--fond\` / \`--carte\` / \`--champ-fond\` | ${coul('fond')} / ${coul('carte')} / ${coul('champ-fond')} |
| Texte / texte doux | \`--texte\` / \`--doux\` | ${coul('texte')} / ${coul('doux')} |
| Teinte claire (pastilles, survols) | \`--teinte\` | ${coul('teinte')} |
| Couleurs d’appoint (catégories, illustrations) | \`--couleur-2\` / \`--couleur-3\` | ${coul('couleur-2')} / ${coul('couleur-3')} |
| Dégradés | \`--degrade-primaire\`, \`--degrade-accent\`, \`--degrade-teinte\`, \`--degrade-fond\` | calculés |

Tous les textes sont à 4,5:1 au moins sur leur fond (contrôlé par \`node outils/verifier-app.js\`, règle 24).${ch.sombre === 'auto' ? '\nL’app suit le **mode sombre** de l’appareil : les mêmes jetons, recalculés pour un fond sombre (bloc `@media` d’`univers.css`).' : ''}

## Ambiance ${b.nom}

- Titres : graisse ${j['graisse-titres']}${j['casse-titres'] === 'uppercase' ? ', en capitales' : ''}${j['style-titres'] === 'italic' ? ', en italique' : ''} ; grand titre ${j['t-grand-titre']}.
- Arrondis : cartes ${j.rayon}, boutons ${j['rayon-btn'] === '999px' ? 'en pilule' : j['rayon-btn']} ; espacement de base ${j.e4}.
- Dégradés : ${b.btn === 'degrade' ? 'boutons en dégradé' : 'boutons pleins'}, ${b.fond === 'degrade' ? 'fond avec un léger voile de couleur' : 'fond uni'}.
- Mouvement : ${j.duree} ; tout s’arrête si l’appareil demande moins d’animations.
- **Écran d’accueil** : ${b.accueil}

## Pour les écrans

- **Haut de l’écran** : le socle affiche la ligne du haut (logo, nom de l’app, initiales du compte) ; chaque écran commence
  par son \`<h1>\`, qui fait le grand titre. Pas de barre colorée.
- **Onglets** : \`appli.ecran(motif, { onglet: 'Libellé', icone: 'accueil' })\` (icônes du socle : accueil, liste, agenda,
  stats, recherche, ajouter, document, coeur, photo, sport, reglages, compte, message, carte, panier, etoile).
- **Icônes** : ${b.icones} Une seule famille dans toute l’app, en SVG dans \`public/icones/\`, couleur \`currentColor\`.
- **Illustrations** : ${b.images} L’illustration des écrans vides vient de \`--illustration\` (classe \`vide\` ou \`illustration\`).
- **Ton des textes** : ${b.ton}
- Classes utiles : \`carte\`, \`carte-teinte\`, \`carte-cliquable\`, \`btn\`, \`btn-secondaire\`, \`btn-discret\`, \`btn-large\`, \`pastille\`,
  \`chiffres\` et \`chiffre\` (tuiles de chiffres), \`sous-titre\`, \`chiffre-cle\`, \`segments\`, \`montant\`, \`serie\`, \`semaine\`, \`progres\`,
  \`humeurs\`, \`bulle\`, \`cercles\`, \`photos\`, \`illustration\`, \`vide\`.
- Interdit : couleur, police ou ombre écrite en dur dans les écrans (règle 24), police chargée depuis un CDN (bloquée par la CSP).
`;
  };

  /** Section « Charte graphique » du prompt. dossier : où sont univers.css et UNIVERS.md dans ce qu'on joint. */
  UV.section = function (choix, j, dossier, couleursLogo) {
    const ch = UV.normaliser(choix), b = UV.BASES[ch.base], d = dossier || 'identite/';
    j = j || UV.jetons(ch, couleursLogo);
    return [`### Charte graphique : ambiance ${ch.titre || b.nom}`, '',
      `- Charte commune à toutes mes apps (\`public/charte.css\` du kit, à ne pas modifier) : Inter, grand titre sans barre, ombres diffuses, champs sur fond grisé, onglets avec icône.`,
      `- Ambiance ${b.nom} : ${b.ambiance}${ch.pourquoi ? ' ' + ch.pourquoi : ''}`,
      `- Écran d’accueil : ${b.accueil}`,
      `- Couleurs : principale \`${j.primaire}\`, accent \`${j.accent}\` ; tout le reste est calculé dans \`univers.css\`. \`theme-color\` = \`${j.primaire}\`.${ch.sombre === 'auto' ? ' Mode sombre automatique.' : ''}`,
      `- Palette calculée : ${[['teinte', 'teinte'], ['fond-page', 'fond de page'], ['texte', 'texte'], ['doux', 'texte doux'], ['couleur-2', 'couleur 2'], ['couleur-3', 'couleur 3']].filter(([k]) => j[k] && /^#/.test(j[k])).map(([k, l]) => `${l} \`${j[k]}\``).join(', ')}.`,
      `- \`univers.css\` (à copier tel quel dans \`public/univers.css\`, à la place de celui du modèle) et \`UNIVERS.md\` (ambiance, icônes, illustrations, ton des textes ; à la racine de l’app) sont **recopiés en entier dans l’annexe « Identité de l’app »** à la fin de ce prompt, et aussi dans \`${d}\` du ZIP joint s’il y en a un. L’annexe fait foi : ne garde pas les couleurs du modèle. Suis-les dans tous les écrans.`,
      `- Le socle de qualité ne change pas : contrastes 4,5:1, texte à 16 px, boutons de 44 px, animations courtes et coupées si l’appareil le demande.`].join('\n');
  };

  /* ======================= Propositions par Claude ======================= */

  UV.FORMAT = `"univers": [{"titre": "nom court de l'ambiance", "base": "gestion | sport | bienetre | famille", "teintes": {"primaire": "#RRGGBB", "accent": "#RRGGBB"}, "pourquoi": "en une phrase, pourquoi cette ambiance et ces couleurs collent au besoin"}]`;
  UV.REGLES = () => `Charte graphique : toutes les apps partagent la même charte ; chacune choisit une ambiance et 2 couleurs (principale et accent), tout le reste est calculé par l'Atelier (contrastes compris).
Ambiances (base) : ${Object.entries(UV.BASES).map(([id, b]) => `${id} (${b.nom.toLowerCase()} : ${b.ambiance})`).join(' ; ')}.
Couleurs douces par défaut, plus franches si le concept s'y prête (sport, enfants, fête).`;

  /* ======================= Aperçu ======================= */

  const ICO = {
    accueil: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', liste: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', compte: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'
  };
  const ico = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
  const CONTENU = {
    gestion: `<p class="sous-titre">Dépensé en novembre</p><p class="chiffre-cle">1 248,00 €</p>
<div class="segments" role="group"><button type="button">Semaine</button><button type="button" aria-pressed="true">Mois</button><button type="button">Année</button></div>
<section class="carte"><h2>Dernières factures</h2><ul class="liste"><li class="ligne"><span class="pousse"><strong>Électricité</strong><br><span class="doux">12 nov. · prélevée</span></span><span class="montant">86,40 €</span></li>
<li class="ligne"><span class="pousse"><strong>Assurance auto</strong><br><span class="doux">8 nov.</span></span><span class="montant">54,90 €</span></li>
<li class="ligne"><span class="pousse"><strong>Box internet</strong><br><span class="doux">À payer le 20 nov.</span></span><span class="pastille pastille-alerte">À payer</span></li></ul></section>`,
    sport: `<span class="serie">5 jours d’affilée</span>
<div class="semaine"><span class="fait">L<b>9</b></span><span class="fait">M<b>10</b></span><span class="fait">M<b>11</b></span><span class="auj">J<b>12</b></span><span>V<b>13</b></span><span>S<b>14</b></span><span>D<b>15</b></span></div>
<section class="carte"><p class="sous-titre">Séance du jour · 45 min</p><h2>Haut du corps</h2><ul class="liste"><li class="ligne"><span class="pousse"><strong>Développé couché</strong><br><span class="doux">4 × 10 · 60 kg</span></span><span class="pastille pastille-succes">Fait</span></li>
<li class="ligne"><span class="pousse"><strong>Tractions</strong><br><span class="doux">4 × 8</span></span><span class="pastille">2 / 4</span></li></ul><div class="progres"><i style="width:60%"></i></div></section>
<button class="btn btn-large" type="button">Reprendre la séance</button>`,
    bienetre: `<p class="sous-titre">Comment vous sentez-vous ?</p><div class="humeurs" role="group"><button type="button">Fatigué</button><button type="button" aria-pressed="true">Stressé</button><button type="button">Bien</button></div>
<section class="carte" style="text-align:center"><div class="bulle"><span></span></div><h2>Respiration 4-7-8</h2><p class="doux">5 minutes pour relâcher la pression</p></section>`,
    famille: `<p class="sous-titre">2 rappels cette semaine</p><div class="cercles"><a href="#"><i></i>Moka</a><a href="#"><i></i>Pixel</a><a class="ajout" href="#"><i>+</i>Ajouter</a></div>
<section class="carte"><h2>À venir</h2><ul class="liste"><li class="ligne"><span class="pousse"><strong>Vaccin de Moka</strong><br><span class="doux">Jeudi 14 nov. · 10 h 30</span></span><span class="pastille pastille-alerte">Bientôt</span></li>
<li class="ligne"><span class="pousse"><strong>Vermifuge de Pixel</strong><br><span class="doux">Lundi 18 nov.</span></span><span class="pastille">Rappel</span></li></ul></section>`
  };

  /** Page d'aperçu (iframe srcdoc) : l'écran d'accueil type de l'ambiance avec les vrais charte.css et socle.css du kit. */
  UV.page = function (o) {
    const j = o.jetons;
    const varsCss = ':root {\n' + Object.entries(j).map(([k, v]) => `  --${k}: ${v};`).join('\n') + '\n}';
    const nom = String(o.nom || 'Mon app').replace(/[<>&]/g, '');
    const base = UV.BASES[j.univers] ? j.univers : 'gestion';
    // Inter n'est pas dans l'aperçu (fichier de l'app) : la pile système prend le relais, très proche
    return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>${varsCss}\n${String(o.charte || '').replace(/@font-face\s*\{[^}]*\}/g, '')}\n${o.socle || ''}\nbody{min-height:100vh} .vue{padding-bottom:96px}</style></head><body class="avec-onglets">
<header class="barre"><span class="barre-logo" aria-hidden="true">${nom.charAt(0).toUpperCase()}</span><span class="barre-titre">${nom}</span><button class="barre-compte" aria-label="Mon compte">CM</button></header>
<main class="vue"><h1>${base === 'sport' ? 'Salut Camille' : base === 'bienetre' ? 'Bonsoir Camille' : base === 'gestion' ? 'Novembre' : 'Bonjour Camille'}</h1>
${CONTENU[base]}
<form class="carte"><h2>Ajouter</h2><label class="champ"><span>Titre</span><input value="Exemple"></label>
<div class="actions"><button class="btn" type="button">Enregistrer</button><button class="btn btn-secondaire" type="button">Annuler</button></div></form>
<div class="carte"><p class="vide">Rien d’autre pour l’instant.</p></div></main>
<nav class="onglets"><a aria-current="page" href="#">${ico('accueil')}<span>Accueil</span></a><a href="#">${ico('liste')}<span>Liste</span></a><a href="#">${ico('stats')}<span>Stats</span></a><a href="#">${ico('compte')}<span>Compte</span></a></nav></body></html>`;
  };


  /**
   * charte-commune.css des apps du kit « Socle PWA » : chargé après leur style.css, il applique la charte commune
   * (Inter, grand titre sans barre, cartes sans bordure, onglets flottants) avec l'ambiance et les 2 couleurs.
   * La ligne « --univers: … » permet de retrouver l'ambiance au prochain changement.
   */
  UV.cssPwa = function (base, primaire, accent) {
    const ch = UV.choix(base, { teintes: { primaire, accent } });
    const j = UV.jetons(ch);
const degrade = base === 'sport' || base === 'bienetre';
const fondDegrade = base === 'bienetre' || base === 'famille';
const titres = { gestion: 'font-weight: 700; letter-spacing: -0.02em;', sport: 'font-weight: 800; font-style: italic; text-transform: uppercase; letter-spacing: -0.03em;',
  bienetre: 'font-weight: 600; letter-spacing: -0.01em;', famille: 'font-weight: 800; letter-spacing: -0.02em;' }[base];
const css = `/* charte-commune.css — charte commune des apps, ambiance « ${UV.BASES[base].nom} », couleurs ${primaire} et ${accent}.
   Généré depuis l'Atelier de Blocs (mêmes calculs qu'univers.css du kit « App complète ») : chargé APRÈS style.css,
   il ne change que l'apparence (police Inter, grand titre sans barre, cartes sans bordure, ombres diffuses, onglets flottants).
   Pour changer de couleurs : régénérer ce fichier, ne pas l'éditer à la main. */
@font-face { font-family: 'Inter'; src: url('polices/inter.woff2') format('woff2'); font-weight: 100 900; font-style: normal; font-display: swap; }
:root {
  --primaire: ${j.primaire}; --sur-primaire: ${j['sur-primaire']};
  --fond: ${j.fond}; --carte: ${j.carte}; --texte: ${j.texte}; --doux: ${j.doux}; --bordure: ${j.bordure};
  --danger: ${j.danger}; --succes: ${j.succes};
  --champ-fond: ${j['champ-fond']}; --teinte: ${j.teinte};
  --degrade-primaire: ${j['degrade-primaire']};
  --fond-page: ${fondDegrade ? j['degrade-fond'] : j.fond};
  --ombre: ${j.ombre}; --ombre-forte: ${j['ombre-forte']};
  --btn-ombre: 0 6px 14px -6px color-mix(in srgb, ${j.primaire} 85%, transparent);
  --rayon: ${j.rayon}; --rayon-btn: ${j['rayon-btn']}; --rayon-champ: ${j['rayon-champ']};
  --duree: ${j.duree}; --courbe: ${j.courbe};
  --police: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
body { background: var(--fond-page); background-attachment: fixed; }
/* Grand titre sans barre : l'en-tête se fond dans la page */
.barre { background: color-mix(in srgb, var(--fond) 78%, transparent); -webkit-backdrop-filter: blur(14px) saturate(1.4); backdrop-filter: blur(14px) saturate(1.4); color: var(--texte); box-shadow: none; border: 0; }
.barre-titre { font-weight: 700; font-size: 17px; }
.barre-bouton { color: var(--texte); border-radius: 999px; }
.barre :focus-visible { outline-color: var(--primaire); }
.titre { font-size: ${j['t-grand-titre']}; line-height: 1.12; margin: 8px 0 16px; ${titres} }
.sous-titre { ${titres.replace(/font-weight: \d+/, 'font-weight: 700')} }
/* Cartes et listes : sans bordure, ombre diffuse */
.carte, .liste-liens, .liste-exos { background: var(--carte); border: 0; border-radius: var(--rayon); box-shadow: var(--ombre); }
.carte { margin-bottom: 14px; }
.liste-liens li + li, .exo + .exo { border-top-color: color-mix(in srgb, var(--bordure) 60%, transparent); }
.info { border: 0; border-radius: var(--rayon); }
.alerte { border-radius: var(--rayon); }
/* Champs sur fond doux */
.champ input, .champ textarea, .champ select, .recherche input { background: var(--champ-fond); border: 1.5px solid transparent; border-radius: var(--rayon-champ);
  transition: border-color var(--duree) var(--courbe), box-shadow var(--duree) var(--courbe), background var(--duree) var(--courbe); }
.champ input:focus, .champ textarea:focus, .champ select:focus, .recherche input:focus { outline: none; border-color: var(--primaire); background: var(--carte);
  box-shadow: 0 0 0 4px color-mix(in srgb, var(--primaire) 16%, transparent); }
.champ input[type="checkbox"] { background: none; }
/* Boutons : ${degrade ? 'pastille en fondu qui flotte' : 'pleins, nets'} */
.btn { border-radius: var(--rayon-btn); ${degrade ? 'background: var(--degrade-primaire);' : ''} box-shadow: var(--btn-ombre); transition: transform var(--duree) var(--courbe), filter var(--duree) var(--courbe), box-shadow var(--duree) var(--courbe); }
.btn:hover { filter: brightness(1.06); }
.btn:active { transform: scale(.97); box-shadow: none; }
.btn-secondaire, .btn-danger { background: transparent; box-shadow: none; }
.puce, .puce-n, .btn-rond { border: 0; background: var(--champ-fond); }
.puce[aria-pressed="true"], .puce[aria-current="true"], .puce-n[aria-pressed="true"] { background: var(--primaire); color: var(--sur-primaire); box-shadow: var(--btn-ombre); }
/* Onglets : barre translucide, onglet actif en pastille */
.onglets { background: color-mix(in srgb, var(--carte) 86%, transparent); -webkit-backdrop-filter: blur(16px) saturate(1.4); backdrop-filter: blur(16px) saturate(1.4);
  border-top: 0; box-shadow: 0 -10px 28px -14px rgba(20, 27, 36, .22); }
.onglets a svg { padding: 4px 14px; box-sizing: content-box; border-radius: 999px; transition: background var(--duree) var(--courbe); }
.onglets a[aria-current="page"] { color: var(--primaire); }
.onglets a[aria-current="page"] svg { background: color-mix(in srgb, var(--primaire) 14%, var(--carte)); }
.toast { border-radius: var(--rayon); box-shadow: var(--ombre-forte); }
`;
    return { css: css.replace(':root {\n', `:root {\n  --univers: ${base};\n`), jetons: j };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = UV;
  if (racine && racine.AB) racine.AB.univers = UV;
})(typeof window !== 'undefined' ? window : null);
