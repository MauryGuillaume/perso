# Urbanio

« Votre ville, votre propre terrain d'aventures. » N'importe qui crée en 30 minutes un jeu de piste dans son quartier :
étapes placées sur la carte, énigmes, indices payés en points, validation par GPS (ou par photo en Premium). Les équipes
rejoignent la partie **sans compte** avec un code, l'organisateur suit le classement en direct. Les parcours se partagent
par code, dans un cercle (école, famille, office de tourisme) ou en public, où les joueurs les notent. Mode anniversaire
d'enfant : 6 étapes toutes prêtes, diplôme à imprimer ou lot à réclamer à l'arrivée.

App construite sur le kit « App complète » **1.7.0** de l'Atelier de Blocs (référence : `KIT.md` du kit). Charte : ambiance
Famille et souvenirs (`public/univers.css`, `UNIVERS.md`), logo fourni (`public/icone*`). Carte : Leaflet 1.9.4
(`public/vendor/leaflet`, licence BSD-2) et Plan IGN de la Géoplateforme (gratuit, sans clé).

## Démarrer

```bash
npm install
cp .env.example .env     # remplir DATABASE_URL ; DB_CREER_BASE=1, INSCRIPTION_OUVERTE=1, APPAREIL_PERMIS=geolocation
                         # et CSP_MEDIAS=https://data.geopf.fr sur ta machine
npm start                # crée la base et les tables, puis http://localhost:3000
```

Première connexion : identifiant `admin`, mot de passe `adminadmin`, à remplacer immédiatement. Le socle demande ensuite
une question secrète (mot de passe oublié sans e-mail).

La géolocalisation du navigateur ne marche qu'en **https** (ou sur `localhost`) : en ligne, l'app doit avoir son certificat
(Render le fournit).

## Mise en ligne à 0 € (Render + Neon + Cloudflare R2, région Europe)

| Variable chez l'hébergeur | Valeur |
| --- | --- |
| `APP_ENV` | `production` |
| `APP_URL` | `https://urbanio.onrender.com` (ou ton domaine) |
| `DATABASE_URL` | URL Neon (région **Frankfurt**, `eu-central-1`) |
| `DB_SSL` | `1` |
| `DB_CREER_BASE` | `0` |
| `ADMIN_API_KEY` | générée par l'Atelier (Gestion › Générer une clé) |
| `INSCRIPTION_OUVERTE` | **`1`** : chacun crée son compte pour faire ses parcours |
| `APPAREIL_PERMIS` | **`geolocation`** : sans elle, le navigateur refuse la position et aucune étape ne se valide |
| `CSP_MEDIAS` | **`https://data.geopf.fr,https://<compte>.r2.cloudflarestorage.com`** : la carte et les photos |
| `S3_ENDPOINT`, `S3_SEAU`, `S3_CLE`, `S3_SECRET` | Cloudflare R2 (photos des étapes photo, Premium) ; vides = pas d'étape photo |
| `ORIGINES` | `capacitor://localhost,https://localhost` (app mobile) |
| `JETON_SECRET` | 32 caractères aléatoires (app mobile, connexion par jetons) |

Cloudflare R2 : crée un seau (juridiction **UE**), une clé d'API « lecture et écriture d'objets » limitée à ce seau, et
une règle CORS sur le seau : origine `APP_URL`, méthodes `PUT` et `GET`, en-tête `Content-Type`. Les photos partent du
téléphone directement vers R2 (adresse signée valable `PHOTO_MINUTES`), jamais par le serveur.

Render : service web **Frankfurt**, commande `npm start`. L'offre gratuite s'endort après 15 min : le premier appel prend
~30 s. La purge quotidienne (parties oubliées, photos de plus de 30 jours, parties de plus de 12 mois) se fait au réveil.

## Tables

