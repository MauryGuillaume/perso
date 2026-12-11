/* progression.js — PasAPas : progression pilotée par la douleur (feu tricolore, 02-principes.md et 01-securite.md), fonctions pures.
   vert 0 à 2 et pas pire le lendemain → progression proposée après 2 séances vertes ; orange 3 à 5 et revenu le lendemain → garder ;
   rouge plus de 5 ou pire le lendemain → régression. Passage de phase : jamais automatique. Non-amélioration : avis conseillé. */
(function (racine) {
  'use strict';
  const conf = () => (typeof self !== 'undefined' && self.PAP_CONFIG) || { SEUILS_DOULEUR: [2, 5], DELAI_AMELIORATION_SEMAINES: 3 };

  /** Couleur d'une douleur de 0 à 10. */
  function feu(douleur) {
    const [vert, orange] = conf().SEUILS_DOULEUR;
    return douleur <= vert ? 'vert' : douleur <= orange ? 'orange' : 'rouge';
  }
  /** Couleur d'une séance pour une blessure : la douleur la plus forte, et rouge si c'est pire le lendemain. */
  function feuSeance(douleurs, lendemain) {
    if (lendemain === 'pire') return 'rouge';
    if (!douleurs.length) return null;
    return feu(Math.max(...douleurs));
  }
  /** Décision pour un exercice et une blessure, à partir de ses dernières séances (plus ancienne d'abord) : [{ douleur, lendemain }]. */
  function decision(historique) {
    const h = historique.filter(x => typeof x.douleur === 'number');
    if (!h.length) return 'garder';
    const der = h[h.length - 1];
    if (feu(der.douleur) === 'rouge' || der.lendemain === 'pire') return 'regression';
    const deux = h.slice(-2);
    if (deux.length === 2 && deux.every(x => feu(x.douleur) === 'vert' && x.lendemain !== 'pire')) return 'progression';
    return 'garder';
  }

  const nombres = s => (String(s).match(/\d+/g) || []).map(Number);
  const UNITES = { jour: 1 / 7, jours: 1 / 7, semaine: 1, semaines: 1, mois: 4.3 };
  /** Fin de phase en semaines, lue dans duree_indicative (« 2 à 6 semaines » → 6) ; null si pas de durée (« Au long cours »). */
  function semainesFin(texte) {
    const re = /(\d+)(?:\s*à\s*(\d+))?\s*(jours?|semaines?|mois)(?!\s*\/)/g;
    let m, fin = null;
    while ((m = re.exec(String(texte || '')))) fin = Math.round(Number(m[2] || m[1]) * UNITES[m[3]]);
    return fin;
  }
  /** Délai avant l'alerte de non-amélioration (semaines) : début de l'évolution habituelle, entre 2 et 6 semaines ; 3 par défaut. */
  function delaiAmelioration(evolution) {
    const m = /(\d+)(?:\s*à\s*\d+)?\s*(semaines?|mois)/.exec(String(evolution || ''));
    if (!m) return conf().DELAI_AMELIORATION_SEMAINES || 3;
    const s = Number(m[1]) * (m[2] === 'mois' ? 4.3 : 1);
    return Math.max(2, Math.min(6, Math.round(s)));
  }
  /** Critères de passage de la base → questions oui/non simples. */
  function questionsPassage(criteres) {
    if (!criteres || /^Selon/.test(criteres)) {
      return ['Votre douleur a-t-elle baissé depuis le début de cette phase ?', 'Faites-vous tous les exercices de la phase avec une douleur de 3 sur 10 au plus ?',
        'La douleur est-elle revenue à son niveau habituel le lendemain des séances ?'];
    }
    return String(criteres).split(/,\s*|\s+et\s+|\s*;\s*/).map(s => s.trim()).filter(Boolean).map(s => {
      const t = s.charAt(0).toLowerCase() + s.slice(1);
      if (/^douleur en baisse$/i.test(s)) return 'Votre douleur est-elle en baisse ?';
      if (/possibles?$/.test(s)) return `${s.charAt(0).toUpperCase()}${t.slice(1).replace(/ possibles?$/, '')} sont-elles possibles ?`.replace(/^(\w)/, c => c.toUpperCase()).replace(/^A/, 'Les a').replace(/^Activités/, 'Les activités');
      return `Est-ce vrai pour vous : « ${s} » ?`;
    });
  }
  /** Moyenne des douleurs sur une période. */
  const moyenne = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null;
  /** Non-amélioration : après le délai, la douleur des 7 derniers jours n'est pas plus basse que celle du début (ou de la douleur déclarée). */
  function nonAmelioration({ debut, aujourdhui, delaiSemaines, douleurInitiale, mesures }) {
    const jours = (Date.parse(aujourdhui) - Date.parse(debut)) / 864e5;
    if (jours < delaiSemaines * 7) return false;
    const fin = moyenne(mesures.filter(m => (Date.parse(aujourdhui) - Date.parse(m.date)) / 864e5 <= 7).map(m => m.douleur));
    const dep = moyenne(mesures.filter(m => (Date.parse(m.date) - Date.parse(debut)) / 864e5 <= 7).map(m => m.douleur));
    const ref = typeof douleurInitiale === 'number' ? Math.max(douleurInitiale, dep == null ? 0 : dep) : dep;
    if (fin == null || ref == null) return false;
    return fin >= ref;
  }

  const P = { feu, feuSeance, decision, semainesFin, delaiAmelioration, questionsPassage, nonAmelioration, moyenne };
  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else racine.PAP_PROGRESSION = P;
})(typeof self !== 'undefined' ? self : this);
