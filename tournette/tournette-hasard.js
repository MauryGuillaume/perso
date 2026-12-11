/* tournette-hasard.js — Tournette : tirages sans biais (crypto.getRandomValues), mélange, équipes équilibrées.
   Aucune dépendance. Tous les tirages de l'app passent par ici. */
(function () {
  'use strict';
  const T = window.tournette = window.tournette || {};
  const H = T.hasard = {};
  const MAX = 0x100000000; // 2^32

  /** Entier au hasard dans [0, n[ : rejet des valeurs hors plage, donc aucun biais de modulo. */
  H.entier = function (n) {
    n = Math.floor(n);
    if (!(n >= 1) || n > MAX) throw new RangeError('Plage de tirage invalide.');
    if (n === 1) return 0;
    const limite = MAX - (MAX % n);
    const b = new Uint32Array(1);
    do { crypto.getRandomValues(b); } while (b[0] >= limite);
    return b[0] % n;
  };

  /** Entier dans [min, max] (bornes comprises). */
  H.entre = (min, max) => min + H.entier(max - min + 1);

  /** Copie mélangée (Fisher-Yates). */
  H.melanger = function (liste) {
    const t = liste.slice();
    for (let i = t.length - 1; i > 0; i--) { const j = H.entier(i + 1); [t[i], t[j]] = [t[j], t[i]]; }
    return t;
  };

  /** Un élément au hasard. */
  H.choisir = liste => liste[H.entier(liste.length)];

  /** Pile ou face. */
  H.piece = () => (H.entier(2) === 0 ? 'pile' : 'face');

  /** n dés à f faces. */
  H.des = (n, f) => Array.from({ length: n }, () => H.entre(1, f));

  /**
   * Équipes. personnes : [{ id, texte, niveau? }].
   * options : { nombre } (nombre d'équipes) ou { taille } (personnes par équipe), et parNiveau (booléen).
   * Tailles égales à une personne près. Avec parNiveau : serpentin sur un ordre tiré au hasard (égalités départagées
   * par le hasard), puis échanges entre l'équipe la plus forte et la plus faible tant que l'écart diminue.
   * Renvoie { equipes: [[personne…]…], totaux: [n…], ecart }.
   */
  H.equipes = function (personnes, options) {
    const n = personnes.length;
    let nb = options.nombre ? Math.floor(options.nombre) : Math.ceil(n / Math.max(1, Math.floor(options.taille || 2)));
    nb = Math.max(1, Math.min(nb, n));
    const niveau = p => (options.parNiveau ? (p.niveau || 1) : 1);
    let ordre = H.melanger(personnes);
    if (options.parNiveau) ordre = ordre.map((p, i) => ({ p, i })).sort((a, b) => niveau(b.p) - niveau(a.p) || a.i - b.i).map(x => x.p);
    const equipes = Array.from({ length: nb }, () => []);
    // Serpentin : 0,1,2,2,1,0,0,1,2… (sans niveau, le résultat reste un partage au hasard en tailles égales)
    ordre.forEach((p, k) => {
      const tour = Math.floor(k / nb), pos = k % nb;
      equipes[tour % 2 === 0 ? pos : nb - 1 - pos].push(p);
    });
    if (options.parNiveau && nb > 1) ameliorer(equipes, niveau);
    // L'ordre des équipes ne doit pas trahir le serpentin : on les mélange, et les membres aussi.
    const finales = H.melanger(equipes).map(e => H.melanger(e));
    const totaux = finales.map(e => e.reduce((s, p) => s + niveau(p), 0));
    return { equipes: finales, totaux, ecart: totaux.length ? Math.max(...totaux) - Math.min(...totaux) : 0 };
  };

  function ameliorer(equipes, niveau) {
    const total = e => e.reduce((s, p) => s + niveau(p), 0);
    for (let essai = 0; essai < 200; essai++) {
      const totaux = equipes.map(total);
      const iMax = totaux.indexOf(Math.max(...totaux)), iMin = totaux.indexOf(Math.min(...totaux));
      const ecart = totaux[iMax] - totaux[iMin];
      if (ecart <= 1) return;
      let meilleur = null;
      equipes[iMax].forEach((a, ia) => equipes[iMin].forEach((b, ib) => {
        const d = niveau(a) - niveau(b);
        if (d > 0 && d < ecart) { const nouvel = Math.abs(ecart - 2 * d); if (!meilleur || nouvel < meilleur.nouvel) meilleur = { ia, ib, nouvel }; }
      }));
      if (!meilleur || meilleur.nouvel >= ecart) return;
      const a = equipes[iMax][meilleur.ia];
      equipes[iMax][meilleur.ia] = equipes[iMin][meilleur.ib];
      equipes[iMin][meilleur.ib] = a;
    }
  }
})();
