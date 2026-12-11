# Assiett' — cadrage avant développement (kit « App complète » 1.6)

> Code technique `assiett`. « Qu'est-ce qu'on mange ce soir ? ». À valider avant toute ligne de code.
> Les points **❓** attendent ta décision ; sans réponse, je pars sur ma proposition.

> **Validé le 16/11/2026.** Décisions : créneau petits budgets ; logo fourni par guillaume (redessiné en SVG) ; foyer par code ;
> photos en base ; **offre revue** : Gratuit avec pub et tout débloqué (5 idées IA / mois), Premium sans pub à 1,99 € / mois ou
> 14,99 € / an (60 idées IA / mois) — les limites de recettes, d'imports, de semaines et de membres du § 2 et § 3 sont abandonnées.
> La colonne `suggestions.jetons` s'appelle `consommation` (le socle masque toute colonne « jeton »).

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Créneau** (point d'attention) | Le grand public est difficile ; il faut un angle visible dans les textes du store, l'accueil et la consigne donnée à l'IA. | **Petits budgets** : coût estimé par repas et par semaine, suggestions IA « avec ce qu'il reste dans le frigo » sous un budget. Le batch cooking reste possible (une recette posée sur plusieurs repas). Autres choix : batch cooking, ou régimes (végé, sans gluten…). |
| ❓2 | **Identité non jointe** | Ni `identite/icone*`, ni `univers.css`, ni `UNIVERS.md` dans le dossier partagé. | `univers.css` et `UNIVERS.md` **générés avec le module de l'Atelier** (`ab-univers.js`, ambiance Famille, `#913926` / `#394E62`) : exactement ce que l'Atelier produirait, contrastes contrôlés (4,9:1 minimum). Je dessine une icône provisoire (assiette + fourchette, terracotta / bleu ardoise) aux 4 tailles, remplaçable par la tienne (mêmes noms). |
| ❓3 | **Haut de l'accueil « Famille »** | L'ambiance prévoit des cercles de personnes / albums et des photos. | Accueil = **Semaine** : cercles = **membres du foyer** (initiales), dernier cercle « Inviter » (`ajout`) ; `photos` = les plats de **ce soir et demain**. |
| ❓4 | **Foyer partagé** | Rien ne dit comment on rejoint un foyer. | Un compte = un foyer (créé tout seul à la première connexion). Le propriétaire partage un **code d'invitation** (6 caractères, ou lien `#/rejoindre/CODE`) ; l'invité crée son compte puis rejoint. Il faut `INSCRIPTION_OUVERTE=1` chez l'hébergeur. Quitter un foyer redonne un foyer vide. |
| ❓5 | **Photos** | Aucun stockage de fichiers cité ; le disque des hébergeurs s'efface au déploiement. | Photo **dans PostgreSQL** (`bytea`, masquée dans l'Atelier), réduite à 1 200 px JPEG dans le navigateur (≈ 200 Ko), 2 Mo max. À l'import, le serveur télécharge la photo de la page. |
| ❓6 | **Offre pour un foyer** | Le palier est porté par le compte (socle) ; un calcul « foyer Premium » maison est interdit (règle 23). | Chaque limite s'applique **au compte qui agit**, comptée sur tout le foyer (ex. 30 recettes par foyer pour un compte gratuit). Si un seul membre est Premium, lui seul débloque l'IA. |
| 7 | Rôles métier | ⟦Rôles métier⟧ vide. | **Aucun rôle métier** (socle seul). Dans un foyer : `proprietaire` (renomme, invite, retire) et `membre` (tout le reste) — c'est une colonne de `membres`, pas un rôle de l'app. |
| 8 | Glisser-déposer | Le glisser HTML5 ne marche pas au doigt. | Glisser au pointeur (souris et doigt) **et** à défaut « toucher la recette puis le créneau » (accessible au clavier). |
| 9 | Import web | Lire une adresse donnée par l'utilisateur expose le serveur (SSRF). | `http(s)` seulement, **adresses privées / locales refusées**, 8 s et 2 Mo max, lecture du JSON-LD `Recipe` (schema.org) ; lignes d'ingrédients découpées (« 200 g de farine » → 200 / g / farine), rayon deviné par un dictionnaire. |
| 10 | Direct (SSE) | Un flux en mémoire ne voit pas les autres serveurs si l'hébergeur en lance plusieurs. | `LISTEN/NOTIFY` PostgreSQL : le flux marche même avec plusieurs instances, sans dépendance. Repli : rechargement toutes les 20 s si le flux tombe. |
| 11 | Noms de colonnes | Ton modèle dit `foyer`, `compte`, `recette`, `date`. | Convention § 9 : `foyer_id`, `compte_id`, `recette_id`, `date_le`. Colonnes ajoutées *en italique*. |

