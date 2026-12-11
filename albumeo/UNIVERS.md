# Charte de Albumeo : ambiance Famille et souvenirs

Chaleureux et vivant : les proches, les animaux et les souvenirs d’abord.

Toutes les apps de l’Atelier partagent la **même charte** (`public/charte.css`, à ne pas modifier) : police Inter,
**grand titre sans barre** en haut de chaque écran, cartes sans bordure posées sur une **ombre diffuse**, champs sur fond
grisé (contour seulement au focus), bouton principal qui « flotte » sur une lueur de sa couleur, onglets avec icône et libellé.
Ce qui est propre à l’app est dans `public/univers.css` : ses **2 couleurs** (tout le reste en est calculé) et son **ambiance**.

## Couleurs

| Rôle | Jeton | Valeur |
| --- | --- | --- |
| Couleur principale (logo, `theme-color`, écrans d’accueil) | `--primaire` | `#1F2937` |
| Accent (boutons, liens, onglet actif) | `--accent` | `#0E7490` |
| Fond / cartes / champs | `--fond` / `--carte` / `--champ-fond` | `#F2F7FE` / `#FCFDFF` / `#EBF1F9` |
| Texte / texte doux | `--texte` / `--doux` | `#141B24` / `#606A77` |
| Teinte claire (pastilles, survols) | `--teinte` | `#D8F4FF` |
| Couleurs d’appoint (catégories, illustrations) | `--couleur-2` / `--couleur-3` | `#E3E8F0` / `#E2ECFE` |
| Dégradés | `--degrade-primaire`, `--degrade-accent`, `--degrade-teinte`, `--degrade-fond` | calculés |

Tous les textes sont à 4,5:1 au moins sur leur fond (contrôlé par `node outils/verifier-app.js`, règle 24).
L’app suit le **mode sombre** de l’appareil : les mêmes jetons, recalculés pour un fond sombre (bloc `@media` d’`univers.css`).

## Ambiance Famille et souvenirs

- Titres : graisse 800 ; grand titre 28px.
- Arrondis : cartes 22px, boutons en pilule ; espacement de base 18px.
- Dégradés : boutons pleins, fond avec un léger voile de couleur.
- Mouvement : 300ms ; tout s’arrête si l’appareil demande moins d’animations.
- **Écran d’accueil** : sous le grand titre, une rangée de cercles pour les personnes, animaux ou albums (`cercles`, dernier cercle « Ajouter » en `ajout`) ; les photos mises en avant (`photos`).

## Pour les écrans

- **Haut de l’écran** : le socle affiche la ligne du haut (logo, nom de l’app, initiales du compte) ; chaque écran commence
  par son `<h1>`, qui fait le grand titre. Pas de barre colorée.
- **Onglets** : `appli.ecran(motif, { onglet: 'Libellé', icone: 'accueil' })` (icônes du socle : accueil, liste, agenda,
  stats, recherche, ajouter, document, coeur, photo, sport, reglages, compte, message, carte, panier, etoile).
- **Icônes** : Traits ronds de 2 px, formes généreuses. Une seule famille dans toute l’app, en SVG dans `public/icones/`, couleur `currentColor`.
- **Illustrations** : Photos de la personne mises en avant ; sinon personnages et animaux en aplats chaleureux. L’illustration des écrans vides vient de `--illustration` (classe `vide` ou `illustration`).
- **Ton des textes** : Chaleureux et simple, tutoiement.
- Classes utiles : `carte`, `carte-teinte`, `carte-cliquable`, `btn`, `btn-secondaire`, `btn-discret`, `btn-large`, `pastille`,
  `chiffres` et `chiffre` (tuiles de chiffres), `sous-titre`, `chiffre-cle`, `segments`, `montant`, `serie`, `semaine`, `progres`,
  `humeurs`, `bulle`, `cercles`, `photos`, `illustration`, `vide`.
- Interdit : couleur, police ou ombre écrite en dur dans les écrans (règle 24), police chargée depuis un CDN (bloquée par la CSP).
