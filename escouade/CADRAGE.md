# Escouade : cadrage avant développement (kit « App complète » 1.6.0)

> Code technique `escouade`. « Vos proches sont votre meilleur entraîneur ». À valider avant toute ligne de code.
> **Validé le 08/12/2026.** Décisions : (1) saisie manuelle sur le web, lecture Santé / Health Connect par le plugin
> `@capgo/capacitor-health` dans l'app mobile ; (2) **tout en V1** : défis publics saisonniers et notifications push compris ;
> (3) classement rafraîchi toutes les 30 s ; (4) bouton « Ajouter mes pas » ; (5) **tout est gratuit avec pub**, Premium
> retire seulement la pub (aucune limite, aucune fonction réservée).

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Lecture Santé / Health Connect** | Une app web (PWA, ce que donne le kit, et la version iPhone « depuis Safari » du plan à 0 €) **ne peut pas lire** Santé ni Health Connect : seul un plugin Capacitor dans l'app mobile le peut (projet fait dans l'Atelier › App mobile, hors kit). | V1 : **saisie manuelle** des pas du jour (et des jours passés du défi) dans « Mon activité ». Le code est prêt pour le plugin : `POST /api/activites` reçoit des lots de jours avec `source` (`manuel`, `sante`, `health_connect`) ; l'écran « Réglages des données de santé » détecte le plugin s'il est présent dans l'app Android et propose « Autoriser » puis synchronise chaque jour ; sinon il explique la saisie manuelle. Sur Android (Google Play), le plugin s'ajoute au build Capacitor sans toucher au code de l'app. |
| ❓2 | **Périmètre de la V1** | Tu cites 3 fonctions de V1 (défi de pas, invitation, classement quotidien) mais 7 écrans et 6 tables. | V1 = tes 3 fonctions **plus** ce qui est léger et déjà dans ton modèle : types distance / minutes / régularité, équipes, réactions (fil), trophées, plafonds anti-triche et bouton « Signaler ». **Plus tard** : défis publics saisonniers (modération), notifications push (FCM), temps réel par WebSocket. |
| ❓3 | **« Classement en direct »** | Le socle n'a pas de WebSocket et `serveur.js` / `noyau/` ne se modifient pas. | Classement **recalculé à chaque ouverture et toutes les 30 s** tant que l'écran est ouvert (réglable). Suffisant pour des pas synchronisés une fois par jour ; vrai direct = évolution du kit. |
| ❓4 | **Bouton « Démarrer » de l'accueil Sport** | Il n'y a pas de séance à démarrer dans un défi de pas. | Le grand bouton `btn btn-large` s'appelle **« Ajouter mes pas »** (ou « Synchroniser » quand le plugin santé est là). Barre `progres` = pas du jour / objectif du jour. |
| ❓5 | **Offre** | Le palier est porté par le compte (socle) ; un « défi Premium » calculé à la main est interdit (règle 23). | Limites appliquées **au compte qui agit** (voir § 3). Rejoindre un défi n'est jamais bloqué par le palier du créateur. |
| 6 | Rôles métier | ⟦Rôles métier⟧ vide. | **Aucun rôle métier**. Dans un défi : `organisateur` / `participant` est une colonne de `participants`, pas un rôle de l'app. La modération (signalements) passe par l'admin, depuis l'Atelier. |
| 7 | `comptes(id, pseudo, avatar)` | Le socle a déjà `utilisateurs` (email, nom, rôle, mot de passe). | Table **`profils`** 1-pour-1 avec `utilisateurs` : pseudo (unique), avatar = un **emoji** choisi dans une liste (pas de photo : minimisation des données). |
| 8 | Données de santé | Points d'attention : minimisation, UE. | Seulement des **totaux par jour** (pas, mètres, minutes) : ni fréquence cardiaque, ni position, ni détail horaire. Effacées **13 mois** après le jour (réglage). Hébergement Render **Francfort** + Neon **Francfort (eu-central-1)**. Déclarées « Forme physique » aux stores. |
| 9 | Invitation | Rejoindre par lien suppose de pouvoir créer son compte. | Lien `APP_URL/#/rejoindre/<jeton>` (32 caractères aléatoires, régénérable par l'organisateur). Sans compte : le socle mène à l'inscription puis revient au lien. Il faut **`INSCRIPTION_OUVERTE=1`** chez l'hébergeur. Aucune route publique : l'aperçu du défi demande d'être connecté. Le socle **masque** toute colonne « jeton » dans l'Atelier : c'est voulu ici. |
| 10 | Noms de colonnes | Ton modèle dit `defi`, `compte`, `auteur`, `cible`. | Convention § 9 : `defi_id`, `compte_id`, `auteur_id`, `cible_id`. Colonnes ajoutées *en italique*. |
| 11 | Couleurs | Logo `#F4B639` / `#F8D07E` / `#3CB9F2`, charte `#E11D48` / `#955E03`. | Icônes : ton logo sur fond plein `#F4B639` ; tout l'écran suit `univers.css` (copié tel quel) ; `theme-color` = `#E11D48`. |

## 1. Modèle de données

Toutes les tables : `id uuid primary key default gen_random_uuid()`, `cree_le timestamptz not null default now()`,
`modifie_le` + déclencheur `maj_modifie_le` sur les tables modifiables, `comment on` en français, index sur chaque clé étrangère.
Supprimer un compte efface en cascade son profil, ses participations, activités, réactions (données et reçues), trophées et signalements ;
ses défis restent pour les autres (`createur_id` → null, l'organisation passe au plus ancien participant).

### `profils` : pseudo et avatar d'un compte
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | **oui** | utilisateurs, cascade | (unique) | Un profil par compte |
| pseudo | text (2–24) | oui | | **oui** (`lower(pseudo)`) | | (unique) | Nom montré aux autres participants |
| avatar | text check (liste de 24 emojis) | oui | `🏃` | | | | |
| *objectif_jour* | integer (1 000–50 000) | oui | 8 000 | | | | Objectif de pas personnel : accueil, série |
| *source_sante* | text check (`manuel`,`sante`,`health_connect`) | oui | `manuel` | | | | D'où viennent les activités |
| *sante_autorise_le* | timestamptz | non | | | | | Date de l'autorisation de lecture (null = aucune) |

### `defis`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| titre | text (2–60) | oui | | | | | « Les 10 000 de la coloc » |
| type | text check (`pas`,`distance`,`minutes`,`regularite`) | oui | `pas` | | | | Ce qui est compté (régularité = jours où l'objectif du jour est atteint) |
| *regle* | text check (`cumul`,`objectif`) | oui | `cumul` | | | | `cumul` : le plus haut total gagne ; `objectif` : tous ceux qui atteignent l'objectif gagnent, classés par date d'arrivée |
| objectif | integer > 0 | oui | | | | | En pas, mètres, minutes ou jours selon le type |
| *objectif_jour* | integer > 0 | non | | | | | Seuil quotidien (type `regularite`) |
| debut | date | oui | | | | `(debut, fin)` | |
| fin | date, ≥ debut, ≤ debut + 92 j | oui | | | | | |
| jeton_invitation | text (32) | oui | aléatoire | **oui** | | (unique) | Lien d'invitation ; masqué dans l'Atelier |
| *equipes* | boolean | oui | false | | | | Classement par équipes en plus |
| *createur_id* | uuid | non | | | utilisateurs, set null | `(createur_id)` | |
| *archive_le* | timestamptz | non | | | | | Défi retiré (on n'efface pas) |

### `participants`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| defi_id | uuid | oui | | `(defi_id, compte_id)` | defis, cascade | (unique) | |
| compte_id | uuid | oui | | | utilisateurs, cascade | `(compte_id)` | |
| equipe | text (1–30) | non | | | | | Nom de l'équipe (si `defis.equipes`) |
| *role* | text check (`organisateur`,`participant`) | oui | `participant` | | | | L'organisateur modifie, invite, retire |
| *quitte_le* | timestamptz | non | | | | | A quitté le défi (sorti du classement) |

### `activites` : un total par compte et par jour
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | `(compte_id, jour)` | utilisateurs, cascade | (unique, sert aussi au classement) | |
| jour | date | oui | | | | `(jour)` (purge) | Jour local de l'appareil |
| pas | integer ≥ 0 | oui | 0 | | | | Plafonné (réglage `plafond_pas`) |
| distance_m | integer ≥ 0 | oui | 0 | | | | Plafonnée (`plafond_distance_m`) |
| minutes | integer 0–1440 | oui | 0 | | | | Minutes actives, plafonnées (`plafond_minutes`) |
| *source* | text check (`manuel`,`sante`,`health_connect`) | oui | `manuel` | | | | |
| *plafonne* | boolean | oui | false | | | | Une valeur dépassait le plafond et a été ramenée |

### `reactions` : le fil d'encouragements
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| defi_id | uuid | oui | | | defis, cascade | `(defi_id, cree_le desc)` | |
| auteur_id | uuid | oui | | | utilisateurs, cascade | `(auteur_id)` | |
| cible_id | uuid | oui | | | utilisateurs, cascade | `(cible_id)` | Participant encouragé |
| emoji | text check (`👏`,`🔥`,`💪`,`🏆`,`😂`,`🚀`) | oui | | | | | Pas de texte libre en V1 (pas de modération à faire) |

### `trophees`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | `(compte_id, code, defi_id)` | utilisateurs, cascade | (unique) | |
| code | text check (`premier_defi`,`podium`,`victoire`,`serie_7`,`serie_30`,`10k`,`marathon`,`equipe_gagnante`,`supporter`) | oui | | | | | Badge obtenu |
| *defi_id* | uuid | non | | | defis, set null | `(defi_id)` | Défi qui l'a donné |
| obtenu_le | timestamptz | oui | now() | | | | |

### `signalements` (anti-triche)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| defi_id | uuid | oui | | `(defi_id, auteur_id, cible_id, jour)` | defis, cascade | (unique) | |
| auteur_id | uuid | oui | | | utilisateurs, cascade | `(auteur_id)` | |
| cible_id | uuid | oui | | | utilisateurs, cascade | `(cible_id)` | |
| jour | date | oui | | | | | Jour contesté |
| statut | text check (`ouvert`,`retenu`,`rejete`) | oui | `ouvert` | | | `(statut)` | Traité par l'admin dans l'Atelier ; `retenu` = jour exclu du classement de ce défi |

Classement, série et semaine sont **calculés** à la lecture (pas de table).

## 2. Rôles et matrice des droits

Rôles : `admin`, `vip`, `utilisateur` (socle), **aucun rôle métier**. « Orga » = organisateur du défi (colonne de `participants`).

| Action | utilisateur Gratuit | utilisateur Premium | vip | admin |
| --- | --- | --- | --- | --- |
| Profil (pseudo, avatar, objectif), saisir ses activités, supprimer son compte | ✓ | ✓ | ✓ | ✓ |
| Créer un défi de **pas** | ✓ (2 en cours) | ✓ illimité | ✓ | ✓ |
| Créer un défi **distance, minutes, régularité** | — **Premium** | ✓ | ✓ | ✓ |
| Défi **par équipes** | — **Premium** | ✓ | ✓ | ✓ |
| Rejoindre par lien | ✓ (3 défis en cours en tout) | ✓ illimité | ✓ | ✓ |
| Voir classement, fil, trophées d'un défi | participants | participants | participants | tous |
| Modifier le défi, régénérer le lien, retirer un participant, fixer les équipes | Orga | Orga | Orga | ✓ |
| Archiver un défi | Orga | Orga | Orga | ✓ |
| Réagir (emoji) / signaler un jour | participants | participants | participants | ✓ |
| Historique de mes activités | 30 derniers jours | complet (13 mois) **Premium** | ✓ | ✓ |
| Traiter les signalements, gérer comptes et données | — | — | — | ✓ (Atelier) |
| Pub (si `PUB_ACTIVE=1`) | bandeau | aucune | aucune | aucune |

## 3. Offre (`app.offre`)

| Palier | Prix TTC | Pub | Limites | Avantages |
| --- | --- | --- | --- | --- |
| `gratuit` | 0 € | oui | `defis_crees: 2` (en cours), `defis_actifs: 3` (en cours, créés ou rejoints), `historique_jours: 30`, `defis_avances: 0` | Défis de pas entre amis, invitation par lien, classement du jour, réactions, trophées |
| `premium` | **1,99 € / mois** ou **14,99 € / an** (−37 %), essai 7 jours | non | aucune | Défis illimités, distance, minutes actives et régularité, équipes, historique complet, sans publicité |

Pub et paiement : ceux du socle, **éteints** (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`).

## 4. Variables d'environnement propres à l'app

| Variable | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `CLASSEMENT_RAFRAICHIR_S` | entier | `30` | Secondes entre deux rafraîchissements du classement ouvert (0 = jamais) |
| `FUSEAU_DEFAUT` | texte | `Europe/Paris` | Fuseau pour « aujourd'hui » quand l'appareil n'en donne pas |

**Réglages** (Atelier › Réglages) : `plafond_pas` (60 000), `plafond_distance_m` (60 000), `plafond_minutes` (600), `conservation_activites_mois` (13), `defi_duree_max_jours` (92).
**Chez l'hébergeur** : `INSCRIPTION_OUVERTE=1`, `DB_SSL=1` (Neon), `ORIGINES=capacitor://localhost,https://localhost` (app Android).

## 5. Routes (toutes avec compte ; aucune route publique)

| Méthode et adresse | Qui | Rôle |
| --- | --- | --- |
| `GET` / `PUT /api/profil` | compte | Pseudo, avatar, objectif, source santé |
| `GET /api/accueil` | compte | Série, semaine, pas du jour, défis en cours |
| `GET /api/defis` · `POST /api/defis` | compte | Mes défis · créer (limites + types avancés Premium) |
| `GET` / `PATCH` / `DELETE /api/defis/:id` | participant · orga | Détail · modifier · archiver |
| `GET /api/defis/:id/classement?jour=` | participant | Classement du jour et de la période (+ équipes) |
| `POST /api/defis/:id/lien` | orga | Nouveau jeton d'invitation |
| `GET /api/invitations/:jeton` · `POST /api/invitations/:jeton` | compte | Aperçu · rejoindre (limite `defis_actifs`) |
| `POST /api/defis/:id/quitter` · `DELETE /api/defis/:id/participants/:compte` · `PATCH …/participants/:compte` | soi · orga | Quitter · retirer · équipe |
| `GET /api/activites?depuis=` · `POST /api/activites` | compte | Historique (limite 30 j en Gratuit) · lot de jours `[{ jour, pas, distance_m, minutes, source }]`, plafonné |
| `GET /api/defis/:id/fil` · `POST /api/reactions` · `DELETE /api/reactions/:id` | participant | Fil d'encouragements |
| `GET /api/trophees` | compte | Mes badges |
| `POST /api/signalements` | participant | Signaler le jour d'un participant |

Trophées attribués à l'enregistrement d'activités et à la fin d'un défi (vérifiée au premier appel du lendemain). Purge quotidienne des activités dans `app.demarrage`.

## 6. Écrans (5 onglets avec icône)

| Écran | Onglet / icône | Contenu |
| --- | --- | --- |
| **Accueil** `#/accueil` | Accueil / `accueil` | « Salut Pseudo », `serie` (jours d'affilée à l'objectif), `semaine` (`fait`, `auj`), carte du jour avec `progres` et `btn btn-large` « Ajouter mes pas », défis en cours (rang du jour) |
| **Mes défis** `#/defis` | Défis / `sport` | En cours, à venir, terminés ; bouton « Créer un défi » |
| **Créer un défi** `#/defis/nouveau` | | Titre, type (Premium marqué `pastille-offre`), règle, objectif, dates, équipes ; puis lien à partager (bouton Copier / Partager) |
| **Défi (classement)** `#/defis/:id` | | Podium, classement du jour / de la période, équipes, emoji sous chaque ligne, Signaler, Inviter |
| **Fil du défi** `#/defis/:id/fil` | | Réactions récentes |
| **Rejoindre** `#/rejoindre/:jeton` | | Aperçu du défi, choix d'équipe, « Rejoindre » |
| **Mon activité** `#/activite` | Activité / `stats` | Saisie du jour et des jours passés, 30 derniers jours en barres |
| **Trophées** `#/trophees` | Trophées / `etoile` | Badges obtenus et à gagner |
| **Réglages des données de santé** `#/sante` | | Source, autorisation, ce qui est lu et gardé, durée, retirer l'accès / effacer mes activités |
| **Compte** `#/compte` | Compte / `compte` | Écran du socle (+ lien profil et santé) |

## 7. RGPD et stores

- `rgpd` : `profils`, `activites`, `participants`, `reactions` (auteur et cible), `trophees`, `signalements` : action `supprimer`, conservation « jusqu'à la suppression du compte » ; activités « 13 mois après le jour ».
- `store.json` : `fr.techview.escouade`, catégorie `sante-forme` (2ᵉ `social`), public `tous`, données `forme`, `infosPerso` (pseudo, avatar), `contenu` (réactions), `interactions` ; `contenusPartages: true` (pseudos et emojis vus des autres). À compléter par toi : ⟦éditeur⟧, ⟦adresse en ligne⟧, ⟦contact⟧.
