/* dev/generer-bases.js — convertit la base kiné (JSON) en fichiers JS en lecture seule pour PasAPas, sans réécriture à la main,
   et écrit base-combinaison.js (champs ajoutés pour combiner plusieurs blessures).
   node dev/generer-bases.js <dossier kine-recherche> <dossier app> */
'use strict';
const fs = require('fs'), path = require('path');
const [kine, app] = process.argv.slice(2);
const lire = f => JSON.parse(fs.readFileSync(path.join(kine, 'data', f), 'utf8'));

const umd = (cle, nom, donnees, entete) => `/* ${nom} — ${entete}
   GÉNÉRÉ par dev/generer-bases.js depuis kine-recherche/data : ne pas modifier à la main (lecture seule). */
(function (r) {
  'use strict';
  const d = ${JSON.stringify(donnees)};
  if (typeof module !== 'undefined' && module.exports) module.exports = d;
  else { r.PAP_BASE = r.PAP_BASE || {}; r.PAP_BASE.${cle} = d; }
})(typeof self !== 'undefined' ? self : this);
`;

const ex = lire('exercices.json'), pa = lire('pathologies.json'), dr = lire('drapeaux-rouges.json'),
  te = lire('tests-evaluation.json'), pr = lire('programmes.json'), so = lire('sources.json');
const v = `base kiné v${ex.version} du ${ex.date}`;
const fichiers = [
  ['exercices', 'base-exercices.js', ex.exercices.map(e => Object.assign({}, e, { illustration: null })), `${ex.exercices.length} exercices (${v}). Champ illustration ajouté, vide en 1.0.`],
  ['pathologies', 'base-pathologies.js', pa.pathologies, `${pa.pathologies.length} pathologies (${v}).`],
  ['drapeaux', 'base-drapeaux.js', dr.drapeaux_rouges, `${dr.drapeaux_rouges.length} drapeaux rouges (${v}).`],
  ['tests', 'base-tests.js', te.tests, `${te.tests.length} tests d'évaluation (${v}).`],
  ['programmes', 'base-programmes.js', pr.programmes, `${pr.programmes.length} routines hors blessure (${v}).`],
  ['sources', 'base-sources.js', so.sources, `${so.sources.length} sources (${v}).`]
];
for (const [cle, nom, d, entete] of fichiers) fs.writeFileSync(path.join(app, nom), umd(cle, nom, d, entete));

