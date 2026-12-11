# Albumeo — cadrage avant développement (kit « App complète » 1.4)

> Code technique `albumeo`. À valider avant toute ligne de code. Les points marqués **❓** attendent ta décision.

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Envoi direct vers S3 bloqué par le socle** | La CSP du socle (`noyau/http.js`, non modifiable) n'autorise que `'self'` : `connect-src 'self'` interdit au navigateur d'envoyer vers S3, `img-src`/`media-src 'self'` interdisent d'afficher une photo ou une vidéo servie par S3. Le point d'attention « le serveur ne porte pas les fichiers » est donc impossible avec le socle actuel. | **Évolution du kit (1.5)** : une variable du socle `CSP_MEDIAS` (origine du stockage, ex. `https://albumeo.s3.fr-par.scw.cloud`) ajoutée à `connect-src`, `img-src` et `media-src`, avec empreintes et recette mises à jour. Elle sert à toutes les apps qui stockent des fichiers. Autre option : tout faire passer par le serveur (plus simple mais le serveur porte les envois du soir même). |
| ❓2 | **Stripe « paiement de l'événement »** | Le socle ne fait que des **abonnements** (Stripe Checkout + RevenueCat) ; ajouter un paiement Stripe unique dans l'app est interdit (règle 23). | Passer par l'abonnement **Premium du socle**. Un événement créé (ou passé en Premium) pendant l'abonnement **garde Premium jusqu'à son expiration**, même si l'abonnement est résilié ensuite : « je paie un mois pour mon mariage » fonctionne. Colonne `evenements.offre` = palier figé. Un vrai « pass événement » (paiement unique) serait une autre évolution du kit. |
| ❓3 | Rôles métier | ⟦Rôles métier⟧ non rempli. | **Aucun rôle métier** : tout compte `utilisateur` est organisateur de ses propres événements ; les invités n'ont pas de compte (accès par le code). |
| ❓4 | Identité | `identite/icone*.svg/png` **ne sont pas joints**. | Soit tu les joins, soit je génère un logo (appareil photo + cœur stylisé) aux couleurs données. |
| ❓5 | Couleurs | `#22D3EE` est un cyan **vif** : texte blanc dessus illisible (1,8:1). Le kit veut des couleurs douces sauf concept festif. | `--intensite: vive` (fête : mariages, anniversaires, c'est justifié), `--sur-accent` foncé `#0B2530`, `--sur-primaire` blanc. `univers.css` créé depuis le modèle (non joint). |
| 6 | Noms de colonnes | Ton modèle dit `compte`, `evenement`, `date`. | Je suis la convention du kit (§ 9) : `compte_id`, `evenement_id`, `date_le`. Le reste à l'identique, plus quelques colonnes nécessaires (ci-dessous, *en italique*). |
| 7 | Inscription | Les organisateurs créent leur compte eux-mêmes. | Mettre `INSCRIPTION_OUVERTE=1` chez l'hébergeur (variable du socle, 0 par défaut). |

## 1. Modèle de données

Tables du socle inchangées (`utilisateurs`, `sessions`, `journal`, `reglages`, `jetons`, `abonnements`). Toutes les tables de l'app : `id uuid primary key default gen_random_uuid()`, `cree_le timestamptz not null default now()`, `modifie_le` + déclencheur `maj_modifie_le`, `comment on` en français.

### `evenements` — un mariage, un anniversaire, un voyage

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | | utilisateurs, **cascade** | oui | Organisateur |
| titre | text (1–120) | oui | | | | | « Mariage de Léa et Hugo » |
| date_le | date | oui | | | | | Jour de l'événement |
| slug | text `^[a-z0-9-]{3,60}$` | oui | | **oui** | | (unique) | Adresse invité `/#/e/<slug>` |
| code | text (6, lettres/chiffres sans ambiguïté) | oui | tiré au hasard | | | | Code d'accès des invités |
| expire_le | timestamptz | oui | | | | oui | Fin de l'album : fichiers et lignes effacés ensuite |
| offre | text check (`gratuit`,`premium`) | oui | `gratuit` | | | | Palier figé de l'événement |
| *accueil* | text (≤ 500) | non | | | | | Mot d'accueil sur la page invité |
| *moderation* | text check (`apres`,`avant`) | oui | `apres` | | | | `avant` : rien n'est visible avant validation |
| *galerie_invites* | boolean | oui | true | | | | false = album privé (seul l'organisateur voit) |
| *archive_le* | timestamptz | non | | | | | Événement clos aux envois |

### `medias` — une photo ou une vidéo envoyée

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| evenement_id | uuid | oui | | | evenements, **cascade** | `(evenement_id, cree_le desc)` | |
| invite_nom | text (≤ 60) | non | | | | | Prénom facultatif de l'invité |
| chemin | text | oui | | **oui** | | (unique) | Clé S3 de l'original |
| type | text check (`photo`,`video`) | oui | | | | | |
| taille | bigint > 0 | oui | | | | | Octets |
| largeur, hauteur | integer > 0 | non | | | | | Pixels (lus dans le navigateur) |
| masque | boolean | oui | false | | | `(evenement_id) where not masque` | Masqué par l'organisateur ou en attente |
| *vignette* | text | non | | | | | Clé S3 d'une vignette JPEG faite dans le navigateur (galerie légère) |
| *mime* | text | oui | | | | | `image/jpeg`, `video/mp4`… |
| *duree_s* | integer ≥ 0 | non | | | | | Vidéos |
| *modere_le* | timestamptz | non | | | | | Validé ou masqué par l'organisateur ; null + masqué = en attente |

### `messages` — livre d'or

| Colonne | Type | Oblig. | Défaut | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- |
| evenement_id | uuid | oui | | evenements, **cascade** | `(evenement_id, cree_le desc)` | |
| auteur | text (1–60) | oui | | | | Nom de l'invité |
| texte | text (1–1000) | oui | | | | |
| *masque* | boolean | oui | false | | | Modération |

### *`signalements`* — contenu inapproprié signalé par un invité

| Colonne | Type | Oblig. | Défaut | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- |
| media_id | uuid | non | | medias, cascade | oui | |
| message_id | uuid | non | | messages, cascade | oui | check : l'un des deux |
| motif | text check (`choquant`,`prive`,`hors_sujet`,`autre`) | oui | `autre` | | | |
| traite_le | timestamptz | non | | | | Vu par l'organisateur |

Au-delà de `signalements_masque` signalements (réglage, 3), le média est masqué automatiquement.

### *`exports`* — ZIP de l'album en tâche de fond

| Colonne | Type | Oblig. | Défaut | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- |
| evenement_id | uuid | oui | | evenements, cascade | `(evenement_id, cree_le desc)` | |
| demande_par | uuid | non | | utilisateurs, set null | oui | |
| statut | text check (`attente`,`en_cours`,`pret`,`erreur`) | oui | `attente` | | `(statut) where statut in ('attente','en_cours')` | |
| chemin, taille, nb_fichiers | text, bigint, integer | non | | | | ZIP déposé sur S3 |
| erreur | text | non | | | | |
| fini_le, expire_le | timestamptz | non | | | | Lien valable `EXPORT_JOURS` |

**RGPD** : `evenements` par `compte_id` → **supprimer** (photos, vidéos, messages et ZIP suivent en cascade, fichiers S3 effacés), conservation « jusqu'à l'expiration de l'album » ; `exports.demande_par` → anonymiser. Les invités n'ont pas de compte : leur prénom, leurs photos et messages sont effacés avec l'événement, à l'expiration ou sur demande à l'organisateur. Une purge quotidienne efface les albums expirés (fichiers S3 compris) : c'est la seule exception à « pas d'effacement métier », imposée par l'expiration promise.

## 2. Rôles et matrice des droits

Invité = personne sans compte qui a le lien/QR et le code. Organisateur = `utilisateur` propriétaire de l'événement.

| Action | Invité | Organisateur Gratuit | Organisateur Premium | vip | admin |
| --- | --- | --- | --- | --- | --- |
| Créer un événement | – | ✓ (**1 actif**) | ✓ illimité | ✓ | ✓ |
| Modifier, clore, supprimer son événement | – | ✓ | ✓ | ✓ | ✓ (tous) |
| Voir le code et le QR, imprimer | – | ✓ | ✓ | ✓ | ✓ |
| Envoyer des **photos** (qualité originale, reprise) | ✓ | jusqu'à **150 / événement** | illimité | illimité | illimité |
| Envoyer des **vidéos** | ✓ si événement Premium | – | ✓ **premium** | ✓ | ✓ |
| Voir la galerie | ✓ si non privé | ✓ | ✓ | ✓ | ✓ |
| Album privé (galerie fermée aux invités) | – | ✓ | ✓ | ✓ | ✓ |
| **Diaporama en direct** | – | – | ✓ **premium** | ✓ | ✓ |
| Masquer / réafficher un média ou message | – | ✓ | ✓ | ✓ | ✓ |
| **Modération avant publication** | – | – | ✓ **premium** | ✓ | ✓ |
| Signaler un contenu | ✓ | ✓ | ✓ | ✓ | ✓ |
| Écrire dans le livre d'or | ✓ | ✓ | ✓ | ✓ | ✓ |
| Télécharger l'album (ZIP) | – | ✓ | ✓ | ✓ | ✓ |
| Conservation de l'album | | **1 mois** après la date | **12 mois** | 12 | 12 |
| Comptes, réglages, données (Atelier) | – | – | – | – | ✓ |

Les droits d'un événement suivent **son** palier figé (`evenements.offre`) : c'est lui qui s'applique aux invités.

## 3. Offre (format commun)

| Palier | Pub | Limites | Avantages | Prix TTC |
| --- | --- | --- | --- | --- |
| `gratuit` | oui | `evenements: 1`, `medias: 150`, `mois_conservation: 1` | Photos en qualité originale, galerie, livre d'or, ZIP, modération | 0 € |
| `premium` | non | `mois_conservation: 12` | Événements et photos illimités, vidéos, diaporama en direct, modération avant publication, album gardé 12 mois, sans publicité | **9,99 €/mois**, **74,99 €/an** (−37 %), pas d'essai gratuit (un week-end suffirait à le consommer) |

Pas de palier `pro` en v1 (photographes / wedding planners : piste pour plus tard). `PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0` à la livraison. La pub ne s'affiche jamais sur les écrans invités ni le diaporama (`pub: false`).

## 4. Variables propres à l'app

| Variable | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `S3_ENDPOINT` | url | | Adresse S3 (Scaleway `https://s3.fr-par.scw.cloud`, R2 `https://<compte>.r2.cloudflarestorage.com`) — obligatoire en production |
| `S3_REGION` | texte | `fr-par` | `auto` pour R2 |
| `S3_BUCKET` | texte | | Seau des médias — obligatoire en production |
| `S3_CLE` | texte, secrète | | Identifiant de clé d'accès — obligatoire en production |
| `S3_SECRET` | texte, secrète | | Clé secrète — obligatoire en production |
| `S3_CHEMIN` | booléen | `1` | Adresses « chemin » (`endpoint/bucket/clé`) |
| `ENVOI_MINUTES` | entier | `60` | Validité d'une URL d'envoi présignée |
| `LECTURE_MINUTES` | entier | `120` | Validité d'une URL d'affichage présignée |
| `PHOTO_MAX_MO` / `VIDEO_MAX_MO` | entier | `50` / `2048` | Taille maximale par fichier |
| `EXPORT_JOURS` | entier | `7` | Durée du lien de téléchargement du ZIP |

Signature S3 (SigV4) écrite avec `crypto` de Node : **aucune dépendance en plus de `pg`**. Côté seau : règle CORS (PUT/GET depuis `APP_URL`) et cycle de vie « annuler les envois multipart inachevés après 2 jours » (documentés dans le README).

**Réglages** (Atelier) : `signalements_masque` (3), `accueil_defaut` (mot d'accueil proposé).

## 5. Routes de l'API

| Méthode et adresse | Accès | Rôle |
| --- | --- | --- |
| `GET /api/evenements` · `POST /api/evenements` | organisateur | Mes événements · créer (`offre.limite evenements`) |
| `GET/PATCH/DELETE /api/evenements/:id` | propriétaire | Fiche, réglages, clore, supprimer (journalisé) |
| `POST /api/evenements/:id/premium` | propriétaire, `{ palier: 'premium' }` | Passer l'événement en Premium |
| `GET /api/evenements/:id/moderation` | propriétaire | Médias, messages, signalements, en attente |
| `PATCH /api/medias/:id` · `PATCH /api/messages/:id` | propriétaire | Masquer / valider |
| `POST /api/evenements/:id/export` · `GET …/export` | propriétaire | ZIP en tâche de fond · état et lien (journalisé) |
| `GET /api/e/:slug` | **public** + code | Titre, accueil, droits de l'événement (pour la page invité) |
| `POST /api/e/:slug/upload-url` | **public** + code | URL présignée (PUT simple, ou multipart avec une URL par morceau pour la **reprise**) |
| `POST /api/e/:slug/upload-fin` | **public** + code | Termine un envoi multipart |
| `POST /api/e/:slug/medias` | **public** + code | Enregistre après envoi (vérifie l'objet sur S3 : taille, type) |
| `GET /api/e/:slug/medias?apres=` | **public** + code (ou propriétaire) | Galerie et diaporama (nouveaux depuis `apres`), URLs de lecture présignées |
| `GET/POST /api/e/:slug/messages` | **public** + code | Livre d'or |
| `POST /api/e/:slug/signalements` | **public** + code | Signaler un média ou un message |

Routes **publiques** justifiées dans le README : les invités n'ont pas de compte ; chaque appel exige le code de l'événement (comparaison à temps constant, limite de requêtes du socle), refusé si l'événement est clos ou expiré.

## 6. Écrans

| Écran | Adresse | Accès | Contenu |
| --- | --- | --- | --- |
| Page invité | `#/e/:slug` | public, sans pub | Code (pré-rempli par le QR), prénom facultatif, « Ajouter des photos » (multiple), progression par fichier, reprise après coupure |
| Galerie | `#/e/:slug/galerie` | public | Grille de vignettes, visionneuse, signaler |
| Livre d'or | `#/e/:slug/livre` | public | Messages, écrire |
| Diaporama | `#/e/:slug/diaporama` | organisateur Premium, plein écran, sans pub | Fondu, nouveaux médias en direct, QR en coin |
| Mes événements (onglet) | `#/evenements` | organisateur | Liste, créer |
| Événement | `#/evenements/:id` | propriétaire | Réglages, lien, code, **QR à imprimer** (carte de table A6, SVG fait dans l'app, sans dépendance) |
| Modération | `#/evenements/:id/moderation` | propriétaire | En attente, signalés, tout ; masquer/valider |
| Téléchargement | `#/evenements/:id/telecharger` | propriétaire | Lancer le ZIP, état, lien |
| Offre (onglet), Compte (onglet) | `#/abonnement`, `#/compte` | socle | |

Livraison ensuite comme demandé : ZIP sans `node_modules` ni `.env`, `.env.example`, `atelier-app.json`, README, `store/`, et les sorties « Conforme » de `verifier-app.js` et `recette-app.js` (PostgreSQL 16 disponible ici pour la recette).
