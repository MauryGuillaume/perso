/* combiner.js — PasAPas : construit LA séance du jour qui combine toutes les blessures déclarées (cœur de l'app).
   Fonction pure, sans IndexedDB ni DOM : testée avec node (tests/combiner.test.js).
   combiner({ base, blessures, profil, routines, duree, date, adaptations }) → séance
     base        : { exercices, pathologies, programmes, combinaison } (fichiers base-*.js)
     blessures   : [{ id, pathologie, cote: 'droit'|'gauche'|'deux'|null, phase (index), statut: 'active'…, substitutions: { idBase: idCourant } }]
     profil      : { conditions: ['osteoporose', 'grossesse', 'prothese-hanche', 'prothese-genou', 'hypertension', 'troubles-equilibre', 'diabete-pied'] }
     routines    : ids de programmes.json ajoutés aujourd'hui (échauffement, prévention…)
     duree       : 15, 25 ou 40 (minutes)
     date        : 'AAAA-MM-JJ' (le jour de la semaine décide des blocs à faire selon leur fréquence)
     adaptations : consignes du kiné { masques: [id], dosages: { id: { series, repetitions, duree_s } }, consignes: { id: texte } } (priment sur l'app)
   Étapes : 1 réunir, 2 dédoublonner, 3 filtrer (restrictions des autres blessures et du profil → régression, sinon équivalent, sinon repos actif pour course et sauts, sinon retrait),
            3 bis cumuler (même muscle ou cardio : une seule fois, avec les exercices de la blessure la plus fragile),
            4 côté, 5 durée et fréquence (au moins un bloc par blessure), 6 ordre (échauffement → principal → retour au calme). */
