# Baluchon — cadrage avant développement (kit « App complète » 1.6.0)

> Code technique `baluchon`. « Préparez le départ, votez les spots, équilibrez les parts ». À valider avant toute ligne de code.
> Les points **❓** attendent ta décision ; sans réponse, je pars sur ma proposition.
> Kit lu : `atelier-blocs/kits/app-complete/` (kit.json 1.6.0), `KIT.md` en entier, `modele/app/app.js`,
> `modele/db/migrations/0001_init.sql`, `modele/public/app-ecrans.js`, plus `noyau/offre.js`, `noyau/http.js` (CSP),
> `noyau/admin.js` (RGPD) et `public/noyau.js` (routage avant connexion).

## Décisions de Guillaume (27/11)

- V1 validée. **Liens d'autres apps** (Airbnb, Booking…) : coller ou **partager** un lien vers Baluchon (cible de partage du manifeste) ; le type et le site sont reconnus (`booking.com` → logement), le lien s'ouvre dans l'app d'origine.
- Participants sans compte validés, **et reliables à un compte existant** : « C'est moi » en rejoignant, ou l'organisateur relie la place à un membre qui a déjà rejoint (dépenses, votes et réponses passent sur lui).
- `numeric(12,2)` validé. Votes : on voit **qui a voté quoi**, comme les sondages WhatsApp (noms sous chaque proposition et chaque date).
- Pas de rôle métier, inscription ouverte, vouvoiement : validés.
- **Offre** : Gratuit avec pub, Premium **sans pub et rien d'autre** ; aucune limite en Gratuit (export CSV gratuit aussi).

## 0. Points à trancher (cadrage initial)

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Périmètre de la V1** | Tu as listé 8 fonctions ; le point d'attention dit « dates + votes + dépenses d'abord ». | **V1** : voyages, invitations par lien, sondage de dates, propositions et votes, dépenses et équilibrage. **Plus tard** (une migration chacune) : itinéraire et carte, documents chiffrés, discussion, hors ligne, liens affiliés. Les tables `etapes`, `documents`, `messages` ne sont **pas** créées en V1 (§ 7). |
| ❓2 | **Participants sans compte** | Dans un EVJF ou une famille, certains n'installeront jamais l'app, mais il faut bien les compter dans les dépenses. | L'organisateur peut ajouter **« Mamie Jo » par son seul nom** (membre sans compte). Quand quelqu'un rejoint par le lien, il peut dire « C'est moi » et reprendre cette place (ses dépenses le suivent). |
| ❓3 | **Montants** | Ton modèle dit `prix_cts`, `montant_cts` (centimes en entier) ; le kit impose `numeric(12,2)` pour l'argent (§ 9, contrôlé par la recette). | `prix` et `montant` en `numeric(12,2)`, **en euros seulement** en V1 (multi-devises plus tard). Partage égal arrondi au centime, le centime restant va au payeur. |
| ❓4 | **Votes et réponses au sondage** | Ton modèle garde les votes dans `propositions.votes` et les réponses dans `sondages.options` : on ne saurait pas **qui** a voté, et deux votes simultanés s'écraseraient. | 2 tables en plus : `votes` (1 par membre et par proposition) et `reponses` (1 par membre et par sondage). `propositions.votes` reste, comme **compteur** tenu à jour dans la même transaction (tri rapide). |
| ❓5 | **Rôles métier** | ⟦Rôles métier⟧ vide. Organisateur / participant dépendent **du voyage** (on organise l'un, on participe à l'autre), ce n'est pas un rôle de compte. | **Aucun rôle métier dans `app.roles`** (socle seul). Organisateur / participant = colonne `membres.role`, par voyage. Le créateur est organisateur et peut nommer des co-organisateurs. |
| ❓6 | **Inscription** | `INSCRIPTION_OUVERTE=0` par défaut : un invité ne pourrait pas créer son compte. | `INSCRIPTION_OUVERTE=1` chez l'hébergeur (variable du socle). |
| ❓7 | **Lien d'invitation et connexion** | Le socle renvoie vers `#/connexion` et perd l'adresse demandée (`public/noyau.js`, que je ne touche pas). | Lien de la forme `https://<app>/?invitation=<jeton>` : la partie `?invitation=` survit à la connexion et à l'inscription, puis « Mes voyages » ouvre la carte « Rejoindre ». **Aucune route publique** : l'aperçu du voyage n'est visible qu'une fois connecté. L'organisateur peut fermer ou renouveler le lien. |
| 8 | Tu ou vous | L'accroche vouvoie. | **Vouvoiement** partout dans l'app. |
| 9 | Identité | Ni `identite/icone*`, ni `univers.css`, ni `UNIVERS.md` dans le dossier partagé. | `univers.css` et `UNIVERS.md` **générés avec le module de l'Atelier** (`ab-univers.js`, ambiance `famille`, `#BB6F5A` / `#324D5B`), contrastes contrôlés. Icône provisoire : un baluchon noué au bout d'un bâton, terracotta et bleu ardoise, aux 4 tailles, remplaçable (mêmes noms). |
| 10 | Haut de l'accueil (ambiance Famille) | Prévu : `cercles` + `photos`. Pas de photo en V1. | `cercles` = mes voyages (initiales de la destination) + dernier cercle « Ajouter » (`ajout`) ; à la place des photos, une grande carte en dégradé « Prochain départ : Lisbonne dans 23 jours ». Les photos de destination viendront avec les documents. |
| 11 | Noms de colonnes | Ton modèle dit `voyage`, `compte`, `payeur`, `membre`. | Convention du kit : `voyage_id`, `compte_id`, `payeur_id`, `membre_id`. Colonnes ajoutées *en italique*. La colonne `jeton_invitation` est masquée d'office dans l'Atelier (le socle masque tout « jeton »), c'est voulu. |

