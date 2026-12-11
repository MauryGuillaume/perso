/* tester-regles.js — tests des règles de calcul de Scoreo (node outils/tester-regles.js). Outil de recette, pas utile en ligne. */
'use strict';
const path = require('path');
const S = require(path.join(__dirname, '..', 'scoreo-jeux.js'));
let ok = 0, ko = 0;
function egal(nom, recu, attendu) {
  const a = JSON.stringify(recu), b = JSON.stringify(attendu);
  if (a === b) { ok++; } else { ko++; console.log('  ✗ ' + nom + '\n      reçu    ' + a + '\n      attendu ' + b); }
}
const J = n => Array.from({ length: n }, (_, i) => ({ id: 'j' + (i + 1), nom: 'J' + (i + 1), couleur: i + 1 }));
const partie = (jeu, joueurs, manches, reglages = {}, equipes = null) => ({ modele: S.jeuIntegre(jeu) || jeu, joueurs, equipes, reglages, manches: manches.map(s => ({ saisie: s })) });
const tot = c => c.totaux;

// Tarot à 4 : garde, 2 bouts, 45 points → (25 + 4) × 2 = 58 ; preneur ×3
let c = S.calculer(partie('tarot', J(4), [{ preneur: 'j1', contrat: 'garde', bouts: 2, points: 45 }]));
egal('tarot 4 garde réussie', tot(c), { j1: 174, j2: -58, j3: -58, j4: -58 });
// petit au bout de l'attaque + poignée simple, prise chutée : 0 bout, 50 pts → -(25+6)×1 + 10 - 20 = -41
c = S.calculer(partie('tarot', J(4), [{ preneur: 'j2', contrat: 'prise', bouts: 0, points: 50, petit: 'attaque', poignee: 'simple' }]));
egal('tarot chute + petit + poignée', tot(c), { j1: 41, j2: -123, j3: 41, j4: 41 });
// Tarot à 5 avec appelé : garde sans, 3 bouts, 36 pts → 25×4 = 100 ; preneur ×2, appelé ×1
c = S.calculer(partie('tarot', J(5), [{ preneur: 'j1', appele: 'j3', contrat: 'garde-sans', bouts: 3, points: 36 }]));
egal('tarot 5 appelé', tot(c), { j1: 200, j2: -100, j3: 100, j4: -100, j5: -100 });
egal('tarot somme nulle', Object.values(tot(c)).reduce((a, b) => a + b, 0), 0);
// Tarot à 5 seul, Tarot à 3, chelem annoncé réussi
c = S.calculer(partie('tarot', J(5), [{ preneur: 'j1', appele: 'j1', contrat: 'garde', bouts: 1, points: 51 }]));
egal('tarot 5 seul', tot(c).j1, 200);
c = S.calculer(partie('tarot', J(3), [{ preneur: 'j1', contrat: 'garde-contre', bouts: 3, points: 91, chelem: 'annonce-reussi' }]));
egal('tarot 3 chelem', tot(c), { j1: 2 * ((25 + 55) * 6 + 400), j2: -880, j3: -880 });

// Belote : 2 équipes
const EQ = [['j1', 'j3'], ['j2', 'j4']];
c = S.calculer(partie('belote', J(4), [{ preneur: 'e1', points: 92, belote: 'e1', annonces: { e2: 20 } }], {}, EQ));
egal('belote réussie', tot(c), { e1: 112, e2: 90 });
c = S.calculer(partie('belote', J(4), [{ preneur: 'e1', points: 70, belote: 'e1' }], {}, EQ));
egal('belote dedans', tot(c), { e1: 20, e2: 162 });
c = S.calculer(partie('belote', J(4), [{ preneur: 'e1', points: 86 }], { arrondi: true }, EQ));
egal('belote arrondie', tot(c), { e1: 90, e2: 70 });
c = S.calculer(partie('belote', J(4), [{ preneur: 'e1', points: 81 }, { preneur: 'e2', points: 100 }], {}, EQ));
egal('belote litige puis réserve', tot(c), { e1: 62, e2: 81 + 100 + 81 });
c = S.calculer(partie('belote', J(4), [{ preneur: 'e2', points: 162, capot: 'e2', annonces: { e2: 50 } }], {}, EQ));
egal('belote capot', tot(c), { e1: 0, e2: 300 });
c = S.calculer(partie('belote', J(4), [{ preneur: 'e1', points: 600 }, { preneur: 'e1', points: 162, capot: 'e1' }, { preneur: 'e1', points: 162, capot: 'e1' }, { preneur: 'e1', points: 162, capot: 'e1' }, { preneur: 'e1', points: 162, capot: 'e1' }], {}, EQ));
egal('belote fin à 1000', [c.fini, c.gagnants], [true, ['e1']]);