(function (racine) {
  'use strict';

  const ZONES = {
    'rachis-lombaire': 'bas du dos', 'rachis-thoracique': 'haut du dos', 'rachis-cervical': 'cou', epaule: 'épaule', bras: 'bras', coude: 'coude', poignet: 'poignet',
    main: 'main', hanche: 'hanche', aine: 'aine', genou: 'genou', jambe: 'tibia', mollet: 'mollet', cheville: 'cheville', pied: 'pied',
    cuisse: 'avant de cuisse', 'ischio-jambiers': 'arrière de cuisse', general: 'corps entier'
  };
  const ZONES_ORDRE = ['rachis-cervical', 'epaule', 'bras', 'coude', 'poignet', 'main', 'rachis-thoracique', 'rachis-lombaire', 'hanche', 'aine', 'cuisse', 'ischio-jambiers', 'genou', 'jambe', 'mollet', 'cheville', 'pied', 'general'];
  const HAUT = new Set(['epaule', 'bras', 'coude', 'poignet', 'main', 'rachis-cervical']);
  const LATERALES = new Set(['epaule', 'bras', 'coude', 'poignet', 'main', 'hanche', 'aine', 'cuisse', 'genou', 'jambe', 'mollet', 'cheville', 'pied', 'ischio-jambiers']);
  const FEMININ = new Set(['epaule', 'main', 'hanche', 'aine', 'cheville']);
  const CATEGORIES = {
    renforcement: 'Renforcement', mobilite: 'Mobilité', etirement: 'Étirement', 'auto-massage': 'Auto-massage', proprioception: 'Équilibre',
    'controle-moteur': 'Contrôle du mouvement', cardio: 'Cardio doux', neurodynamique: 'Glissement nerveux', pliometrie: 'Sauts',
    reathletisation: 'Retour au sport', respiration: 'Respiration'
  };
  const RESTRICTIONS = {
    impact: 'sauts et course déconseillés', appui_mains: 'appui sur les mains déconseillé', prehension_forte: 'prise en main forte déconseillée',
    prehension: 'prise en main déconseillée', charge_lourde: 'charge lourde déconseillée', appui_unipodal: 'appui sur une jambe déconseillé',
    pivot: 'pivots et changements de direction déconseillés', bras_haut: 'bras au-dessus de la tête déconseillé', flexion_rachis: 'dos enroulé déconseillé',
    extension_rachis: 'dos cambré déconseillé', flexion_hanche_profonde: 'flexion de hanche au-delà de 90° déconseillée',
    flexion_genou_profonde: 'flexion profonde du genou déconseillée', adduction_hanche: 'jambe croisée ou compression de la hanche déconseillée',
    ventre: 'position allongée sur le ventre déconseillée', zone: 'aucun effort sur cette zone pour l’instant', etirement: 'étirement de cette zone déconseillé',
    exo: 'exercice déconseillé dans cette phase'
  };
  const PROFIL = {
    osteoporose: { nom: 'votre ostéoporose', jetons: ['flexion_rachis'] },
    grossesse: { nom: 'votre grossesse', jetons: ['impact', 'ventre', 'charge_lourde'] },
    'prothese-hanche': { nom: 'votre prothèse de hanche', jetons: ['flexion_hanche_profonde', 'adduction_hanche'] },
    'prothese-genou': { nom: 'votre prothèse de genou', jetons: ['flexion_genou_profonde'] },
    hypertension: { nom: 'votre tension artérielle', jetons: [] },
    'troubles-equilibre': { nom: 'vos troubles de l’équilibre', jetons: [] },
    'diabete-pied': { nom: 'votre diabète (sensibilité des pieds)', jetons: [] }
  };
  /* Matériel : familles que l'on peut avoir ou non. Tout le reste (tapis, chaise, mur, serviette, bouteille, balle…) se trouve à la maison.
     Un article « A ou B » est disponible si l'une des deux l'est ; un article « (option) » n'est jamais exigé. */
  const MATERIEL = {
    elastique: { nom: 'élastique', re: /lastique|bracelet/i },
    halteres: { nom: 'haltères ou kettlebell', re: /halt[eè]re|kettlebell|\blest|charge/i },
    velo: { nom: 'vélo d’appartement', re: /vélo/i },
    rouleau: { nom: 'rouleau de massage', re: /rouleau/i },
    salle: { nom: 'appareil de salle (presse, machine, barre flexible, planche inclinée)', re: /presse|machine|flexbar|barre flexible|planche inclin/i }
  };
  // Haltère léger (une bouteille d'eau suffit), sac à dos lesté, lest : se remplacent à la maison
  const famille = art => (/léger|sac à dos|^lest$/i.test(art) ? null : Object.keys(MATERIEL).find(k => MATERIEL[k].re.test(art)) || null);
  /** Besoins en matériel d'un exercice : liste d'alternatives, ex. [['salle', 'elastique']] ; vide = faisable à la maison. */
  function besoinsMateriel(e) {
    const b = [];
    (e.materiel || []).forEach(art => {
      if (/\(option\)/i.test(art)) return;
      const alts = art.split(/\s+ou\s+/i).map(famille);
      if (alts.some(x => x === null)) return;
      b.push([...new Set(alts)]);
    });
    return b;
  }
  /** Matériel qui manque (noms), ou [] ; dispo non défini = tout le matériel. */
  function manqueMateriel(e, dispo) {
    if (!Array.isArray(dispo)) return [];
    const m = besoinsMateriel(e).find(alts => !alts.some(k => dispo.includes(k)));
    return m ? m.map(k => MATERIEL[k].nom) : [];
  }
  // Priorité pour remplir la durée : renforcement de la phase, puis mobilité, puis étirements
  const PRIORITE = { renforcement: 1, 'controle-moteur': 1, proprioception: 1, pliometrie: 1, reathletisation: 1, mobilite: 2, neurodynamique: 2, respiration: 2.5, cardio: 2.5, etirement: 3, 'auto-massage': 3 };
  // Ordre dans la partie principale
  const ORDRE = { cardio: 0, respiration: 1, mobilite: 1, neurodynamique: 1, 'controle-moteur': 2, proprioception: 3, renforcement: 4, pliometrie: 5, reathletisation: 6, etirement: 7, 'auto-massage': 8 };
  // Jours de la semaine (lundi = 0) selon la fréquence : jamais 2 jours de suite pour 2 ou 3 fois/semaine (tendon lourd)
  const JOURS = { 7: [0, 1, 2, 3, 4, 5, 6], 6: [0, 1, 2, 3, 4, 5], 5: [0, 1, 2, 3, 4], 4: [0, 2, 4, 6], 3: [0, 2, 4], 2: [1, 4], 1: [2] };
  const ECHAUFFEMENT = ['marche-progressive', 'velo-leger', 'roulement-epaules', 'bascule-bassin', 'respiration-diaphragmatique'];
  const CALME = ['respiration-diaphragmatique', 'marche-progressive'];
  const REPOS_ACTIF = ['velo-leger', 'marche-progressive'];
  const MUSCLES_NOMS = { 'avant-cuisse': 'avant de la cuisse', 'arriere-cuisse': 'arrière de la cuisse', fessiers: 'fessiers', adducteurs: 'adducteurs', mollet: 'mollet',
    'cheville-laterale': 'côtés de la cheville', pied: 'voûte du pied', tronc: 'gainage du tronc', coiffe: 'coiffe de l’épaule', omoplate: 'muscles de l’omoplate', cou: 'cou',
    'avant-bras-extenseurs': 'extenseurs de l’avant-bras', 'avant-bras-flechisseurs': 'fléchisseurs de l’avant-bras', main: 'main', triceps: 'triceps', biceps: 'biceps' };

  /** Nom court d'une blessure pour les messages : « coude droit », « tibia », « bas du dos ». */
  function zoneBlessure(b, patho) {
    const z = (patho && patho.zone) || b.zone || 'general';
    // Blessure « corps entier » (commotion, courbatures…) : son nom court plutôt que « corps entier »
    if (z === 'general' && patho && patho.nom) return patho.nom.split(' (')[0].replace(/^./, c => c.toLowerCase());
    let n = ZONES[z] || z;
    if (b.cote && LATERALES.has(z)) n += b.cote === 'deux' ? ' (des deux côtés)' : ' ' + (b.cote === 'droit' ? (FEMININ.has(z) ? 'droite' : 'droit') : (FEMININ.has(z) ? 'gauche' : 'gauche'));
    return n;
  }
  const possessif = z => (/^\S+s\b/.test(z) && !/^(dos|bas|bras|cou|pied|pieds)\b/.test(z) ? 'vos ' : 'votre ') + z;

  function jourSemaine(date) {
    const [a, m, j] = String(date).split('-').map(Number);
    return (new Date(Date.UTC(a, m - 1, j)).getUTCDay() + 6) % 7;
  }

  function moteur(base) {
    const EX = {}, PA = {}, PR = {};
    base.exercices.forEach(e => { EX[e.id] = e; });
    base.pathologies.forEach(p => { PA[p.id] = p; });
    (base.programmes || []).forEach(p => { PR[p.id] = p; });
    const C = base.combinaison;
    const c = id => C.exercices[id];
    function viole(id, jeton) {
      const x = c(id), e = EX[id];
      if (!x || !e) return false;
      const [type, valeur] = jeton.split(':');
      switch (type) {
        case 'impact': return x.impact;
        case 'appui_mains': return x.appui_mains;
        case 'prehension_forte': return x.prehension === 'forte';
        case 'prehension': return x.prehension !== 'aucune';
        case 'zone': return x.sollicite.includes(valeur);
        case 'etirement': return e.categorie === 'etirement' && e.zones.includes(valeur);
        case 'exo': return id === valeur;
        default: return x.traits.includes(type);
      }
    }
    return { EX, PA, PR, C, c, viole };
  }

  function combiner(entree) {
    const base = entree.base, M = moteur(base), { EX, PA, PR, C } = M;
    const duree = Number(entree.duree) || 25;
    const date = entree.date || new Date().toISOString().slice(0, 10);
    const jour = jourSemaine(date);
    const adapt = Object.assign({ masques: [], dosages: {}, consignes: {} }, entree.adaptations || {});
    const masques = new Set(adapt.masques || []);
    const conditions = ((entree.profil && entree.profil.conditions) || []).filter(k => PROFIL[k]);
    const materiel = entree.profil && Array.isArray(entree.profil.materiel) ? entree.profil.materiel : null; // null = tout le matériel
    const actives = (entree.blessures || []).filter(b => (b.statut || 'active') === 'active' && PA[b.pathologie] && PA[b.pathologie].phases[b.phase || 0]);
    const nomB = {}, phaseB = {}, combB = {};
    actives.forEach(b => {
      nomB[b.id] = zoneBlessure(b, PA[b.pathologie]);
      phaseB[b.id] = PA[b.pathologie].phases[b.phase || 0];
      combB[b.id] = ((C.pathologies[b.pathologie] || {}).phases || [])[b.phase || 0] || { restrictions: [], frequence: {} };
    });

    /* ---------- 1 et 2 : réunir et dédoublonner ---------- */
    const items = new Map(), ordreAjout = [];
    function ajouter(id, blessureId, routineId, origine) {
      if (!EX[id]) return;
      let it = items.get(id);
      if (!it) { it = { id, pour: [], routines: [], origines: [] }; items.set(id, it); ordreAjout.push(id); }
      if (blessureId && !it.pour.includes(blessureId)) it.pour.push(blessureId);
      if (routineId && !it.routines.includes(routineId)) it.routines.push(routineId);
      if (origine && origine !== id && !it.origines.includes(origine)) it.origines.push(origine);
    }
    actives.forEach(b => phaseB[b.id].exercices.forEach(id => ajouter((b.substitutions && b.substitutions[id]) || id, b.id, null, id)));
    (entree.routines || []).forEach(r => { if (PR[r]) PR[r].exercices.forEach(id => ajouter(id, null, r)); });

    /* ---------- 3 : filtrer ---------- */
    function violations(id, exclus) {
      const v = [];
      actives.forEach(b => {
        if (exclus.includes(b.id)) return;
        combB[b.id].restrictions.forEach(t => { if (M.viole(id, t)) v.push({ jeton: t, blessure: b.id }); });
      });
      const x = M.c(id) || { ci_profil: [] };
      const manque = manqueMateriel(EX[id], materiel);
      if (manque.length) v.push({ jeton: 'materiel', manque });
      conditions.forEach(k => {
        if (x.ci_profil.includes(k)) v.push({ jeton: 'ci', profil: k });
        PROFIL[k].jetons.forEach(t => { if (M.viole(id, t)) v.push({ jeton: t, profil: k }); });
      });
      return v;
    }
    function raison(v) {
      const t = v.jeton.split(':')[0];
      if (v.jeton === 'materiel') return `pas ${v.manque.map(n => (/^[aeéèiouyh]/i.test(n) ? 'd’' : 'de ') + n).join(' ni ')} chez vous`;
      if (v.profil) return v.jeton === 'ci' ? `déconseillé avec ${PROFIL[v.profil].nom}` : `${RESTRICTIONS[t]} avec ${PROFIL[v.profil].nom}`;
      return `${RESTRICTIONS[t] || 'déconseillé'} pour ${possessif(nomB[v.blessure])}`;
    }
    const compatible = (id, exclus) => EX[id] && !masques.has(id) && !violations(id, exclus).length;
    function remplacant(id, exclus) {
      const e = EX[id];
      // a) la régression (même famille d'exercice), en descendant la chaîne
      let r = e.regression, n = 0;
      while (r && EX[r] && n++ < 6) {
        if (EX[r].categorie === e.categorie && compatible(r, exclus)) return { id: r, comment: 'version plus simple' };
        r = EX[r].regression;
      }
      // b) un exercice de la même catégorie et de la même zone, pas plus difficile
      const zones = e.zones.filter(z => z !== 'general');
      const cands = base.exercices.filter(x => x.id !== id && x.categorie === e.categorie && x.niveau <= e.niveau && x.zones.some(z => zones.includes(z)) && compatible(x.id, exclus))
        .map(x => ({ x, score: x.zones.filter(z => zones.includes(z)).length * 10 + x.niveau - (items.has(x.id) ? 5 : 0) }))
        .sort((a, b) => b.score - a.score);
      if (cands.length) return { id: cands[0].x.id, comment: 'équivalent' };
      // c) course, sauts, réathlétisation interdits par une blessure plus fragile : repos actif (cardio doux sans impact)
      if (['reathletisation', 'pliometrie', 'cardio'].includes(e.categorie)) {
        // de préférence le cardio déjà prévu (il servira pour les deux blessures)
        const doux = REPOS_ACTIF.filter(x => items.has(x)).concat(REPOS_ACTIF).find(x => compatible(x, exclus));
        if (doux && doux !== id) return { id: doux, comment: e.categorie === 'cardio' ? 'équivalent' : 'repos actif' };
      }
      return null;
    }
    const retires = [], remplaces = [];
    for (const id of [...ordreAjout]) {
      const it = items.get(id);
      if (!it) continue;
      if (masques.has(id)) { items.delete(id); retires.push({ id, nom: EX[id].nom, raison: 'masqué par votre kiné', pour: it.pour, texte: `${EX[id].nom} retiré : masqué par votre kiné` }); continue; }
      const v = violations(id, it.pour);
      if (!v.length) continue;
      const r = remplacant(id, it.pour), pourquoi = raison(v[0]);
      items.delete(id);
      if (r) {
        const texte = `${EX[id].nom} remplacé par ${EX[r.id].nom}${r.comment === 'repos actif' ? ' (repos actif)' : ''} : ${pourquoi}`;
        remplaces.push({ de: id, par: r.id, raison: pourquoi, texte, pour: it.pour });
        const dejà = items.get(r.id);
        if (dejà) { it.pour.forEach(p => { if (!dejà.pour.includes(p)) dejà.pour.push(p); }); it.routines.forEach(p => { if (!dejà.routines.includes(p)) dejà.routines.push(p); }); }
        else { items.set(r.id, { id: r.id, pour: it.pour, routines: it.routines, origines: [id], remplace: { de: id, raison: pourquoi } }); ordreAjout.push(r.id); }
      } else {
        retires.push({ id, nom: EX[id].nom, raison: pourquoi, pour: it.pour, texte: `${EX[id].nom} retiré : ${pourquoi}` });
      }
    }

    /* ---------- 3 bis : cumuler — un muscle et le cardio ne sont travaillés qu'une fois, en suivant la blessure la plus fragile ---------- */
    const fusions = [];
    const gravite = b => (combB[b].gravite || 0);
    const plusFragile = pour => pour.reduce((m, p) => (m === null || gravite(p) > gravite(m) ? p : m), null);
    function fusionner(groupe, libelle) {
      // groupe : items d'un même muscle (ou tous les cardios) ; s'ils viennent de blessures différentes, on garde ceux de la plus fragile
      const bless = [...new Set(groupe.flatMap(it => it.pour))];
      if (libelle === 'cardio' ? groupe.length < 2 : bless.length < 2) return;
      const ref = bless.reduce((m, p) => (gravite(p) > gravite(m) ? p : m));
      let garde = groupe.filter(it => it.pour.includes(ref));
      // un seul cardio : celui qui sert déjà le plus de blessures (ex. le vélo choisi en repos actif)
      if (libelle === 'cardio') garde = garde.sort((x, y) => y.pour.length - x.pour.length).slice(0, 1);
      groupe.forEach(it => {
        if (garde.includes(it)) return;
        items.delete(it.id);
        const par = garde[0];
        it.pour.forEach(p => { if (!par.pour.includes(p)) par.pour.push(p); });
        it.routines.forEach(p => { if (!par.routines.includes(p)) par.routines.push(p); });
        const pourquoi = libelle === 'cardio' ? 'un seul cardio par séance' : `même muscle (${libelle}), on suit ${possessif(nomB[ref])}, la blessure la plus fragile`;
        fusions.push({ de: it.id, par: par.id, raison: pourquoi, pour: it.pour.slice(), texte: `${EX[it.id].nom} : déjà travaillé avec ${EX[par.id].nom} (${pourquoi})` });
      });
      // les exercices gardés comptent pour toutes les blessures du groupe (au moins un bloc pour chacune)
      bless.forEach(p => garde.forEach(it => { if (!it.pour.includes(p)) it.pour.push(p); }));
    }
    const parMuscle = new Map();
    [...items.values()].forEach(it => {
      const m = (M.c(it.id) || {}).muscle;
      if (m && it.pour.length && EX[it.id].categorie === 'renforcement') { if (!parMuscle.has(m)) parMuscle.set(m, []); parMuscle.get(m).push(it); }
    });
    parMuscle.forEach((g, m) => fusionner(g, MUSCLES_NOMS[m] || m));
    fusionner([...items.values()].filter(it => EX[it.id].categorie === 'cardio' && it.pour.length), 'cardio');

    /* ---------- 4 : côté, dosage et durée de chaque bloc ---------- */
    function bloc(it) {
      const e = EX[it.id], x = M.c(it.id);
      const dosage = Object.assign({}, e.dosage, adapt.dosages[it.id] || {});
      let cotes = null, consigneCote = '', entretien = '', facteur = 1;
      if (x.cote === 'unilateral') {
        const bs = actives.filter(b => it.pour.includes(b.id) && b.cote);
        const s = new Set(bs.map(b => b.cote));
        const zone = bs.length ? PA[bs[0].pathologie].zone : (e.zones.find(z => z !== 'general') || 'general');
        const membre = HAUT.has(zone) ? 'bras' : 'jambe';
        if (!bs.length || s.has('deux') || (s.has('droit') && s.has('gauche'))) { cotes = 'deux'; facteur = 2; consigneCote = 'Des deux côtés'; }
        else {
          cotes = [...s][0];
          consigneCote = `Côté ${cotes} : ${membre} ${membre === 'jambe' && cotes === 'droit' ? 'droite' : cotes}`;
          if (['renforcement', 'proprioception'].includes(e.categorie)) entretien = `Côté ${cotes === 'droit' ? 'gauche' : 'droit'} : facultatif, en entretien, si vous avez le temps`;
        }
      }
      const dureeMin = (adapt.dosages[it.id] ? estimer(dosage) : x.duree_min) * facteur;
      return {
        id: it.id, nom: e.nom, categorie: e.categorie, pour: it.pour.slice(), pourNoms: it.pour.map(p => nomB[p]), routines: it.routines.slice(),
        dosage, cotes, consigneCote, entretien, duree_min: dureeMin, remplace: it.remplace || null, consigneKine: adapt.consignes[it.id] || '',
        frequence: frequence(it)
      };
    }
    function estimer(d) {
      const t = typeof d.duree_s === 'number' ? d.duree_s : (parseInt(d.repetitions, 10) || 10) * 4;
      return Math.max(1, Math.round(((d.series || 1) * t + ((d.series || 1) - 1) * (d.repos_s || 20) + 30) / 60));
    }
    function frequence(it) {
      const e = EX[it.id], x = M.c(it.id);
      if (!it.pour.length) return 7; // routine choisie pour aujourd'hui
      return Math.max(...it.pour.map(p => (combB[p].frequence || {})[e.categorie] || x.frequence || 3));
    }

    /* ---------- 5 : fréquence du jour et durée choisie ---------- */
    const tous = [...items.values()].map(bloc);
    const aFaire = b => (JOURS[Math.min(7, Math.max(1, b.frequence))] || JOURS[3]).includes(jour);
    const prio = b => (b.routines.length && !b.pour.length ? 1.5 : PRIORITE[b.categorie] || 2) * 100 - b.pour.length * 10;
    const rang = new Map(ordreAjout.map((id, i) => [id, i]));
    // Répartition équitable : dans chaque niveau de priorité, on alterne entre les blessures (1er exercice de chacune, puis 2e…)
    const rangB = new Map(tous.map(b => {
      const r = b.pour.map(p => tous.filter(x => x.pour.includes(p) && prio(x) === prio(b)).sort((x, y) => rang.get(x.id) - rang.get(y.id)).indexOf(b));
      return [b.id, r.length ? Math.min(...r) : 99];
    }));
    const tri = (a, b) => prio(a) - prio(b) || rangB.get(a.id) - rangB.get(b.id) || rang.get(a.id) - rang.get(b.id);
    const duJour = tous.filter(aFaire).sort(tri);
    const pasAujourdhui = tous.filter(b => !aFaire(b));
    const echauffementMin = duree <= 15 ? 2 : 3, calmeMin = 2;
    const choisis = [], reportes = [];
    let total = 0;
    const prendre = b => { choisis.push(b); total += b.duree_min; };
    // Le cardio doux prescrit pour une blessure (vélo, marche) sert d'échauffement, raccourci si la séance est courte
    // (un 2e cardio prescrit, ex. marche pour une autre blessure, est raccourci de la même façon pour tenir dans la séance)
    const maxCardio = Math.max(5, Math.round(duree * 0.35));
    const raccourcir = b => { if (b.categorie === 'cardio' && b.duree_min > maxCardio) { b.dosage = Object.assign({}, b.dosage, { duree_s: maxCardio * 60 }); b.raccourci = `${maxCardio} min au lieu de ${b.duree_min} : séance de ${duree} min`; b.duree_min = maxCardio; } };
    duJour.forEach(raccourcir);
    const cardio = duJour.find(b => b.categorie === 'cardio' && b.pour.length);
    if (cardio) prendre(cardio);
    const budget = duree - calmeMin - (cardio ? 0 : echauffementMin);
    // Au moins un bloc par blessure (le plus prioritaire du jour, sinon un bloc quotidien léger)
    const repos = [];
    actives.forEach(bl => {
      if (choisis.some(b => b.pour.includes(bl.id))) return;
      const b = duJour.find(x => x.pour.includes(bl.id) && !choisis.includes(x));
      if (b) prendre(b);
      else repos.push({ blessure: bl.id, texte: `Jour de récupération pour ${possessif(nomB[bl.id])} : ses exercices de renforcement reviennent demain ou après-demain.` });
    });
    duJour.forEach(b => {
      if (choisis.includes(b)) return;
      if (total + b.duree_min <= budget) prendre(b);
      else reportes.push({ id: b.id, nom: b.nom, raison: 'pas assez de temps aujourd’hui', texte: `${b.nom} : pas assez de temps aujourd’hui (choisissez une séance plus longue pour l’ajouter)` });
    });

    /* ---------- 6 : ordre ---------- */
    const toutesExclusions = [];
    const libre = id => EX[id] && compatible(id, toutesExclusions) && !choisis.some(b => b.id === id);
    const principal = choisis.filter(b => b !== cardio && !['etirement', 'auto-massage'].includes(b.categorie)).sort((a, b) => (ORDRE[a.categorie] ?? 4) - (ORDRE[b.categorie] ?? 4) || rang.get(a.id) - rang.get(b.id));
    const calmeBlocs = choisis.filter(b => ['etirement', 'auto-massage'].includes(b.categorie));
    const blocs = [];
    const ech = choisis.length && !cardio ? ECHAUFFEMENT.find(libre) : null;
    if (cardio) blocs.push(Object.assign(cardio, { section: 'echauffement' }));
    if (ech) blocs.push(Object.assign(bloc({ id: ech, pour: [], routines: [] }), { section: 'echauffement', duree_min: echauffementMin, dosage: { series: 1, repetitions: null, duree_s: echauffementMin * 60, repos_s: null, frequence: '' }, consigneCote: '', entretien: '' }));
    principal.forEach(b => blocs.push(Object.assign(b, { section: 'principal' })));
    calmeBlocs.forEach(b => blocs.push(Object.assign(b, { section: 'calme' })));
    const cal = choisis.length ? CALME.find(id => libre(id) && id !== ech && !(cardio && EX[id].categorie === 'cardio')) : null; // jamais un 2e cardio
    if (cal) blocs.push(Object.assign(bloc({ id: cal, pour: [], routines: [] }), { section: 'calme', duree_min: calmeMin, dosage: { series: 1, repetitions: null, duree_s: calmeMin * 60, repos_s: null, frequence: '' }, consigneCote: '', entretien: '' }));

    return {
      date, jour, duree, duree_estimee: blocs.reduce((s, b) => s + b.duree_min, 0),
      blocs, retires, remplaces, fusions, reportes, repos,
      pasAujourdhui: pasAujourdhui.map(b => ({ id: b.id, nom: b.nom, frequence: b.frequence })),
      blessures: actives.map(b => ({ id: b.id, nom: nomB[b.id], phase: phaseB[b.id].nom, blocs: blocs.filter(x => x.pour.includes(b.id)).map(x => x.id) }))
    };
  }

  /** La semaine (lundi → dimanche) qui contient la date : jours de séance, durée et nombre de blocs. */
  function semaine(entree) {
    const [a, m, j] = String(entree.date).split('-').map(Number);
    const d0 = new Date(Date.UTC(a, m - 1, j));
    d0.setUTCDate(d0.getUTCDate() - jourSemaine(entree.date));
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(d0); d.setUTCDate(d0.getUTCDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const s = combiner(Object.assign({}, entree, { date: iso, routines: iso === entree.date ? entree.routines : [] }));
      const lourd = s.blocs.some(b => b.section === 'principal' && b.frequence <= 3);
      return { date: iso, initiale: 'LMMJVSD'[i], numero: d.getUTCDate(), blocs: s.blocs.filter(b => b.section !== 'echauffement' && b.section !== 'calme').length, minutes: s.duree_estimee, renforcement: lourd };
    });
  }

  const PAP = { MATERIEL, besoinsMateriel, manqueMateriel, combiner, semaine, zoneBlessure, jourSemaine, ZONES, ZONES_ORDRE, LATERALES, CATEGORIES, RESTRICTIONS, PROFIL, JOURS };
  if (typeof module !== 'undefined' && module.exports) module.exports = PAP;
  else racine.PAP_COMBINER = PAP;
})(typeof self !== 'undefined' ? self : this);
