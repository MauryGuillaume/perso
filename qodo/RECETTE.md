# Recette Qodo 1.0.0 (2026-11-03)

## `node outils/verifier-pwa.js .`

**Conforme** : 21 contrôles sur 21 (y compris les contrôles recommandés).

## Tests automatisés dans Chromium à 390 × 844 px (KIT.md § 7.2)

| Parcours | Résultat |
|---|---|
| Scanner caméra (fausse caméra filmant `https://bit.ly/qodo-test`, lecteur jsQR) → Résultat « À vérifier », adresse complète, ouverture seulement après confirmation | ✓ |
| Sans caméra : message clair, puis « Choisir une image » d'un QR wifi → réseau, sécurité, mot de passe affichable et copiable | ✓ |
| Lien officiel (`impots.gouv.fr`) → « Rien de suspect repéré » + bouton Ouvrir direct | ✓ |
| Créer lien : adresse invalide signalée, `https://` ajouté, PNG téléchargé, PNG relu par le scanner (aller-retour) | ✓ |
| Créer wifi : mot de passe WPA trop court signalé, enregistrement dans l'historique | ✓ |
| Historique : liste, filtres Scannés/Créés, code créé rouvert dans Créer pré-rempli, suppression, tout effacer | ✓ |
| Échappement : un QR contenant du HTML s'affiche en texte, rien n'est injecté | ✓ |
| Hors ligne après une première visite : l'app s'ouvre, historique visible, création d'un QR possible | ✓ |
| Nouvelle livraison : VERSION changée → nouvelle version affichée après réouverture, ancien cache supprimé | ✓ |
| Pas de défilement horizontal à 390 px (Scanner, Résultat, Créer) | ✓ |
| Zones tactiles ≥ 44 px | ✓ |
| Console sans erreur sur tous les écrans | ✓ |

Analyse des liens vérifiée sur 16 cas (raccourcisseur, http, @, IP, punycode, `.zip`, `.apk`, port, sous-domaines,
`paypal.com-securite.info`, `ameli-remboursement.fr`, `javascript:` bloqué ; `paypal.com`, `ameli.fr`, `impots.gouv.fr` sans alerte).

## Reste à faire sur un vrai téléphone (non testable ici)

- [ ] iPhone (Safari) et Android (Chrome), en **https** : scan caméra réel, lampe (Android), lecteur natif BarcodeDetector.
- [ ] Installation sur l'écran d'accueil (icône bouclier, nom « Qodo », barre `#0F766E`).
- [ ] Mode avion puis réouverture.
- [ ] Partage du PNG (feuille de partage native).
