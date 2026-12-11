/* config.js — PasAPas : réglages de déploiement (aucun secret : tout est public). Voir le tableau des variables du README. */
self.PAP_CONFIG = Object.freeze({
  VERSION: '1.0.2',
  NOM: 'PasAPas',
  ACCROCHE: 'Le chemin guidé vers votre retour au sport',
  /* Séance du jour */
  DUREES_SEANCE: [15, 25, 40],      // minutes proposées
  DUREE_DEFAUT: 25,
  SEUILS_DOULEUR: [2, 5],           // feu tricolore : vert ≤ 2, orange ≤ 5, rouge au-delà (01-securite.md)
  SEANCES_VERTES_PROGRESSION: 2,    // séances vertes de suite avant de proposer la progression
  ROUGES_AVANT_QUESTIONNAIRE: 2,    // séances rouges avant de refaire le questionnaire de sécurité
  DELAI_AMELIORATION_SEMAINES: 3,   // par défaut, si evolution_habituelle ne donne pas de délai
  AGE_MINIMUM_SEUL: 15,             // en dessous : avec un adulte seulement
  /* Sauvegarde : rappel discret */
  RAPPEL_SAUVEGARDE_JOURS: 30,
  /* Publicité : ÉTEINTE. Si un jour allumée : Exercices et Suivi seulement, jamais dans le lecteur de séance ni sur un écran d'alerte. */
  PUB_ACTIVE: false,
  PUBS: []
});