## 1. Modèle de données (V1)

Toutes les tables : `id uuid primary key default gen_random_uuid()`, `cree_le timestamptz not null default now()`,
`modifie_le` + déclencheur `maj_modifie_le` sur les tables modifiables, `comment on` en français, index sur chaque lien.
**Supprimer un compte** : ses places de membre sont anonymisées (nom → « anonyme », `compte_id` vidé) pour que les
dépenses des autres restent justes ; le reste suit en cascade ou en `set null`. La suppression depuis l'app marche.

### `voyages`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| titre | text (1–80) | oui | | | | | « EVJF de Clara » |
| destination | text (1–120) | oui | | | | | « Lisbonne » |
| *description* | text (≤ 500) | non | | | | | Le mot de l'organisateur |
| debut | date | non | | | | `(debut)` | Vide tant que le sondage n'est pas clos |
| fin | date | non | | | | | `check (fin >= debut)` |
| jeton_invitation | text (32 car.) | oui | aléatoire (`gen_random_uuid` sans tirets) | **oui** | | (unique) | Clé du lien d'invitation ; masquée dans l'Atelier |
| *invitation_active* | boolean | oui | true | | | | L'organisateur peut fermer le lien |
| *cree_par* | uuid | non | | | utilisateurs, set null | `(cree_par)` | Créateur |
| *archive_le* | timestamptz | non | | | | | Voyage retiré par l'organisateur (rien n'est effacé) |

### `membres`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| voyage_id | uuid | oui | | | voyages, cascade | `(voyage_id)` | |
| compte_id | uuid | non | | `(voyage_id, compte_id)` si non vide | utilisateurs, set null | `(compte_id)` | Vide = membre sans compte (❓2) ou compte supprimé |
| *nom* | text (1–60) | oui | | | | | Nom affiché dans le voyage (prénom du compte par défaut) |
| role | text check (`organisateur`,`participant`) | oui | `participant` | | | | Rôle **dans ce voyage** |
| *parti_le* | timestamptz | non | | | | | A quitté le voyage ou en a été retiré ; ses dépenses restent |

Si plus aucun organisateur n'a de compte, le membre le plus ancien le devient (calculé à la lecture).

### `sondages` — sondage de dates
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| voyage_id | uuid | oui | | | voyages, cascade | `(voyage_id)` | |
| *question* | text (1–120) | oui | `Quelles dates vous arrangent ?` | | | | |
| options | jsonb (tableau, 2 à 12) | oui | | | | | `[{ "id": "o1", "debut": "2027-05-14", "fin": "2027-05-17" }]` |
| *cree_par* | uuid | non | | | membres, set null | `(cree_par)` | |
| *clos_le* | timestamptz | non | | | | | Sondage fermé |
| *option_retenue* | text | non | | | | | id de l'option choisie : recopiée dans `voyages.debut` / `fin` |

### *`reponses`* — réponse d'un membre au sondage (❓4)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| sondage_id | uuid | oui | | `(sondage_id, membre_id)` | sondages, cascade | (unique) | |
| membre_id | uuid | oui | | | membres, cascade | `(membre_id)` | |
| choix | jsonb (objet) | oui | `{}` | | | | `{ "o1": "oui", "o2": "si_besoin", "o3": "non" }` |

