# Charte de PasAPas : ambiance Sport

Énergique et motivant : ça avance vite, chaque progrès se voit. Couleurs du logo : bleu nuit du fond, turquoise et orange du ruban en 8.

Toutes les apps de l’Atelier partagent la **même charte** (`public/charte.css`, à ne pas modifier) : police Inter,
**grand titre sans barre** en haut de chaque écran, cartes sans bordure posées sur une **ombre diffuse**, champs sur fond
grisé (contour seulement au focus), bouton principal qui « flotte » sur une lueur de sa couleur, onglets avec icône et libellé.
Ce qui est propre à l’app est dans `public/univers.css` : ses **2 couleurs** (tout le reste en est calculé) et son **ambiance**.

## Couleurs

| Rôle | Jeton | Valeur |
| --- | --- | --- |
| Couleur principale (logo, `theme-color`, écrans d’accueil) | `--primaire` | `#111C29` |
| Accent (boutons, liens, onglet actif) | `--accent` | `#02776A` |
| Fond / cartes / champs | `--fond` / `--carte` / `--champ-fond` | `#F2F7FE` / `#FCFDFF` / `#EAF1F9` |
| Texte / texte doux | `--texte` / `--doux` | `#141B24` / `#5F6A77` |
| Teinte claire (pastilles, survols) | `--teinte` | `#CEF9F1` |
| Couleurs d’appoint (catégories, illustrations) | `--couleur-2` / `--couleur-3` | `#E2E8F0` / `#D0F2FE` |
| Dégradés | `--degrade-primaire`, `--degrade-accent`, `--degrade-teinte`, `--degrade-fond` | calculés |

Tous les textes sont à 4,5:1 au moins sur leur fond (contrôlé par `node outils/verifier-app.js`, règle 24).
L’app suit le **mode sombre** de l’appareil : les mêmes jetons, recalculés pour un fond sombre (bloc `@media` d’`univers.css`).

## Ambiance Sport

- Titres : graisse 800, en capitales, en italique ; grand titre 30px.
- Arrondis : cartes 20px, boutons en pilule ; espacement de base 18px.
- Dégradés : boutons en dégradé, fond uni.
- Mouvement : 170ms ; tout s’arrête si l’appareil demande moins d’animations.
- **Écran d’accueil** : sous le grand titre (« Salut Prénom »), la série en cours (`serie`) et la semaine (`semaine`, jours faits en `fait`, aujourd’hui en `auj`) ; la séance du jour avec une barre de progression (`progres`) et un grand bouton « Démarrer » (`btn btn-large`).

## Pour les écrans

- **Haut de l’écran** : le socle affiche la ligne du haut (logo, nom de l’app, initiales du compte) ; chaque écran commence
  par son `<h1>`, qui fait le grand titre. Pas de barre colorée.
- **Onglets** : `appli.ecran(motif, { onglet: 'Libellé', icone: 'accueil' })` (icônes du socle : accueil, liste, agenda,
  stats, recherche, ajouter, document, coeur, photo, sport, reglages, compte, message, carte, panier, etoile).
- **Icônes** : Traits épais de 2,25 px, bouts arrondis, dynamiques. Une seule famille dans toute l’app, en SVG dans `public/icones/`, couleur `currentColor`.
- **Illustrations** : Silhouettes en mouvement, chiffres en grand, trophées. L’illustration des écrans vides vient de `--illustration` (classe `vide` ou `illustration`).
- **Ton des textes** : Motivant et bref, **vouvoiement** (choix de PasAPas, prime sur le tutoiement de l’ambiance Sport), verbes d’action, pas de jargon sans explication.
- Classes utiles : `carte`, `carte-teinte`, `carte-cliquable`, `btn`, `btn-secondaire`, `btn-discret`, `btn-large`, `pastille`,
  `chiffres` et `chiffre` (tuiles de chiffres), `sous-titre`, `chiffre-cle`, `segments`, `montant`, `serie`, `semaine`, `progres`,
  `humeurs`, `bulle`, `cercles`, `photos`, `illustration`, `vide`.
- Interdit : couleur, police ou ombre écrite en dur dans les écrans (règle 24), police chargée depuis un CDN (bloquée par la CSP).
