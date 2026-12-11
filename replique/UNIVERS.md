# Charte de Réplique : ambiance Bien-être

Calme et rassurant : beaucoup d’air, rien ne presse.

Toutes les apps de l’Atelier partagent la **même charte** (`public/charte.css`, à ne pas modifier) : police Inter,
**grand titre sans barre** en haut de chaque écran, cartes sans bordure posées sur une **ombre diffuse**, champs sur fond
grisé (contour seulement au focus), bouton principal qui « flotte » sur une lueur de sa couleur, onglets avec icône et libellé.
Ce qui est propre à l’app est dans `public/univers.css` : ses **2 couleurs** (tout le reste en est calculé) et son **ambiance**.

## Couleurs

| Rôle | Jeton | Valeur |
| --- | --- | --- |
| Couleur principale (logo, `theme-color`, écrans d’accueil) | `--primaire` | `#0F504B` |
| Accent (boutons, liens, onglet actif) | `--accent` | `#995B02` |
| Fond / cartes / champs | `--fond` / `--carte` / `--champ-fond` | `#EFF9F8` / `#FBFEFE` / `#E7F3F2` |
| Texte / texte doux | `--texte` / `--doux` | `#0F1E1C` / `#5A6E6B` |
| Teinte claire (pastilles, survols) | `--teinte` | `#FEEBD9` |
| Couleurs d’appoint (catégories, illustrations) | `--couleur-2` / `--couleur-3` | `#D6EEEB` / `#EFEECA` |
| Dégradés | `--degrade-primaire`, `--degrade-accent`, `--degrade-teinte`, `--degrade-fond` | calculés |

Tous les textes sont à 4,5:1 au moins sur leur fond (contrôlé par `node outils/verifier-app.js`, règle 24).

## Ambiance Bien-être

- Titres : graisse 600 ; grand titre 30px.
- Arrondis : cartes 24px, boutons en pilule ; espacement de base 22px.
- Dégradés : boutons en dégradé, fond avec un léger voile de couleur.
- Mouvement : 380ms ; tout s’arrête si l’appareil demande moins d’animations.
- **Écran d’accueil** : sous le grand titre (« Bonjour Prénom »), une question douce (« Comment tu te sens pour parler aujourd’hui ? ») avec des choix en pastilles (`humeurs`) ; l’action principale mise en avant dans une carte centrée (`bulle` qui respire).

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
