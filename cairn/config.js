/* config.js — Cairn : réglages de déploiement (aucun secret : tout est public). Voir le tableau des variables du README. */
window.CAIRN_CONFIG = Object.freeze({
  VERSION: '1.0.0',
  /* IGN Géoplateforme : gratuit, sans clé, Licence Ouverte (« © IGN » affiché sur la carte). */
  IGN_WMTS: 'https://data.geopf.fr/wmts',
  IGN_ALTI: 'https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json',
  IGN_ALTI_RESSOURCE: 'ign_rge_alti_wld',
  ALTI_PAR_REQUETE: 120,          // points par appel d'altitude (adresse courte)
  ALTI_PAUSE_MS: 260,             // ≤ 5 requêtes / s par adresse IP (limite IGN)
  FONDS: {
    plan: { nom: 'Plan IGN', couche: 'GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', format: 'image/png', zoomMax: 19, octetsTuile: 20000 },
    photo: { nom: 'Photos aériennes', couche: 'ORTHOIMAGERY.ORTHOPHOTOS', format: 'image/jpeg', zoomMax: 19, octetsTuile: 28000 }
  },
  /* Zones hors ligne */
  ZONE_MARGE_M: 500,              // marge autour d'un itinéraire
  ZONE_ZOOM_MIN: 12,
  ZONE_ZOOM_MAX: 16,
  ZONE_TUILES_MAX: 3000,          // plafond par zone (tous fonds confondus)
  TUILES_PAR_SECONDE: 4,          // téléchargement poli envers l'IGN
  CACHE_TUILES: 'cairn-tuiles',   // Cache Storage, jamais vidé au changement de version
  /* Randonnée */
  SEUILS_HORS_TRACE: [30, 50, 100], // mètres
  DELAI_HORS_TRACE_S: 20,
  /* Publicité : app gratuite, un bandeau discret (Accueil et Mes itinéraires seulement). Éteinte par défaut. */
  PUB_ACTIVE: false,
  PUBS: [
    { texte: 'Soleilis : l’heure dorée et le coucher du soleil pour tes sorties.', lien: 'https://soleilis.pages.dev/' }
  ]
});
