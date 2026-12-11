# Invento

« Tenez l'inventaire complet de chaque logement, même hors ligne. » L'inventaire d'un logement pour l'assurance : les
pièces, les objets avec photo, valeur, date d'achat, numéro de série et facture, le total par pièce et par logement
(valeur à neuf et valeur estimée après vétusté), un PDF horodaté, un export ZIP (PDF, photos, factures) pour
l'assureur, et une PWA qui marche hors ligne et envoie les modifications au retour du réseau. Relance annuelle
« mets à jour ton inventaire ».

App construite sur le kit « App complète » **1.6.0** de l'Atelier de Blocs (référence : `KIT.md` du kit). Univers
graphique « Famille » : `public/univers.css` et `UNIVERS.md`, copiés tels quels.

## Démarrer

```bash
npm install
cp .env.example .env     # remplir DATABASE_URL ; DB_CREER_BASE=1 sur ta machine ; INSCRIPTION_OUVERTE=1
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"   # CHIFFREMENT_CLE (conseillée)
npm start                # crée la base et les tables, puis http://localhost:3000
```

Première connexion : identifiant `admin`, mot de passe `adminadmin`, à remplacer immédiatement.
En production : `INSCRIPTION_OUVERTE=1` (chaque foyer crée son compte), `CHIFFREMENT_CLE`, le stockage S3 (`S3_*`)
et, pour la relance par e-mail, `BREVO_CLE` et `EMAIL_EXPEDITEUR`. Aucun service payant n'est obligatoire : sans S3
les fichiers restent dans PostgreSQL, sans Brevo la relance n'apparaît que dans l'app.

## Chiffrement (facultatif, signalé)

Avec `CHIFFREMENT_CLE` (32 octets en base64, 44 caractères), le serveur chiffre en **AES-256-GCM** avant d'écrire :
l'adresse et le numéro de contrat des logements (`v1:` + iv, tag, texte chiffré), et chaque photo, miniature et facture
(fichiers commençant par `INV1`), dans la base comme sur S3. Le fournisseur S3 ne voit que des octets chiffrés.

Sans clé, l'app marche mais **le signale** : avertissement au démarrage dans le journal du serveur, mention
« ⚠️ chiffrement pas activé » à côté des champs d'adresse dans l'app (« 🔒 chiffrés » quand la clé est là), et l'écran
État de l'Atelier montre la variable « absente » (le socle n'a pas d'emplacement pour un message propre à l'app).

**Ne perds pas la clé et ne la change pas** : les données chiffrées avec elle deviennent illisibles sans elle. Garde-en
une copie hors de l'hébergeur (gestionnaire de mots de passe). Ce qui a été enregistré sans clé reste lisible si on
l'ajoute ensuite ; les nouvelles données sont chiffrées.

## Stockage des photos et factures

