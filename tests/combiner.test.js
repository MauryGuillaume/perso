/* tests/combiner.test.js — tests de la combinaison de blessures (PasAPas). Lancer : node tests/combiner.test.js
   Sans dépendance (node:assert). Les données sont celles embarquées dans l'app (base-*.js). */
'use strict';
const assert = require('assert');
const path = require('path');
const r = f => require(path.join(__dirname, '..', f));
const base = { exercices: r('base-exercices.js'), pathologies: r('base-pathologies.js'), programmes: r('base-programmes.js'), combinaison: r('base-combinaison.js') };
const { combiner, semaine } = r('combiner.js');
const P = r('progression.js');

const LUNDI = '2026-12-14', MARDI = '2026-12-15';
const phase = (patho, nom) => base.pathologies.find(p => p.id === patho).phases.findIndex(ph => ph.nom === nom);
const ids = s => s.blocs.map(b => b.id);
const bloc = (s, id) => s.blocs.find(b => b.id === id);
const tousIds = s => ids(s).concat(s.reportes.map(x => x.id));
let ok = 0, ko = 0;
function test(nom, f) {
  try { f(); ok++; console.log('  ✓ ' + nom); } catch (e) { ko++; console.log('  ✗ ' + nom + '\n      ' + e.message.split('\n').join('\n      ')); }
}
function resume(s) {
  return s.blocs.map(b => `      [${b.section}] ${b.id}${b.pourNoms.length ? ' (pour : ' + b.pourNoms.join(', ') + ')' : ''}${b.consigneCote ? ' — ' + b.consigneCote : ''} ${b.duree_min} min`).join('\n')
    + (s.remplaces.length ? '\n      remplacés : ' + s.remplaces.map(x => x.texte).join(' | ') : '')
    + (s.retires.length ? '\n      retirés : ' + s.retires.map(x => x.texte).join(' | ') : '')
    + (s.reportes.length ? '\n      reportés : ' + s.reportes.map(x => x.id).join(', ') : '');
}

console.log('Combinaison de blessures — PasAPas\n');

/* 1. Périostite tibiale (réduire la charge) + épicondylalgie latérale droite (renforcer) */
const tibia = { id: 'b1', pathologie: 'periostite-tibiale', cote: 'droit', phase: phase('periostite-tibiale', 'Réduire la charge') };
const coude = { id: 'b2', pathologie: 'epicondylalgie-laterale', cote: 'droit', phase: phase('epicondylalgie-laterale', 'Renforcer') };
const s1 = combiner({ base, blessures: [tibia, coude], duree: 40, date: LUNDI });
console.log('  Périostite + épicondylalgie droite, 40 min, lundi :\n' + resume(s1));
test('Périostite + épicondylalgie : pas de sauts ni de course', () => {
  ['sauts-pogo', 'sauts-progressifs', 'course-reprise'].forEach(id => assert(!tousIds(s1).includes(id), id + ' présent'));
});
test('Périostite + épicondylalgie : vélo et montées sur pointe gardés', () => {
  ['velo-leger', 'montee-pointes-bipodal', 'montee-pointes-genou-flechi'].forEach(id => assert(tousIds(s1).includes(id), id + ' absent'));
});
test('Périostite + épicondylalgie : extension du poignet excentrique et Tyler twist bras droit', () => {
  ['extension-poignet-excentrique', 'torsion-barre-flexible'].forEach(id => {
    const b = bloc(s1, id); assert(b, id + ' absent');
    assert.strictEqual(b.cotes, 'droit'); assert.match(b.consigneCote, /bras droit/);
  });
});
test('Périostite + épicondylalgie : chaque blessure garde au moins un bloc', () => {
  assert(s1.blocs.some(b => b.pour.includes('b1'))); assert(s1.blocs.some(b => b.pour.includes('b2')));
});
test('Ordre : échauffement → principal → retour au calme', () => {
  const sec = s1.blocs.map(b => b.section);
  assert.strictEqual(sec[0], 'echauffement'); assert.strictEqual(sec[sec.length - 1], 'calme');
  const rangs = sec.map(x => ({ echauffement: 0, principal: 1, calme: 2 }[x]));
  assert.deepStrictEqual(rangs, rangs.slice().sort());
});
const s1r = combiner({ base, blessures: [tibia, coude], routines: ['routine-echauffement-dynamique', 'prevention-membres-inferieurs'], duree: 40, date: LUNDI });
console.log('  … avec échauffement dynamique et prévention :\n' + resume(s1r));
test('Routines ajoutées : leurs sauts sont retirés (repos actif à la place)', () => {
  ['sauts-pogo', 'sauts-progressifs'].forEach(id => {
    assert(!tousIds(s1r).includes(id), id + ' présent');
    assert(s1r.retires.concat(s1r.remplaces.map(x => Object.assign({ id: x.de }, x))).some(x => x.id === id && /sauts et course déconseillés pour votre tibia/.test(x.texte)), id + ' : raison absente');
  });
});
test('Routines ajoutées : gainage et pompe au mur remplacés par une version sans appui sur les mains', () => {
  const g = s1r.remplaces.find(x => x.de === 'gainage-ventral');
  assert(g, 'gainage-ventral non remplacé');
  assert.match(g.texte, /appui sur les mains déconseillé pour votre coude droit/);
  assert(!base.combinaison.exercices[g.par].appui_mains, 'le remplaçant a un appui sur les mains');
  assert(!tousIds(s1r).includes('gainage-lateral'), 'gainage latéral présent');
  const p = combiner({ base, blessures: [tibia, coude, { id: 'b3', pathologie: 'tendinopathie-coiffe', cote: 'gauche', phase: phase('tendinopathie-coiffe', 'Renforcer') }], duree: 40, date: LUNDI });
  const pm = p.remplaces.find(x => x.de === 'pompe-mur-plus') || p.retires.find(x => x.id === 'pompe-mur-plus');
  assert(pm, 'pompe au mur gardée'); assert.match(pm.texte, /appui sur les mains déconseillé pour votre coude droit/);
  if (pm.par) assert(!base.combinaison.exercices[pm.par].appui_mains);
});

