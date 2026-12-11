# Charte de Abonnely : ambiance Gestion

Les chiffres d’abord : net, structuré, sûr de lui.

Toutes les apps de l’Atelier partagent la **même charte** (`public/charte.css`, à ne pas modifier) : police Inter,
**grand titre sans barre** en haut de chaque écran, cartes sans bordure posées sur une **ombre diffuse**, champs sur fond
grisé (contour seulement au focus), bouton principal qui « flotte » sur une lueur de sa couleur, onglets avec icône et libellé.
Ce qui est propre à l’app est dans `public/univers.css` : ses **2 couleurs** (tout le reste en est calculé) et son **ambiance**.

## Couleurs

| Rôle | Jeton | Valeur |
| --- | --- | --- |
| Couleur principale (logo, `theme-color`, écrans d’accueil) | `--primaire` | `#0F766E` |
| Accent (boutons, liens, onglet actif) | `--accent` | `#915D03` |
| Fond / cartes / champs | `--fond` / `--carte` / `--champ-fond` | `#EFF9F8` / `#FBFEFE` / `#E7F3F1` |
| Texte / texte doux | `--texte` / `--doux` | `#0F1E1C` / `#5A6E6B` |
| Teinte claire (pastilles, survols) | `--teinte` | `#FFEBD4` |
| Couleurs d’appoint (catégories, illustrations) | `--couleur-2` / `--couleur-3` | `#CFF0EB` / `#ECEFCD` |
| Dégradés | `--degrade-primaire`, `--degrade-accent`, `--degrade-teinte`, `--degrade-fond` | calculés |

Tous les textes sont à 4,5:1 au moins sur leur fond (contrôlé par `node outils/verifier-app.js`, règle 24).
L’app suit le **mode sombre** de l’appareil : les mêmes jetons, recalculés pour un fond sombre (bloc `@media` d’`univers.css`).

## Ambiance Gestion

- Titres : graisse 700 ; grand titre 26px.
- Arrondis : cartes 12px, boutons 10px ; espacement de base 16px.
- Dégradés : boutons pleins, fond uni.
- Mouvement : 180ms ; tout s’arrête si l’appareil demande moins d’animations.
- **Écran d’accueil** : sous le grand titre, le montant ou le chiffre clé de la période (classe `chiffre-cle`) et un filtre de période en segments (`segments`) ; listes avec montants alignés à droite (`montant`).

## Pour les écrans

- **Haut de l’écran** : le socle affiche la ligne du haut (logo, nom de l’app, initiales du compte) ; chaque écran commence
  par son `<h1>`, qui fait le grand titre. Pas de barre colorée.
- **Onglets** : `appli.ecran(motif, { onglet: 'Libellé', icone: 'accueil' })` (icônes du socle : accueil, liste, agenda,
  stats, recherche, ajouter, document, coeur, photo, sport, reglages, compte, message, carte, panier, etoile).
- **Icônes** : Traits réguliers de 1,75 px, angles légèrement arrondis. Une seule famille dans toute l’app, en SVG dans `public/icones/`, couleur `currentColor`.
- **Illustrations** : Schémas et objets du métier (documents, tickets, dossiers), sobres, deux couleurs. L’illustration des écrans vides vient de `--illustration` (classe `vide` ou `illustration`).
- **Ton des textes** : Professionnel et direct, vouvoiement, chiffres en avant.
- Classes utiles : `carte`, `carte-teinte`, `carte-cliquable`, `btn`, `btn-secondaire`, `btn-discret`, `btn-large`, `pastille`,
  `chiffres` et `chiffre` (tuiles de chiffres), `sous-titre`, `chiffre-cle`, `segments`, `montant`, `serie`, `semaine`, `progres`,
  `humeurs`, `bulle`, `cercles`, `photos`, `illustration`, `vide`.
- Interdit : couleur, police ou ombre écrite en dur dans les écrans (règle 24), police chargée depuis un CDN (bloquée par la CSP).
