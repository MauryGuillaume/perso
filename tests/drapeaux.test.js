/* tests/drapeaux.test.js — le questionnaire de sécurité ne pose que les questions de la zone de la blessure (et les signes généraux).
   Lancer : node tests/drapeaux.test.js */
'use strict';
const assert = require('assert'), path = require('path');
const r = f => require(path.join(__dirname, '..', f));
global.self = global; global.window = global;
r('config.js');
self.PAP_BASE = { exercices: r('base-exercices.js'), pathologies: r('base-pathologies.js'), drapeaux: r('base-drapeaux.js'), tests: r('base-tests.js'), programmes: r('base-programmes.js'), sources: r('base-sources.js'), combinaison: r('base-combinaison.js') };
self.PAP_COMBINER = r('combiner.js'); self.PAP_PROGRESSION = r('progression.js');
r('pap-donnees.js');
const ids = p => window.pap.drapeauxPour(p).map(d => d.id);
let ok = 0;
const t = (nom, f) => { f(); ok++; console.log('  ✓ ' + nom); };
t('Coude : pas de mollet gonflé (phlébite), mais le syndrome des loges (avant-bras) reste', () => {
  ['epicondylalgie-laterale', 'epicondylalgie-mediale'].forEach(p => { assert(!ids(p).includes('rf-phlebite'), p); assert(ids(p).includes('rf-syndrome-loges'), p); assert(ids(p).includes('rf-traumatisme-fracture'), p); });
});
t('Épaule, poignet : aucun signe propre à la jambe', () => {
  ['tendinopathie-coiffe', 'de-quervain', 'canal-carpien'].forEach(p => assert(!ids(p).includes('rf-phlebite'), p));
});
t('Jambe : la phlébite reste demandée', () => {
  ['tendinopathie-achille', 'lesion-mollet', 'gonarthrose', 'prothese-hanche'].forEach(p => assert(ids(p).includes('rf-phlebite'), p));
});
t('Dos : queue de cheval demandée, pas pour le cou', () => {
  assert(ids('lombalgie-aigue').includes('rf-queue-cheval')); assert(!ids('cervicalgie-commune').includes('rf-queue-cheval'));
});
t('Blessures « générales » : seulement leurs propres signes', () => {
  assert.deepStrictEqual(ids('courbatures'), ['rf-rhabdomyolyse']);
});
t('1.1 — Bras (triceps, biceps) : rupture et loges demandées, pas la phlébite du mollet', () => {
  ['lesion-triceps', 'lesion-biceps'].forEach(p => { assert(ids(p).includes('rf-rupture-tendon'), p); assert(ids(p).includes('rf-syndrome-loges'), p); assert(!ids(p).includes('rf-phlebite'), p); });
});
t('1.1 — Fracture du poignet : algodystrophie demandée ; entorse du poignet : scaphoïde demandé', () => {
  assert(ids('fracture-poignet').includes('rf-algodystrophie')); assert(ids('entorse-poignet').includes('rf-fracture-scaphoide'));
});
t('1.1 — Cuisse : phlébite et loges demandées ; commotion : signes de gravité du choc à la tête', () => {
  assert(ids('lesion-quadriceps').includes('rf-phlebite')); assert(ids('contusion-cuisse').includes('rf-syndrome-loges'));
  assert(ids('commotion-cerebrale').includes('rf-commotion-alarme'));
});
t('1.1 — Chaque zone de blessure a un nom affiché et les zones des membres demandent le côté', () => {
  const C = self.PAP_COMBINER;
  window.pap.B.pathologies.forEach(p => { assert(C.ZONES[p.zone], p.zone); assert(C.ZONES_ORDRE.includes(p.zone), p.zone); });
  ['bras', 'cuisse'].forEach(z => assert(C.LATERALES.has(z), z));
  assert(window.pap.B.pathologies.length >= 76);
});
t('Aucune blessure sans question de sécurité', () => window.pap.B.pathologies.forEach(p => assert(ids(p.id).length > 0, p.id)));
console.log(`\n${ok} test(s) réussi(s), 0 en échec.`);