/* 2. Lombalgie aiguë + entorse de cheville gauche */
const dos = { id: 'd', pathologie: 'lombalgie-aigue', cote: null, phase: phase('lombalgie-aigue', 'Phase aiguë') };
const cheville = { id: 'c', pathologie: 'entorse-cheville', cote: 'gauche', phase: phase('entorse-cheville', 'Mobilité et charge (LOVE)') };
const s2 = combiner({ base, blessures: [dos, cheville], duree: 25, date: LUNDI });
console.log('  Lombalgie aiguë + entorse de cheville gauche, 25 min :\n' + resume(s2));
test('Lombalgie + entorse : un bloc pour chacune, côté gauche pour la cheville', () => {
  assert(s2.blocs.some(b => b.pour.includes('d'))); assert(s2.blocs.some(b => b.pour.includes('c')));
  s2.blocs.filter(b => b.pour.includes('c') && b.cotes).forEach(b => assert.strictEqual(b.cotes, 'gauche', b.id));
});
test('Lombalgie + entorse : pas d’impact ni de charge lourde, durée respectée', () => {
  s2.blocs.forEach(b => { const x = base.combinaison.exercices[b.id]; assert(!x.impact, b.id); assert(!x.traits.includes('charge_lourde'), b.id); });
  assert(s2.duree_estimee <= 25 + 1, 'durée ' + s2.duree_estimee);
});

/* 3. Tendinopathie d'Achille + syndrome fémoro-patellaire */
const achille = { id: 'a', pathologie: 'tendinopathie-achille', cote: 'droit', phase: phase('tendinopathie-achille', 'Renforcement') };
const sfp = { id: 'g', pathologie: 'syndrome-femoro-patellaire', cote: 'deux', phase: phase('syndrome-femoro-patellaire', 'Renforcer') };
const s3 = combiner({ base, blessures: [achille, sfp], duree: 40, date: LUNDI });
console.log('  Achille droit (renforcement) + fémoro-patellaire des deux côtés (renforcer), 40 min :\n' + resume(s3));
test('Achille + SFP : pas d’impact (les deux phases l’interdisent)', () => {
  tousIds(s3).forEach(id => assert(!base.combinaison.exercices[id].impact, id));
});
test('Achille + SFP : montées unipodales jambe droite, exercices du genou des deux côtés', () => {
  const m = bloc(s3, 'montee-pointes-unipodal'); assert(m, 'montée unipodale absente'); assert.strictEqual(m.cotes, 'droit'); assert.match(m.consigneCote, /jambe droite/);
  const f = s3.blocs.find(b => b.pour.includes('g') && b.cotes); assert(f, 'aucun exercice unilatéral pour le genou'); assert.strictEqual(f.cotes, 'deux');
});
test('Achille + SFP : 15 min gardent un bloc par blessure', () => {
  const c = combiner({ base, blessures: [achille, sfp], duree: 15, date: LUNDI });
  assert(c.blocs.some(b => b.pour.includes('a'))); assert(c.blocs.some(b => b.pour.includes('g'))); assert(c.reportes.length > 0);
});

