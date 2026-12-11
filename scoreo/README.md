# Scoreo

**Comptez chaque manche sans prise de tête.** Tu choisis un jeu, les joueurs autour de la table, puis tu saisis chaque
manche. Scoreo calcule tout : totaux, classement en direct, objectif, fin de partie, historique et statistiques par joueur.
L'app est pensée pour les familles et les amis qui jouent aux cartes et aux jeux de société.

Version 1.0.0, construite sur le kit « Socle PWA » 2.0 de l'Atelier de Blocs (`KIT.md` du kit). Elle reprend la charte
commune (`charte.css`, non modifiée) et l'identité « Famille et souvenirs » de Scoreo (`univers.css`, `UNIVERS.md`).
Elle est écrite en HTML, CSS et JavaScript vanilla : pas de framework, pas de build, aucune dépendance côté navigateur.
Il n'y a **ni serveur ni service externe**, et tout reste sur le téléphone. Coût : 0 € (hébergement statique gratuit).

## Jeux intégrés (15) et règles perso

| Jeu | Saisie d'une manche | Gagnant | Fin par défaut (modifiable) |
| --- | --- | --- | --- |
| Mode libre | points de chacun (négatifs permis) | le plus haut ou le plus bas, au choix | objectif, nombre de manches ou à la main |
| Tarot (3, 4, 5) | preneur, appelé, contrat, bouts, points, petit au bout, poignée, chelem (barème FFT) | le plus haut | à la main |
| Belote | équipe preneuse, points, belote-rebelote, annonces, capot ; litige mis en réserve | le plus haut | 1 000 |
| Belote coinchée | contrat 80 à 160 ou capot, coinche ×2 et surcoinche ×4 | le plus haut | 2 000 |
| Cartes à défausser | qui a fini + points restés aux autres (il les ramasse) | le plus haut | 500 |
| Cartes à retourner | points de chacun + qui a fini (doublé s'il n'est pas le plus bas) | le plus bas | 100 |
| 5 dés | grille de 13 cases, bonus de 35 dès 63 | le plus haut | grille pleine |
| Rami, Huit américain | qui a fini + points restés en main | le plus bas | 500 |
| Président | ordre d'arrivée | le plus haut | 20 |
| Pétanque | équipe qui marque + points de la mène | le plus haut | 13 |
| Quilles finlandaises | points de chacun (0 à 12) ; 50 pile, sinon retour à 25 ; 3 manqués = éliminé | 50 pile | 50 |
| Fléchettes | volée retirée du départ ; trop = annulée | premier à 0 | 501 (301, 701) |
| Dix mille | points de chacun | le plus haut | 10 000 |
| Jeu de lettres | points de chacun | le plus haut | à la main |

Les noms sont génériques : aucune marque déposée ni aucun logo. Les règles sont décrites avec nos mots et s'affichent
pendant la partie grâce au bouton « Règles ».

Les **règles perso** (accueil › « Créer une règle », ou « Adapter ces règles » sur un jeu intégré) permettent de régler :
le nom, le texte « comment compter » et la façon de saisir une manche. Cette façon peut être : points de chacun, le
gagnant ramasse, les perdants marquent, un seul marque, points selon la place, ou un compte à rebours.

On choisit aussi qui gagne et quand la partie s'arrête (objectif, nombre de manches ou à la main). D'autres options
existent : score exact avec retour à un score si on dépasse, élimination après N manqués, points négatifs, boutons
rapides, bonus du gagnant, nombre de joueurs, et jeu en 2, 3 ou 4 équipes.

Pour **tous les jeux**, l'objectif (points max) se change au début de chaque partie. Pour la belote, l'arrondi à la
dizaine est un choix fait au début de la partie (désactivé par défaut).

## Lancer en local

Le service worker ne fonctionne pas en `file://` : il faut un petit serveur (Node 18+).

```bash
node outils/servir.js . 8080          # outil du kit Socle PWA, puis http://localhost:8080
node outils/tester-regles.js          # 41 tests des règles de calcul
node outils/verifier-pwa.js .         # recette du kit → « Conforme »
```

## Déployer

