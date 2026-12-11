# Tournette — écrans, données et API (à valider)

> « Lancez la roue, tranchez sans hésiter ». Socle : **kit « Socle PWA » 2.0** (`modele/`), lu en entier avec son `KIT.md`.
> App 100 % locale : aucun serveur, aucun service externe, 0 €/mois (hébergement statique gratuit). Rien ne sort du téléphone.
> Validé le 08/12/2026.

## Décisions de Guillaume (08/12) — elles priment sur la suite du document

- ❓1 **Tout en 1.0.**
- ❓2 **Aucun historique** : un tirage à la fois (le résultat affiché est le dernier, rien n'est gardé). Le magasin `tirages` est abandonné.
  Accueil « Gestion » adapté : `chiffre-cle` = **nombre de listes enregistrées**, `segments` **Tous · Hasard · Groupes** (filtre des tuiles d'outils :
  Hasard = roue, pièce, dés ; Groupes = noms, équipes), puis « Mes listes » avec le **nombre d'éléments aligné à droite** (`montant`). Pas de compteur de série sur la pièce.
- ❓3 4 onglets, **sans historique ni serveur** : validé.
- ❓4 Niveau **possible mais désactivé par défaut** : tout le monde au même niveau ; case « Équilibrer par niveau » décochée, et les étoiles n'apparaissent dans la liste que si on l'active.
- ❓5 Validé (le tirage sans remise garde seulement les « restants » dans la liste : c'est un état, pas un historique).
- **Modèle économique** : app **gratuite avec un peu de pub, sans freemium** (pas de Premium, pas de paiement). Mise en œuvre (comme le kit App complète) :
  un seul **bandeau discret en bas** de l'Accueil et de Mes listes, **jamais** pendant un tirage, ni sur Roue, Dés, Noms, Équipes ; aucune pub plein écran.
  Interrupteur `PUB_ACTIVE` dans `config.js`, **éteint par défaut**. Allumé sur le web : bandeau maison (tes autres apps), sans régie, sans cookie.
  Régie payante plus tard : AdMob dans l'app Google Play (écran Apps mobiles de l'Atelier) ; AdSense sur le web demanderait un bandeau de consentement et d'ouvrir la CSP.

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Périmètre de la 1.0** | « Première version : roue et pile ou face », mais 6 écrans et 5 fonctions « prévues » sont listés. | **Tout livrer en 1.0** (roue, pièce, dés D4–D20, tirage sans remise, équipes, listes, sons, secousse), comme pour Scoreo et Soleilis. Sinon : 1.0 = Accueil + Roue + Pièce + Mes listes, le reste en 1.1. |
| ❓2 | **Accueil « Gestion »** | L'ambiance veut un montant clé, des segments de période et des montants alignés à droite : rien à compter en euros dans une app de tirage. | Même forme, adaptée : `chiffre-cle` = **nombre de tirages** sur la période, `segments` **Aujourd'hui · 7 jours · 30 jours**, puis les 5 outils en tuiles, puis « Derniers tirages » avec le **résultat aligné à droite** (classe `montant`). Il faut un petit **historique** (100 derniers tirages, effaçable). Autre choix : chiffre clé = nombre de listes enregistrées, sans historique. |
| ❓3 | **6 écrans, 3 à 5 onglets** | Le KIT limite à 5 onglets ; pile ou face n'a pas d'écran à lui. | **4 onglets** : Accueil, Roue, Dés (avec la **pièce** en tête d'écran), Mes listes. **Tirage de noms** et **Équipes** s'ouvrent depuis les tuiles de l'Accueil et depuis chaque liste (« Tirer un nom », « Faire des équipes »). |
| ❓4 | **Équipes « équilibrées »** | Équilibrées sur quoi ? | **Niveau facultatif** par personne (1, 2 ou 3 étoiles, réglé dans la liste). Sans niveau : équipes de tailles égales (± 1) au hasard. Avec niveau : répartition en serpentin à partir d'un ordre tiré au hasard, puis échanges pour réduire l'écart des totaux ; l'écart est affiché. On choisit le **nombre d'équipes** ou la **taille** des équipes. |
| ❓5 | **Rétention : les listes** (point d'attention) | Il faut une raison de revenir. | Listes **rapides à créer** (coller plusieurs noms, un par ligne), **reprendre un tirage sans remise** là où on l'a laissé (utile en classe : « qui n'est pas encore passé »), listes récentes en un geste depuis l'Accueil et chaque outil, **modèles prêts** à copier (Oui / Non, Jours de la semaine, Chiffres 1–10, Corvées), sauvegarde / restauration en fichier `.json` (rien n'est sur un serveur). |
| 6 | Accent | Le logo dit `#F05251`, `univers.css` dit `--accent: #C82930`. | Je suis les **variables** (`#C82930`, foncé pour le contraste 4,5:1) ; le logo garde ses couleurs. Fichier recopié tel quel. |
| 7 | Charte et fichiers | `charte.css` vient du kit « App complète » ; le socle PWA est à plat. | Comme Soleilis : `univers.css` (ton annexe), `charte.css` (copié sans modification), `style.css` (mise en page du socle, variables seulement), `polices/inter.woff2`. La police se charge par `/polices/…` : **héberger à la racine d'un domaine** (`tournette.pages.dev` convient). |
| 8 | Couleurs de la roue | Aucune couleur en dur permise. | Secteurs alternés lus dans les variables : `--primaire`, `--couleur-2`, `--accent`, `--couleur-3` (texte blanc ou `--texte` selon le fond, contraste vérifié). |
| 9 | Sons et secousse | iPhone demande l'accord pour le capteur de mouvement ; les sons ne partent qu'après un geste. | Sons **générés** (Web Audio : cliquetis de la roue, pièce, dés), sans fichier. Vibration sur Android. Secousse : accord demandé au premier lancement par geste (`DeviceMotionEvent.requestPermission`), réglable. Les trois se coupent dans Réglages. |
| 10 | Logo | Fourni en WebP base64. | Décodé au développement, posé sur fond plein `#1A247B` aux 4 tailles (+ version `maskable` 512 avec marge de sécurité Android) ; aucune autre icône. |

## 1. Écrans

4 onglets avec icône (traits 1,75 px, `currentColor`) : icônes du socle `accueil` et `liste` + 2 nouvelles dans la même famille, `roue` et `de`. Ton : professionnel et direct, vouvoiement, chiffres en avant.

| Écran | Onglet | Adresse | Données affichées | Actions |
| --- | --- | --- | --- | --- |
| **Accueil des outils** | oui (défaut) | `#/accueil` | Grand titre « Tournette », `chiffre-cle` (tirages sur la période), `segments` Aujourd'hui · 7 jours · 30 jours ; tuiles Roue, Pile ou face, Dés, Tirage de noms, Équipes ; listes récentes (3) ; derniers tirages (outil, liste, résultat à droite). | Changer de période ; ouvrir un outil ; lancer une liste récente ; effacer l'historique ; ouvrir Réglages. |
| **Roue** | oui | `#/roue` · `#/roue/<liste>` | Roue en SVG (2 à 60 secteurs), flèche, liste utilisée (ou saisie rapide), résultat en grand. | Choisir une liste ou saisir des éléments ; **lancer** (bouton, glisser la roue ou secouer) ; option « retirer le gagnant » ; relancer ; enregistrer la saisie comme liste. |
| **Dés** (pièce + dés) | oui | `#/des` | En tête : **pièce** (pile / face, compteurs de la série). Dessous : dés choisis (D4, D6, D8, D10, D12, D20 ; 1 à 6 dés), valeurs et **total**. | Lancer la pièce ; choisir type et nombre de dés ; lancer (bouton ou secousse) ; remettre la série à zéro. |
| **Tirage de noms** | non (depuis l'Accueil ou une liste) | `#/noms/<liste>` | Nom tiré en grand ; « 7 restants sur 25 » ; déjà tirés dans l'ordre. | Tirer le suivant (bouton ou secousse) ; remettre tout le monde ; tirer plusieurs noms d'un coup. État **enregistré** dans la liste : on reprend le lendemain. |
| **Équipes** | non (depuis l'Accueil ou une liste) | `#/equipes/<liste>` | Équipes (nom « Équipe 1… », membres, total de niveau si utilisé), écart entre équipes. | Nombre d'équipes ou taille ; équilibrer par niveau (oui / non) ; exclure les absents (cases à cocher) ; refaire ; partager le résultat (texte). |
| **Mes listes** | oui | `#/listes` | Listes : nom, nombre d'éléments, dernier usage ; modèles prêts. | Créer ; copier un modèle ; ouvrir ; dupliquer ; supprimer (avec annulation) ; sauvegarder / restaurer (`.json`). |
| Fiche liste | non | `#/liste/<id>` | Nom, éléments (texte, niveau facultatif), état du tirage sans remise. | Renommer ; ajouter un élément ou **coller plusieurs lignes** ; modifier, réordonner, supprimer un élément ; lancer Roue / Tirage / Équipes avec cette liste. |
| Réglages | non (depuis l'Accueil) | `#/reglages` | Sons, vibration, secousse (et sa sensibilité), à propos (version). | Activer / couper ; autoriser le capteur ; tout effacer. |

Animations : la roue ralentit en 3 à 4 s, la pièce tourne 1 s, les dés roulent 0,6 s. Si l'appareil demande moins d'animations : résultat affiché tout de suite, avec un simple fondu. Le résultat est annoncé aux lecteurs d'écran (`aria-live`).

## 2. « API » (tout en local)

Aucun serveur. `appli.api` reste dans le socle sans être utilisé ; `sw.js` garde l'exclusion `/api/`.

| Besoin | Moyen |
| --- | --- |
| Hasard | `crypto.getRandomValues` avec **rejet** des valeurs hors plage (pas de biais de modulo) ; mélange de Fisher-Yates pour les équipes et le tirage. Le résultat est tiré **avant** l'animation, qui s'arrête dessus. |
| Secousse | `devicemotion` (`accelerationIncludingGravity`), seuil réglable, 1 lancer par seconde au plus ; sur iPhone après `DeviceMotionEvent.requestPermission()` dans un geste. Écouteur retiré en quittant l'écran. |
| Sons | Web Audio (`AudioContext`, oscillateurs), créé au premier geste. |
| Vibration | `navigator.vibrate` (Android ; sans effet ailleurs). |
| Partager | `navigator.share` (sinon copie du texte). |
| Listes, historique | IndexedDB (base `tournette`). |
| Réglages | `localStorage` (clé `tournette`, aucune donnée personnelle). |

## 3. Données

### IndexedDB, base `tournette`

**Magasin `listes`** (clé `id`, index `utilise_le`)

| Champ | Type | Exemple |
| --- | --- | --- |
| `id` *(ajout)* | texte unique | `l-k3f9` |
| `nom` | texte (1–60) | `CM2 B` |
| `elements[]` | liste (1–200) | |
| `elements[].id` *(ajout)* | texte unique dans la liste | `e-7` |
| `elements[].texte` | texte (1–60) | `Léa` |
| `elements[].niveau` *(ajout, ❓4)* | 1, 2, 3 ou absent | `2` |
| `restants` *(ajout, ❓5)* | ids encore à tirer, ou `null` | `["e-1","e-4"]` |
| `tires` *(ajout)* | ids déjà tirés, dans l'ordre | `["e-7"]` |
| `cree_le`, `modifie_le`, `utilise_le` *(ajout)* | date ISO | `2026-12-08T13:00:00Z` |

**Magasin `tirages`** (historique, ❓2 ; clé `id`, index `date` ; 100 derniers gardés)

| Champ | Type | Exemple |
| --- | --- | --- |
| `id` | texte unique | `t-9x2` |
| `outil` | `roue`, `piece`, `des`, `noms`, `equipes` | `roue` |
| `liste_id`, `liste_nom` | texte ou absent | `CM2 B` |
| `resultat` | texte court | `Léa` · `Pile` · `2D6 = 9` · `4 équipes` |
| `date` | date ISO | |

### `localStorage`, clé `tournette`

`{ version: 1, sons: true, vibration: true, secousse: true, sensibilite: "moyenne", periode: "7j" }`

## 4. Fichiers livrés (`/mnt/project-files/tournette/`)

`index.html`, `univers.css`, `charte.css`, `style.css`, `polices/inter.woff2`, `app.js` (socle + routeur + icônes d'onglets), `tournette-hasard.js` (tirages sans biais, mélange, équipes), `tournette-donnees.js` (IndexedDB, réglages, sauvegarde), `tournette-effets.js` (sons, vibration, secousse), `ecran-accueil.js`, `ecran-roue.js`, `ecran-des.js`, `ecran-noms.js`, `ecran-equipes.js`, `ecran-listes.js`, `ecran-reglages.js`, `icones/`, `sw.js` (`tournette-v1.0.0`), `manifest.webmanifest`, icônes du logo, `UNIVERS.md`, `README.md` (lancement, déploiement, mise à jour, tableau des variables), `outils/` (servir, verifier-pwa). Recette : `verifier-pwa.js` « Conforme » + § 7.2 et captures à 390 px. Archive `tournette-v1.0.0.zip`.