// Coinche
c = S.calculer(partie('coinche', J(4), [{ preneur: 'e1', contrat: 100, points: 110 }], {}, EQ));
egal('coinche réussie', tot(c), { e1: 210, e2: 52 });
c = S.calculer(partie('coinche', J(4), [{ preneur: 'e1', contrat: 120, points: 110, belote: 'e1' }], {}, EQ));
egal('coinche réussie grâce à la belote', tot(c), { e1: 250, e2: 52 });
c = S.calculer(partie('coinche', J(4), [{ preneur: 'e1', contrat: 120, points: 100, coinche: 2, belote: 'e2' }], {}, EQ));
egal('coinche chutée coinchée', tot(c), { e1: 0, e2: 160 + 240 + 20 });
c = S.calculer(partie('coinche', J(4), [{ preneur: 'e2', contrat: 90, points: 120, coinche: 4 }], {}, EQ));
egal('coinche surcoinchée réussie', tot(c), { e1: 0, e2: 160 + 360 });

// Cartes à défausser : le gagnant ramasse
c = S.calculer(partie('defausse', J(3), [{ gagnant: 'j2', points: { j1: 35, j3: 72 } }]));
egal('défausse', tot(c), { j1: 0, j2: 107, j3: 0 });

// Cartes à retourner : doublé si pas le plus bas
c = S.calculer(partie('retourner', J(3), [{ points: { j1: 10, j2: 5, j3: 20 }, finisseur: 'j1' }, { points: { j1: -2, j2: 8, j3: 3 }, finisseur: 'j1' }]));
egal('retourner doublé puis non', tot(c), { j1: 18, j2: 13, j3: 23 });
c = S.calculer(partie('retourner', J(2), [{ points: { j1: 60, j2: 30 } }, { points: { j1: 45, j2: 10 } }]));
egal('retourner fin à 100, plus bas gagne', [c.fini, c.gagnants], [true, ['j2']]);

// Rami : perdants marquent, plus bas gagne
c = S.calculer(partie('rami', J(3), [{ gagnant: 'j1', points: { j2: 40, j3: 15 } }]));
egal('rami', tot(c), { j1: 0, j2: 40, j3: 15 });

// Président : points selon la place
c = S.calculer(partie('president', J(4), [{ ordre: ['j3', 'j1', 'j4', 'j2'] }]));
egal('président', tot(c), { j1: 2, j2: 0, j3: 3, j4: 1 });

// Pétanque en équipes, fin à 13
c = S.calculer(partie('petanque', J(4), [{ qui: 'e1', points: 6 }, { qui: 'e2', points: 3 }, { qui: 'e1', points: 6 }, { qui: 'e1', points: 2 }], {}, EQ));
egal('pétanque 13', [tot(c), c.fini, c.gagnants], [{ e1: 14, e2: 3 }, true, ['e1']]);

// Quilles : 50 exact, retour à 25, élimination
c = S.calculer(partie('quilles', J(2), [{ points: { j1: 12, j2: 0 } }, { points: { j1: 12, j2: 0 } }, { points: { j1: 12, j2: 5 } }, { points: { j1: 12, j2: 0 } }, { points: { j1: 4, j2: 0 } }]));
egal('quilles dépasse → 25', tot(c).j1, 25);
c = S.calculer(partie('quilles', J(3), [{ points: { j1: 0, j2: 1, j3: 1 } }, { points: { j1: 0, j2: 1, j3: 1 } }, { points: { j1: 0, j2: 1, j3: 1 } }]));
egal('quilles éliminé', c.elimines, ['j1']);
c = S.calculer(partie('quilles', J(2), [{ points: { j1: 12, j2: 3 } }, { points: { j1: 12, j2: 3 } }, { points: { j1: 12, j2: 3 } }, { points: { j1: 12, j2: 3 } }, { points: { j1: 2, j2: 3 } }]));
egal('quilles 50 pile', [c.fini, c.gagnants], [true, ['j1']]);

// Fléchettes : 501, volée trop forte annulée
c = S.calculer(partie('flechettes', J(2), [{ points: { j1: 180, j2: 60 } }, { points: { j1: 180, j2: 60 } }, { points: { j1: 160, j2: 60 } }, { points: { j1: 141, j2: 0 } }]));
egal('fléchettes 501', [tot(c), c.fini, c.gagnants], [{ j1: 0, j2: 321 }, true, ['j1']]);
c = S.calculer(partie('flechettes', J(1), [{ points: { j1: 180 } }, { points: { j1: 180 } }, { points: { j1: 180 } }], { objectif: 501 }));
egal('fléchettes trop', tot(c).j1, 141);
c = S.calculer(partie('flechettes', J(1), [{ points: { j1: 100 } }], { objectif: 301 }));
egal('fléchettes 301', tot(c).j1, 201);

