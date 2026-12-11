# FlashEvent — cadrage avant développement (kit « App complète » 1.6.0)

> Code technique `flashevent`. « L'événement en un clin d'œil, toutes les photos en un lieu ». À valider avant toute ligne de code.

## 0. Points à trancher (ma proposition est appliquée si tu ne dis rien)

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| 1 | **Point de départ** | Ton cahier des charges est le même que celui d'Albumeo (événement, QR, envois invités, diaporama, modération, livre d'or, ZIP), déjà livré « Conforme » sur le kit 1.6.0, socle identique au kit. | Repartir du **code métier d'Albumeo v1.1** (S3 signé sans SDK, envoi en morceaux avec reprise, QR sans dépendance, ZIP en flux), renommé et habillé FlashEvent. Plus fiable et plus rapide qu'une réécriture. |
| 2 | **Stripe « paiement de l'événement »** | Le socle ne vend que des abonnements ; un paiement Stripe maison est interdit (règle 23). | Abonnement **Premium du socle**, et un événement créé ou passé en Premium pendant l'abonnement **reste Premium jusqu'à son expiration** (colonne `offre` figée) : « je paie un mois pour mon mariage » marche. |
| 3 | Rôles métier | ⟦Rôles métier⟧ non rempli. | **Aucun** : tout compte `utilisateur` organise ses propres événements ; les invités n'ont pas de compte (lien/QR + code). |
| 4 | Identité | Logo fourni en base64 (WebP 512). `univers.css` et `UNIVERS.md` fournis. | Icônes produites depuis ton logo sur fond plein `#1E3B81` ; `univers.css` et `UNIVERS.md` copiés tels quels ; `theme-color` `#1E3B81`. |
| 5 | Noms de colonnes | Ton modèle dit `compte`, `evenement`, `date`. | Convention du kit (§ 9) : `compte_id`, `evenement_id`, `date_le`. Colonnes ajoutées en *italique*. |
| 6 | Inscription | Les organisateurs créent leur compte eux-mêmes. | `INSCRIPTION_OUVERTE=1` chez l'hébergeur. |

## 1. Modèle de données

Socle inchangé (`utilisateurs`, `sessions`, `journal`, `reglages`, `jetons`, `abonnements`). Chaque table : `id uuid` (`gen_random_uuid()`), `cree_le`/`modifie_le timestamptz` + déclencheur `maj_modifie_le`, `comment on` en français.

**`evenements`** — un mariage, un anniversaire, un voyage

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | | utilisateurs, cascade | `(compte_id, date_le desc)` | Organisateur |
| titre | text 1–120 | oui | | | | | « Mariage de Léa et Hugo » |
| date_le | date | oui | | | | | Jour de l'événement |
| slug | text `^[a-z0-9-]{3,60}$` | oui | | oui | | (unique) | Adresse invité |
| code | text `^[A-Z2-9]{6}$` | oui | tiré au hasard | | | | Code imprimé sous le QR |
| expire_le | timestamptz | oui | date + durée du palier | | | oui | Fin de l'album (fichiers effacés) |
| offre | text check (`gratuit`,`premium`) | oui | `gratuit` | | | | Palier figé |
| *accueil* | text ≤ 500 | non | | | | | Mot d'accueil |
| *moderation* | text check (`apres`,`avant`) | oui | `apres` | | | | `avant` = visible après validation |
| *galerie_invites* | boolean | oui | true | | | | false = album privé |
| *archive_le* | timestamptz | non | | | | | Envois clos |

**`medias`** — une photo ou une vidéo

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| evenement_id | uuid | oui | | | evenements, cascade | `(evenement_id, cree_le desc)` + partiel `where not masque` | |
| invite_nom | text ≤ 60 | non | | | | | Prénom facultatif |
| chemin | text | oui | | oui | | (unique) | Clé S3 de l'original |
| type | text check (`photo`,`video`) | oui | | | | | |
| taille | bigint > 0 | oui | | | | | Octets |
| largeur, hauteur | integer > 0 | non | | | | | Pixels |
| masque | boolean | oui | false | | | | Masqué / en attente |
| *vignette*, *mime*, *duree_s*, *modere_le* | text, text, integer, timestamptz | mime oui | | | | | Vignette S3, type de fichier, durée vidéo, date de modération |

**`messages`** — livre d'or : `evenement_id` (cascade, index `(evenement_id, cree_le desc)`), `auteur` text 1–60, `texte` text 1–1000, *`masque`* boolean false.