/* ======================= base-combinaison : exercices ======================= */
const L = s => new Set(s.split(/\s+/).filter(Boolean));
// Revu exercice par exercice à partir de la position de départ et des étapes de la base.
const IMPACT = L('sauts-pogo sauts-progressifs course-reprise changements-direction');
// Appui du poids du corps sur les mains ou les avant-bras
const APPUI_MAINS = L('chat-vache bird-dog gainage-ventral gainage-lateral-genoux gainage-lateral pompe-mur-plus extension-allonge-ventre adducteurs-copenhague nordic-ischio rouleau-quadriceps rouleau-mollet rouleau-ischio rouleau-fessier rouleau-bandelette glissement-mur pompe-inclinee appui-progressif-mains');
const PREHENSION_FORTE = L('souleve-de-terre-roumain serrage-balle torsion-barre-flexible fente-bulgare');
const PREHENSION_LEGERE = L('rowing-elastique face-pull rotation-externe-elastique rotation-externe-allonge-cote rotation-externe-90-abduction rotation-interne-elastique flexion-baton-allonge rotation-externe-baton elevation-plan-scapula developpe-epaules extension-poignet-excentrique flexion-poignet-excentrique prono-supination deviation-ulnaire-pouce etirement-ischio-allonge flexion-plantaire-elastique glissement-talon squat genoux-poitrine extender-askling extension-triceps-elastique extension-triceps-haltere flexion-coude-elastique curl-excentrique pince-pouce');
const UNILATERAL = L(`pont-fessier-unipodal rotation-lombaire-allonge glissement-nerf-sciatique etirement-piriforme etirement-flechisseurs-hanche etirement-ischio-allonge ouverture-livre
  etirement-trapeze-superieur etirement-elevateur-scapula pendule-codman rotation-externe-baton glissement-mur isometrie-rotation-externe rotation-externe-elastique rotation-externe-allonge-cote
  rotation-externe-90-abduction rotation-interne-elastique elevation-plan-scapula etirement-transversal-epaule isometrie-extenseurs-poignet extension-poignet-excentrique torsion-barre-flexible
  flexion-poignet-excentrique prono-supination serrage-balle glissement-tendons-doigts glissement-nerf-median etirement-extenseurs-poignet deviation-ulnaire-pouce coquillage abduction-hanche-allonge
  marche-laterale-elastique adducteurs-copenhague montee-marche fente-avant fente-bulgare contraction-quadriceps elevation-jambe-tendue glissement-talon extension-genou-passive extension-genou-assis
  extension-terminale-elastique descente-marche etirement-quadriceps alphabet-cheville flexion-dorsale-genou-mur eversion-elastique inversion-elastique flexion-plantaire-elastique
  montee-pointes-unipodal excentrique-achille-marche equilibre-unipodal equilibre-yeux-fermes equilibre-surface-instable star-excursion short-foot etirement-fascia-plantaire montee-pointes-serviette
  roulement-balle-plante etirement-mollet-gastrocnemien etirement-soleaire extender-askling gainage-lateral-genoux gainage-lateral rouleau-mollet rouleau-quadriceps rouleau-ischio rouleau-fessier rouleau-bandelette
  mobilite-coude-active isometrie-triceps extension-triceps-elastique isometrie-biceps flexion-coude-elastique curl-excentrique etirement-biceps etirement-triceps
  mobilite-poignet-active extension-doigts-elastique opposition-pouce pince-pouce mobilite-gros-orteil`);
