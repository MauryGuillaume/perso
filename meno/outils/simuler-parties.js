/* outils/simuler-parties.js — recette du moteur de Meno : des parties jouées par des robots, sans base ni réseau.
   node outils/simuler-parties.js [nombre de parties, défaut 2000]
   Chaque partie : composition tirée au hasard (8 à 20 joueurs, tous les rôles du catalogue), choix et votes au hasard.
   Vérifie : aucune erreur, chaque partie se termine, un vainqueur cohérent, aucune vue ne dévoile un rôle caché. */
'use strict';
const M = require('../app/moteur.js');
const { ROLES, compositions, controler, roleMaison } = require('../public/roles.js');

const N = parseInt(process.argv[2], 10) || 2000;
const hasard = n => Math.floor(Math.random() * n);
const pioche = l => l[hasard(l.length)];

function compoAuHasard(n) {
  const c = { loup: Math.max(1, Math.round(n / 5)) };
  const ids = Object.keys(ROLES).filter(r => !['villageois', 'loup', 'voleur'].includes(r));
  let place = n - c.loup;
  for (const r of ids.sort(() => Math.random() - 0.5)) {
    const g = ROLES[r].groupe || 1;
    if (place - g < 0 || Math.random() < 0.45) continue;
    c[r] = g; place -= g;
  }
  if (place > 0) c.villageois = place;
  if (Math.random() < 0.2) { c.voleur = 1; c.villageois = (c.villageois || 0) + 1; }
  return c;
}

function cibleChamp(ch) {
  if (ch.type === 'cibles') {
    if (!ch.cibles.length) return [];
    if (Math.random() < 0.25 && !ch.min) return [];
    const k = Math.max(ch.min || 0, Math.min(ch.nb, ch.ordre ? 1 + hasard(3) : ch.nb));
    return ch.cibles.slice().sort(() => Math.random() - 0.5).slice(0, Math.min(k, ch.cibles.length));
  }
  if (ch.type === 'options') return Math.random() < 0.3 && !ch.min ? null : pioche(ch.options).val;
  if (ch.type === 'texte') return 'Est-ce un loup ?';
  return null;
}

const stats = { parties: 0, camps: {}, tours: 0, erreurs: 0, fuites: 0, maisons: 0 };
const defsMaison = { maison_a: roleMaison({ id: 'a', nom: 'Guérisseur', camp: 'village', pouvoir: 'proteger', texte: 'Protège' }), maison_b: roleMaison({ id: 'b', nom: 'Ombre', camp: 'loups', pouvoir: 'tuer', texte: 'Tue une fois', meute: false }) };

for (let p = 0; p < N; p++) {
  const n = 8 + hasard(13);
  let compo = p % 3 === 0 ? pioche(compositions(n, Math.random() < 0.7)).roles : compoAuHasard(n);
  let defs = {};
  if (p % 10 === 0) { compo = Object.assign({}, compo); compo.villageois = (compo.villageois || 0) - 2; if (compo.villageois < 0) continue; compo.maison_a = 1; compo.maison_b = 1; defs = defsMaison; stats.maisons++; }
  const ctl = controler(compo, n, Object.assign({}, ROLES, defs));
  if (!ctl.ok) { console.error('Composition refusée', compo, ctl.messages); process.exitCode = 1; continue; }
  const joueurs = Array.from({ length: n }, (_, i) => ({ id: 'j' + i, prenom: 'Joueur' + i, emoji: '🙂', place: i }));
  let t = 1e12;
  const options = { capitaine: Math.random() < 0.7, reveler: pioche(['role', 'camp', 'rien']), egalite: pioche(['revote', 'personne']), durees: { nuit: 10, roles: { voyante: 25 } } };
  const E = M.creer({ joueurs, composition: compo, defs, options }, t);
  let boucles = 0;
  try {
    while (E.phase !== 'fin' && boucles < 5000) {
      boucles++;
      if (Math.random() < 0.01 && E.fin) { M.commande(E, 'pause', t); t += 5000; M.commande(E, 'reprendre', t); }
      for (const j of joueurs) {
        const v = M.vue(E, j.id, { t });
        // Aucune fuite : un joueur vivant ne voit le rôle d'un autre que s'il est révélé, mort (selon l'option) ou fini
        if (v.moi && v.moi.vivant && E.phase !== 'fin') for (const o of v.joueurs) if (o.role && o.id !== j.id && !E.j[o.id].revele) { stats.fuites++; }
        if (E.phase === 'revelation' && Math.random() < 0.9) M.agir(E, j.id, { type: 'pret' }, t);
        if (v.action && !v.action.fait) {
          const corps = {};
          for (const ch of v.action.champs) corps[ch.cle] = cibleChamp(ch);
          M.agir(E, j.id, corps, t);
        } else if (v.leurre && Math.random() < 0.5) M.agir(E, j.id, { soupcon: pioche(v.leurre.cibles) }, t);
        if (v.question && !v.question.reponse) M.agir(E, j.id, { type: 'medium', reponse: pioche(['oui', 'non']) }, t);
        if (v.vote && v.vote.peut && v.vote.monVote === undefined && Math.random() < 0.95) M.voter(E, j.id, Math.random() < 0.1 ? null : pioche(v.vote.cibles), t);
        if (v.juge && Math.random() < 0.2) M.agir(E, j.id, { type: 'juge' }, t);
        if (v.accuser && Math.random() < 0.1) M.agir(E, j.id, { type: 'accuser', cible: pioche(v.accuser.cibles) }, t);
      }
      if (E.phase === 'fin') break;
      t = Math.max(t + 100, E.fin || t + 100);
      M.avancer(E, t);
    }
    if (E.phase !== 'fin') throw new Error('partie sans fin (' + E.phase + ', tour ' + E.tour + ')');
    const g = E.fini;
    if (!g || !g.camp) throw new Error('vainqueur absent');
    stats.camps[g.camp] = (stats.camps[g.camp] || 0) + 1;
    stats.tours += E.tour;
    stats.parties++;
    // Vue de fin : tous les rôles révélés, récit présent
    const vf = M.vue(E, 'j0', { t });
    if (!vf.fini || !vf.recit.length || vf.joueurs.some(o => !o.role)) throw new Error('vue de fin incomplète');
    JSON.stringify(E);
  } catch (e) {
    stats.erreurs++;
    if (stats.erreurs <= 5) console.error(`Partie ${p} (${n} joueurs, ${JSON.stringify(compo)}) : ${e.stack}`);
  }
}
console.log(`Parties jouées : ${stats.parties} / ${N} (dont ${stats.maisons} avec des rôles maison)`);
console.log(`Vainqueurs : ${Object.entries(stats.camps).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
console.log(`Nuits par partie en moyenne : ${(stats.tours / Math.max(1, stats.parties)).toFixed(1)}`);
console.log(`Erreurs : ${stats.erreurs} · Rôles cachés dévoilés : ${stats.fuites}`);
if (stats.erreurs || stats.fuites) { console.log('« Non conforme »'); process.exitCode = 1; } else console.log('« Conforme »');