## 1. Modèle de données

Toutes les tables : `id uuid primary key default gen_random_uuid()`, `cree_le timestamptz not null default now()`,
`modifie_le` + déclencheur `maj_modifie_le` sur les tables modifiables, `comment on` en français. Supprimer un foyer
supprime tout ce qu'il contient (cascade) ; supprimer un compte supprime ses `membres` (cascade) et son foyer s'il en était le seul membre.

### `foyers` — un foyer (famille, couple, colocation)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| nom | text (1–60) | oui | `Mon foyer` | | | | « Famille Martin » |
| *code_invitation* | text (6, A-Z 2-9) | oui | tiré au hasard | oui | | (unique) | Code à donner pour rejoindre ; régénérable |
| *budget_semaine* | numeric(12,2) ≥ 0 | non | | | | | Budget courses visé, repris par l'IA |

### `membres` — un compte dans un foyer
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| foyer_id | uuid | oui | | | foyers, cascade | `(foyer_id)` | |
| compte_id | uuid | oui | | **oui** (un foyer par compte) | utilisateurs, cascade | (unique) | |
| *role* | text check (`proprietaire`,`membre`) | oui | `membre` | | | | |

### `recettes`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| foyer_id | uuid | oui | | | foyers, cascade | `(foyer_id, lower(titre)) where archive_le is null` | |
| titre | text (1–120) | oui | | | | | |
| portions | integer (1–50) | oui | 4 | | | | Portions de la recette d'origine |
| temps_min | integer (0–1440) | non | | | | | Temps total en minutes |
| etapes | text[] | oui | `{}` | | | | Étapes dans l'ordre |
| source_url | text (≤ 500, http/https) | non | | | | | Page d'origine (import) |
| photo | bytea (≤ 2 Mo) | non | | | | | Masquée dans l'Atelier et la sauvegarde |
| *photo_type* | text check (`image/jpeg`,`image/png`,`image/webp`) | non | | | | | |
| *origine* | text check (`saisie`,`import`,`ia`) | oui | `saisie` | | | | Compte les imports du mois |
| *cout_estime* | numeric(12,2) ≥ 0 | non | | | | | Coût TTC estimé pour `portions` (créneau petits budgets) |
| *favori* | boolean | oui | false | | | | |
| *cree_par* | uuid | non | | | utilisateurs, set null | `(cree_par)` | |
| *archive_le* | timestamptz | non | | | | | Recette retirée : masquée, plannings passés gardés |

### `ingredients`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| recette_id | uuid | oui | | | recettes, cascade | `(recette_id, position)` | |
| *position* | integer | oui | 0 | | | | Ordre d'affichage |
| nom | text (1–120) | oui | | | | | « farine » |
| quantite | numeric(12,2) > 0 | non | | | | | Vide = « selon le goût » |
| unite | text check (`g`,`kg`,`ml`,`cl`,`l`,`piece`,`cac`,`cas`,`pincee`,`botte`,`sachet`,`boite`,`tranche`,`gousse`) | non | | | | | |
| rayon | text check (rayons ci-dessous) | oui | `autre` | | | | Deviné, modifiable |

Rayons : `fruits-legumes`, `boucherie-poisson`, `cremerie`, `boulangerie`, `epicerie-salee`, `epicerie-sucree`, `surgeles`, `boissons`, `hygiene-maison`, `autre`.

### `planning` — un plat posé sur un repas
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| foyer_id | uuid | oui | | | foyers, cascade | `(foyer_id, date_le)` | |
| date_le | date | oui | | | | | |
| moment | text check (`midi`,`soir`) | oui | | | | | |
| recette_id | uuid | oui | | | recettes, cascade | `(recette_id)` | |
| portions | integer (1–50) | oui | 4 | | | | Portions à cuisiner (quantités recalculées) |
| *position* | integer | oui | 0 | | | | Plusieurs plats par repas possibles |