const APPUI_UNIPODAL = L('equilibre-unipodal equilibre-yeux-fermes equilibre-surface-instable star-excursion montee-pointes-unipodal excentrique-achille-marche montee-marche descente-marche fente-bulgare sauts-pogo sauts-progressifs course-reprise changements-direction montee-pointes-serviette');
const PIVOT = L('changements-direction sauts-progressifs');
const BRAS_HAUT = L('flexion-baton-allonge glissement-mur developpe-epaules ytw-ventre rotation-externe-90-abduction posture-enfant extension-triceps-haltere etirement-triceps');
const CHARGE_LOURDE = L('souleve-de-terre-roumain presse-heavy-slow fente-bulgare squat nordic-ischio');
const FLEXION_RACHIS = L('genoux-poitrine posture-enfant chat-vache rotation-lombaire-allonge');
const EXTENSION_RACHIS = L('extension-allonge-ventre');
const FLEXION_HANCHE_PROFONDE = L('genoux-poitrine posture-enfant squat fente-bulgare etirement-piriforme etirement-ischio-allonge presse-heavy-slow souleve-de-terre-roumain');
const FLEXION_GENOU_PROFONDE = L('squat fente-bulgare posture-enfant etirement-quadriceps presse-heavy-slow');
const ADDUCTION_HANCHE = L('etirement-piriforme rouleau-bandelette');
const VENTRE = L('extension-allonge-ventre ytw-ventre rouleau-quadriceps');
// Contre-indications du profil, relevées dans le champ contre_indications de la base
// Groupe musculaire principal des exercices de renforcement : deux blessures qui travaillent le même muscle ne le font qu'une fois.
const MUSCLES = {
  'avant-cuisse': 'contraction-quadriceps elevation-jambe-tendue extension-genou-assis extension-terminale-elastique mini-squat squat chaise-murale leg-extension-isometrie squat-espagnol squat-decline descente-marche presse-heavy-slow assis-debout montee-marche fente-avant fente-bulgare',
  'arriere-cuisse': 'isometrie-ischio pont-ischio-talon glissement-ischio extender-askling nordic-ischio souleve-de-terre-roumain',
  fessiers: 'pont-fessier pont-fessier-unipodal coquillage isometrie-abduction-hanche abduction-hanche-allonge marche-laterale-elastique',
  adducteurs: 'isometrie-adducteurs-ballon adducteurs-copenhague',
  mollet: 'montee-pointes-bipodal montee-pointes-unipodal montee-pointes-genou-flechi excentrique-achille-marche flexion-plantaire-elastique montee-pointes-serviette montee-pointes-balle',
  'cheville-laterale': 'eversion-elastique inversion-elastique',
  'pied': 'short-foot serviette-orteils',
  tronc: 'dead-bug mcgill-curl-up gainage-ventral gainage-lateral-genoux gainage-lateral bird-dog',
  coiffe: 'isometrie-rotation-externe rotation-externe-elastique rotation-externe-allonge-cote rotation-externe-90-abduction rotation-interne-elastique elevation-plan-scapula developpe-epaules',
  omoplate: 'rowing-elastique face-pull ytw-ventre pompe-mur-plus',
  cou: 'flexion-cranio-cervicale isometrie-cervicale',
  'avant-bras-extenseurs': 'isometrie-extenseurs-poignet extension-poignet-excentrique torsion-barre-flexible',
  'avant-bras-flechisseurs': 'flexion-poignet-excentrique',
  main: 'serrage-balle deviation-ulnaire-pouce extension-doigts-elastique pince-pouce',
  triceps: 'isometrie-triceps extension-triceps-elastique extension-triceps-haltere pompe-inclinee',
  biceps: 'isometrie-biceps flexion-coude-elastique curl-excentrique'
};
const MUSCLE = {};
Object.entries(MUSCLES).forEach(([g, l]) => L(l).forEach(id => { if (MUSCLE[id]) throw new Error('Muscle en double : ' + id); MUSCLE[id] = g; }));
const CI_PROFIL = {
  'genoux-poitrine': ['osteoporose'], 'extension-thoracique-chaise': ['osteoporose'], 'rouleau-thoracique': ['osteoporose'],
  'posture-enfant': ['prothese-genou'], 'etirement-quadriceps': ['prothese-genou'], 'etirement-piriforme': ['prothese-hanche'],
  'gainage-ventral': ['hypertension'], 'equilibre-yeux-fermes': ['troubles-equilibre'], 'roulement-balle-plante': ['diabete-pied']
};

