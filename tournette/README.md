# Tournette

**Lancez la roue, tranchez sans hésiter.** Roue personnalisable, pile ou face, dés D4 à D20, tirage de noms sans remise
et équipes équilibrées, avec des animations, des sons et la secousse du téléphone pour lancer. Tout part de **listes
enregistrées** (prénoms d'une classe, idées de repas, corvées…), prêtes pour le prochain tirage. Pour les familles, les
groupes d'amis, les enseignants et les animateurs.

Version 1.0.0, construite sur le kit « Socle PWA » 2.0 de l'Atelier de Blocs (`KIT.md` du kit), avec la charte commune
(`charte.css`, non modifiée) et l'identité « Gestion » de Tournette (`univers.css`, `UNIVERS.md`).
HTML, CSS et JavaScript vanilla : aucun framework, aucun build, aucune dépendance côté navigateur, **aucun serveur ni
service externe**. Les listes restent sur le téléphone (IndexedDB). Coût de fonctionnement : 0 €/mois.

## Lancer en local

Le service worker ne fonctionne pas en `file://` : il faut un petit serveur (Node 18+).

```bash
node outils/servir.js . 8080      # outil du kit Socle PWA, puis http://localhost:8080
node outils/verifier-pwa.js .     # recette automatique → « Conforme »
```

La secousse (capteur de mouvement) demande **HTTPS** hors `localhost` : pour un vrai test sur téléphone, déployer ou
passer par un tunnel HTTPS.

## Déployer (gratuit)

Copier **tout le dossier, à plat** (sauf `outils/` et `identite/`, inutiles en ligne) sur un hébergement statique en HTTPS :
**Cloudflare Pages**, Netlify (glisser-déposer) ou GitHub Pages. Adresse gratuite du type `tournette.pages.dev`.

**À la racine d'un domaine ou sous-domaine** : `charte.css`, commune à toutes les apps, charge la police par le chemin
absolu `/polices/inter.woff2`. Dans un sous-dossier (ex. `utilisateur.github.io/tournette/`), l'app marche mais Inter est
remplacée par la police du système.

Installer sur l'écran d'accueil : Android/Chrome, menu › « Installer l'application » ; iPhone/Safari, Partager › « Sur
l'écran d'accueil ».

Passer ensuite aux offres payantes, sans réécriture :
- **Nom de domaine** (.fr ou .com, ≈ 10 €/an) : le brancher chez l'hébergeur ; rien à changer dans le code (chemins relatifs).
- **Google Play** (25 $ une fois) : écran Apps mobiles de l'Atelier (TWA) à partir de l'adresse en ligne.
- **App Store** (99 $/an, dès ≈ 10 €/mois de revenus) : même écran de l'Atelier ; en attendant, l'app s'installe depuis Safari.

## Mettre à jour

1. Modifier les fichiers.
2. **Changer `VERSION` dans `sw.js`** (ex. `tournette-v1.0.1`) et `A.VERSION` dans `app.js` (affichée dans Réglages) ;
   ajouter tout nouveau fichier à la liste `FICHIERS` de `sw.js`.
3. `node outils/verifier-pwa.js .` → « Conforme ».
4. Redéployer. Les téléphones prennent la nouvelle version à la réouverture suivante de l'app.

## Écrans

4 onglets avec icône : Accueil, Roue, Dés, Mes listes. Réglages s'ouvre par la roue dentée en haut à droite.

| Écran | Onglet | Adresse | Contenu | Actions |
| --- | --- | --- | --- | --- |
| Accueil des outils | Accueil | `#/accueil` | Chiffre clé (nombre de listes enregistrées), filtre Tous · Hasard · Groupes, tuiles des 5 outils, 4 listes récentes avec leur nombre d'éléments à droite | Filtrer, ouvrir un outil ou une liste, créer une liste |
| Roue | Roue | `#/roue`, `#/roue/<liste>` | Roue SVG (2 à 60 secteurs, couleurs de la charte), flèche, résultat | Choisir la liste ou la saisie rapide, lancer (bouton, toucher la roue, secousse), retirer le gagnant à chaque tour, tout remettre, enregistrer la saisie comme liste |
| Pile ou face et dés | Dés | `#/des`, `#/des/piece` | Pièce (animation 3D) ; dés D4, D6, D8, D10, D12, D20, 1 à 6 dés, total | Lancer la pièce, choisir type et nombre, lancer les dés (bouton ou secousse) |
| Tirage de noms | — (Accueil, liste) | `#/noms`, `#/noms/<liste>` | Nom tiré, « n restants sur N », barre de progression, à venir / déjà passés | Tirer un nom, tirer plusieurs noms, remettre tout le monde (avec « Annuler »). L'état est gardé : on reprend le lendemain |
| Équipes | — (Accueil, liste) | `#/equipes`, `#/equipes/<liste>` | Équipes (tailles égales à une personne près), total d'étoiles et écart si l'équilibrage est coché | Nombre d'équipes ou personnes par équipe, équilibrer par niveau (décoché par défaut), cocher les présents, refaire, partager |
| Mes listes | Mes listes | `#/listes`, `#/listes/nouvelle` | Listes (nombre d'éléments, tirage en cours), 6 modèles prêts, sauvegarde | Nouvelle liste (coller une liste entière), ajouter un modèle, sauvegarder / restaurer (`.json`) |
| Fiche liste | — | `#/liste/<id>` | Nom, éléments, niveaux (si activés) | Roue / Tirer un nom / Équipes, ajouter, coller plusieurs lignes, modifier, supprimer (avec « Annuler »), niveaux 1 à 3 étoiles, trier de A à Z, dupliquer, renommer, supprimer la liste |
| Réglages | — | `#/reglages` | Sons, vibration, secousse et sensibilité, version | Autoriser le capteur (iPhone), tout effacer |

Un tirage à la fois : **aucun historique** n'est gardé. Le hasard vient de `crypto.getRandomValues` (tirage par rejet,
sans biais de modulo ; mélange de Fisher-Yates) ; le résultat est tiré avant l'animation, qui s'arrête dessus. Si
l'appareil demande moins d'animations, le résultat s'affiche tout de suite.

## Données

**IndexedDB**, base `tournette`, magasin `listes` (clé `id`, index `utilise_le`) :

| Champ | Type | Exemple |
| --- | --- | --- |
| `id` | texte | `l-mixk2c1a3f` |
| `nom` | texte (1–60) | `CM2 B` |
| `elements[]` | 1 à 200 éléments | |
| `elements[].id` | texte | `e-mixk2c9z1` |
| `elements[].texte` | texte (1–60) | `Léa` |
| `elements[].niveau` | 1, 2 ou 3 (1 par défaut) | `2` |
| `niveaux` | booléen (faux par défaut) | `false` |
| `restants` | ids encore à tirer, ou `null` (personne n'est passé) | `["e-1","e-4"]` |
| `cree_le`, `modifie_le`, `utilise_le` | date ISO | `2026-12-08T13:00:00.000Z` |

**localStorage**, clé `tournette` (aucune donnée personnelle) :
`{ version, sons, vibration, secousse, sensibilite, filtre, desType, desNombre }`.

Sauvegarde : fichier `tournette-listes-AAAA-MM-JJ.json` (`{ app: "tournette", version: 1, listes: […] }`).

## Publicité (éteinte par défaut)

Modèle : app **gratuite avec un peu de pub, sans freemium**. Réglage dans `config.js` :

- `PUB_ACTIVE: false` → aucun bandeau. `true` → un seul bandeau discret, en bas de l'**Accueil** et de **Mes listes**
  seulement (`PUB_ECRANS`), jamais pendant un tirage, aucune pub plein écran ; on peut le masquer pour la séance.
- Sur le web : bandeau « maison » (`PUB_MAISON`, vos autres apps), sans régie, sans cookie, compatible avec la CSP.
- Régie payante plus tard : **AdMob** dans l'app Google Play (Atelier › Apps mobiles). AdSense sur le web demanderait un
  bandeau de consentement (RGPD) et d'ouvrir la CSP à Google : à décider à ce moment-là.

## Tableau des variables

Aucune variable d'environnement, aucune clé, aucun serveur. Les réglages modifiables sont des constantes dans le code :

| Variable | Fichier | Valeur | Rôle |
| --- | --- | --- | --- |
| `VERSION` | `sw.js` | `tournette-v1.0.0` | Nom du cache : **à changer à chaque livraison** |
| `FICHIERS` | `sw.js` | liste | Fichiers mis en cache à l'installation (hors ligne) |
| `A.VERSION` | `app.js` | `1.0.0` | Version affichée dans Réglages |
| `PUB_ACTIVE` | `config.js` | `false` | Allume le bandeau de pub |
| `PUB_ECRANS` | `config.js` | `['accueil', 'listes']` | Écrans qui peuvent l'afficher |
| `PUB_MAISON` | `config.js` | 2 messages | Messages du bandeau maison (`titre`, `texte`, `lien` https) |
| `D.MAX_ELEMENTS` / `MAX_TEXTE` / `MAX_NOM` | `tournette-donnees.js` | 200 / 60 / 60 | Limites d'une liste |
| `D.MODELES` | `tournette-donnees.js` | 6 modèles | Listes prêtes à copier |
| `TOURS`, `DUREE`, `MAX` | `ecran-roue.js` | 5 tours, 4 200 ms, 60 secteurs | Animation et taille de la roue |
| `SEUILS` | `tournette-effets.js` | 24 / 17 / 12 m/s² | Sensibilité de la secousse (faible, moyenne, forte) |
| `--primaire`, `--accent`… | `univers.css` | `#1A247B`, `#C82930`… | Couleurs de l'app (charte, ne pas écrire de couleur ailleurs) |
| `theme-color`, `theme_color` | `index.html`, `manifest.webmanifest` | `#1A247B` | Couleur de la barre du téléphone |

## Fichiers

`index.html`, `univers.css`, `charte.css`, `style.css`, `polices/` (Inter, licence OFL), `config.js`, `app.js` (socle,
routeur, icônes, feuille, pub), `tournette-hasard.js`, `tournette-donnees.js`, `tournette-effets.js`, `ecran-*.js`
(un écran par fichier), `icones/` (icônes en SVG), `sw.js`, `manifest.webmanifest`, `icone.svg` + `icone-180/192/512.png`
+ `icone-maskable-512.png` (logo imposé, fond `#1A247B`), `UNIVERS.md`, `RECETTE.txt`, `identite/logo-source.png`
(logo décodé de l'annexe), `outils/` (servir, verifier-pwa : non livrés en ligne).
