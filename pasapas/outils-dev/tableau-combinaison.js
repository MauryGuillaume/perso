/* dev/tableau-combinaison.js — tableau de relecture de base-combinaison.js (Markdown), pour CADRAGE.md. node dev/tableau-combinaison.js app */
'use strict';
const path = require('path');
const app = path.resolve(process.argv[2] || 'app');
const C = require(path.join(app, 'base-combinaison.js')), EX = require(path.join(app, 'base-exercices.js')), PA = require(path.join(app, 'base-pathologies.js'));
const { ZONES, RESTRICTIONS } = require(path.join(app, 'combiner.js'));
const z = l => l.map(x => ZONES[x] || x).join(', ');
const oui = b => b ? 'oui' : '';
let s = '### Exercices (121)\n\n| Exercice | Sollicite | Impact | Appui mains | Préhension | Côté | Durée (1 côté) | Fréq./sem. | Autres traits | Contre-indic. profil |\n|---|---|---|---|---|---|---|---|---|---|\n';
for (const e of EX) {
  const c = C.exercices[e.id];
  s += `| ${e.nom} | ${z(c.sollicite)} | ${oui(c.impact)} | ${oui(c.appui_mains)} | ${c.prehension === 'aucune' ? '' : c.prehension.replace('legere', 'légère')} | ${c.cote === 'unilateral' ? 'unilatéral' : ''} | ${c.duree_min} min | ${c.frequence} | ${c.traits.join(', ')} | ${c.ci_profil.join(', ')} |\n`;
}
s += '\n### Pathologies et phases (41)\n\nLes restrictions s’appliquent aux exercices des **autres** blessures et des routines (jamais aux exercices de la blessure elle-même).\n\n| Pathologie | Phase | Restrictions | Fréquence des blocs (séances/semaine) |\n|---|---|---|---|\n';
const lib = t => { const [k, v] = t.split(':'); return v ? `${k === 'exo' ? 'pas de ' + (EX.find(e => e.id === v) || {}).nom : k === 'zone' ? 'aucun effort : ' + (ZONES[v] || v) : 'pas d’étirement : ' + (ZONES[v] || v)}` : RESTRICTIONS[k]; };
for (const p of PA) C.pathologies[p.id].phases.forEach((ph, i) => {
  s += `| ${i ? '' : p.nom + ' (' + p.auto_gestion_possible + ')'} | ${ph.nom} | ${ph.restrictions.map(lib).join(' ; ') || '—'} | ${Object.entries(ph.frequence).map(([k, v]) => `${k} ${v}`).join(', ')} |\n`;
});
process.stdout.write(s);
