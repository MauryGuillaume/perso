# FlashEvent

> **L'événement en un clin d'œil, toutes les photos en un lieu.** L'organisateur crée un événement et imprime le QR code sur les tables ; les invités
> envoient leurs photos et vidéos en qualité originale depuis le navigateur, sans compte ni application ; un diaporama
> en direct tourne sur un écran ; l'album complet se télécharge en ZIP.

Code technique `flashevent` · version 1.0.0 · kit « App complète » **1.6.0** (Node.js 18+, PostgreSQL, seule dépendance `pg`).

Identité : logo imposé (appareil photo et QR, fond plein `#1E3B81`) dans `public/icone*.{svg,png}` ; ambiance **Famille et souvenirs**,
couleurs `#1E3B81` / accent `#9E5711` (`public/univers.css` et `UNIVERS.md` fournis par l'Atelier, copiés tels quels). Accueil de
l'organisateur : grand titre, rangée de `cercles` (un par album, dernier « Ajouter »), dernières photos mises en avant (`photos`).

## Démarrer

```bash
npm install
cp .env.example .env     # DATABASE_URL, DB_CREER_BASE=1 en local, puis les variables S3 ci-dessous
npm start                # compte admin / adminadmin, à changer à la première connexion
```

## Stockage S3 (Scaleway ou Cloudflare R2)

Le serveur ne porte jamais les fichiers : il signe des adresses (AWS Signature V4, `app/s3.js`, sans SDK) et le
navigateur envoie et lit directement sur le seau.

1. Créer un seau **privé** (ex. `flashevent`), et une clé d'accès limitée à ce seau. Cloudflare R2 conseillé au départ
   (10 Go gratuits, aucun frais de sortie) ; Scaleway marche sans changer le code.
2. Variables : `S3_ENDPOINT` (`https://s3.fr-par.scw.cloud` ou `https://<compte>.r2.cloudflarestorage.com`),
   `S3_REGION` (`auto` pour R2, `fr-par` pour Scaleway), `S3_BUCKET`, `S3_CLE`, `S3_SECRET`, `S3_CHEMIN=1`.
3. **`CSP_MEDIAS`** (variable du socle depuis le kit 1.5) = l'origine du seau telle que le navigateur l'appelle, ex.
   `https://s3.fr-par.scw.cloud` (adresses « chemin »). Sans elle, la sécurité de la page bloque l'envoi et l'affichage.
4. Règle **CORS** du seau (sinon l'envoi en morceaux échoue) :

```xml
<CORSConfiguration><CORSRule>
  <AllowedOrigin>https://flashevent.ton-domaine.fr</AllowedOrigin>
  <AllowedMethod>PUT</AllowedMethod><AllowedMethod>GET</AllowedMethod>
  <AllowedHeader>*</AllowedHeader><ExposeHeader>ETag</ExposeHeader><MaxAgeSeconds>3000</MaxAgeSeconds>
</CORSRule></CORSConfiguration>
```

5. Cycle de vie conseillé : « annuler les envois multipart inachevés après 2 jours ».
6. `INSCRIPTION_OUVERTE=1` pour que les organisateurs créent leur compte eux-mêmes.

## Tables (`db/migrations/0001_init.sql`)

| Table | Contenu | Liens |
| --- | --- | --- |
| `evenements` | Titre, date, adresse (`slug`), code d'accès des invités, fin de l'album (`expire_le`), palier figé (`offre`), mot d'accueil, modération `apres`/`avant`, album privé, clôture des envois | `compte_id` → `utilisateurs` (cascade) |
| `medias` | Photo ou vidéo : clé S3 de l'original et de la vignette, type, taille, dimensions, durée, prénom de l'invité, masquée, modérée le | `evenement_id` → `evenements` (cascade) |
| `messages` | Livre d'or : auteur, texte, masqué | `evenement_id` (cascade) |
| `signalements` | Contenu signalé par un invité : motif, traité le | `media_id` ou `message_id` (cascade) |
| `exports` | ZIP de l'album : statut, clé S3, taille, nombre de fichiers, expiration du lien | `evenement_id` (cascade), `demande_par` → `utilisateurs` (set null) |

RGPD : un organisateur supprimé emporte ses événements ; les invités n'ont pas de compte, leurs prénoms, photos et
messages sont effacés avec l'album. Les albums expirés (et les fichiers des événements supprimés) sont effacés du
stockage par une purge toutes les 6 heures ; les ZIP échus aussi.

## Variables propres à l'app

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `S3_ENDPOINT` | | Adresse du stockage (obligatoire en production) |
| `S3_REGION` | `auto` | Région (`auto` pour R2, `fr-par` pour Scaleway) |
| `S3_BUCKET` | | Seau (obligatoire en production) |
| `S3_CLE` / `S3_SECRET` | | Clé d'accès, **secrètes** (obligatoires en production) |
| `S3_CHEMIN` | `1` | Adresses « chemin » (1) ou « hôte virtuel » (0) |
| `ENVOI_MINUTES` | `60` | Validité d'une adresse d'envoi |
| `LECTURE_MINUTES` | `120` | Validité d'une adresse d'affichage ou de téléchargement |
| `PHOTO_MAX_MO` / `VIDEO_MAX_MO` | `50` / `2048` | Taille maximale par fichier |
| `EXPORT_JOURS` | `7` | Durée du lien du ZIP |

Plus, dans le socle : `CSP_MEDIAS` et `INSCRIPTION_OUVERTE`. Réglages (Atelier › Réglages) :
`signalements_masque` (3 signalements masquent un contenu), `accueil_defaut`.

## Routes

| Route | Accès |
| --- | --- |
| `GET/POST /api/evenements` | organisateur (création limitée par `offre.limite('evenements')`) ; la liste renvoie aussi les 5 dernières photos pour l'accueil |
| `GET/PATCH/DELETE /api/evenements/:id` | propriétaire (ou admin) |
| `POST /api/evenements/:id/premium` | propriétaire, `{ palier: 'premium' }` |
| `GET /api/evenements/:id/moderation` · `PATCH/DELETE /api/medias/:id` · `PATCH /api/messages/:id` | propriétaire |
| `GET /api/evenements/:id/diaporama?apres=` | propriétaire, événement Premium |
| `POST/GET /api/evenements/:id/export` | propriétaire (ZIP préparé en tâche de fond, déposé sur S3) |
| `GET /api/e/:slug` | **public** + code |
| `POST /api/e/:slug/upload-url` | **public** + code : adresse présignée (simple ≤ 16 Mo, sinon en morceaux de 8 Mo) |
| `POST /api/e/:slug/upload-reprise` | **public** + code : morceaux déjà reçus et nouvelles adresses (reprise) |
| `POST /api/e/:slug/medias` | **public** + code : termine l'envoi, vérifie le fichier sur S3, enregistre |
| `GET /api/e/:slug/medias?apres=` | **public** + code (galerie, si l'album n'est pas privé) |
| `GET/POST /api/e/:slug/messages` · `POST /api/e/:slug/signalements` | **public** + code |

**Pourquoi des routes publiques** : les invités d'un mariage n'ont pas de compte et n'en créeront pas. Chaque route
`/api/e/:slug` exige le code de 6 caractères imprimé sous le QR (comparaison à temps constant, 10 erreurs par adresse
= 15 minutes d'attente, plus la limite de requêtes du socle), refuse un album expiré et, pour les envois, un événement
clos. Un envoi n'est enregistré que si le fichier existe sur le stockage, sous le dossier de cet événement, au bon
format et à la bonne taille. La page des invités est `/invite.html?e=<slug>&c=<code>` (`public/invite.js`), à part du
routeur du socle qui exige un compte.

## Rôles et droits

Rôles du socle `admin`, `vip`, `utilisateur` ; **aucun rôle métier** : tout compte organise ses propres événements.
Les droits d'un événement suivent **son palier figé** (`evenements.offre`), qui s'applique aussi à ses invités.

| Action | Invité (code) | Organisateur Gratuit | Organisateur Premium | vip | admin |
| --- | --- | --- | --- | --- | --- |
| Créer un événement | – | 1 actif | illimité | illimité | illimité |
| Modifier, clore, changer le code, supprimer | – | ✓ | ✓ | ✓ | ✓ (tous) |
| QR et carte de table | – | ✓ | ✓ | ✓ | ✓ |
| Envoyer des photos | ✓ | 150 / événement | illimité | illimité | illimité |
| Envoyer des vidéos | ✓ si événement Premium | – | ✓ | ✓ | ✓ |
| Galerie | ✓ sauf album privé | ✓ | ✓ | ✓ | ✓ |
| Diaporama en direct | – | – | ✓ | ✓ | ✓ |
| Masquer, réafficher, supprimer | – | ✓ | ✓ | ✓ | ✓ |
| Modération avant publication | – | – | ✓ | ✓ | ✓ |
| Signaler, livre d'or | ✓ | ✓ | ✓ | ✓ | ✓ |
| Album en ZIP | – | ✓ | ✓ | ✓ | ✓ |
| Conservation | | 1 mois | 12 mois | 12 mois | 12 mois |
| Comptes, réglages, données | – | – | – | – | ✓ (Atelier) |

## Offre

| Palier | Pub | Limites | Avantages | Prix TTC |
| --- | --- | --- | --- | --- |
| Gratuit | oui | 1 événement, 150 photos, 1 mois | Photos en qualité originale, galerie, livre d'or, ZIP, modération | 0 € |
| Premium | non | 12 mois | Illimité, vidéos, diaporama, modération avant publication | 9,99 €/mois · 74,99 €/an |

Un événement créé ou passé en Premium pendant l'abonnement **reste Premium jusqu'à son expiration**, même si
l'abonnement est résilié : c'est le « paiement de l'événement », sans autre paiement que celui du socle.
`PUB_ACTIVE=0` et `PAIEMENT_ACTIF=0` à la livraison. Pas de pub sur la page invité ni sur le diaporama.

## Fichiers de l'app

`app/app.js` (déclaration, routes, tâches de fond), `app/s3.js` (signature S3), `app/zip.js` (ZIP en flux, ZIP64 au
besoin), `db/migrations/0001_init.sql`, `public/app-ecrans.js` (organisateur), `public/invite.html` et `invite.js`
(invités), `public/qr.js` (QR code sans dépendance), `public/app.css`, `public/univers.css`, icônes.

## Recette

- `node outils/verifier-app.js` → **Conforme** (`recette/verifier-app.txt`)
- `node outils/recette-app.js postgres://…/postgres` → **Conforme**, 34 scénarios (`recette/recette-app.txt`)
- Stockage S3, envoi avec reprise, galerie, ZIP et diaporama : code repris tel quel d'Albumeo v1.1, testé de bout en bout
  avec un vrai serveur S3 et Chromium lors de cette livraison-là. Pour FlashEvent, à refaire une fois sur ton seau R2
  (envoi depuis un téléphone, coupure du réseau, ZIP).