***`signalements`*** — `media_id` / `message_id` (cascade, indexés, exactement l'un des deux), `motif` check (`choquant`,`prive`,`hors_sujet`,`autre`), `traite_le`. Au-delà du réglage `signalements_masque` (3), le contenu est masqué.

***`exports`*** — ZIP en tâche de fond : `evenement_id` (cascade), `demande_par` (utilisateurs, set null, indexé), `statut` check (`attente`,`en_cours`,`pret`,`erreur`), `chemin`, `taille`, `nb_fichiers`, `erreur`, `fini_le`, `expire_le`.

**RGPD** : `evenements.compte_id` → supprimer (tout suit en cascade, fichiers S3 purgés), conservation « jusqu'à l'expiration de l'album » ; `exports.demande_par` → anonymiser. Purge automatique des albums expirés.

## 2. Rôles et matrice des droits

| Action | Invité (code) | Organisateur Gratuit | Organisateur Premium | vip | admin |
| --- | --- | --- | --- | --- | --- |
| Créer un événement | – | 1 actif | illimité | illimité | illimité |
| Modifier, clore, changer le code, supprimer | – | ✓ | ✓ | ✓ | ✓ (tous) |
| QR et carte de table à imprimer | – | ✓ | ✓ | ✓ | ✓ |
| Envoyer des photos (originale, reprise) | ✓ | 150 / événement | illimité | illimité | illimité |
| Envoyer des vidéos | ✓ si événement Premium | – | ✓ **premium** | ✓ | ✓ |
| Galerie | ✓ sauf album privé | ✓ | ✓ | ✓ | ✓ |
| Diaporama en direct | – | – | ✓ **premium** | ✓ | ✓ |
| Masquer, réafficher, supprimer un contenu | – | ✓ | ✓ | ✓ | ✓ |
| Modération avant publication | – | – | ✓ **premium** | ✓ | ✓ |
| Signaler, livre d'or | ✓ | ✓ | ✓ | ✓ | ✓ |
| Album en ZIP | – | ✓ | ✓ | ✓ | ✓ |
| Conservation de l'album | | 1 mois | 12 mois | 12 mois | 12 mois |
| Comptes, réglages, données | – | – | – | – | ✓ (Atelier) |

## 3. Offre

| Palier | Pub | Limites | Avantages | Prix TTC |
| --- | --- | --- | --- | --- |
| `gratuit` | oui | 1 événement, 150 médias, 1 mois | Photos en qualité originale, galerie, livre d'or, ZIP, modération | 0 € |
| `premium` | non | 12 mois | Illimité, vidéos, diaporama en direct, modération avant publication, album 12 mois, sans pub | **9,99 €/mois · 74,99 €/an** (−37 %), sans essai |

`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0` à la livraison ; jamais de pub sur la page invité ni le diaporama.

## 4. Variables propres à l'app

`S3_ENDPOINT` (url, oblig. en prod), `S3_REGION` (`auto` pour R2, défaut `auto`), `S3_BUCKET` (oblig. en prod), `S3_CLE` et `S3_SECRET` (secrètes, oblig. en prod), `S3_CHEMIN` (1), `ENVOI_MINUTES` (60), `LECTURE_MINUTES` (120), `PHOTO_MAX_MO` (50), `VIDEO_MAX_MO` (2048), `EXPORT_JOURS` (7). Socle : `CSP_MEDIAS` = origine du seau, `INSCRIPTION_OUVERTE=1`. Réglages Atelier : `signalements_masque`, `accueil_defaut`. Cloudflare R2 par défaut (offre gratuite 10 Go, pas de frais de sortie), Scaleway possible sans changer le code.

## 5. Routes de l'API

| Route | Accès |
| --- | --- |
| `GET/POST /api/evenements` | organisateur (`offre.limite('evenements')`) |
| `GET/PATCH/DELETE /api/evenements/:id` | propriétaire (ou admin), suppression journalisée |
| `POST /api/evenements/:id/premium` | propriétaire, `{ palier: 'premium' }` |
| `GET /api/evenements/:id/moderation` · `PATCH/DELETE /api/medias/:id` · `PATCH /api/messages/:id` | propriétaire |
| `GET /api/evenements/:id/diaporama?apres=` | propriétaire, événement Premium |
| `POST/GET /api/evenements/:id/export` | propriétaire (ZIP en tâche de fond, journalisé) |
| `GET /api/e/:slug` | **public** + code |
| `POST /api/e/:slug/upload-url` · `/upload-reprise` | **public** + code : URL présignée (simple, ou morceaux pour la reprise) |
| `POST /api/e/:slug/medias` | **public** + code : enregistre après envoi (fichier vérifié sur S3) |
| `GET /api/e/:slug/medias?apres=` | **public** + code (galerie, diaporama) |
| `GET/POST /api/e/:slug/messages` · `POST /api/e/:slug/signalements` | **public** + code |

Routes publiques justifiées : les invités n'ont pas de compte ; code exigé (temps constant, 10 erreurs = 15 min d'attente), album expiré ou clos refusé.

## 6. Écrans

| Écran | Accès | Contenu |
| --- | --- | --- |
| Page invité « Envoyer » (`/invite.html?e=…&c=…`) | public, sans pub | Prénom facultatif, envoi multiple, progression, reprise |
| Galerie · Livre d'or | public | Grille, visionneuse, signaler · messages |
| Accueil organisateur (onglet Événements) | organisateur | Grand titre, **cercles** des événements + « Ajouter », **photos** récentes mises en avant |
| Événement · QR à imprimer | propriétaire | Réglages, lien, code, carte de table A6 |
| Modération · Téléchargement | propriétaire | En attente / signalés / tout · ZIP, état, lien |
| Diaporama plein écran | Premium, sans pub | Fondu, nouveautés en direct, QR en coin |
| Offre, Compte (onglets) | socle | |

Livraison : `flashevent/` (ZIP sans `node_modules` ni `.env`, README, `store/`, sorties « Conforme » de `verifier-app.js` et `recette-app.js`).