/* 4. Coiffe des rotateurs + cervicalgie */
const epaule = { id: 'e', pathologie: 'tendinopathie-coiffe', cote: 'droit', phase: phase('tendinopathie-coiffe', 'Renforcer') };
const cou = { id: 'n', pathologie: 'cervicalgie-commune', cote: null, phase: phase('cervicalgie-commune', 'Renforcement') };
const s4 = combiner({ base, blessures: [epaule, cou], duree: 40, date: LUNDI });
console.log('  Coiffe droite (renforcer) + cervicalgie (renforcement), 40 min :\n' + resume(s4));
test('Coiffe + cervicalgie : exercices communs dédoublonnés avec les deux étiquettes', () => {
  ['rowing-elastique'].forEach(id => {
    const b = bloc(s4, id) || s4.reportes.find(x => x.id === id); assert(b, id + ' absent');
    if (b.pour) assert.deepStrictEqual(b.pour.slice().sort(), ['e', 'n']);
  });
  assert.strictEqual(ids(s4).length, new Set(ids(s4)).size, 'doublon');
});
test('Coiffe + cervicalgie : rotation externe du bras droit', () => {
  const b = bloc(s4, 'rotation-externe-elastique'); assert(b, 'absente'); assert.strictEqual(b.cotes, 'droit');
});
test('Coiffe (calmer) + cervicalgie : pas de bras au-dessus de la tête ni d’appui sur les mains', () => {
  const c = combiner({ base, blessures: [Object.assign({}, epaule, { phase: 0 }), cou], duree: 40, date: LUNDI });
  ids(c).forEach(id => { const x = base.combinaison.exercices[id]; if (!bloc(c, id).pour.includes('e')) { assert(!x.appui_mains, id); assert(!x.traits.includes('bras_haut'), id); } });
  assert(c.retires.concat(c.remplaces).some(x => /ytw-ventre/.test(x.id || x.de)), 'ytw-ventre non filtré');
});

/* 5. Trois blessures en même temps */
const s5 = combiner({ base, blessures: [tibia, coude, dos], duree: 25, date: LUNDI });
console.log('  Trois blessures (tibia, coude droit, bas du dos), 25 min :\n' + resume(s5));
test('3 blessures : un bloc pour chacune, rien de contre-indiqué, aucun doublon', () => {
  ['b1', 'b2', 'd'].forEach(id => assert(s5.blocs.some(b => b.pour.includes(id)), id));
  s5.blocs.forEach(b => {
    const x = base.combinaison.exercices[b.id];
    if (!b.pour.includes('b1')) assert(!x.impact, b.id + ' impact');
    if (!b.pour.includes('b2')) { assert(!x.appui_mains, b.id + ' appui'); assert(x.prehension !== 'forte', b.id + ' préhension'); }
    if (!b.pour.includes('d')) assert(!x.traits.includes('charge_lourde'), b.id + ' charge');
  });
  assert.strictEqual(ids(s5).length, new Set(ids(s5)).size);
});
test('3 blessures : la semaine montre les jours de renforcement (jamais deux jours de suite pour 3 fois/semaine)', () => {
  const sem = semaine({ base, blessures: [tibia, coude, dos], duree: 25, date: LUNDI });
  assert.strictEqual(sem.length, 7);
  const s3x = combiner({ base, blessures: [achille], duree: 40, date: MARDI });
  assert(!s3x.blocs.some(b => b.id === 'montee-pointes-genou-flechi'), 'renforcement 3 fois/semaine présent un mardi');
  assert(combiner({ base, blessures: [achille], duree: 40, date: LUNDI }).blocs.some(b => b.id === 'montee-pointes-genou-flechi'));
});