const nombres = s => (String(s).match(/\d+(?:[.,]\d+)?/g) || []).map(Number);
function tempsSerie(e) {
  const d = e.dosage, r = String(d.repetitions || '');
  if (typeof d.duree_s === 'number') return d.duree_s;
  if (typeof d.duree_s === 'string') { const n = nombres(d.duree_s); return n.length ? (n[0] + n[n.length - 1]) / 2 : 30; }
  let m;
  if ((m = /(\d+)\s*x\s*(\d+)(?:\s*à\s*(\d+))?\s*s/.exec(r))) return Number(m[1]) * ((Number(m[2]) + Number(m[3] || m[2])) / 2);
  if (/alphabet|serviette/.test(r)) return 60;
  if (/passages/.test(r)) return 5 * 12;
  if (/contacts/.test(r)) return 25;
  if (/\+/.test(r)) return nombres(r).reduce((a, b) => a + b, 0) * 4;
  const n = nombres(r);
  if (!n.length) return 40;
  const reps = /à/.test(r) ? (n[0] + n[1]) / 2 : n[0];
  return reps * (/cycles|par direction|par lettre/.test(r) ? 8 : 4);
}
function dureeMin(e, unilateral) {
  const s = e.dosage.series || 1, repos = e.dosage.repos_s || 20;
  let sec = s * tempsSerie(e) + (s - 1) * repos;
  if (unilateral) sec *= 2;
  return Math.max(1, Math.round((sec + 30) / 60));
}
function frequenceSemaine(f) {
  f = String(f || '');
  if (/1 jour sur 2/.test(f)) return 3;
  if (/semaine/.test(f) && !/tous les jours en charge/.test(f)) { const n = nombres(f.split('semaine')[0]); return n.length ? n[0] : 3; }
  if (/jour|heure|Tous les jours/i.test(f)) return 7;
  if (/Après l'effort/.test(f)) return 3;
  return 3;
}
const ZONES_SOLLICITE = { appui: ['poignet', 'coude', 'epaule', 'bras'], forte: ['main', 'poignet', 'coude', 'bras'], legere: ['main', 'poignet'], impact: ['pied', 'cheville', 'jambe', 'genou', 'hanche'], unipodal: ['pied', 'cheville', 'jambe'] };
const exComb = {};
for (const e of ex.exercices) {
  const id = e.id, uni = UNILATERAL.has(id) || /par côté|chaque côté/.test(String(e.dosage.repetitions || ''));
  const prehension = PREHENSION_FORTE.has(id) ? 'forte' : PREHENSION_LEGERE.has(id) ? 'legere' : 'aucune';
  const sol = new Set(e.zones.filter(z => z !== 'general'));
  if (APPUI_MAINS.has(id)) ZONES_SOLLICITE.appui.forEach(z => sol.add(z));
  if (prehension !== 'aucune') ZONES_SOLLICITE[prehension].forEach(z => sol.add(z));
  if (IMPACT.has(id)) ZONES_SOLLICITE.impact.forEach(z => sol.add(z));
  if (APPUI_UNIPODAL.has(id) || /montee-pointes|mollet/.test(id) && e.categorie === 'renforcement') ZONES_SOLLICITE.unipodal.forEach(z => sol.add(z));
  if (e.zones.includes('mollet')) sol.add('jambe');
  const traits = [];
  [['charge_lourde', CHARGE_LOURDE], ['appui_unipodal', APPUI_UNIPODAL], ['pivot', PIVOT], ['bras_haut', BRAS_HAUT], ['flexion_rachis', FLEXION_RACHIS],
    ['extension_rachis', EXTENSION_RACHIS], ['flexion_hanche_profonde', FLEXION_HANCHE_PROFONDE], ['flexion_genou_profonde', FLEXION_GENOU_PROFONDE],
    ['adduction_hanche', ADDUCTION_HANCHE], ['ventre', VENTRE]].forEach(([t, s]) => { if (s.has(id)) traits.push(t); });
  exComb[id] = {
    sollicite: [...sol], impact: IMPACT.has(id), appui_mains: APPUI_MAINS.has(id), prehension, cote: uni ? 'unilateral' : 'bilateral',
    duree_min: dureeMin(e, false), frequence: frequenceSemaine(e.dosage.frequence), traits, ci_profil: CI_PROFIL[id] || [], muscle: MUSCLE[id] || null
  };
}

/* ======================= base-combinaison : pathologies et phases ======================= */
// Restrictions : jetons qui s'appliquent aux exercices des AUTRES blessures et des routines.
//   impact, appui_mains, prehension_forte, prehension (toute préhension), charge_lourde, appui_unipodal, pivot, bras_haut, flexion_rachis,
//   extension_rachis, flexion_hanche_profonde, flexion_genou_profonde, adduction_hanche, ventre,
//   zone:<zone> (aucun exercice qui charge cette zone), etirement:<zone> (pas d'étirement de cette zone), exo:<id> (exercice précis).
const R = {
  'lombalgie-aigue': [['impact', 'charge_lourde'], [], []],
  'lombalgie-chronique': [[], []],
  'sciatique': [['impact', 'charge_lourde', 'flexion_rachis', 'etirement:ischio-jambiers'], ['charge_lourde']],
  'canal-lombaire-etroit': [['extension_rachis']],
  'cervicalgie-commune': [['impact', 'charge_lourde'], []],
  'cephalee-cervicogenique': [[]],
  'cervicalgie-radiculaire': [['charge_lourde', 'bras_haut']],
  'douleur-posturale-bureau': [[], []],
  'tendinopathie-coiffe': [['appui_mains', 'bras_haut', 'charge_lourde'], ['bras_haut'], []],
  'rupture-coiffe-degenerative': [['charge_lourde']],
  'capsulite-retractile': [['appui_mains', 'bras_haut', 'charge_lourde'], ['charge_lourde']],
  'instabilite-epaule': [['appui_mains', 'bras_haut', 'charge_lourde'], ['charge_lourde']],
  'post-op-epaule': [['zone:epaule', 'appui_mains', 'prehension_forte', 'charge_lourde'], ['appui_mains', 'prehension_forte', 'charge_lourde', 'bras_haut'], ['appui_mains', 'charge_lourde']],
  'epicondylalgie-laterale': [['prehension_forte', 'appui_mains'], ['prehension_forte', 'appui_mains']],
  'epicondylalgie-mediale': [['prehension_forte', 'appui_mains']],
  'canal-carpien': [['appui_mains', 'prehension_forte']],
  'de-quervain': [['prehension', 'appui_mains'], ['prehension_forte', 'appui_mains']],
  'tendinopathie-fessiers': [['adduction_hanche', 'impact'], ['adduction_hanche']],
  'coxarthrose': [[]],
  'douleur-aine-sportif': [['impact', 'pivot', 'exo:adducteurs-copenhague'], ['pivot'], []],
  'conflit-femoro-acetabulaire': [['flexion_hanche_profonde']],
  'prothese-hanche': [['flexion_hanche_profonde', 'adduction_hanche', 'impact', 'pivot', 'charge_lourde'], ['flexion_hanche_profonde', 'adduction_hanche', 'impact', 'pivot']],
  'syndrome-femoro-patellaire': [['impact', 'flexion_genou_profonde'], ['impact'], []],
  'tendinopathie-rotulienne': [['impact', 'flexion_genou_profonde'], ['impact'], [], []],
  'gonarthrose': [['impact']],
  'rupture-lca': [['impact', 'pivot', 'flexion_genou_profonde', 'charge_lourde'], ['impact', 'pivot'], ['pivot'], []],
  'lesion-meniscale': [['flexion_genou_profonde', 'pivot']],
  'syndrome-bandelette': [['impact'], []],
  'prothese-genou': [['impact', 'pivot', 'flexion_genou_profonde', 'charge_lourde'], ['impact', 'pivot', 'flexion_genou_profonde']],
  'osgood-schlatter': [['impact', 'flexion_genou_profonde']],
  'entorse-cheville': [['impact', 'pivot', 'appui_unipodal'], ['impact', 'pivot'], []],
  'instabilite-chronique-cheville': [[]],
  'tendinopathie-achille': [['impact'], ['impact'], []],
  'fasciopathie-plantaire': [['impact']],
  'periostite-tibiale': [['impact'], []],
  'lesion-mollet': [['impact', 'appui_unipodal', 'etirement:mollet', 'exo:rouleau-mollet'], ['impact'], []],
  'lesion-ischio-jambiers': [['impact', 'charge_lourde', 'etirement:ischio-jambiers', 'exo:rouleau-ischio', 'exo:nordic-ischio'], ['impact', 'exo:nordic-ischio'], []],
  'courbatures': [[]],
  'prevention-chutes-senior': [['impact']],
  'osteoporose': [['flexion_rachis']],
  'grossesse-post-partum': [['impact', 'ventre', 'charge_lourde'], ['impact', 'charge_lourde']],
  // 1.1 : 35 blessures ajoutées
  'lesion-triceps': [['appui_mains', 'charge_lourde', 'bras_haut', 'etirement:bras'], ['charge_lourde'], []],
  'lesion-biceps': [['prehension_forte', 'charge_lourde', 'etirement:bras'], ['charge_lourde'], []],
  'tendinopathie-biceps': [['bras_haut', 'charge_lourde', 'appui_mains'], ['charge_lourde']],
  'entorse-acromio-claviculaire': [['appui_mains', 'bras_haut', 'charge_lourde', 'prehension_forte'], ['appui_mains', 'charge_lourde'], []],
  'fracture-clavicule': [['zone:epaule', 'appui_mains', 'prehension_forte', 'charge_lourde', 'bras_haut', 'impact'], ['appui_mains', 'charge_lourde', 'impact'], ['charge_lourde']],
  'entorse-poignet': [['appui_mains', 'prehension_forte'], ['appui_mains'], []],
  'fracture-poignet': [['appui_mains', 'prehension', 'charge_lourde'], ['appui_mains', 'prehension_forte'], []],
  'entorse-doigt': [['prehension', 'appui_mains'], ['prehension_forte']],
  'entorse-pouce': [['prehension', 'appui_mains'], ['prehension_forte', 'appui_mains']],
  'entorse-cervicale': [['impact', 'charge_lourde'], []],
  'torticolis': [['impact', 'charge_lourde'], []],
  'spondylolyse': [['extension_rachis', 'impact', 'charge_lourde'], ['extension_rachis', 'impact'], []],
  'syndrome-piriforme': [['adduction_hanche']],
  'lesion-adducteurs': [['impact', 'pivot', 'etirement:aine', 'exo:adducteurs-copenhague'], ['impact', 'pivot', 'exo:adducteurs-copenhague'], []],
  'lesion-quadriceps': [['impact', 'flexion_genou_profonde', 'exo:etirement-quadriceps', 'exo:rouleau-quadriceps'], ['impact'], []],
  'contusion-cuisse': [['impact', 'exo:rouleau-quadriceps', 'exo:etirement-quadriceps'], ['impact', 'exo:rouleau-quadriceps'], []],
  'tendinopathie-ischio-proximale': [['flexion_hanche_profonde', 'etirement:ischio-jambiers', 'impact'], ['flexion_hanche_profonde', 'etirement:ischio-jambiers'], ['etirement:ischio-jambiers']],
  'entorse-genou-lli': [['impact', 'pivot', 'flexion_genou_profonde', 'appui_unipodal'], ['impact', 'pivot'], []],
  'luxation-rotule': [['impact', 'pivot', 'flexion_genou_profonde', 'charge_lourde'], ['impact', 'pivot', 'flexion_genou_profonde'], []],
  'tendinopathie-quadricipitale': [['impact', 'flexion_genou_profonde'], ['impact'], []],
  'bursite-patte-oie': [[]],
  'post-op-menisque': [['impact', 'pivot', 'flexion_genou_profonde', 'charge_lourde'], ['impact', 'pivot'], []],
  'syndrome-loges-chronique': [['impact'], []],
  'fracture-fatigue-reprise': [['impact', 'appui_unipodal'], []],
  'entorse-cheville-haute': [['impact', 'pivot', 'appui_unipodal'], ['impact', 'pivot'], []],
  'fracture-cheville': [['impact', 'pivot', 'appui_unipodal'], ['impact', 'pivot'], []],
  'rupture-achille': [['impact', 'appui_unipodal', 'etirement:mollet', 'etirement:cheville', 'exo:excentrique-achille-marche'], ['impact', 'etirement:mollet', 'exo:excentrique-achille-marche'], []],
  'tendinopathie-tibial-posterieur': [['impact'], ['impact']],
  'tendinopathie-fibulaires': [['impact'], []],
  'tendinopathie-achille-insertion': [['impact', 'etirement:mollet', 'exo:excentrique-achille-marche'], ['etirement:mollet', 'exo:excentrique-achille-marche'], ['exo:excentrique-achille-marche']],
  'maladie-sever': [['impact']],
  'nevrome-morton': [['impact']],
  'hallux-rigidus': [['impact']],
  'metatarsalgie': [['impact']],
  'commotion-cerebrale': [['impact', 'charge_lourde', 'pivot'], ['impact', 'charge_lourde', 'pivot'], ['pivot'], []]
};
// Fréquence des blocs par catégorie (séances par semaine) ; un exercice prend la valeur de sa catégorie dans la phase,
// sinon sa propre fréquence (dosage de la base). Tendon lourd et renforcement : 3 fois/semaine, jamais 2 jours de suite.
const FREQ_DEFAUT = { mobilite: 7, respiration: 7, etirement: 7, neurodynamique: 7, 'controle-moteur': 7, proprioception: 5, cardio: 5, renforcement: 3, pliometrie: 2, reathletisation: 3, 'auto-massage': 3 };
const ISOMETRIE = /^Calmer$|Isométrie|Protection|Repos relatif|Phase aiguë|Phase douloureuse|Pauses actives|Précoce|Phase 1/;
const AIGUE = /^Calmer$|Isométrie|Protection|Repos relatif|Phase aiguë|Phase douloureuse|Précoce|Phase 1|Décharge|Après la botte|Immobilisation|Réduire la charge/;
const paComb = {};
for (const p of pa.pathologies) {
  if (!R[p.id]) throw new Error('Restrictions manquantes : ' + p.id);
  if (R[p.id].length !== p.phases.length) throw new Error(`Phases : ${p.id} ${R[p.id].length} ≠ ${p.phases.length}`);
  paComb[p.id] = {
    phases: p.phases.map((ph, i) => {
      const cats = [...new Set(ph.exercices.map(id => ex.exercices.find(e => e.id === id).categorie))];
      const frequence = {};
      cats.forEach(c => { frequence[c] = FREQ_DEFAUT[c] || 3; });
      // Phase de calme (isométrie, protection) : le renforcement léger se fait tous les jours (isométrie antalgique 1 à 2 fois/jour).
      if (ISOMETRIE.test(ph.nom) && frequence.renforcement) frequence.renforcement = 7;
      // Gravité (pour « le plus fragile d'abord ») : phase aiguë, restrictions imposées, début du parcours
      const n = p.phases.length;
      const gravite = (AIGUE.test(ph.nom) ? 10 : 0) + R[p.id][i].length + (n > 1 ? Math.round((1 - i / (n - 1)) * 3) : 0);
      return { nom: ph.nom, restrictions: R[p.id][i], frequence, gravite };
    })
  };
}
const toutesRestrictions = new Set(Object.values(R).flat(2));
const ids = new Set(ex.exercices.map(e => e.id));
for (const id of Object.keys(MUSCLE)) if (!ids.has(id)) throw new Error('Exercice inconnu (muscles) : ' + id);
for (const t of toutesRestrictions) if (t.startsWith('exo:') && !ids.has(t.slice(4))) throw new Error('Exercice inconnu : ' + t);

const comb = { version: '1.2.0', exercices: exComb, pathologies: paComb };
fs.writeFileSync(path.join(app, 'base-combinaison.js'), `/* base-combinaison.js — champs ajoutés à la base kiné pour combiner plusieurs blessures (PasAPas 1.0).
   Fichier séparé : les JSON d'origine ne sont pas modifiés. GÉNÉRÉ par dev/generer-bases.js (relecture : CADRAGE.md, tableau de combinaison).
   exercice → sollicite (zones réellement chargées), impact, appui_mains (mains ou avant-bras), prehension (aucune / legere / forte),
              cote (unilateral / bilateral), duree_min estimée (un côté), frequence (séances/semaine selon le dosage), traits (pour les restrictions),
              ci_profil (contre-indications du profil relevées dans la base), muscle (groupe travaillé, pour ne le travailler qu'une fois).
   pathologie → phases[] : restrictions (jetons appliqués aux exercices des autres blessures et des routines), frequence des blocs par catégorie,
              gravite (plus elle est haute, plus la blessure est fragile : elle décide quand deux blessures travaillent le même muscle). */
(function (r) {
  'use strict';
  const d = {
  version: '1.2.0',
  exercices: {
${Object.entries(exComb).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}
  },
  pathologies: {
${Object.entries(paComb).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}
  }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = d;
  else { r.PAP_BASE = r.PAP_BASE || {}; r.PAP_BASE.combinaison = d; }
})(typeof self !== 'undefined' ? self : this);
`);
console.log('Bases écrites :', fichiers.map(f => f[1]).join(', '), '+ base-combinaison.js');
console.log('Restrictions utilisées :', [...toutesRestrictions].sort().join(', '));
