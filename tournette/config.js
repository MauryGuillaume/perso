/* config.js — Tournette : réglages de publication (modifiables sans toucher au reste du code).
   Modèle : app gratuite, un peu de pub, sans freemium. La pub est ÉTEINTE par défaut (PUB_ACTIVE: false).
   Règles fixes (dans app.js) : un seul bandeau discret en bas de l'écran, seulement sur les écrans de PUB_ECRANS,
   jamais pendant un tirage (Roue, Dés, Noms, Équipes), aucune pub plein écran. Le bandeau se ferme pour la séance. */
window.TOURNETTE_CONFIG = {
  // Allume le bandeau de pub (true) ou l'éteint (false).
  PUB_ACTIVE: false,
  // Écrans qui peuvent afficher le bandeau (au plus un bandeau par écran).
  PUB_ECRANS: ['accueil', 'listes'],
  // Bandeau « maison » sur le web : aucune régie, aucun cookie, compatible avec la CSP. Un message est tiré au hasard.
  // lien : adresse https complète de l'app une fois en ligne (ouverte dans un nouvel onglet) ; vide = texte sans lien.
  // Liste vide = aucun bandeau.
  PUB_MAISON: [
    { titre: 'Scoreo', texte: 'Comptez chaque manche sans prise de tête : tarot, belote et 15 jeux.', lien: '' },
    { titre: 'Soleilis', texte: 'Heures dorées, lune et boussole du soleil, au même endroit.', lien: '' }
  ]
};
