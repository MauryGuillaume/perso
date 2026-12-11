/* config.js — Apogée : réglages de déploiement (aucun secret : tout est public). Voir le tableau des variables du README. */
window.APOGEE_CONFIG = Object.freeze({
  VERSION: '1.0.0',
  NOM: 'Apogée',
  /* Garde */
  REGLAGE_MOINS: 0.75,            // « garder moins longtemps » : durées × 0,75
  REGLAGE_PLUS: 1.25,             // « garder plus longtemps » : durées × 1,25
  MOIS_A_BOIRE_VITE: 12,          // une bouteille est « à boire vite » quand sa fin de garde tombe dans ces mois
  /* Photos (réduites dans le téléphone, jamais envoyées) */
  PHOTO_COTE_MAX: 800,            // px, photo de l'étiquette
  PHOTO_QUALITE: 0.8,
  VIGNETTE_COTE: 160,             // px, vignette des listes et du plan
  /* Sauvegarde : rappel discret */
  RAPPEL_SAUVEGARDE_JOURS: 90,
  RAPPEL_SAUVEGARDE_CHANGEMENTS: 20,
  /* Publicité : bandeau discret (Accueil et Cave seulement, jamais sur l'ajout, la fiche ni le plan). */
  PUB_ACTIVE: true,
  PUBS: [
    { texte: 'Assiett’ : les menus de la semaine et la liste de courses, sans prise de tête.', lien: 'https://assiett.pages.dev/' },
    { texte: 'Cairn : vos randonnées sur la carte IGN, même hors ligne.', lien: 'https://cairn.pages.dev/' }
  ]
});