- **S3** (Scaleway Object Storage ou OVHcloud Object Storage, ou tout S3 compatible) quand `S3_POINT`, `S3_SEAU`,
  `S3_CLE_ACCES` et `S3_CLE_SECRETE` sont remplies. Crée un bucket **privé** (aucun accès public : les fichiers passent
  toujours par l'API, qui vérifie le compte). Exemples : Scaleway `S3_POINT=https://s3.fr-par.scw.cloud`,
  `S3_REGION=fr-par` ; OVHcloud `S3_POINT=https://s3.gra.io.cloud.ovh.net`, `S3_REGION=gra`. Signature SigV4 écrite
  avec `crypto` de Node, adresses « path style », aucune dépendance.
- **PostgreSQL** sinon : colonnes `contenu` et `miniature` (bytea) de `fichiers`, masquées dans l'Atelier.

Les photos sont réduites dans le navigateur (1600 px, JPEG) avec une miniature de 400 px ; une facture (PDF, JPEG, PNG,
type contrôlé sur le contenu) fait au plus `FICHIER_MO` Mo. Quand un fichier est supprimé (objet, pièce, logement ou
compte), un déclencheur l'inscrit dans `fichiers_a_purger` et la tâche quotidienne l'efface de S3.

## Tables

Toutes : `id uuid`, `cree_le`, `modifie_le` (déclencheur), une clé étrangère indexée par lien, `check` pour les
valeurs fermées et les longueurs, montants en centimes (`integer`, `bigint` pour les totaux), dates en `date` /
`timestamptz`, `comment on` en français. Supprimer un compte efface tout en cascade.

| Table | Rôle |
| --- | --- |
| `logements` | `compte_id`, nom, adresse (chiffrée), statut (`locataire`, `proprietaire`, `autre`), assureur, numéro de contrat (chiffré), `relance_le` (dernière relance envoyée) |
| `pieces` | `logement_id`, nom, `ordre` (index `logement_id, ordre`) |
| `objets` | `piece_id`, nom, catégorie (12 valeurs, avec leur vétusté), `valeur_cts` (valeur à neuf unitaire), `quantite`, `date_achat`, `numero_serie`, description |
| `fichiers` | `objet_id`, `type` (`photo`, `facture`), `chemin` et `chemin_miniature` (clés S3), `taille`, `mime`, `nom_fichier`, `ordre`, `contenu` et `miniature` (bytea, sans S3, masqués) |
| `fichiers_a_purger` | Clés S3 à effacer, remplie par déclencheur à la suppression d'un fichier |
| `exports` | Chaque PDF ou ZIP produit : `logement_id`, type, **empreinte SHA-256**, nombre d'objets, total : la preuve d'horodatage |
| `preferences` | Relance par e-mail (oui par défaut), `jeton_arret` du lien de désinscription (masqué) |
| `utilisateurs`, `sessions`, `journal`, `reglages`, `jetons`, `abonnements` | Socle du kit |

Écarts avec le modèle donné : noms du kit (`compte_id`, `logement_id`, `piece_id`, `objet_id`), colonnes ajoutées
(statut, assureur, contrat, relance ; quantité et description ; miniature, mime, nom et ordre des fichiers), trois
tables techniques (`fichiers_a_purger`, `exports`, `preferences`).

## Valeur estimée (vétusté)

`valeur à neuf × quantité × max(plancher, 1 − taux annuel × années depuis l'achat)`, par catégorie : high-tech 20 %/an
(plancher 20 %), vêtements 25 % (10 %), linge 15 % (10 %), sport 15 % (20 %), électroménager, mobilier, cuisine,
outillage, autre 10 % (20 %), instruments 5 % (40 %), bijoux et art 0 %. Indicatif : le PDF rappelle que le contrat
d'assurance fixe la vraie grille.

## Variables propres à l'app

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `CHIFFREMENT_CLE` | | Clé AES-256 en base64, secrète, facultative mais conseillée (voir plus haut) |
| `S3_POINT` | | Adresse du stockage S3 ; vide = fichiers dans PostgreSQL |
| `S3_REGION` | `fr-par` | Région S3 |
| `S3_SEAU` | | Nom du bucket (privé) |
| `S3_CLE_ACCES` | | Access key S3 |
| `S3_CLE_SECRETE` | | Secret key S3, secrète |
| `FICHIER_MO` | `10` | Taille maximale d'une facture, en Mo |
| `BREVO_CLE` | | Clé API Brevo, secrète ; vide = relance seulement dans l'app |
| `EMAIL_EXPEDITEUR` | | Adresse d'envoi validée chez Brevo |
| `EMAIL_EXPEDITEUR_NOM` | `Invento` | Nom affiché de l'expéditeur |
| `RELANCE_MOIS` | `12` | Mois sans mise à jour avant la relance |

Réglage (Atelier › Réglages) : `mention_pdf`, la phrase en bas du PDF. Toutes les variables : `.env.example`.

## PDF horodaté et ZIP

`GET /api/logements/:id/inventaire.pdf` (`?photos=0` sans vignettes) produit un PDF A4 écrit sans dépendance : en-tête,
titulaire, adresse, assureur, totaux, une section par pièce (vignette, nom, catégorie, n° de série, date d'achat,
quantité, valeur à neuf, valeur estimée), total du logement, pied « page x/n » avec la référence. Son empreinte SHA-256
est enregistrée dans `exports` avec la date et l'heure ; l'écran Export recalcule dans le navigateur l'empreinte d'un
fichier choisi et dit s'il correspond à un inventaire produit par Invento, et à quelle date.

`GET /api/logements/:id/export.zip` (**Premium**) contient `inventaire.pdf`, `photos/<pièce>/<objet>.jpg` et
`factures/<pièce>/<objet> - <nom>.pdf`, déchiffrés ; l'empreinte du ZIP est aussi enregistrée.

## Hors ligne

Le service worker garde l'app ; `public/app-ecrans.js` garde les données du compte dans IndexedDB et enregistre chaque
modification faite sans réseau dans une file. Un bandeau l'indique : « Hors ligne : tes N modifications seront
envoyées à la prochaine connexion ». Au retour du réseau, la file est rejouée dans l'ordre puis `GET /api/synchro`
recharge tout. Les identifiants sont créés sur l'appareil (`crypto.randomUUID`) et les créations sont idempotentes :
un envoi rejoué ne crée pas de doublon. Les photos prises hors ligne partent avec la file. La déconnexion et la
suppression du compte effacent les données locales.

## Routes de l'API

Toutes demandent un compte, sauf mention ; chaque compte ne voit que ses logements (404 sinon).

| Méthode | Adresse | Rôle |
| --- | --- | --- |
| GET | `/api/synchro` | Tout le compte en une fois (logements, pièces, objets, fichiers sans contenu), pour le hors ligne |
| GET, POST | `/api/logements` | Liste avec totaux ; création (pièces proposées, `id` facultatif), limite `logements` |
| GET, PUT, DELETE | `/api/logements/:id` | Fiche avec pièces et totaux ; modification ; suppression (tout ce qu'il contient) |
| GET, POST | `/api/pieces` (`?logement=`) | Pièces d'un logement ; ajout |
| PUT, DELETE | `/api/pieces/:id` | Renommer, réordonner ; supprimer |
| GET, POST | `/api/objets` (`?piece=`) | Objets d'une pièce ; ajout, limite `objets` |
| GET, PUT, DELETE | `/api/objets/:id` | Fiche avec fichiers ; modification (déplacer de pièce) ; suppression |
| POST | `/api/objets/:id/fichiers` | Photo (limite `photos`) ou facture (**Premium**), en base64 dans le JSON |
| GET, DELETE | `/api/fichiers/:id` (`?miniature=1`) | Le fichier déchiffré ; suppression |
| GET | `/api/logements/:id/inventaire.pdf` | PDF horodaté |
| GET | `/api/logements/:id/export.zip` | ZIP, **Premium** (`{ palier: 'premium' }`) |
| GET | `/api/logements/:id/exports` | Historique des PDF et ZIP avec empreintes |
| GET, PUT | `/api/preferences` | Relance par e-mail |

### Route publique (sans compte), justifiée

| Adresse | Pourquoi |
| --- | --- |
| `POST /api/relance/arret` | Désinscription en un clic depuis le lien de chaque e-mail de relance (obligation des e-mails automatiques). Le jeton aléatoire de 192 bits du compte ne permet rien d'autre que couper la relance ; il est après `#` dans `/arret.html#<jeton>`, donc absent des journaux et du Referer |

## Écrans

Onglets **Accueil · Export · Compte**. Accueil (`#/accueil` : cercles des logements et « Ajouter », relance, chiffres,
« Tes objets les plus précieux » en photos), nouveau logement (pièces à cocher), logement (`#/logements/:id` : totaux,
pièces triables, PDF), pièce (`#/pieces/:id` : « Ajouter un objet en photo », grille), objet (`#/objets/:id` : photos,
valeur, vétusté, factures), Export (`#/export` : PDF avec ou sans photos, ZIP, vérification d'empreinte, historique,
relance annuelle). Écrans Compte, Abonnement et Dépannage du socle.

## Rôles et matrice des droits

Rôles du socle seulement : `admin`, `vip`, `utilisateur`. **Aucun rôle métier.** Pas de double authentification
dans la 1.0.0 (le socle ne la propose pas ; elle demanderait de modifier `noyau/`).

| Action | utilisateur Gratuit | utilisateur Premium | vip | admin |
| --- | --- | --- | --- | --- |
| Logements, pièces, objets : voir, créer, modifier, supprimer | ✅ 1 logement, 20 objets | ✅ illimité | ✅ illimité | ✅ les siens ; tout depuis l'Atelier |
| Photos d'un objet | ✅ 1 | ✅ 6 | ✅ 6 | ✅ |
| Factures et justificatifs | ❌ → **Premium** | ✅ | ✅ | ✅ |
| PDF horodaté, vérification d'empreinte | ✅ | ✅ | ✅ | ✅ |
| Export ZIP | ❌ → **Premium** | ✅ | ✅ | ✅ |
| Hors ligne, relance annuelle | ✅ | ✅ | ✅ | ✅ |
| Supprimer son compte et toutes ses données | ✅ | ✅ | ✅ | sauf dernier admin |
| Comptes, réglages, données, RGPD, journal | ❌ | ❌ | ❌ | ✅ |

## Offre

| Palier | Pub | Limites | Avantages | Prix TTC |
| --- | --- | --- | --- | --- |
| Gratuit | oui (bandeau du socle ; `PUB_ACTIVE=0` par défaut) | 1 logement, 20 objets, 1 photo par objet | Pièces et objets avec photo, totaux et vétusté, PDF horodaté, hors ligne | 0 € |
| Premium | non | 6 photos par objet | Logements et objets illimités, factures, export ZIP, sans publicité | 1,99 €/mois ou 14,99 €/an, essai 7 jours |

Paiement éteint (`PAIEMENT_ACTIF=0`) : l'écran Abonnement affiche « Bientôt disponible » ; les comptes vip et les
abonnements offerts depuis l'Atelier marchent déjà. Aucun SDK de pub ou de paiement.

## RGPD

`logements` (et tout ce qui en dépend : pièces, objets, fichiers, exports) et `preferences` sont supprimés avec le
compte (Atelier › RGPD ou « Supprimer mon compte ») ; les fichiers S3 correspondants sont effacés par la tâche
quotidienne.

## Recette

```bash
npm run verifier                                                 # Conforme
npm run recette -- postgres://postgres@localhost:5432/postgres   # Conforme
```

Sorties dans `RECETTE.txt`.

## Stores

Fiche : `store/store.json` (identifiant `fr.techview.invento`, catégorie Maison). À compléter : les ⟦…⟧ (éditeur,
adresse en ligne, hébergeur, stockage S3, contact). `node outils/store-app.js` régénère le dossier `store/` et les pages
publiques ; `node outils/store-visuels.js postgres://…/postgres` les icônes, la bannière et les captures.