### `propositions` — logements, activités… à voter
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| voyage_id | uuid | oui | | | voyages, cascade | `(voyage_id, votes desc)` | |
| type | text check (`logement`,`activite`,`restaurant`,`transport`,`autre`) | oui | `activite` | | | | |
| titre | text (1–120) | oui | | | | | « Appartement avec terrasse à Alfama » |
| lien | text (https, ≤ 500) | non | | | | | Page de l'annonce (ouverte dans un nouvel onglet, jamais chargée par l'app) |
| prix | numeric(12,2) ≥ 0 | non | | | | | Remplace `prix_cts` (❓3) |
| *unite_prix* | text check (`total`,`personne`,`nuit`) | oui | `total` | | | | Pour comparer « 420 € » et « 35 € / pers. » |
| *description* | text (≤ 500) | non | | | | | |
| votes | integer ≥ 0 | oui | 0 | | | | Compteur, tenu à jour avec la table `votes` |
| *statut* | text check (`ouverte`,`retenue`,`ecartee`) | oui | `ouverte` | | | | L'organisateur tranche |
| *membre_id* | uuid | non | | | membres, set null | `(membre_id)` | Auteur |

### *`votes`* (❓4)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| proposition_id | uuid | oui | | `(proposition_id, membre_id)` | propositions, cascade | (unique) | |
| membre_id | uuid | oui | | | membres, cascade | `(membre_id)` | Un vote « J'aime » par membre ; on peut le retirer |