Copie **tout le dossier, à plat** (sauf `outils/`, inutile en ligne) sur un hébergement statique en HTTPS. Netlify
(glisser-déposer), Cloudflare Pages, Vercel ou GitHub Pages avec un domaine personnalisé conviennent, tous gratuits.

Installe l'app **à la racine d'un domaine ou d'un sous-domaine** (ex. `https://scoreo.exemple.fr/`). En effet,
`charte.css`, commune à toutes les apps et à ne pas modifier, charge la police par le chemin absolu
`/polices/inter.woff2`. Dans un sous-dossier, l'app marche, mais la police Inter est remplacée par celle du système.

Pour installer l'app sur l'écran d'accueil :
- Android (Chrome) : menu › « Installer l'application ».
- iPhone (Safari) : Partager › « Sur l'écran d'accueil ».

## Mettre à jour

1. Modifie les fichiers.
2. **Change `VERSION` dans `sw.js`** (ex. `scoreo-v1.0.1`). Ajoute tout nouveau fichier à la liste `FICHIERS` de `sw.js`.
3. Lance `node outils/tester-regles.js` puis `node outils/verifier-pwa.js .` : il faut « Conforme ».
4. Redéploie. Les téléphones prennent la nouvelle version à la réouverture suivante de l'app.

Pour ajouter un jeu intégré, ajoute une entrée dans `S.JEUX` (`scoreo-jeux.js`) avec une façon de saisir existante,
puis un test dans `outils/tester-regles.js`.

## Écrans