/* 6. Profil, kiné et sécurité */
test('Profil : prothèse de hanche → pas de flexion au-delà de 90°', () => {
  const c = combiner({ base, blessures: [dos], profil: { conditions: ['prothese-hanche'] }, duree: 40, date: LUNDI });
  ids(c).forEach(id => assert(!base.combinaison.exercices[id].traits.includes('flexion_hanche_profonde'), id));
  assert(c.retires.concat(c.remplaces).some(x => /prothèse de hanche/.test(x.texte)));
});
test('Profil : ostéoporose → genoux-poitrine retiré (contre-indication de la base)', () => {
  const c = combiner({ base, blessures: [dos], profil: { conditions: ['osteoporose'] }, duree: 40, date: LUNDI });
  assert(!ids(c).includes('genoux-poitrine'));
});
test('Kiné : exercice masqué, dosage et consigne qui priment', () => {
  const c = combiner({ base, blessures: [tibia], duree: 40, date: LUNDI, adaptations: { masques: ['short-foot'], dosages: { 'montee-pointes-bipodal': { series: 2, repetitions: '10' } }, consignes: { 'velo-leger': 'Résistance faible' } } });
  assert(!ids(c).includes('short-foot')); assert(c.retires.some(x => x.id === 'short-foot' && /kiné/.test(x.raison)));
  assert.strictEqual(bloc(c, 'montee-pointes-bipodal').dosage.series, 2); assert.strictEqual(bloc(c, 'velo-leger').consigneKine, 'Résistance faible');
});
test('Blessure bloquée par le questionnaire : aucun exercice proposé', () => {
  const c = combiner({ base, blessures: [Object.assign({}, tibia, { statut: 'bloquee' })], duree: 25, date: LUNDI });
  assert.strictEqual(c.blocs.length, 0);
});
test('Progression : la substitution d’une blessure est utilisée', () => {
  const c = combiner({ base, blessures: [Object.assign({}, tibia, { substitutions: { 'montee-pointes-bipodal': 'montee-pointes-unipodal' } })], duree: 40, date: LUNDI });
  assert(ids(c).includes('montee-pointes-unipodal')); assert(!ids(c).includes('montee-pointes-bipodal'));
});