### `courses` — liste partagée du foyer
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| foyer_id | uuid | oui | | | foyers, cascade | `(foyer_id, rayon, coche)` | |
| nom | text (1–120) | oui | | | | | |
| quantite | numeric(12,2) > 0 | non | | | | | Somme consolidée |
| unite | text check (comme `ingredients`) | non | | | | | g/kg et ml/cl/l additionnés ensemble |
| rayon | text check | oui | `autre` | | | | |
| coche | boolean | oui | false | | | | |
| ajoute_par | uuid | non | | | utilisateurs, set null | `(ajoute_par)` | Vide = généré depuis le planning |
| *semaine* | date (un lundi) | non | | | | | Semaine qui l'a généré ; vide = ajout à la main |
| *coche_par* | uuid | non | | | utilisateurs, set null | `(coche_par)` | Qui l'a mis dans le chariot |

Regénérer une semaine remplace ses lignes générées **non cochées** et garde les ajouts à la main.

### `frigo` — ce qu'il reste
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| foyer_id | uuid | oui | | | foyers, cascade | `(foyer_id)` | |
| nom | text (1–120) | oui | | | | | « 3 courgettes », « reste de riz » |

### `suggestions` — journal des appels IA (coût et limite du mois)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| foyer_id | uuid | oui | | | foyers, cascade | `(foyer_id, cree_le desc)` | |
| compte_id | uuid | non | | | utilisateurs, set null | `(compte_id, cree_le)` | Compte la limite du mois |
| budget | numeric(12,2) | non | | | | | |
| reponse | jsonb | oui | | | | | 3 idées renvoyées (titre, ingrédients, étapes, coût) |
| jetons | integer | oui | 0 | | | | Jetons consommés (suivi du coût dans l'Atelier) |

**RGPD** : `membres` (supprimer), `recettes.cree_par`, `courses.ajoute_par`/`coche_par`, `suggestions.compte_id` (anonymiser). Conservation : tant que le compte existe ; suggestions 12 mois.

## 2. Rôles et matrice des droits

Socle seul : `admin`, `vip`, `utilisateur`. Pas de rôle métier. « Prop. » = propriétaire du foyer.

| Action | utilisateur Gratuit | utilisateur Premium | vip | admin | Palier |
| --- | --- | --- | --- | --- | --- |
| Voir / créer / modifier / retirer les recettes du foyer | ✅ (30 recettes) | ✅ illimité | ✅ | ✅ | limite `recettes` |
| Photo d'une recette | ✅ | ✅ | ✅ | ✅ | |
| Importer depuis une adresse web | ✅ 5 / mois | ✅ illimité | ✅ | ✅ | limite `imports` |
| Ajuster les portions | ✅ | ✅ | ✅ | ✅ | |
| Planning (glisser-déposer) | ✅ semaine en cours + suivante | ✅ 8 semaines à l'avance | ✅ | ✅ | limite `semaines` |
| Générer la liste de courses consolidée | ✅ | ✅ | ✅ | ✅ | |
| Cocher en direct à plusieurs (mode magasin) | ✅ | ✅ | ✅ | ✅ | |
| Frigo : noter ce qu'il reste | ✅ | ✅ | ✅ | ✅ | |
| Suggestions IA (frigo + budget) | 3 / mois pour essayer | ✅ 60 / mois | ✅ | ✅ | limite `suggestions` |
| Renommer le foyer, inviter, retirer un membre | Prop. | Prop. | Prop. | Prop. | |
| Rejoindre / quitter un foyer | ✅ | ✅ | ✅ | ✅ | |
| Membres d'un foyer | 4 max | 10 max | 10 | 10 | limite `membres` |
| Supprimer son compte | ✅ | ✅ | ✅ | ✅ (sauf dernier admin) | |
| Comptes, réglages, dépannage, Atelier | ❌ | ❌ | ❌ | ✅ | |
| Bandeau de pub (si `PUB_ACTIVE=1`) | oui | non | non | non | |

## 3. Offre

| Palier | Prix TTC | Pub | Limites | Avantages |
| --- | --- | --- | --- | --- |
| Gratuit | 0 € | oui | 30 recettes, 5 imports / mois, planning sur 2 semaines, 3 suggestions IA / mois, foyer de 4 | Recettes, planning, liste de courses partagée en direct |
| Premium | **2,99 € / mois** ou **21,99 € / an** (−39 %), essai 7 jours | non | 60 suggestions IA / mois (plafond de coût) | Recettes et imports illimités, planning sur 8 semaines, suggestions IA frigo + budget, foyer jusqu'à 10, sans publicité |

Pub et paiement éteints (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`) jusqu'à ce que tu les allumes.

## 4. Variables propres à l'app

| Variable | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `ANTHROPIC_API_KEY` | texte, **secrète** | | Clé de l'API Claude ; vide = suggestions IA désactivées (l'écran le dit) |
| `IA_MODELE` | texte | modèle Claude rapide et économique (version exacte vérifiée au codage) | Modèle utilisé pour les suggestions |
| `IA_JETONS_MAX` | entier | `1500` | Plafond de jetons par réponse (maîtrise du coût) |
| `IMPORT_DELAI_MS` | entier | `8000` | Temps maximum pour lire une page à importer |

Réglages partagés (Atelier › Réglages) : `rayons_ordre` (ordre des rayons en magasin), `message_accueil`.

## 5. Routes de l'API (toutes avec compte ; aucune route publique)

| Route | Rôle |
| --- | --- |
| `GET /api/foyer` · `PATCH /api/foyer` · `POST /api/foyer/code` | Foyer, membres, code ; renommer, budget ; nouveau code (prop.) |
| `POST /api/foyer/rejoindre {code}` · `POST /api/foyer/quitter` · `DELETE /api/foyer/membres/:id` | Rejoindre, quitter, retirer (prop.) |
| `GET/POST /api/recettes` · `GET/PUT/DELETE /api/recettes/:id` | CRUD (DELETE = archive) ; `?q=` recherche |
| `GET/PUT /api/recettes/:id/photo` | Photo (envoi 3 Mo max) |
| `POST /api/recettes/import {url}` | Lit la page, renvoie la recette **à vérifier** avant enregistrement |
| `GET/PUT /api/planning/:semaine` | Semaine (lundi `aaaa-mm-jj`) : lire, remplacer tous ses repas |
| `GET/POST /api/courses` · `PATCH/DELETE /api/courses/:id` · `POST /api/courses/vider` | Liste, ajout, cocher, retirer, enlever les cochés |
| `POST /api/courses/generer?semaine=` | Consolide le planning (quantités × portions, unités converties, rayons) |
| `GET /api/courses/flux` | SSE : chaque changement de la liste du foyer arrive en direct |
| `GET/POST /api/frigo` · `DELETE /api/frigo/:id` | Ce qu'il reste |
| `POST /api/suggestions {frigo, budget}` | 3 idées de l'IA, chacune « enregistrer comme recette » |

## 6. Écrans (onglets : Semaine · Recettes · Courses · Frigo · Compte)

| Écran | Adresse | Contenu |
| --- | --- | --- |
| **Semaine** (accueil) | `#/semaine` | Grand titre, cercles du foyer + « Inviter », photos de ce soir / demain ; grille 7 jours × midi/soir, recettes glissées depuis un tiroir ; portions par plat ; coût estimé de la semaine ; « Faire la liste de courses » |
| **Recettes** | `#/recettes` | Recherche, favoris, cartes avec photo, temps et coût ; « Nouvelle » et « Importer » |
| **Fiche recette** | `#/recettes/:id` | Photo, temps, portions ajustables (+/−, quantités recalculées), ingrédients, étapes, « Ajouter au planning » |
| Modifier une recette | `#/recettes/:id/modifier` | Formulaire (ingrédients et étapes en lignes ajoutables), photo |
| **Importer une recette** | `#/importer` | Coller l'adresse → aperçu modifiable → enregistrer |
| **Liste de courses (mode magasin)** | `#/courses` | Par rayon, grosses cases à cocher, qui a coché, en direct ; ajout rapide ; « Enlever les cochés » ; pas de pub en mode magasin plein écran |
| **Frigo et suggestions** | `#/frigo` | Ce qu'il reste (étiquettes), budget, « Que cuisiner ? » → 3 idées, coût, « Enregistrer » |
| **Foyer** | `#/foyer` | Nom, budget de la semaine, membres, code et lien d'invitation, quitter |
| Rejoindre | `#/rejoindre/:code` | Confirmation pour rejoindre un foyer |
| Compte, Abonnement | socle | inchangés |

## 7. Livraison prévue

`/mnt/project-files/assiett/` : `assiett-v1.0.0.zip` (app, README, `.env.example`, `atelier-app.json`), `store/`
(fiche remplie, documents, visuels), `captures/`, sorties **« Conforme »** de `verifier-app.js` et `recette-app.js`.
Restera à toi dans `store.json` : éditeur, adresse en ligne, contact (⟦…⟧).