| Écran | Onglet | Adresse | Contenu | Actions |
| --- | --- | --- | --- | --- |
| Jouer (accueil) | Jouer | `#/accueil` | Cercles des joueurs (+ « Ajouter »), parties en cours, les 3 jeux les plus joués, tous les jeux, mes règles | Ajouter un joueur, reprendre une partie, choisir un jeu, créer une règle |
| Nouvelle partie | — | `#/nouvelle/<jeu>` | Joueurs (repris de la dernière partie du jeu), ordre autour de la table, équipes, fin (objectif / manches / à la main), qui gagne (libre), arrondi (belote) | Ajouter un joueur à la volée, monter / descendre, lire ou adapter les règles, commencer |
| Feuille de score | Partie | `#/partie` · `#/partie/<id>` | Classement en direct (grands chiffres, écart au premier, barre vers l'objectif), donneur suivant, tableau des manches (notes : doublé, litige, retour à 25…) ou grille des 5 dés, « Bravo » en fin de partie | Nouvelle manche, annuler la dernière (avec « Rétablir »), corriger une manche, mode table, règles, partager, terminer / reprendre, rejouer avec les mêmes, supprimer (avec « Annuler ») |
| Mode table | — | depuis la feuille | Plein écran, totaux géants aux couleurs des joueurs, écran maintenu allumé, rotation libre | Nouvelle manche, quitter |
| Saisie d'une manche | — | `#/manche/<id>` · `#/manche/<id>/<n>` | Formulaire propre au jeu, boutons −/+ et valeurs rapides, aperçu de ce que chacun marque avant d'enregistrer | Enregistrer, annuler, supprimer la manche (en correction) |
| Historique | Historique | `#/historique` · `#/historique/<jeu>` | Parties, manches comptées, jeu préféré ; parties avec date, gagnant et scores | Filtrer par jeu, ouvrir une partie |
| Joueurs | Joueurs | `#/joueurs` | Joueurs avec parties et victoires ; sauvegarde | Ajouter, ouvrir la fiche, télécharger la sauvegarde, restaurer un fichier |
| Fiche joueur | — | `#/joueur/<id>` | Parties, victoires, taux, meilleure série, série en cours, par jeu, prises au tarot, meilleur score, dernières parties | Modifier (prénom, couleur), supprimer (avec « Annuler ») |
| Ma règle | — | `#/regle/nouvelle` · `#/regle/<id>` · `#/regle/copie-<jeu>` | Formulaire de règle perso | Enregistrer et jouer, enregistrer, supprimer |

## Données

**Parties** : IndexedDB, base `scoreo`, magasin `parties` (index `date` et `statut`).

| Champ | Type | Exemple |
| --- | --- | --- |
| `id` | texte | `p-mi1x2k3a9f` |
| `jeu` | id du modèle (`tarot`, `belote`… ou `r-…` pour une règle perso) | `tarot` |
| `modele` | copie du modèle au début de la partie (une règle modifiée ensuite ne change pas les parties passées) | |
| `reglages` | objet | `{ "fin": "objectif", "objectif": 1000, "arrondi": true }` |
| `joueurs[]` | copie `{ id, nom, couleur }` au début | |
| `equipes` | listes d'`id` (ou `null`) | `[["j-1","j-3"],["j-2","j-4"]]` |
| `manches[]` | `{ saisie, date, corrigee? }` : la saisie brute, tout est recalculé à partir d'elle | `{ "preneur": "j-1", "contrat": "garde", "bouts": 2, "points": 45 }` |
| `date`, `fin` | dates ISO | |
| `statut` | `en-cours` ou `terminee` | |
| `gagnant` | ids des gagnants (joueurs ou équipes) | `["j-2"]` |
| `resume` | totaux et classement (pour les listes) | |

**Joueurs et règles perso** : `localStorage`, clé `scoreo`, objet `{ version, joueurs[], regles[] }`.
- `joueurs[]` : `id`, `nom` (1 à 30 caractères, sans doublon), `couleur` (1 à 8).
- `regles[]` : la règle complète (voir `S.normaliserRegle`).

La sauvegarde (Joueurs › « Télécharger la sauvegarde ») est un fichier `.json` qui contient tout. « Restaurer » le
fusionne avec ce qui est déjà sur le téléphone.

## Tableau des variables

Il n'y a aucune variable d'environnement, aucune clé et aucun serveur. Les réglages modifiables sont des constantes dans le code :

| Variable | Fichier | Valeur | Rôle |
| --- | --- | --- | --- |
| `VERSION` | `sw.js` | `scoreo-v1.0.0` | Nom du cache : à changer à chaque livraison |
| `FICHIERS` | `sw.js` | liste | Fichiers mis en cache à l'installation (hors ligne) |
| `S.JEUX` | `scoreo-jeux.js` | 15 modèles | Jeux intégrés : saisie, sens, fin, objectif, options, texte des règles |
| `S.TAROT` | `scoreo-jeux.js` | barème FFT | Contrats et multiplicateurs, points à faire, poignées, chelems |
| `S.DES` | `scoreo-jeux.js` | 13 cases, 63 → +35 | Grille des 5 dés et bonus |
| `S.COULEURS` | `scoreo-donnees.js` | `8` | Nombre de couleurs de joueurs |
| `CLE` | `scoreo-donnees.js` | `scoreo` | Clé `localStorage` |
| `OBJECTIFS` | `ecran-nouvelle.js` | par jeu | Objectifs proposés en un toucher |
| `--joueur-1` à `--joueur-8` | `style.css` | dérivées d'`univers.css` | Couleurs des joueurs (texte lisible à 4,5:1 au moins) |
| `--primaire`, `--accent`… | `univers.css` | `#998264`, `#2D4989`… | Couleurs de l'app (régénérer dans l'Atelier, ne pas éditer à la main) |
| `theme_color` | `manifest.webmanifest`, `index.html` | `#998264` | Couleur de la barre du téléphone |

## Fichiers

`index.html` (coquille et CSP), `univers.css` · `charte.css` · `style.css`, `polices/` (Inter, OFL), `app.js` (socle :
routeur, `appli.esc`, `appli.api`, toast, feuille, icônes), `scoreo-jeux.js` (modèles et moteur de calcul, sans accès
à l'écran), `scoreo-donnees.js` (IndexedDB, joueurs, règles, statistiques, sauvegarde), `ecran-*.js` (un fichier par
écran), `sw.js`, `manifest.webmanifest`, icônes (logo Scoreo sur fond `#EDD4B4`), `UNIVERS.md`, `RECETTE.txt`,
`outils/` (`servir.js`, `verifier-pwa.js`, `tester-regles.js` ; non utile en ligne).
