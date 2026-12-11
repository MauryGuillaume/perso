# Charte de Soleilis : ambiance Bien-être

Calme et rassurant : beaucoup d’air, rien ne presse.

Toutes les apps de l’Atelier partagent la **même charte** (`public/charte.css`, à ne pas modifier) : police Inter,
**grand titre sans barre** en haut de chaque écran, cartes sans bordure posées sur une **ombre diffuse**, champs sur fond
grisé (contour seulement au focus), bouton principal qui « flotte » sur une lueur de sa couleur, onglets avec icône et libellé.
Ce qui est propre à l’app est dans `public/univers.css` : ses **2 couleurs** (tout le reste en est calculé) et son **ambiance**.

## Couleurs

| Rôle | Jeton | Valeur |
| --- | --- | --- |
| Couleur principale (logo, `theme-color`, écrans d’accueil) | `--primaire` | `#2F7A78` |
| Accent (boutons, liens, onglet actif) | `--accent` | `#1D7383` |
| Fond / cartes / champs | `--fond` / `--carte` / `--champ-fond` | `#EFF9F9` / `#FBFEFE` / `#E6F3F2` |
| Texte / texte doux | `--texte` / `--doux` | `#0E1E1D` / `#596E6D` |
| Teinte claire (pastilles, survols) | `--teinte` | `#DAF4FA` |
| Couleurs d’appoint (catégories, illustrations) | `--couleur-2` / `--couleur-3` | `#D3EFED` / `#DEEDFE` |
| Dégradés | `--degrade-primaire`, `--degrade-accent`, `--degrade-teinte`, `--degrade-fond` | calculés |

Tous les textes sont à 4,5:1 au moins sur leur fond (contrôlé par `node outils/verifier-app.js`, règle 24).

## Ambiance Bien-être

- Titres : graisse 600 ; grand titre 30px.
- Arrondis : cartes 24px, boutons en pilule ; espacement de base 22px.
- Dégradés : boutons en dégradé, fond avec un léger voile de couleur.
- Mouvement : 380ms ; tout s’arrête si l’appareil demande moins d’animations.
- **Écran d’accueil** : sous le grand titre (« Bonjour Prénom »), une question douce (« Comment vous sentez-vous ? ») avec des choix en pastilles (`humeurs`) ; l’action principale mise en avant dans une carte centrée (`bulle` qui respire).

## Pour les écrans

- **Haut de l’écran** : le socle affiche la ligne du haut (logo, nom de l’app, initiales du compte) ; chaque écran commence
  par son `<h1>`, qui fait le grand titre. Pas de barre colorée.
- **Onglets** : `appli.ecran(motif, { onglet: 'Libellé', icone: 'accueil' })` (icônes du socle : accueil, liste, agenda,
  stats, recherche, ajouter, document, coeur, photo, sport, reglages, compte, message, carte, panier, etoile).
- **Icônes** : Traits fins et arrondis, formes organiques. Une seule famille dans toute l’app, en SVG dans `public/icones/`, couleur `currentColor`.
- **Illustrations** : Paysages simplifiés, ciels, plantes, dégradés pastel ; jamais d’image médicale crue. L’illustration des écrans vides vient de `--illustration` (classe `vide` ou `illustration`).
- **Ton des textes** : Bienveillant et posé, phrases courtes, jamais alarmiste.
- Classes utiles : `carte`, `carte-teinte`, `carte-cliquable`, `btn`, `btn-secondaire`, `btn-discret`, `btn-large`, `pastille`,
  `chiffres` et `chiffre` (tuiles de chiffres), `sous-titre`, `chiffre-cle`, `segments`, `montant`, `serie`, `semaine`, `progres`,
  `humeurs`, `bulle`, `cercles`, `photos`, `illustration`, `vide`.
- Interdit : couleur, police ou ombre écrite en dur dans les écrans (règle 24), police chargée depuis un CDN (bloquée par la CSP).

## Application à Soleilis (ajout)

- Fichiers à plat (kit « Socle PWA ») : `univers.css`, `charte.css` et `polices/` sont à la racine de l’app (et non dans `public/`).
- Accueil : la question douce devient « Qu’avez-vous prévu ? » (Photo · Randonnée · Ciel de nuit) ; la `bulle` montre le prochain moment utile.
- Onglets du socle PWA (`ECRANS` dans `ecran-*.js`) : icônes `soleil` et `boussole` ajoutées dans la même famille (traits de 1,75 px, bouts arrondis) ; `agenda`, `carte`, `reglages` reprises du socle. Les icônes sont dans `app.js` (`appli.ICONES`) et copiées en fichiers dans `icones/`.
- Couleurs de la lumière (frise, astres) : dérivées des jetons par `color-mix()` dans `style.css`, jamais en dur.