### `depenses`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| voyage_id | uuid | oui | | | voyages, cascade | `(voyage_id, date_le desc)` | |
| payeur_id | uuid | oui | | | membres, restrict | `(payeur_id)` | Qui a payé (un membre ne s'efface jamais, il s'anonymise) |
| *titre* | text (1–120) | oui | | | | | « Courses du samedi » |
| montant | numeric(12,2) > 0 | oui | | | | | Remplace `montant_cts` (❓3) |
| *date_le* | date | oui | aujourd'hui | | | | |
| *categorie* | text check (`logement`,`transport`,`repas`,`courses`,`activite`,`autre`) | oui | `autre` | | | | |
| parts | jsonb (tableau) | oui | | | | | `[{ "membre_id": "…", "montant": 21.34 }]`, somme = montant (contrôlé par l'API) ; l'écran propose « parts égales » ou « montants » |
| *type* | text check (`depense`,`remboursement`) | oui | `depense` | | | | Un remboursement « Léo a remboursé Sam » est une dépense à une seule part |
| *cree_par* | uuid | non | | | membres, set null | `(cree_par)` | Qui l'a saisie |

`GET /api/voyages/:id/equilibre` calcule à la volée, pour chaque membre, payé − dû, puis le **plus petit nombre de
virements** pour revenir à zéro (« Léo doit 42,10 € à Sam »). Rien n'est stocké.

**RGPD** (`app.rgpd`) : `membres` (colonne `compte_id`, action `anonymiser` : `nom`, `compte_id`), `voyages` (colonne
`cree_par`, `anonymiser`). Conservation : tant que le voyage existe ; l'organisateur peut le retirer.

## 2. Rôles et matrice des droits

Socle : `admin`, `vip`, `utilisateur`. Pas de rôle métier (❓5). Dans un voyage, chaque membre est **organisateur** ou
**participant**. On ne voit que les voyages dont on est membre.

| Action | Participant | Organisateur | admin (Atelier) | Palier |
| --- | --- | --- | --- | --- |
| Créer un voyage (on en devient organisateur) | ✅ | ✅ | ✅ | |
| Voir le voyage, ses membres, le sondage, les propositions, les dépenses | ✅ | ✅ | ✅ | |
| Modifier titre, destination, description, dates ; retirer le voyage | ❌ | ✅ | ✅ | |
| Copier et partager le lien d'invitation | ✅ | ✅ | ✅ | |
| Fermer ou renouveler le lien d'invitation | ❌ | ✅ | ✅ | |
| Rejoindre un voyage par le lien | ✅ (tout compte) | | | `MEMBRES_MAX` (50) |
| Ajouter un membre sans compte, le relier à un membre avec compte, nommer co-organisateur, retirer un membre | ❌ | ✅ | ✅ | |
| Changer son nom dans le voyage, quitter le voyage | ✅ | ✅ (sauf dernier organisateur) | ✅ | |
| Créer un sondage de dates | ❌ | ✅ | ✅ | |
| Répondre au sondage (oui / si besoin / non) | ✅ | ✅ | ✅ | |
| Clore le sondage et fixer les dates | ❌ | ✅ | ✅ | |
| Ajouter une proposition ; modifier ou retirer **la sienne** | ✅ | ✅ (toutes) | ✅ | |
| Voter / retirer son vote | ✅ | ✅ | ✅ | |
| Marquer une proposition retenue ou écartée | ❌ | ✅ | ✅ | |
| Ajouter une dépense ou un remboursement | ✅ | ✅ | ✅ | |
| Modifier ou supprimer une dépense | celles qu'il a saisies ou payées | toutes | ✅ | |
| Voir l'équilibre « qui doit combien à qui » | ✅ | ✅ | ✅ | |
| Exporter les dépenses (CSV) | ✅ | ✅ | ✅ | |
| Comptes, réglages, données, RGPD, dépannage | ❌ | ❌ | ✅ | |
| Bandeau de pub (si `PUB_ACTIVE=1`) | selon **son** palier | selon **son** palier | non | Gratuit seulement |

`vip` = tous les avantages Premium sans payer. Dans l'app, l'admin ne voit que ses propres voyages ; tout le reste se gère
depuis l'Atelier (Données).

## 3. Offre

| Palier | Prix TTC | Pub | Limites | Avantages |
| --- | --- | --- | --- | --- |
| Gratuit | 0 € | oui | aucune | Tout Baluchon |
| Premium | **0,99 € / mois** ou **7,99 € / an** (−33 %), essai 7 jours | non | aucune | Sans publicité |

Chacun choisit pour lui : Premium retire seulement la pub de son écran. Pub et paiement
éteints (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`) jusqu'à ce que tu les allumes.

## 4. Variables propres à l'app (V1)

| Variable | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `FUSEAU` | texte | `Europe/Paris` | Fuseau pour « voyage en cours / passé » et « dans 23 jours » |
| `MEMBRES_MAX` | entier | `50` | Plafond technique de membres par voyage, quel que soit le palier |

Plus tard : `MAPTILER_CLE` (carte), `S3_*` + `DOCUMENTS_CLE` (documents chiffrés), `AFFILIATION_*` (liens affiliés).
Réglages partagés (Atelier › Réglages) : `invitations_actives` (interrupteur général des liens, oui par défaut),
`message_accueil` (phrase sous « Mes voyages », vide par défaut).
À régler chez l'hébergeur : `INSCRIPTION_OUVERTE=1` (❓6).

## 5. Routes de l'API (toutes avec compte ; aucune route publique)

| Route | Rôle |
| --- | --- |
| `GET /api/voyages` · `POST /api/voyages` | Mes voyages (avec mon solde, sondage à répondre) ; créer |
| `GET /api/voyages/:id` · `PATCH /api/voyages/:id` · `DELETE /api/voyages/:id` | Tableau de bord ; modifier ; retirer (archive) — orga pour les deux derniers |
| `POST /api/voyages/:id/invitation {action: renouveler \| ouvrir \| fermer}` | Gérer le lien (orga) |
| `GET /api/invitations/:jeton` · `POST /api/invitations/:jeton {nom, membre_id?}` | Aperçu du voyage avant de rejoindre ; rejoindre (ou reprendre une place sans compte) |
| `POST /api/voyages/:id/membres` · `PATCH /api/membres/:id` · `DELETE /api/membres/:id` | Ajouter un membre sans compte ; nom / rôle ; retirer ou quitter |
| `POST /api/membres/:id/relier {membre_id}` | Relier une place sans compte à un membre avec compte (orga) |
| `GET /api/voyages/:id/sondages` · `POST /api/voyages/:id/sondages` | Sondages avec le tableau des réponses ; créer (orga) |
| `PUT /api/sondages/:id/reponse {choix}` · `POST /api/sondages/:id/clore {option}` | Ma réponse ; clore et fixer les dates du voyage (orga) |
| `GET /api/voyages/:id/propositions` · `POST /api/voyages/:id/propositions` | Liste (`?type=`, triée par votes) ; ajouter |
| `PATCH /api/propositions/:id` · `DELETE /api/propositions/:id` | Modifier, retenir / écarter (orga), retirer |
| `POST /api/propositions/:id/votes` · `DELETE /api/propositions/:id/votes` | Voter, retirer mon vote (compteur dans la même transaction) |
| `GET /api/voyages/:id/depenses` · `POST /api/voyages/:id/depenses` | Liste avec totaux par catégorie ; ajouter (parts égales ou montants) |
| `PATCH /api/depenses/:id` · `DELETE /api/depenses/:id` | Modifier, supprimer (auteur, payeur ou orga) |
| `GET /api/voyages/:id/equilibre` | Soldes et virements proposés |
| `GET /api/voyages/:id/depenses.csv` | Export CSV |

Chaque route d'un voyage vérifie d'abord que le compte en est membre (sinon 404, pour ne pas révéler qu'il existe).
Plus tard : `GET /api/voyages/:id/hors-ligne`, étapes, documents, messages.

## 6. Écrans (onglets : Voyages · À faire · Compte)

| Écran | Adresse | Contenu |
| --- | --- | --- |
| **Mes voyages** (accueil) | `#/voyages` | Grand titre ; `cercles` des voyages + « Ajouter » ; carte en dégradé « Prochain départ : Lisbonne dans 23 jours » ; carte « Rejoindre l'EVJF de Clara ? » si le lien `?invitation=` est là ; voyages en cours puis passés |
| Nouveau voyage | `#/voyages/nouveau` | Titre, destination, description, dates (facultatives : « on fera un sondage ») |
| Rejoindre | `#/rejoindre/:jeton` | Titre, destination, organisateur, membres ; « Votre nom dans le voyage » ; « C'est moi » sur les places sans compte |
| **Tableau de bord** | `#/voyage/:id` | `segments` Accueil · Dates · Votes · Dépenses · Membres ; dates ou « sondage en cours (5/8 ont répondu) », 3 propositions en tête, mon solde, bouton « Inviter » (copier / partager le lien) |
| Dates (sondage) | `#/voyage/:id/dates` | Grille options × membres (oui / si besoin / non), mes réponses en 1 touche, meilleure option mise en avant ; orga : créer, clore |
| Propositions et votes | `#/voyage/:id/votes` | Filtre par type, cartes (titre, prix, lien, ❤ nombre de votes, qui a voté), ajout ; orga : retenir / écarter |
| Dépenses | `#/voyage/:id/depenses` | Total du voyage, liste par jour, ajout (payeur, montant, parts égales ou montants), export CSV |
| Équilibre | `#/voyage/:id/equilibre` | Soldes de chacun, virements proposés, « Marquer comme remboursé » |
| Membres | `#/voyage/:id/membres` | Membres et rôles, lien d'invitation, ajout d'un membre sans compte, quitter |
| **À faire** | `#/a-faire` | Sondages auxquels je n'ai pas répondu, propositions non votées, ce que je dois rembourser, sur tous mes voyages |
| Compte, **Abonnement** | socle | Inchangés |

Plus tard : Itinéraire et carte, Documents, Discussion (déjà prévus dans tes écrans).

## 7. Après la V1 (pour mémoire, rien n'est codé)

- **Itinéraire et carte** : table `etapes` (ta définition), MapLibre servi par l'app (version « CSP », sans `blob:`), tuiles
  MapTiler autorisées par la variable du socle `CSP_MEDIAS=https://api.maptiler.com`. À vérifier au moment voulu.
- **Documents** : table `documents`, fichiers chiffrés côté serveur (AES-256-GCM, clé `DOCUMENTS_CLE`) sur S3 compatible,
  effacés automatiquement N jours après la fin du voyage.
- **Discussion** : table `messages`. **Hors ligne** : paquet `GET /api/voyages/:id/hors-ligne` gardé par l'écran (le kit
  interdit de mettre l'API en cache dans `sw.js`, règle 19). **Liens affiliés** : réécriture des liens au clic.

## 8. Livraison prévue

`/mnt/project-files/baluchon/` : `baluchon-v1.0.0.zip` (app, README, `.env.example`, `atelier-app.json`), `identite/`,
`store/` (fiche remplie, documents, visuels), `captures/`, sorties **« Conforme »** de `verifier-app.js` et `recette-app.js`.
Store : catégorie `voyage` (2ᵉ `social`), public `tous`, `contenusPartages: true` (propositions et liens visibles par le
groupe) ; données déclarées : nom dans le voyage, contenu (propositions, sondages), finances (dépenses). Restera à toi dans
`store.json` : éditeur, adresse en ligne, contact (⟦…⟧).