/* 7. Feu tricolore et règles de progression */
test('Feu tricolore : 0-2 vert, 3-5 orange, > 5 rouge', () => {
  assert.strictEqual(P.feu(2), 'vert'); assert.strictEqual(P.feu(3), 'orange'); assert.strictEqual(P.feu(5), 'orange'); assert.strictEqual(P.feu(6), 'rouge');
});
test('Progression après 2 séances vertes, régression si rouge ou pire le lendemain, sinon garder', () => {
  assert.strictEqual(P.decision([{ douleur: 1, lendemain: 'pareil' }, { douleur: 2, lendemain: 'mieux' }]), 'progression');
  assert.strictEqual(P.decision([{ douleur: 1 }]), 'garder');
  assert.strictEqual(P.decision([{ douleur: 1 }, { douleur: 4, lendemain: 'pareil' }]), 'garder');
  assert.strictEqual(P.decision([{ douleur: 1 }, { douleur: 7 }]), 'regression');
  assert.strictEqual(P.decision([{ douleur: 1 }, { douleur: 2, lendemain: 'pire' }]), 'regression');
});
test('Durées de phase et délai de non-amélioration lus dans la base', () => {
  assert.strictEqual(P.semainesFin('2 à 6 semaines'), 6); assert.strictEqual(P.semainesFin('3 jours à 3 semaines'), 3);
  assert.strictEqual(P.semainesFin('Au long cours'), null); assert.strictEqual(P.semainesFin('0 à 2 semaines (après chirurgie)'), 2);
  assert.strictEqual(P.delaiAmelioration("90 % d'amélioration en moins de 4 à 6 semaines (HAS 2019)."), 4);
  assert.strictEqual(P.delaiAmelioration('Chronique, fluctuante.'), 3);
  assert.strictEqual(P.delaiAmelioration('Souvent 6 à 12 mois sans traitement'), 6);
});
test('Critères de passage transformés en questions oui/non', () => {
  assert.deepStrictEqual(P.questionsPassage('Douleur en baisse et activités quotidiennes possibles'), ['Votre douleur est-elle en baisse ?', 'Les activités quotidiennes sont-elles possibles ?']);
  assert(P.questionsPassage(null).length >= 2);
});
test('Toutes les combinaisons de 2 blessures (toutes les blessures deux à deux, toutes phases) : rien de contre-indiqué', () => {
  let n = 0;
  const pas = base.pathologies;
  for (const a of pas) for (const b of pas) {
    if (a.id >= b.id) continue;
    for (let i = 0; i < a.phases.length; i++) for (let j = 0; j < b.phases.length; j++) {
      const A = { id: 'A', pathologie: a.id, cote: 'droit', phase: i }, B = { id: 'B', pathologie: b.id, cote: 'gauche', phase: j };
      const s = combiner({ base, blessures: [A, B], duree: 25, date: LUNDI });
      const rA = base.combinaison.pathologies[a.id].phases[i].restrictions, rB = base.combinaison.pathologies[b.id].phases[j].restrictions;
      s.blocs.forEach(bl => {
        if (!bl.pour.includes('A')) rA.forEach(t => assert(!viole(bl.id, t), `${a.id}/${b.id} : ${bl.id} viole ${t}`));
        if (!bl.pour.includes('B')) rB.forEach(t => assert(!viole(bl.id, t), `${a.id}/${b.id} : ${bl.id} viole ${t}`));
      });
      assert.strictEqual(new Set(ids(s)).size, ids(s).length);
      n++;
    }
  }
  console.log(`      (${n} combinaisons vérifiées)`);
});
function viole(id, t) {
  const x = base.combinaison.exercices[id], e = base.exercices.find(y => y.id === id), [k, v] = t.split(':');
  return k === 'impact' ? x.impact : k === 'appui_mains' ? x.appui_mains : k === 'prehension_forte' ? x.prehension === 'forte' : k === 'prehension' ? x.prehension !== 'aucune'
    : k === 'zone' ? x.sollicite.includes(v) : k === 'etirement' ? e.categorie === 'etirement' && e.zones.includes(v) : k === 'exo' ? id === v : x.traits.includes(k);
}

