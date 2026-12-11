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
const q = p => window.pap.drapeauxPour(p);
const texte = p => q(p).map(d => d.question + ' ' + d.signes.join(' ')).join(' | ');
t('Tennis elbow : ni mollet, ni fracture, ni syndrome des loges (pas de choc) ; une seule question, sur le coude', () => {
  ['epicondylalgie-laterale', 'epicondylalgie-mediale'].forEach(p => {
    ['rf-phlebite', 'rf-traumatisme-fracture', 'rf-syndrome-loges'].forEach(x => assert(!ids(p).includes(x), p + ' ' + x));
    assert(!/mollet|jambe|orteil/i.test(texte(p)), p); assert(/coude/.test(texte(p)), p);
  });
});
t('Épaule, poignet : aucun signe propre à la jambe', () => {
  ['tendinopathie-coiffe', 'de-quervain', 'canal-carpien', 'lesion-triceps', 'fracture-poignet'].forEach(p => assert(!/mollet|orteil|4 pas/i.test(texte(p)), p));
});
t('Jambe : la phlébite reste demandée', () => {
  ['tendinopathie-achille', 'lesion-mollet', 'gonarthrose', 'prothese-hanche', 'lesion-quadriceps'].forEach(p => assert(ids(p).includes('rf-phlebite'), p));
});
t('Entorse de cheville : la question de fracture parle de la jambe (règle d’Ottawa)', () => {
  const d = q('entorse-cheville').find(x => x.id === 'rf-traumatisme-fracture');
  assert(d && /4 pas/.test(d.signes.join(' ')));
});
t('Dos : queue de cheval demandée, pas pour le cou ; signes généraux regroupés en une question', () => {
  assert(ids('lombalgie-aigue').includes('rf-queue-cheval')); assert(!ids('cervicalgie-commune').includes('rf-queue-cheval'));
  assert.strictEqual(q('lombalgie-aigue').filter(d => d.regroupe).length, 1);
});
t('Blessures « générales » : seulement leurs propres signes', () => {
  assert.deepStrictEqual(ids('courbatures'), ['rf-rhabdomyolyse']);
});
t('1.1 — Bras (triceps, biceps) : rupture demandée, pas la phlébite du mollet', () => {
  ['lesion-triceps', 'lesion-biceps'].forEach(p => { assert(ids(p).includes('rf-rupture-tendon'), p); assert(!ids(p).includes('rf-phlebite'), p); });
});
t('1.1 — Fracture du poignet : loges et algodystrophie demandées ; entorse du poignet : scaphoïde demandé', () => {
  assert(ids('fracture-poignet').includes('rf-algodystrophie')); assert(ids('fracture-poignet').includes('rf-syndrome-loges')); assert(ids('entorse-poignet').includes('rf-fracture-scaphoide'));
});
t('1.1 — Cuisse : phlébite et loges demandées après un choc ; commotion : signes de gravité du choc à la tête', () => {
  assert(ids('lesion-quadriceps').includes('rf-phlebite')); assert(ids('contusion-cuisse').includes('rf-syndrome-loges'));
  assert(ids('commotion-cerebrale').includes('rf-commotion-alarme'));
});
t('1.1 — Chaque zone de blessure a un nom affiché et les zones des membres demandent le côté', () => {
  const C = self.PAP_COMBINER;
  window.pap.B.pathologies.forEach(p => { assert(C.ZONES[p.zone], p.zone); assert(C.ZONES_ORDRE.includes(p.zone), p.zone); });
  ['bras', 'cuisse'].forEach(z => assert(C.LATERALES.has(z), z));
  assert(window.pap.B.pathologies.length >= 76);
});
t('1.3 — Au plus 4 questions, au plus 4 signes chacune, toutes formulées en question', () => window.pap.B.pathologies.forEach(p => {
  const l = q(p.id); assert(l.length <= 4, p.id + ' : ' + l.length);
  l.forEach(d => { assert(/\?$/.test(d.question), p.id + ' ' + d.id); assert(d.signes.length <= 4, p.id + ' ' + d.id); });
}));
t('Aucune blessure sans question de sécurité', () => window.pap.B.pathologies.forEach(p => assert(ids(p.id).length > 0, p.id)));
console.log(`\n${ok} test(s) réussi(s), 0 en échec.`);