// 5 dés : bonus 35 à 63
const g = [['c1', 3], ['c2', 6], ['c3', 9], ['c4', 12], ['c5', 15], ['c6', 18], ['full', 25], ['chance', 22]];
c = S.calculer(partie('des', J(1), g.map(([k, v]) => ({ joueur: 'j1', case: k, valeur: v }))));
egal('dés bonus', [tot(c).j1, S.totalDes(c.grilles.j1)], [63 + 35 + 47, { haut: 63, bonus: 35, bas: 47, total: 145 }]);
c = S.calculer(partie('des', J(1), [{ joueur: 'j1', case: 'full', valeur: 24 }]));
egal('dés valeur impossible = 0', tot(c).j1, 0);
c = S.calculer(partie('des', J(1), S.DES.cases.map(x => ({ joueur: 'j1', case: x.id, valeur: 0 }))));
egal('dés grille pleine = fin', c.fini, true);

// Mode libre : objectif, nombre de manches, plus bas gagne
c = S.calculer(partie('libre', J(2), [{ points: { j1: 5, j2: -3 } }, { points: { j1: 5, j2: 2 } }], { fin: 'manches', manches: 2 }));
egal('libre 2 manches', [tot(c), c.fini, c.gagnants], [{ j1: 10, j2: -1 }, true, ['j1']]);
const bas = S.normaliserRegle({ nom: 'Golf', saisie: 'points', sens: 'bas', fin: 'manches', manches: 1 });
c = S.calculer(partie(bas, J(2), [{ points: { j1: 5, j2: 3 } }]));
egal('règle perso le plus bas', c.gagnants, ['j2']);
c = S.calculer(partie('libre', J(3), [{ points: { j1: 5, j2: 5, j3: 1 } }]));
egal('égalité au classement', c.classement.map(x => x.rang), [1, 1, 3]);
const perso = S.normaliserRegle({ nom: 'Mölk', saisie: 'points', fin: 'objectif', objectif: 30, exact: true, retour: 10 });
c = S.calculer(partie(perso, J(1), [{ points: { j1: 25 } }, { points: { j1: 10 } }]));
egal('règle perso exacte + retour', tot(c).j1, 10);
const desc = S.normaliserRegle({ nom: 'Rebours', saisie: 'points', descendre: true, objectif: 100 });
c = S.calculer(partie(desc, J(1), [{ points: { j1: 60 } }, { points: { j1: 50 } }, { points: { j1: 40 } }]));
egal('règle perso compte à rebours', [tot(c).j1, c.fini], [0, true]);
const equipe = S.normaliserRegle({ nom: 'Quiz', saisie: 'un-seul', equipes: 3, fin: 'objectif', objectif: 3 });
c = S.calculer(partie(equipe, J(3), [{ qui: 'e2', points: 2 }, { qui: 'e2', points: 1 }], {}, [['j1'], ['j2'], ['j3']]));
egal('règle perso 3 équipes', [tot(c), c.gagnants], [{ e1: 0, e2: 3, e3: 0 }, ['e2']]);
const places = S.normaliserRegle({ nom: 'Course', saisie: 'classement', placePoints: [10, 6, 3] });
c = S.calculer(partie(places, J(4), [{ ordre: ['j2', 'j1', 'j4', 'j3'] }]));
egal('règle perso points par place', tot(c), { j1: 6, j2: 10, j3: 3, j4: 3 });
const ramasse = S.normaliserRegle({ nom: 'R', saisie: 'gagnant-ramasse', bonusGagnant: 10 });
c = S.calculer(partie(ramasse, J(2), [{ gagnant: 'j1', points: { j2: 7 } }]));
egal('règle perso bonus gagnant', tot(c).j1, 17);

// Correction d'une manche ancienne : tout est recalculé
const p = partie('defausse', J(2), [{ gagnant: 'j1', points: { j2: 300 } }, { gagnant: 'j1', points: { j2: 250 } }]);
egal('défausse fin à 500', S.calculer(p).fini, true);
p.manches[0].saisie.points.j2 = 100;
egal('correction → partie reprend', S.calculer(p).fini, false);

console.log(`\nRègles de calcul : ${ok} réussis, ${ko} en échec.`);
process.exit(ko ? 1 : 0);
