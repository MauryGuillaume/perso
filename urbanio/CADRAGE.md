# Urbanio : cadrage avant développement (kit « App complète » 1.6.0)

> Code technique `urbanio`. « Votre ville, votre propre terrain d'aventures ». Ambiance **Famille et souvenirs**, couleurs `#4D44E5` / `#8B640E`.
> **Retours du 10/12/2026** : équipes sans compte (2 en Gratuit) ; V1 complète, cercles, rôle `moderateur` et carte validés ; anniversaire avec diplôme **ou lot à réclamer** ; Gratuit 6 étapes et 2 équipes, Premium 5 €/mois ou 45 €/an. Pas d'email en V1 : résumés et alertes **dans l'app**, mot de passe oublié par **question secrète**. ❓1 (GPS) réglé par le kit 1.6.1 (`APPAREIL_PERMIS`), fait ici avec ton accord.
> **À valider avant toute ligne de code.** Kit lu : `atelier-blocs/kits/app-complete` de l'Atelier v1.40 (`kit.json` 1.6.0).

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **GPS bloqué par le socle** | `noyau/http.js` l. 67 envoie `Permissions-Policy: … geolocation=()` : la position est **refusée** dans le navigateur, dans la PWA iPhone et dans l'app Android de l'Atelier (elle affiche les pages du serveur). Je n'ai pas le droit de toucher au noyau. Même blocage que le micro de Mémoires et Réplique. | **Évolution du kit 1.6.1** faite ici en premier : variable du socle `APPAREIL_PERMIS` (liste : `geolocation`, `camera`, `microphone`), vide par défaut (rien ne change pour les autres apps), qui passe chaque élément cité à `=(self)`. Empreintes, recette (scénario 35), KIT.md et Atelier v1.41 mis à jour. Urbanio : `APPAREIL_PERMIS=geolocation`. Ça débloque aussi le micro de Mémoires et Réplique. La photo n'en a pas besoin (`<input type="file" capture>` ouvre l'appareil photo du téléphone). |
| ❓2 | **Les joueurs ont-ils un compte ?** | Un anniversaire de 8 ans ou une classe : demander un compte à chaque équipe tue l'usage (et ce sont des mineurs). | **Seul l'organisateur a un compte.** Chaque équipe = un téléphone, qui rejoint la partie avec le **code de partie** (6 caractères) + nom d'équipe + emoji, **sans compte**. Le téléphone garde un jeton d'équipe secret (seule son empreinte est en base). Routes `public` justifiées dans le README (comme Albumeo). |
| ❓3 | **Périmètre de la V1** | Tu cites 3 fonctions de V1 (éditeur, jeu en équipe, validation GPS), mais aussi 4 « différences à rendre visibles dès la première version ». | **V1 = tout ce qui fait la différence** : éditeur sur carte, énigmes avec réponse, indices payants en points, validation GPS, **validation par photo** (Premium), équipes et classement « en direct », partage par code, **parcours publics notés** (avec signalement, DSA), **mode anniversaire**. **Plus tard** : notifications push (FCM) et emails (Brevo) : pendant une partie, tout le monde a l'app ouverte, le rafraîchissement suffit. |
| ❓4 | **Mode anniversaire d'enfant** | Rien n'en dit le contenu. | Au choix à la création d'un parcours : **modèle de 6 étapes prêt à placer** (énigmes pour 6–10 ans), prénom et âge de l'enfant fêté (facultatifs, effacés avec la partie), rayon GPS large (40 m), indices gratuits, **pas de classement pendant le jeu** (toutes les équipes trouvent le trésor), écran final « Trésor trouvé ! » avec, au choix de l'organisateur, un **diplôme à imprimer** par équipe et/ou un **lot à réclamer** (texte libre : « Montre cet écran à papa pour ouvrir le coffre »). |
| ❓5 | **« Classement en direct »** | Pas de WebSocket dans le socle (non modifiable). | Classement et suivi de l'organisateur **rafraîchis toutes les 10 s** tant que l'écran est ouvert (variable). |
| ❓6 | **Ton modèle `groupes` / `membres`** | Le modèle générique de l'Atelier ; il colle à ton point « démarrer par un petit cercle (école, immeuble, amis) ». | Gardé tel quel, affiché **« Cercles »** : une école, un office de tourisme, une famille. Les **animateurs** d'un cercle coéditent ses parcours, les **membres** peuvent les lancer. Rejoindre par `code_invitation`. Un parcours sans cercle est personnel. |
| ❓7 | **Ta table `jeu_de_piste_urbain(contenu…)`** | Un seul champ `contenu` ne permet ni carte, ni étapes, ni indices. | Devient **`parcours`** (mêmes colonnes `groupe_id`, `auteur_id`, `statut`, `cree_le`) + tables `etapes` et `indices`. Noms de liens selon § 9 : `groupe_id`, `auteur_id`, `compte_id`. Colonnes ajoutées *en italique*. |
| ❓8 | **Rôles métier** | ⟦Rôles métier⟧ vide. Parcours publics = contenus entre utilisateurs (DSA). | Un seul rôle métier : **`moderateur`** (traite les signalements, retire un parcours public, depuis l'app). L'organisateur d'une partie, l'animateur d'un cercle : colonnes, pas des rôles de l'app. |
| 9 | Carte | Pas de dépendance npm ; CSP `'self'`. | **Leaflet 1.9.4** recopié dans `public/vendor/leaflet/` (comme Cairn) ; fond **Plan IGN** (Géoplateforme, gratuit, sans clé, France) ; origine ajoutée à `CSP_MEDIAS` avec celle de R2. |
| 10 | Données minimales | Positions d'enfants. | Le serveur **ne garde aucune coordonnée d'équipe** : à la validation il calcule la distance et ne garde que `distance_m` et `precision_m`. Pas de suivi en continu. Photos effacées **30 jours** après la partie (réglage). Hébergement Render **Francfort** + Neon **Francfort**. |
| 11 | Couleurs | Logo `#4D44E5` / `#8B85EE` / `#FCBA29`, charte `#4D44E5` / `#8B640E`. | Icônes : ton logo (WebP décodé) sur fond plein `#4D44E5` ; écrans selon `univers.css` (copié tel quel) ; `theme-color` = `#4D44E5`. |

## 1. Modèle de données

Toutes les tables : `id uuid primary key default gen_random_uuid()`, `cree_le timestamptz not null default now()`,
`modifie_le` + déclencheur `maj_modifie_le` sur les tables modifiables, `comment on` en français, index sur chaque clé étrangère.
Coordonnées en `numeric(9,6)` (jamais `float`). Supprimer son compte : ses cercles passent au plus ancien animateur,
ses parcours publics restent (auteur anonymisé), ses parcours privés, parties, notes et adhésions sont effacés.

### `groupes` (« Cercles », ton modèle)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| nom | text (2–60) | oui | | | | | « École Jules-Ferry CM1 » |
| code_invitation | text (8) | oui | aléatoire | **oui** | | (unique) | Pour rejoindre le cercle ; régénérable |
| proprietaire_id | uuid | non | | | utilisateurs, set null | oui | Créateur |
| *archive_le* | timestamptz | non | | | | | Cercle fermé |

### `membres` (ton modèle)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| groupe_id | uuid | oui | | `(groupe_id, compte_id)` | groupes, cascade | (unique) | |
| compte_id | uuid | oui | | | utilisateurs, cascade | oui | |
| role | text check (`animateur`,`membre`) | oui | `membre` | | | | Animateur : édite les parcours du cercle, invite, retire |

### `parcours` (ta table `jeu_de_piste_urbain`)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| groupe_id | uuid | non | | | groupes, set null | oui | Cercle qui le partage (null = personnel) |
| auteur_id | uuid | non | | | utilisateurs, set null | oui | |
| titre | text (2–80) | oui | | | | | |
| *description* | text (≤ 1 000) | non | | | | | Remplace `contenu` |
| *ville* | text (≤ 60) | non | | | | `lower(ville)` | Recherche des parcours publics |
| *mode* | text check (`classique`,`anniversaire`) | oui | `classique` | | | | |
| *prenom_fete*, *age_fete* | text (≤ 30), integer 3–14 | non | | | | | Mode anniversaire, facultatifs |
| *fin_diplome*, *fin_lot* | boolean, text (≤ 200) | oui / non | true, null | | | | Fin d'anniversaire : diplôme et/ou lot à réclamer |
| statut | text check (`brouillon`,`pret`,`public`,`retire`) | oui | `brouillon` | | | `(statut, note_moyenne desc)` | `retire` = retiré par la modération |
| *code_partage* | text (6) | oui | aléatoire | **oui** | | (unique) | Pour qu'un autre compte lance ou copie ce parcours |
| *duree_min* | integer 10–480 | non | | | | | Durée annoncée |
| *depart_lat*, *depart_lng* | numeric(9,6) | non | | | | | Copie de l'étape 1 (liste « près de moi ») |
| *note_moyenne*, *nb_notes* | numeric(3,2), integer | oui | 0, 0 | | | | Mis à jour à chaque note |
| *publie_le*, *archive_le* | timestamptz | non | | | | | |

### `etapes`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| parcours_id | uuid | oui | | `(parcours_id, ordre)` | parcours, cascade | (unique) | |
| ordre | integer ≥ 1 | oui | | | | | Étapes jouées dans l'ordre |
| titre | text (1–60) | oui | | | | | « La fontaine » |
| enigme | text (≤ 1 000) | oui | | | | | Texte montré à l'équipe |
| reponse | text (≤ 60) | non | | | | | Réponse attendue (casse, accents et espaces ignorés) ; null = pas de question |
| latitude, longitude | numeric(9,6) | oui | | | | | Lieu de l'étape |
| rayon_m | integer 15–200 | oui | 30 | | | | Distance acceptée |
| validation | text check (`gps`,`photo`) | oui | `gps` | | | | `photo` : Premium |
| consigne_photo | text (≤ 200) | non | | | | | « Toute l'équipe devant la statue » |
| affichage | text check (`point`,`zone`,`cache`) | oui | `zone` | | | | Sur la carte du joueur : lieu exact, cercle de 150 m, ou rien (distance seule) |
| points | integer 0–1 000 | oui | 100 | | | | |

### `indices`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| etape_id | uuid | oui | | `(etape_id, ordre)` | etapes, cascade | (unique) | |
| ordre | integer 1–3 | oui | | | | | 3 indices au plus |
| texte | text (1–300) | oui | | | | | |
| cout_points | integer 0–1 000 | oui | 20 | | | | 0 en mode anniversaire |

### `parties`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| parcours_id | uuid | oui | | | parcours, restrict | oui | (on archive un parcours, on ne l'efface pas) |
| organisateur_id | uuid | oui | | | utilisateurs, cascade | oui | |
| code | text (6, sans 0/O/1/I) | oui | aléatoire | **oui** (`where statut <> 'terminee'`) | | (unique partiel) | Code donné aux équipes |
| statut | text check (`attente`,`en_cours`,`terminee`) | oui | `attente` | | | `(statut)` | |
| equipes_max | integer 1–20 | oui | 4 | | | | Limité par le palier de l'organisateur |
| classement_visible | boolean | oui | true | | | | false en mode anniversaire |
| debut_le, fin_le | timestamptz | non | | | | `(fin_le)` (purge) | |

### `equipes` (sans compte)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| partie_id | uuid | oui | | `(partie_id, lower(nom))` | parties, cascade | (unique) | |
| nom | text (1–30) | oui | | | | | |
| emoji | text check (liste de 16) | oui | `🦊` | | | | |
| jeton_empreinte | text (sha-256) | oui | | **oui** | | (unique) | Jeton du téléphone de l'équipe ; masqué dans l'Atelier |
| points | integer | oui | 0 | | | `(partie_id, points desc)` | Recalculé à chaque validation / indice |
| etape_courante | integer | oui | 1 | | | | |
| derniere_validation_le, termine_le | timestamptz | non | | | | | Départage à points égaux |

### `validations`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| equipe_id | uuid | oui | | `(equipe_id, etape_id)` | equipes, cascade | (unique) | |
| etape_id | uuid | oui | | | etapes, cascade | oui | |
| mode | text check (`gps`,`photo`,`organisateur`) | oui | | | | | `organisateur` : validée à la main (GPS capricieux) |
| distance_m, precision_m | integer | non | | | | | Seules traces de position gardées |
| photo_cle | text | non | | | | | Clé R2 ; effacée avec la photo |
| statut | text check (`validee`,`a_verifier`,`refusee`) | oui | `validee` | | | `(statut)` | Photo : validée d'office, l'organisateur peut refuser |
| points | integer | oui | 0 | | | | |

### `indices_utilises`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| equipe_id | uuid | oui | | `(equipe_id, indice_id)` | equipes, cascade | (unique) | |
| indice_id | uuid | oui | | | indices, cascade | oui | |
| cout_points | integer | oui | | | | | Coût au moment de l'achat |

### `notes` (parcours publics)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| parcours_id | uuid | oui | | `(parcours_id, compte_id)` | parcours, cascade | (unique) | |
| compte_id | uuid | oui | | | utilisateurs, cascade | oui | |
| etoiles | integer 1–5 | oui | | | | | Pas de commentaire libre en V1 (moins à modérer) |

### `signalements` (ton modèle)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| parcours_id (ta `cible`) | uuid | oui | | `(parcours_id, auteur_id)` | parcours, cascade | (unique) | |
| auteur_id | uuid | non | | | utilisateurs, set null | oui | |
| motif | text check (`dangereux`,`inapproprie`,`prive`,`droits`,`autre`) | oui | | | | | Lieu dangereux, contenu choquant, propriété privée, droits d'auteur |
| detail | text (≤ 500) | non | | | | | |
| statut | text check (`ouvert`,`retenu`,`rejete`) | oui | `ouvert` | | | `(statut)` | `retenu` = parcours retiré |
| traite_par, traite_le | uuid (utilisateurs, set null), timestamptz | non | | | | `(traite_par)` | Décision motivée (DSA) |

Classement, distance restante et « près de moi » sont **calculés** à la lecture.

### Question secrète (mot de passe oublié sans email) : dans le socle, kit 1.6.1
Plus de table `questions_secretes` dans l'app : la question est devenue une fonction du socle, pour toutes les apps
(`QUESTION_SECRETE=1` par défaut). Migration du noyau `0004_question_secrete.sql` : colonnes `question_rappel` (5–120
caractères) et `reponse_hash` (réponse hachée comme un mot de passe, après mise en minuscules, sans accents ni espaces) de
`utilisateurs`. Après la création du compte (et à la première connexion des comptes existants), l'app demande la question
et sa réponse. « Mot de passe oublié ? » sous la connexion → email → la question s'affiche (une question leurre si l'email
est inconnu) → bonne réponse → nouveau mot de passe ; toutes les sessions se ferment ; essais limités et journalisés.

## 2. Rôles et matrice des droits

Rôles : `admin`, `vip`, `utilisateur` (socle) + **`moderateur`** (métier). « Équipe » = téléphone sans compte, avec le code de partie.

| Action | Équipe (sans compte) | utilisateur Gratuit | utilisateur Premium | vip | moderateur | admin |
| --- | --- | --- | --- | --- | --- | --- |
| Rejoindre une partie par code, jouer, acheter un indice, valider (GPS) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Valider une étape **photo** | ✓ (si le parcours en a) | | | | | |
| Créer / modifier ses parcours | — | ✓ (**3** parcours, **6** étapes) | ✓ illimité, 40 étapes | ✓ | ✓ | ✓ |
| Mettre une étape **photo** | — | — **Premium** | ✓ | ✓ | ✓ | ✓ |
| Mode anniversaire, partage par code, publier | — | ✓ | ✓ | ✓ | ✓ | ✓ |
| Lancer une partie | — | ✓ (**1** en cours, **2** équipes) | ✓ 5 en cours, 20 équipes | ✓ | ✓ | ✓ |
| Suivre la partie, valider ou refuser à la main, terminer | — | organisateur | organisateur | organisateur | organisateur | ✓ |
| Créer un cercle, inviter | — | ✓ (1 cercle) | ✓ illimité | ✓ | ✓ | ✓ |
| Éditer les parcours du cercle | — | animateur | animateur | animateur | animateur | ✓ |
| Parcourir, jouer, noter, signaler un parcours public | — | ✓ | ✓ | ✓ | ✓ | ✓ |
| Traiter les signalements, retirer un parcours public | — | — | — | — | ✓ | ✓ |
| Comptes, réglages, données | — | — | — | — | — | ✓ (Atelier) |
| Pub (si `PUB_ACTIVE=1`) | jamais pendant le jeu (`pub: false`) | bandeau | aucune | aucune | selon palier | aucune |

## 3. Offre (`app.offre`)

| Palier | Prix TTC | Pub | Limites | Avantages |
| --- | --- | --- | --- | --- |
| `gratuit` | 0 € | oui | `parcours: 3`, `etapes: 6`, `parties_en_cours: 1`, `equipes: 2`, `cercles: 1` | Éditeur sur carte, énigmes et indices, validation GPS, partage par code, parcours publics, mode anniversaire |
| `premium` | **5 € / mois** ou **45 € / an** (−25 %, ton choix), essai 7 jours | non | aucune (40 étapes, 20 équipes, 5 parties) | Parcours illimités, validation par photo, jusqu'à 20 équipes, plusieurs parties à la fois, cercles illimités, sans publicité |

Les équipes jouent toujours gratuitement : la limite d'équipes est vérifiée **sur l'organisateur** quand il lance la partie (`offre.limite`). Pub et paiement : ceux du socle, **éteints**.

## 4. Variables d'environnement propres à l'app

| Variable | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `TUILES_URL` | url | Plan IGN (Géoplateforme) | Modèle d'adresse des tuiles `{z}/{x}/{y}` |
| `TUILES_ATTRIBUTION` | texte | `© IGN` | Mention sur la carte |
| `S3_ENDPOINT` | url | | R2 : `https://<compte>.r2.cloudflarestorage.com` ; vide = étapes photo indisponibles |
| `S3_REGION` | texte | `auto` | |
| `S3_SEAU` | texte | | Nom du seau |
| `S3_CLE` | texte | | Identifiant de clé (secrète) |
| `S3_SECRET` | texte | | Clé secrète |
| `PHOTO_MINUTES` | entier | `15` | Validité des adresses présignées d'envoi et d'affichage |
| `CLASSEMENT_RAFRAICHIR_S` | entier | `10` | Rafraîchissement du classement et du suivi |

**Réglages** (Atelier › Réglages) : `precision_max_m` (50), `rayon_anniversaire_m` (40), `conservation_photos_jours` (30), `conservation_parties_mois` (12), `publication` (`directe` ou `apres_moderation`, défaut `directe`).
**Chez l'hébergeur** : `INSCRIPTION_OUVERTE=1`, `APPAREIL_PERMIS=geolocation` (kit 1.6.1), `CSP_MEDIAS=https://data.geopf.fr,https://<compte>.r2.cloudflarestorage.com`, `DB_SSL=1`, `ORIGINES=capacitor://localhost,https://localhost`.

## 5. Routes

| Méthode et adresse | Qui | Rôle |
| --- | --- | --- |
| `GET /api/accueil` | compte | Mes parcours (cercles), parties en cours, photos récentes |
| `GET` · `POST /api/parcours` | compte | Mes parcours et ceux de mes cercles · créer (limite `parcours`, modèle anniversaire) |
| `GET` · `PATCH` · `DELETE /api/parcours/:id` | auteur / animateur | Détail avec étapes · modifier, publier · archiver |
| `POST /api/parcours/:id/copier` · `GET /api/parcours/code/:code` | compte | Copier un parcours · ouvrir un parcours partagé par code |
| `POST` · `PATCH` · `DELETE /api/parcours/:id/etapes[/:etape]` · `POST …/etapes/ordre` | auteur / animateur | Étapes (limite `etapes`, photo **Premium**) |
| `PUT /api/etapes/:id/indices` | auteur / animateur | Les 3 indices d'une étape |
| `GET /api/publics?ville=&lat=&lng=&tri=` | compte | Parcours publics (note, proximité) |
| `PUT /api/parcours/:id/note` · `POST /api/parcours/:id/signalement` | compte | Noter · signaler |
| `POST /api/parties` · `GET /api/parties/:id` · `PATCH /api/parties/:id` | organisateur | Lancer (limites) · suivi en direct · démarrer, terminer |
| `PATCH /api/validations/:id` | organisateur | Refuser une photo, valider à la main |
| `GET /api/parties/:id/photos` | organisateur | Galerie (adresses présignées) |
| `GET /api/jeu/:code` · `POST /api/jeu/:code/equipes` | **public** | Aperçu de la partie · créer son équipe → jeton |
| `GET /api/jeu/etat` · `POST /api/jeu/indice` · `POST /api/jeu/valider` · `POST /api/jeu/photo-url` | **public** + jeton d'équipe | Étape courante, classement · acheter un indice · valider (position + réponse) · adresse d'envoi photo |
| `GET` · `POST /api/cercles` · `POST /api/cercles/rejoindre` · `PATCH` / `DELETE /api/cercles/:id/membres/:compte` | compte / animateur | Cercles |
| `GET /api/moderation` · `PATCH /api/signalements/:id` | moderateur | File des signalements · décision (retire le parcours si retenu) |

Purge quotidienne (photos et parties anciennes) dans `app.demarrage`.

## 6. Écrans (5 onglets avec icône)

| Écran | Onglet / icône | Contenu |
| --- | --- | --- |
| **Accueil** `#/accueil` | Accueil / `accueil` | Grand titre, **`cercles`** = mes parcours (dernier « Ajouter » en `ajout`), carte « Rejoindre une partie » (code), parties en cours, **`photos`** de la dernière partie |
| **Mes parcours** `#/parcours` | Parcours / `carte` | Liste (brouillon, prêt, public), « Nouveau parcours » (classique ou anniversaire), ouvrir par code |
| **Éditeur d'étapes sur carte** `#/parcours/:id` | | Carte : toucher pour ajouter une étape, glisser pour déplacer, liste réordonnable, « Tester ici », publier, code de partage, « Lancer une partie » |
| **Énigmes** `#/parcours/:id/etapes/:n` | | Énigme, réponse, points, 3 indices et leur coût, validation GPS ou photo (`pastille-offre`), rayon, affichage sur la carte |
| **Explorer** `#/explorer` | Explorer / `recherche` | Parcours publics : près de moi, ville, mieux notés ; fiche avec étoiles, « Jouer », « Signaler » |
| **Équipes et classement en direct** `#/parties/:id` | Parties / `etoile` (liste) | Code en grand + QR à montrer, équipes, classement rafraîchi, étape de chaque équipe, photos à vérifier, démarrer / terminer |
| **Résumé de partie** `#/parties/:id/resume` | | Pour l'organisateur, dans l'app (pas d'email) : classement final, temps, indices utilisés, photos de chaque étape, « Rejouer » ; gardé dans l'onglet Parties (historique) |
| **Rejoindre** `#/jouer/:code` | public | Nom d'équipe, emoji, « On y va ! » |
| **Validation par GPS ou par photo** `#/jeu` | public, `pub: false` | Carte (position de l'équipe, zone ou point), énigme, distance, réponse, « On est arrivés ! » ou « Prendre la photo », indices (« −20 pts »), classement en bas |
| **Fin** `#/jeu/fin` | public | Classement final ou « Trésor trouvé ! » avec diplôme imprimable et/ou lot à réclamer (anniversaire) |
| **Cercles** `#/cercles` | | Mes cercles, code d'invitation, membres et rôles |
| **Mon compte et administration** `#/compte` | Compte / `compte` | Écran du socle + liens Cercles et **Modération** (`#/moderation`, moderateur et admin, avec une **pastille du nombre de signalements ouverts** sur l'onglet Compte) |

## 7. RGPD et stores

- `rgpd` : `membres`, `notes`, `parties` (organisateur) : `supprimer` ; `groupes.proprietaire_id`, `parcours.auteur_id`, `signalements.auteur_id` : `anonymiser`. Équipes, validations et photos : sans compte, effacées avec la partie (12 mois) et les photos après 30 jours.
- `store.json` : `fr.techview.urbanio`, catégorie `divertissement` (2ᵉ `voyage`), public `tous`, données `positionPrecise` (validation, non gardée), `photos`, `contenu` (parcours), `interactions` (notes) ; `contenusPartages: true`, `positionPartagee: false`. Sous-traitants : Render, Neon, Cloudflare R2, IGN (tuiles). À compléter par toi : ⟦éditeur⟧, ⟦adresse en ligne⟧, ⟦contact⟧.
