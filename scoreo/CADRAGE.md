# Scoreo — écrans, données et règles (validé)

> « Comptez chaque manche sans prise de tête ». Socle : **kit « Socle PWA » 2.0** (`modele/`), lu en entier avec son `KIT.md`.
> App 100 % locale : aucun serveur, aucun service externe, aucun coût (hébergement statique gratuit). Rien ne sort du téléphone.
> **Validé le 27/11/2026.** Décisions : **tous les jeux possibles en 1.0** (15 modèles, § 3) + **règles perso** (créer, nommer, enregistrer sa façon de compter, § 3 bis) ; belote **classique et coinchée** ; **points max réglables pour tous les jeux** ; arrondi à la dizaine **au choix du joueur** (désactivé par défaut) ; tarot barème FFT.
> Logo : décodé sans erreur (WebP 512 × 512, 16 100 octets, conforme à l'en-tête) : bloc-notes bleu, crayon jaune, bâtons de comptage. Copie : `identite/logo-source.png`.

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Périmètre de la 1.0** | « Première version : libre + tarot + belote », mais 5 jeux sont cités. | **1.0 = libre + tarot + belote**, comme écrit, bien finis. Les 3 autres modèles (cartes à défausser, cartes à retourner, 5 dés) en **1.1**. Le moteur est prévu pour les ajouter sans rien casser. Variante : tout en 1.0 (+ 1 écran de grille pour les dés). |
| ❓2 | **Belote : quelle variante ?** | Classique (preneur à l'atout retourné) et coinche (enchères 80–160, coinche ×2) se comptent différemment. | **Classique** en 1.0 : 2 équipes de 2, objectif 1 000 par défaut. Coinche en 1.1 si tu la veux. |
| ❓3 | **Belote : arrondi** | Beaucoup de familles arrondissent à la dizaine (86 → 90, total 160) ; d'autres comptent au point près (162). | Réglage par partie, **arrondi à la dizaine** par défaut. |
| ❓4 | **Tarot : barème** | Plusieurs barèmes circulent (« Petite » ×1 ou « Prise » ×1, chelem…). | Barème **officiel FFT** (détail § 3), contrats : Prise / Garde / Garde sans / Garde contre. 3, 4 ou 5 joueurs (à 5 : appel du roi). |
| ❓5 | **Accueil « Famille »** | La charte veut des cercles (personnes) et des photos ; il n'y a pas de photos ici. | **Cercles = joueurs habituels** (initiale sur leur couleur, dernier cercle « Ajouter ») qu'on touche pour les mettre dans la partie ; à la place des photos, **cartes de jeux** illustrées (Libre, Tarot, Belote) et la **partie en cours** en tête si elle existe. |
| 6 | Joueurs en `localStorage` | Le KIT évite les données personnelles en `localStorage`. | Comme demandé : prénom + couleur seulement. Les parties en IndexedDB. Bouton « Sauvegarder / restaurer » (fichier `.json`) car rien n'est sur un serveur. |
| 7 | Marques | Uno, Skyjo, Yams/Yahtzee sont des marques. | Noms génériques, règles décrites sans logos : « Cartes à défausser », « Cartes à retourner », « 5 dés ». Tarot et belote sont des noms communs. |
| 8 | Grands chiffres | « lisibles sur la table ». | **Mode table** depuis la feuille : plein écran, totaux en très grand, écran maintenu allumé (Wake Lock, si le téléphone le permet), rotation libre. |

## 1. Écrans

4 onglets avec icône (icônes du socle : `ajouter`, `liste`, `agenda`, `compte`). Ton : chaleureux, tutoiement.

| Écran | Onglet | Adresse | Données affichées | Actions |
| --- | --- | --- | --- | --- |
| **Nouvelle partie** | oui (défaut) | `#/nouvelle` | Grand titre, cercles des joueurs, carte « Partie en cours » (jeu, manche n, meneur) si elle existe, cartes des jeux. | Reprendre la partie ; choisir un jeu → réglages (objectif de points, sens « le plus haut / le plus bas gagne » en libre, équipes en belote, arrondi) ; cocher / ordonner les joueurs (2 à 8 ; tarot 3–5 ; belote 4) ; ajouter un joueur à la volée ; Commencer. |
| **Feuille de score** | oui (« Partie ») | `#/partie/<id>` | Classement en direct (rang, couleur, nom, total en grand chiffre, écart au premier, barre de progression vers l'objectif) ; tableau des manches (une ligne par manche, une colonne par joueur ou équipe) ; donneur de la prochaine manche. | Ajouter une manche ; toucher une manche → la corriger ou la supprimer ; **annuler la dernière manche** (toast « Annuler » 5 s) ; mode table ; terminer la partie ; partager le résultat (texte). Fin automatique quand l'objectif est atteint, avec écran « Bravo ! ». Sans partie en cours : écran vide illustré + bouton « Nouvelle partie ». |
| Saisie d'une manche | non | `#/manche/<id>` · `#/manche/<id>/<n>` | Formulaire propre au jeu (§ 3) ; **aperçu du résultat** de la manche avant d'enregistrer. | Enregistrer ; annuler. Libre : un champ par joueur, boutons −/+ et pavé numérique, signe négatif. |
| **Historique** | oui | `#/historique` | Parties, la plus récente en haut : jeu, date, joueurs, gagnant, nombre de manches. Filtre par jeu. | Ouvrir une partie (feuille en lecture, avec « Rejouer avec les mêmes joueurs ») ; supprimer (avec annulation). |
| **Joueurs** | oui | `#/joueurs` | Joueurs : couleur, nom, parties jouées, victoires. | Ajouter, renommer, changer la couleur (palette de 8), supprimer (les parties passées gardent le nom) ; sauvegarder / restaurer. |
| Fiche joueur | non | `#/joueur/<id>` | Statistiques : parties, victoires (%), par jeu, meilleur score, série de victoires en cours ; tarot : prises et % de réussite ; dernières parties. | Retour ; voir une partie. |

## 2. « API »

Aucune : tout est local. `appli.api` reste dans le socle sans être utilisé ; `sw.js` garde l'exclusion `/api/`.

| Besoin | Moyen |
| --- | --- |
| Parties | IndexedDB (base `scoreo`, magasin `parties`, index par date et par statut) |
| Joueurs, réglages | `localStorage` (clé `scoreo`) |
| Écran allumé | `navigator.wakeLock` (sinon rien) |
| Partager | `navigator.share` (sinon copie du texte) |

## 3. Règles de calcul intégrées (1.0)

**Libre** — points saisis par joueur à chaque manche (négatifs permis). Réglages : le plus haut ou le plus bas gagne ; objectif facultatif (la partie s'arrête quand quelqu'un l'atteint) ou nombre de manches facultatif.

**Tarot** (3, 4 ou 5 joueurs) — saisie : preneur, (à 5 : partenaire appelé ou « seul »), contrat, nombre de bouts (0–3), points de l'attaque (0–91), petit au bout (attaque / défense / non), poignée (simple / double / triple, camp), chelem (annoncé ou non, réussi ou non).
- Points à faire : 56 / 51 / 41 / 36 selon 0 / 1 / 2 / 3 bouts.
- Manche = (25 + écart + petit au bout 10) × contrat (Prise 1, Garde 2, Garde sans 4, Garde contre 6), signe selon réussite ; + poignée 20 / 30 / 40 au camp gagnant ; + chelem (annoncé réussi 400, non annoncé réussi 200, annoncé raté −200).
- Répartition (somme nulle) : à 4, preneur ×3 et chaque défenseur ×1 ; à 3, preneur ×2 ; à 5, preneur ×2, appelé ×1, défenseurs ×1 (seul : ×4).
- Pas d'objectif par défaut (nombre de donnes libre), objectif facultatif.

**Belote classique** (2 équipes de 2) — saisie : équipe preneuse, points de l'équipe preneuse (0–162), belote-rebelote (équipe), annonces (tierce 20, cinquante 50, cent 100, carrés), capot.
- Contrat réussi si le preneur fait plus que la défense (82 et plus, annonces comprises) : chacun marque ses points.
- Chute (« dedans ») : la défense marque 162 (ou 160 arrondi) + toutes les annonces ; belote-rebelote reste à qui l'a.
- Égalité (81–81) : la défense marque ses points, ceux du preneur sont mis en réserve pour l'équipe qui gagne la manche suivante.
- Capot : 250 + annonces. Arrondi à la dizaine selon le réglage. Objectif 1 000 par défaut (modifiable : 501, 701…).

**Belote coinchée** (2 équipes de 2) — saisie : équipe preneuse, contrat (80 à 160 par 10, ou capot 250), coinchée ×2 / surcoinchée ×4, points de cartes du preneur (0–162), belote-rebelote, annonces.
- Réussi si le preneur atteint son contrat (points + annonces + belote) et au moins 82 : il marque contrat × multiplicateur + ses points, la défense ses points. Coinché réussi : preneur 160 + contrat × multiplicateur, défense 0.
- Chute : la défense marque 160 + contrat × multiplicateur (+ annonces), le preneur 0. La belote reste toujours à qui l'a. Objectif 2 000 par défaut.

**Autres modèles intégrés** (noms génériques, aucune marque) :

| Modèle | Saisie d'une manche | Gagnant | Fin par défaut |
| --- | --- | --- | --- |
| Cartes à défausser | qui a fini + points restés en main des autres | le gagnant de la manche marque la somme des autres ; le plus haut gagne | 500 |
| Cartes à retourner | points de chacun + qui a retourné en premier | total doublé pour celui qui a fini s'il n'a pas strictement le plus petit score ; le plus bas gagne | quelqu'un atteint 100 |
| 5 dés | grille de 13 cases par joueur (1 à 6, brelan, carré, full 25, petite suite 30, grande suite 40, cinq identiques 50, chance), bonus 35 dès 63 en haut | le plus haut | grille pleine |
| Rami | qui a posé + points restés en main des autres | le plus bas gagne | quelqu'un atteint 500 |
| Huit américain | qui a fini + points restés en main | le plus bas gagne | 500 |
| Président | ordre d'arrivée de la manche (points selon la place) | le plus haut | 20 |
| Pétanque | équipe qui marque + points de la mène (1–6) | le plus haut | 13 |
| Quilles finlandaises | points de chacun au tour (0–12) | score **exact** ; au-delà, retour à 25 ; 3 manqués de suite = éliminé | 50 exact |
| Fléchettes 501 | points marqués à la volée | on part de 501 et on descend ; trop = volée annulée | premier à 0 |
| Dix mille (dés) | points de chacun au tour | le plus haut | 10 000 |
| Jeu de lettres | points de chacun au tour | le plus haut | aucune |

**Points max pour tous les jeux** : sur l'écran de réglage de la partie, l'objectif se change toujours (ou se retire), avec le choix « s'arrêter à l'objectif » ou « après N manches ».

## 3 bis. Règles perso

Écran **Mes règles** (depuis l'accueil, `#/regle/<id>`) : on crée, nomme et enregistre sa propre façon de compter, ou on duplique un modèle intégré pour l'adapter.

| Réglage | Choix |
| --- | --- |
| Nom, description (« comment compter », affichée pendant la partie via « Règles ») | texte |
| Joueurs | min et max (1–12) ; en équipes ou non (2 à 4 équipes) |
| Façon de saisir une manche | points de chacun · le gagnant marque les points des autres · les perdants marquent leurs points · un seul joueur/équipe marque · points selon la place · compte à rebours depuis un départ |
| Qui gagne | le plus haut ou le plus bas total |
| Fin | objectif de points · nombre de manches · à la main |
| Options | score exact exigé + retour à X si dépassé ; éliminé après N manqués ; points négatifs permis ; boutons rapides (ex. 5, 10, 50) ; points par place (président) |

Les règles perso sont enregistrées avec les joueurs (`localStorage`) et comprises dans la sauvegarde.

## 4. Données

**Parties** (IndexedDB `scoreo` › `parties`)

| Champ | Type | Exemple |
| --- | --- | --- |
| `id` | texte unique | `p-k3f9a2` |
| `jeu` | id du modèle (`tarot`, `belote`, `coinche`…, ou `r-…` pour une règle perso) | `tarot` |
| `modele` *(ajout)* | copie du modèle au début (une règle perso modifiée ne change pas les parties passées) | |
| `reglages` *(ajout)* | objet | `{ objectif: 1000, sens: "haut", arrondi: true }` |
| `joueurs[]` | copie au début de la partie | `[{ id: "j-1", nom: "Léa", couleur: 3 }]` |
| `equipes` *(ajout, belote)* | 2 listes d'`id` | `[["j-1","j-3"],["j-2","j-4"]]` |
| `manches[]` | liste | |
| `manches[].saisie` | détail saisi (pour corriger) | `{ preneur: "j-2", contrat: "garde", bouts: 2, points: 48 }` |
| `manches[].points` | points par joueur ou équipe | `{ "j-1": -46, "j-2": 138, … }` |
| `date` | date ISO de début | `2026-11-27T20:15:00` |
| `fin` *(ajout)* | date ISO ou vide | |
| `statut` *(ajout)* | `en-cours` · `terminee` | |
| `gagnant` | `id` (ou équipe, ou plusieurs si égalité) | `j-2` |

**Joueurs et réglages** (`localStorage`, clé `scoreo`) : `joueurs[]` (`id`, `nom` 1–30 caractères, `couleur` 1–8), `regles[]` (règles perso, § 3 bis), `version`.

Couleurs des joueurs : 8 variables `--joueur-1` à `--joueur-8` ajoutées dans `style.css` (pas de couleur en dur dans les écrans), contrôlées pour le contraste.

## 5. Fichiers livrés

`index.html`, `univers.css` (annexe, tel quel), `charte.css` (kit, sans modification), `style.css` (socle + variables), `polices/inter.woff2`, `app.js` (socle, routeur, onglets), `scoreo-jeux.js` (règles de calcul, testées par `outils/tester-regles.js`), `scoreo-donnees.js` (IndexedDB, joueurs, sauvegarde), `ecran-nouvelle.js`, `ecran-partie.js`, `ecran-manche.js`, `ecran-historique.js`, `ecran-joueurs.js`, `sw.js` (`scoreo-v1.0.0`), `manifest.webmanifest` (`theme_color` `#998264`), icônes (logo sur fond `#EDD4B4`, aux 4 tailles), `UNIVERS.md`, `README.md` (lancement, déploiement, mise à jour, tableau des variables), `outils/`. Recette : `verifier-pwa.js` « Conforme », tests des règles, § 7.2 et captures à 390 px.