| Table | Rôle | Lien vers `utilisateurs` |
| --- | --- | --- |
| `groupes` | Cercles (ton modèle « groupes ») : nom, code d'invitation à 8 caractères | `proprietaire_id` set null (rgpd : anonymiser) |
| `membres` | Compte membre d'un cercle, rôle `animateur` (coédite et invite) ou `membre` (lance les parcours) | `compte_id` cascade |
| `parcours` | Ton modèle « jeu_de_piste_urbain » : titre, présentation, ville, mode `classique` / `anniversaire` (prénom, âge, diplôme, lot), statut `brouillon` / `pret` / `public` / `retire`, code de partage à 6 caractères, note moyenne, point de départ | `auteur_id` set null (rgpd : anonymiser) |
| `etapes` | Étape d'un parcours : ordre, titre, énigme, réponse, position (`numeric(9,6)`), rayon (15 à 200 m), validation `gps` / `photo`, affichage `point` / `zone` / `cache`, points | |
| `indices` | 3 indices au plus par étape, avec leur coût en points | |
| `parties` | Partie lancée d'un parcours : code à 6 caractères (unique parmi les parties non terminées), statut `attente` / `en_cours` / `terminee`, nombre d'équipes | `organisateur_id` cascade |
| `equipes` | Équipe **sans compte** : nom, emblème emoji, empreinte sha256 du jeton gardé par le téléphone, points, étape en cours | |
| `validations` | Étape validée par une équipe : mode `gps` / `photo` / `organisateur`, **distance et précision seulement** (jamais la position), clé de la photo, statut | |
| `indices_utilises` | Indices achetés par les équipes (coût figé à l'achat) | |
| `notes` | Note de 1 à 5 étoiles d'un parcours public | `compte_id` cascade |
| `signalements` | Signalement d'un parcours public (DSA) : motif, détail, décision motivée du modérateur | `auteur_id` set null (rgpd : anonymiser), `traite_par` set null |
| `utilisateurs`, `sessions`, `jetons`, `abonnements`, `journal`, `reglages` | Socle du kit (avec la question secrète, kit 1.6.1) | |

Classement et points sont recalculés à chaque validation (validations retenues moins indices achetés). Suppression du
compte depuis l'app : cercles et parcours publics restent, sans auteur ; parcours privés sans partie effacés par la purge.

## Variables propres à l'app (`app/app.js → variables`)

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `TUILES_URL` | Plan IGN (WMTS Géoplateforme) | Adresse des tuiles avec `{z}`, `{x}`, `{y}` ; son origine va dans `CSP_MEDIAS` |
| `TUILES_ATTRIBUTION` | `© IGN – Géoplateforme` | Mention des sources sur la carte |
| `TUILES_ZOOM_MAX` | `19` | Zoom maximal |
| `S3_ENDPOINT`, `S3_REGION` (`auto`), `S3_SEAU`, `S3_CLE` (secret), `S3_SECRET` (secret) | vides | Stockage des photos (Cloudflare R2 ou tout S3) |
| `PHOTO_MINUTES` | `15` | Validité des adresses signées d'envoi et d'affichage des photos |
| `CLASSEMENT_RAFRAICHIR_S` | `10` | Secondes entre deux rafraîchissements du jeu et du suivi (0 = jamais) |

Réglages (Atelier › Gestion › Réglages) : précision GPS exigée (50 m), rayon du mode anniversaire (40 m), conservation des
photos (30 jours) et des parties (12 mois), publication `directe`.

## Routes de l'API

Toutes demandent un compte connecté, sauf celles marquées **public**.

| Méthode et adresse | Ce qu'elle fait |
| --- | --- |
| `GET /api/accueil` | Mes parcours (cercles de l'accueil), parties en cours, dernières photos, nombre de signalements ouverts (modérateur) |
| `GET /api/carte` **public** | Adresse des tuiles, mention et zoom maximal de la carte |
| `GET`, `POST /api/parcours` | Mes parcours et ceux de mes cercles ; créer (le mode anniversaire place 6 étapes autour du point choisi) |
| `GET /api/parcours/code/:code` | Ouvrir un parcours prêt ou public reçu par son code |
| `GET`, `PATCH`, `DELETE /api/parcours/:id` | Lire (réponses et indices cachés à qui n'édite pas), modifier, publier (`statut`), archiver |
| `POST /api/parcours/:id/copier` | Copier un parcours public, de son cercle ou reçu par code |
| `POST /api/parcours/:id/etapes`, `PATCH`, `DELETE …/etapes/:etape`, `POST …/etapes/ordre` | Étapes : ajouter (limite du palier), modifier, déplacer, supprimer, réordonner |
| `PUT /api/etapes/:id/indices` | Les 3 indices d'une étape |
| `GET /api/publics` | Parcours publics : mieux notés, près de moi (`lat`, `lng`), nouveaux, recherche par ville ou titre |
| `PUT /api/parcours/:id/note`, `POST /api/parcours/:id/signalement` | Noter un parcours public ; le signaler |
| `GET /api/moderation`, `PATCH /api/signalements/:id` | **moderateur** : signalements ; retirer le parcours ou rejeter, avec une décision motivée (journal) |
| `GET`, `POST /api/parties`, `GET`, `PATCH /api/parties/:id` | Mes parties ; lancer (limites `parties_en_cours`, `equipes`) ; suivi en direct ; départ et fin |
| `PATCH /api/validations/:id`, `POST /api/parties/:id/equipes/:equipe/valider` | Organisateur : refuser une photo ; valider à la main l'étape d'une équipe (GPS capricieux) |
| `GET /api/jeu/:code` **public** | Présentation de la partie et emblèmes libres, pour rejoindre |
| `POST /api/jeu/:code/equipes` **public** | Créer son équipe : renvoie le jeton d'équipe (seule son empreinte est en base) |
| `POST /api/jeu/etat` **public** | État du jeu pour l'équipe du jeton : étape, indices, distance calculée (non gardée), classement |
| `POST /api/jeu/indice`, `/api/jeu/photo-url`, `/api/jeu/valider` **public** | Acheter un indice ; adresse signée d'envoi de la photo ; valider l'étape (GPS ou photo) |
| `GET`, `POST /api/cercles`, `POST /api/cercles/rejoindre`, `GET`, `PATCH /api/cercles/:id`, `PATCH`, `DELETE /api/cercles/:id/membres/:compte` | Cercles : créer (limite du palier), rejoindre par code, nouveau code, fermer, rôles, retirer, quitter |

**Pourquoi des routes publiques (règle 13).** Les équipes jouent **sans compte** (décision du cadrage) : un téléphone par
équipe, sans inscription, pour que des enfants, une classe ou des touristes puissent jouer tout de suite. Les routes
`/api/jeu/*` sont donc publiques mais jamais ouvertes : rejoindre exige le code de la partie (6 caractères, 32⁶ ≈ 1 milliard
de valeurs, limité par le socle à `REQUETES_PAR_MINUTE` par adresse IP, et seulement tant que la partie n'est pas terminée et
pas complète) ; tout le reste exige le jeton de l'équipe (32 octets aléatoires, envoyé dans le corps d'une requête POST,
jamais dans l'adresse ; la base n'en garde que l'empreinte sha256). Une équipe ne voit que sa partie, et jamais les réponses.
`GET /api/carte` ne renvoie que l'adresse publique des tuiles. Les écrans correspondants (`#/jouer`, `#/jouer/:code`,
`#/jeu`, `#/jeu/fin`) sont déclarés `role: 'public'` (kit 1.6.1).

## Rôles et matrice des droits

| Action | `utilisateur` (Gratuit) | `utilisateur` (Premium) | `vip` | `moderateur` | `admin` |
| --- | --- | --- | --- | --- | --- |
| Créer des parcours | 3 | illimité | illimité | selon son palier | illimité |
| Étapes par parcours | 6 | 40 | 40 | selon son palier | 40 |
| Validation par photo | — | ✓ | ✓ | selon son palier | ✓ |
| Équipes par partie | 2 | 20 | 20 | selon son palier | 20 |
| Parties en même temps | 1 | 5 | 5 | selon son palier | 5 |
| Cercles créés | 1 | illimité | illimité | selon son palier | illimité |
| Rejoindre un cercle, jouer, noter, signaler, copier | ✓ | ✓ | ✓ | ✓ | ✓ |
| Modifier un parcours | auteur ou animateur du cercle | idem | idem | idem | tous |
| Traiter les signalements, retirer un parcours public | — | — | — | ✓ | ✓ |
| Comptes, réglages, dépannage (Atelier) | — | — | — | — | ✓ |
| Publicité | bandeau (si `PUB_ACTIVE=1`) | aucune | aucune | selon son palier | aucune |

Les équipes n'ont pas de compte : elles n'ont accès qu'à leur partie, par leur jeton.

## Offre (`app/app.js → offre`)

| Palier | Prix TTC | Limites | Avantages |
| --- | --- | --- | --- |
| `gratuit` | 0 € | 3 parcours, 6 étapes par parcours, 1 partie à la fois, 2 équipes, 1 cercle ; publicité | Éditeur sur carte, énigmes et indices, validation GPS, partage par code, parcours publics, mode anniversaire |
| `premium` | 5 €/mois ou 45 €/an (−25 %), essai 7 jours | 40 étapes, 20 équipes, 5 parties à la fois | Parcours et cercles illimités, validation par photo, sans publicité |

Pub et paiement viennent du socle et restent éteints (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`).

## Contrôles

```bash
node outils/verifier-app.js                          # « Conforme »
node outils/recette-app.js postgres://…/postgres     # « Conforme »
node outils/store-app.js                             # dossier store/ et pages publiques
node outils/store-visuels.js postgres://…/postgres    # icônes, bannière, captures
```