/* ---------- 1.2 : cumul (un muscle et le cardio une seule fois, le plus fragile d'abord) ---------- */
const MU = id => base.combinaison.exercices[id].muscle;
const ischioAigu = { id: 'i', pathologie: 'lesion-ischio-jambiers', cote: 'droit', phase: 0 };
const chevilleReathle = { id: 'c2', pathologie: 'entorse-cheville', cote: 'gauche', phase: 2 };
test('Cumul : une blessure en protection impose le repos actif à celle en réathlétisation (pas de course ni de sauts)', () => {
  const s = combiner({ base, blessures: [ischioAigu, chevilleReathle], duree: 40, date: LUNDI });
  ['course-reprise', 'sauts-pogo', 'sauts-progressifs', 'changements-direction'].forEach(id => assert(!ids(s).includes(id), id));
  assert(s.remplaces.some(x => x.de === 'course-reprise' && /repos actif/.test(x.texte)), 'repos actif annoncé');
  assert(s.blocs.some(b => b.categorie === 'cardio' && b.pour.includes('c2')), 'le cardio sert aussi la cheville');
});
test('Cumul : le même muscle n’est travaillé qu’une fois, avec les exercices de la blessure la plus fragile', () => {
  const s = combiner({ base, blessures: [{ id: 'm', pathologie: 'lesion-mollet', cote: 'droit', phase: 1 }, { id: 'a', pathologie: 'tendinopathie-achille', cote: 'gauche', phase: 1 }], duree: 40, date: LUNDI });
  assert(!ids(s).includes('excentrique-achille-marche'), 'l’excentrique (plus dur) ne s’ajoute pas au mollet fraîchement blessé');
  assert(s.fusions.some(x => x.de === 'excentrique-achille-marche' && /même muscle \(mollet\)/.test(x.texte)), 'fusion expliquée');
  s.blocs.filter(b => MU(b.id) === 'mollet').forEach(b => assert(b.pour.includes('m') && b.pour.includes('a'), b.id + ' compte pour les deux'));
});
test('Cumul : un seul cardio, même quand deux blessures en prescrivent', () => {
  const s = combiner({ base, blessures: [{ id: 'k', pathologie: 'commotion-cerebrale', phase: 1 }, { id: 'g', pathologie: 'gonarthrose', cote: 'droit', phase: 0 }], duree: 40, date: LUNDI });
  assert.strictEqual(s.blocs.filter(b => b.categorie === 'cardio').length, 1);
});
test('Cumul : sur toutes les paires de blessures, jamais deux cardios ni deux blessures qui chargent le même muscle séparément', () => {
  let n = 0;
  base.pathologies.forEach(p1 => base.pathologies.forEach(p2 => {
    if (p1.id >= p2.id) return;
    [0, p1.phases.length - 1].forEach(i => [0, p2.phases.length - 1].forEach(j => {
      const s = combiner({ base, blessures: [{ id: 'x', pathologie: p1.id, cote: 'droit', phase: i }, { id: 'y', pathologie: p2.id, cote: 'gauche', phase: j }], duree: 40, date: LUNDI });
      n++;
      assert(s.blocs.filter(b => b.categorie === 'cardio').length <= 1, `${p1.id}+${p2.id} : 2 cardios`);
      const parM = {};
      s.blocs.filter(b => b.categorie === 'renforcement' && MU(b.id) && b.pour.length).forEach(b => { (parM[MU(b.id)] = parM[MU(b.id)] || []).push(b); });
      Object.entries(parM).forEach(([m, l]) => { const seuls = new Set(l.filter(b => b.pour.length === 1).map(b => b.pour[0])); assert(seuls.size <= 1, `${p1.id}+${p2.id} : ${m} travaillé séparément`); });
    }));
  }));
  console.log(`      (${n} combinaisons vérifiées)`);
});

/* ---------- 1.4 : matériel disponible ---------- */
const { manqueMateriel } = r('combiner.js');
const EXB = id => base.exercices.find(e => e.id === id);
test('Matériel : « A ou B » et « (option) » ne bloquent pas ; bouteille ou haltère léger se remplacent à la maison', () => {
  assert.deepStrictEqual(manqueMateriel(EXB('flexion-coude-elastique'), ['halteres']), []);
  assert.deepStrictEqual(manqueMateriel(EXB('extension-poignet-excentrique'), []), []);
  assert.deepStrictEqual(manqueMateriel(EXB('rouleau-mollet'), []), ['rouleau de massage']);
  assert.deepStrictEqual(manqueMateriel(EXB('velo-leger'), undefined), [], 'matériel non précisé : tout est permis');
});
test('Matériel : avec seulement un élastique, pas de vélo ni d’haltères dans la séance (remplacés)', () => {
  const s = combiner({ base, blessures: [{ id: 'g', pathologie: 'entorse-genou-lli', cote: 'droit', phase: 0 }, { id: 'c', pathologie: 'entorse-cheville', cote: 'gauche', phase: 1 }], profil: { conditions: [], materiel: ['elastique'] }, duree: 40, date: LUNDI });
  assert(!ids(s).includes('velo-leger'));
  assert(s.remplaces.some(x => x.de === 'velo-leger' && /pas de vélo/.test(x.texte)));
  assert(ids(s).includes('eversion-elastique'), 'l’élastique est utilisé');
});
test('Matériel : sur toutes les blessures, sans aucun matériel, aucun exercice ne demande de matériel', () => {
  base.pathologies.forEach(p => p.phases.forEach((ph, i) => {
    const s = combiner({ base, blessures: [{ id: 'x', pathologie: p.id, cote: 'droit', phase: i }], profil: { conditions: [], materiel: [] }, duree: 40, date: LUNDI });
    s.blocs.forEach(b => assert.deepStrictEqual(manqueMateriel(EXB(b.id), []), [], `${p.id} phase ${i} : ${b.id}`));
  }));
});

console.log(`\n${ok} test(s) réussi(s), ${ko} en échec.`);
process.exitCode = ko ? 1 : 0;
