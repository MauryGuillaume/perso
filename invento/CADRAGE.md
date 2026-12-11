# Invento — cadrage avant développement (kit « App complète » 1.6.0)

> Code technique `invento`. « Tenez l'inventaire complet de chaque logement, même hors ligne ». À valider avant toute ligne de code.
> Les points **❓** attendent ta décision ; sans réponse, je pars sur ma proposition.
> **Validé le 03/12/2026.** Décisions : 1 oui, avec un bandeau et une icône « Hors ligne : tes modifications seront envoyées à la prochaine connexion » ;
> 2 réexpliqué (fichiers chiffrés par le serveur puis déposés sur S3, ou en base sans S3) ; 3 chiffrement **facultatif** et **bien signalé** ;
> 4 pas de 2FA en 1.0.0 ; 5 tout le prévu en 1.0.0 ; 6 offre validée avec **20 objets** en Gratuit ; 7 vétusté et empreinte validées.
> Kit utilisé : `atelier-blocs/kits/app-complete/` du dossier partagé (`kit.json` 1.6.0 ; l'archive `app-complete-v1.6.0.zip` elle-même n'y est pas, mais c'est le même contenu).

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Hors ligne** (dans l'accroche) | Au démarrage, `public/noyau.js` (intouchable) appelle `/api/session` : sans réseau, l'app s'arrête sur « Connexion impossible ». Et `sw.js` ne doit jamais mettre l'API en cache (règle 19). | Une **couche hors ligne dans `app-ecrans.js`** : elle garde la dernière session et l'inventaire du compte dans IndexedDB, répond aux lectures sans réseau, met les modifications en file (identifiants UUID créés sur l'appareil) et les photos en attente, puis rejoue tout au retour du réseau. Conflit : la dernière modification gagne. Pastille « Hors ligne · 3 modifications en attente ». PDF et ZIP demandent le réseau. Tout est effacé de l'appareil à la déconnexion. Pour tous les paliers. |
| ❓2 | **Stockage des photos et factures** | S3 demandé (Scaleway, OVHcloud) ; une seule dépendance permise (`pg`). | Le **serveur porte les fichiers** : signature S3 (SigV4) écrite avec `crypto` de Node, sans dépendance. Chaque fichier est **chiffré (AES-256-GCM) avant d'aller sur S3** : l'hébergeur du stockage ne peut rien lire. L'écran les affiche par `GET /api/fichiers/:id` (droits vérifiés à chaque fois), donc pas d'URL présignée ni de `CSP_MEDIAS`. Photos réduites dans le navigateur (1 600 px + miniature 400 px, JPEG). **Sans S3 configuré** (poste de dev, recette), les fichiers vont en base (`bytea`, masqué dans l'Atelier). |
| ❓3 | **Chiffrement** (point d'attention) | Adresse + liste d'objets de valeur. | En base, **adresse et n° de contrat chiffrés** (AES-256-GCM, clé `CHIFFREMENT_CLE`) : dans l'Atelier, ils apparaissent illisibles. Fichiers chiffrés (point 2). Noms et valeurs des objets en clair (il faut les additionner et les trier). ⚠️ Clé perdue = adresses et fichiers perdus : elle se sauvegarde à part. |
| ❓4 | **Double authentification** | Le socle n'en a pas, et la connexion se fait dans `noyau/comptes.js` et `public/noyau.js`, que je ne dois pas toucher. | **Pas de 2FA en 1.0.0** ; je rédige la demande d'évolution du kit (code TOTP à la connexion, dans le socle, pour toutes tes apps). Sinon : un code TOTP demandé seulement avant l'export PDF/ZIP (faisable dans l'app, mais ce n'est pas une vraie 2FA de connexion). |
| ❓5 | **Périmètre de la 1.0.0** | Tu cites une « première version » (pièces, objets avec une photo, total, PDF) et des fonctions « prévues ». | **Tout le prévu dès la 1.0.0** : factures, n° de série, vétusté, ZIP, hors ligne. Le modèle de données les porte déjà et l'accroche promet le hors ligne. |
| ❓6 | **Offre** (non donnée) | Usage ponctuel : il faut que le Gratuit suffise pour essayer et que le Premium serve le jour du sinistre. | Voir § 3 : Gratuit = 1 logement, 20 objets, 1 photo par objet, PDF ; Premium = illimité, 6 photos, factures, ZIP, 1,99 €/mois ou 14,99 €/an. |
| ❓7 | **Vétusté simple** | Aucune grille donnée. | Taux annuel par catégorie, avec un plancher (§ 1, `objets.categorie`). Valeur actuelle = valeur × max(plancher, 1 − taux × années depuis l'achat). Affichée « estimation indicative, votre contrat fixe la vraie grille ». |
| ❓8 | **Relance annuelle** | Il faut un moyen d'envoi. | Carte sur l'accueil quand l'inventaire n'a pas bougé depuis `RELANCE_MOIS` (12) ; **e-mail facultatif via Brevo** (offre gratuite) si `BREVO_CLE` est remplie, une fois par an et par logement, lien « ne plus recevoir ». Sans clé : seulement la carte. |
| ❓9 | **Horodatage du PDF** | « PDF horodaté ». | Date et heure de création + **empreinte SHA-256** imprimées en pied de page, et gardées dans la table `exports` : l'app peut prouver plus tard qu'un PDF est bien sorti d'elle à cette date. Ce n'est pas un horodatage qualifié eIDAS (service payant). |
| 10 | Noms de colonnes | Ton modèle dit `compte`, `logement`, `piece`, `objet`. | Convention du kit (§ 9), comme pour Animauz : `compte_id`, `logement_id`, `piece_id`, `objet_id`. Je garde **`valeur_cts` en centimes (integer)** comme dans ton modèle (exact, accepté par la règle 11). Colonnes ajoutées *en italique*. |
| 11 | Rôles métier | ⟦Rôles métier⟧ non rempli. | **Aucun** : chaque compte gère ses logements. |
| 12 | Suppression | Le kit préfère archiver. | Pièces et objets **supprimés pour de vrai** (avec confirmation) : c'est l'inventaire privé de la personne. Les fichiers partent du stockage par une file d'attente (`fichiers_a_purger`), suppression du compte comprise. |
| 13 | Identité | Logo WebP en base64, pas de dossier `identite/` dans le dossier partagé. | Je décode le WebP et produis `icone.svg` (image intégrée sur fond `#0E4856`) et les PNG 512 / 192 / 180. `univers.css` et `UNIVERS.md` recopiés tels quels de l'annexe. |
| 14 | Inscription | Locataires et propriétaires créent leur compte seuls. | `INSCRIPTION_OUVERTE=1` chez l'hébergeur (variable du socle). |

## 1. Modèle de données

Tables du socle inchangées. Toutes les tables de l'app : `id uuid primary key default gen_random_uuid()` (l'id peut aussi venir de l'appareil, pour le hors ligne), `cree_le timestamptz not null default now()`, `modifie_le` + déclencheur `maj_modifie_le` (sauf tables en ajout seul), `comment on` en français. Suppression d'un compte → tout part en **cascade**.

### `logements` — un logement inventorié

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | | utilisateurs, cascade | `(compte_id)` | Propriétaire de l'inventaire |
| nom | text (1–80) | oui | | | | | « Appartement Lyon » |
| adresse | text (≤ 2 000) | non | | | | | **Chiffrée** (`v1:` + AES-256-GCM), illisible dans l'Atelier |
| *statut* | text check (`locataire`,`proprietaire`,`autre`) | oui | `locataire` | | | | Repris sur le PDF |
| *assureur* | text (≤ 120) | non | | | | | Nom de l'assureur, sur le PDF |
| *numero_contrat* | text (≤ 400) | non | | | | | **Chiffré**, sur le PDF |
| *relance_le* | timestamptz | non | | | | | Dernière relance annuelle envoyée |

### `pieces` — une pièce du logement

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| logement_id | uuid | oui | | | logements, cascade | `(logement_id, ordre)` | |
| nom | text (1–60) | oui | | | | | « Salon » |
| ordre | integer (≥ 0) | oui | 0 | | | | Ordre d'affichage |

À la création d'un logement, l'écran propose des pièces à cocher (Entrée, Salon, Cuisine, Chambre, Salle de bain, Cave / garage).

### `objets` — un bien de la pièce

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| piece_id | uuid | oui | | | pieces, cascade | `(piece_id)` | |
| nom | text (1–120) | oui | | | | | « Canapé 3 places » |
| categorie | text check (ci-dessous) | oui | `autre` | | | | Donne le taux de vétusté |
| valeur_cts | integer (0 – 1 000 000 000) | non | | | | | Prix d'achat / valeur à neuf, en centimes |
| *quantite* | integer (1–999) | oui | 1 | | | | « 6 chaises » : total = valeur × quantité |
| date_achat | date (≤ aujourd'hui) | non | | | | | Sert à la vétusté |
| numero_serie | text (≤ 80) | non | | | | | |
| *description* | text (≤ 500) | non | | | | | Marque, modèle, état |

Catégories et vétusté (taux annuel / plancher) : `high_tech` (20 % / 20 %), `electromenager` (10 % / 20 %), `mobilier` (10 % / 20 %), `cuisine` (10 % / 20 %), `linge` (15 % / 10 %), `vetements` (25 % / 10 %), `sport_loisirs` (15 % / 20 %), `outillage` (10 % / 20 %), `instruments` (5 % / 40 %), `bijoux` (0 %), `art` (0 %), `autre` (10 % / 20 %).

### `fichiers` — photo ou facture d'un objet

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| objet_id | uuid | oui | | | objets, cascade | `(objet_id, type, ordre)` | |
| type | text check (`photo`,`facture`) | oui | | | | | |
| chemin | text (≤ 300) | non | | **oui** (si rempli) | | (unique partiel) | Clé de l'objet sur S3 ; vide = fichier en base |
| taille | integer (1 – 10 Mo) | oui | | | | | Octets, avant chiffrement |
| *mime* | text check (`image/jpeg`,`image/png`,`application/pdf`) | oui | | | | | Facture : PDF ou image |
| *nom_fichier* | text (≤ 160) | non | | | | | Nom d'origine de la facture |
| *ordre* | integer | oui | 0 | | | | La photo 0 est la photo de l'objet |
| *chemin_miniature* | text (≤ 300) | non | | | | | Miniature 400 px sur S3 (photos) |
| *contenu*, *miniature* | bytea | non | | | | | Seulement sans S3 ; chiffrés ; masqués dans l'Atelier |

### `fichiers_a_purger` — fichiers à effacer du stockage (ajout seul, déclencheur `after delete on fichiers`)

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| chemin | text | oui | | | | | Clé S3 à effacer par la tâche quotidienne (aucune donnée personnelle) |

### `exports` — PDF et ZIP produits (preuve de l'horodatage)

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| logement_id | uuid | oui | | | logements, cascade | `(logement_id, cree_le desc)` | |
| type | text check (`pdf`,`zip`) | oui | | | | | |
| empreinte | text (64 hex) | oui | | | | `(empreinte)` | SHA-256 du fichier remis |
| nb_objets | integer | oui | | | | | |
| total_cts | bigint | oui | | | | | Total du logement à cette date |

### `preferences` — choix du compte

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | **oui** | utilisateurs, cascade | (unique) | |
| relance_email | boolean | oui | true | | | | Relance annuelle par e-mail |

`app.rgpd` : `logements` (compte_id, supprimer, « tant que le compte existe »), `preferences` (compte_id, supprimer) ; pièces, objets, fichiers et exports suivent en cascade.

## 2. Rôles et matrice des droits

Rôles du socle seulement (`admin`, `vip`, `utilisateur`), **aucun rôle métier**. Chaque compte ne voit et ne modifie que ses logements (contrôle `compte_id` dans chaque requête, jointure pour pièces, objets et fichiers).

| Action | utilisateur Gratuit | utilisateur Premium | vip | admin |
| --- | --- | --- | --- | --- |
| Voir, créer, modifier, supprimer ses logements | ✅ (**1 logement**) | ✅ illimité | ✅ | ✅ (les siens) + tout via l'Atelier |
| Pièces : créer, renommer, ordonner, supprimer | ✅ | ✅ | ✅ | ✅ |
| Objets : créer, modifier, supprimer | ✅ (**20 objets**) | ✅ illimité | ✅ | ✅ |
| Photos d'un objet | ✅ (**1 par objet**) | ✅ jusqu'à 6 | ✅ | ✅ |
| Factures et justificatifs (PDF, image) | ❌ → **Premium** | ✅ | ✅ | ✅ |
| Totaux par pièce et général, vétusté | ✅ | ✅ | ✅ | ✅ |
| PDF d'inventaire horodaté + historique des exports | ✅ | ✅ | ✅ | ✅ |
| Export ZIP (PDF + photos + factures) | ❌ → **Premium** | ✅ | ✅ | ✅ |
| Hors ligne et synchronisation | ✅ | ✅ | ✅ | ✅ |
| Relance annuelle (carte, e-mail) | ✅ | ✅ | ✅ | ✅ |
| Supprimer son compte (tout effacé, stockage compris) | ✅ | ✅ | ✅ | sauf dernier admin |
| Comptes, réglages, données, RGPD, journal | ❌ | ❌ | ❌ | ✅ |

## 3. Offre

| Palier | Pub | Limites | Avantages | Prix TTC |
| --- | --- | --- | --- | --- |
| **Gratuit** | oui (bandeau du socle, éteint : `PUB_ACTIVE=0`) | 1 logement, 20 objets, 1 photo par objet | Pièces et objets, totaux, vétusté, PDF horodaté, hors ligne | 0 € |
| **Premium** | non | aucune | Logements et objets illimités (résidence secondaire, location), 6 photos par objet, factures et justificatifs, export ZIP pour l'assureur, sans publicité | **1,99 €/mois** ou **14,99 €/an** (−37 %), essai 7 jours |

`offre.limite(ctx, 'logements' | 'objets' | 'photos', n)` et `{ palier: 'premium' }` sur l'envoi de facture et le ZIP. Paiement éteint (`PAIEMENT_ACTIF=0`).

## 4. Variables d'environnement propres à l'app

| Variable | Type | Défaut | Secret | Rôle |
| --- | --- | --- | --- | --- |
| `CHIFFREMENT_CLE` | texte (44 car.) | | oui, **obligatoire en production** | Clé AES-256 en base64 (adresses, contrats, fichiers). Commande pour la tirer dans le README |
| `S3_POINT` | url | | | Adresse du stockage (ex. `https://s3.fr-par.scw.cloud`) ; vide = fichiers en base |
| `S3_REGION` | texte | `fr-par` | | Région (OVHcloud : `gra`, `sbg`…) |
| `S3_SEAU` | texte | | | Nom du bucket (privé) |
| `S3_CLE_ACCES` | texte | | | Identifiant de la clé d'accès |
| `S3_CLE_SECRETE` | texte | | oui | Clé secrète |
| `FICHIER_MO` | entier | `10` | | Taille maximale d'une facture, en Mo |
| `BREVO_CLE` | texte | | oui | Clé API Brevo pour la relance annuelle ; vide = carte dans l'app seulement |
| `EMAIL_EXPEDITEUR` | texte | | | Adresse d'envoi validée dans Brevo |
| `EMAIL_EXPEDITEUR_NOM` | texte | `Invento` | | Nom de l'expéditeur |
| `RELANCE_MOIS` | entier | `12` | | Mois sans mise à jour avant la relance |

Réglages (Atelier) : `mention_pdf` (phrase en bas du PDF, ex. « Inventaire établi par l'assuré, sur l'honneur »).

## 5. API (toutes avec compte, sauf mention)

| Méthode | Adresse | Rôle |
| --- | --- | --- |
| GET / POST | `/api/logements` | Liste avec totaux / création (limite `logements`, pièces cochées) |
| GET / PUT / DELETE | `/api/logements/:id` | Logement + pièces avec total / modification / suppression |
| GET / POST | `/api/pieces?logement=` | Pièces / création |
| PUT / DELETE | `/api/pieces/:id` | Renommer, déplacer / supprimer (avec ses objets) |
| GET / POST | `/api/objets?piece=` | Objets de la pièce (photo, valeur, vétusté) / création (limite `objets`) |
| GET / PUT / DELETE | `/api/objets/:id` | Fiche / modification / suppression |
| POST | `/api/objets/:id/fichiers` | Photo (limite `photos`) ou facture (**Premium**), base64 dans le JSON, 14 Mo max |
| GET / DELETE | `/api/fichiers/:id` (`?miniature=1`) | Fichier déchiffré / suppression |
| GET | `/api/logements/:id/inventaire.pdf` | PDF horodaté (pièces, objets, miniatures, totaux, vétusté, empreinte) |
| GET | `/api/logements/:id/export.zip` | **Premium** : PDF + photos + factures rangés par pièce |
| GET | `/api/logements/:id/exports` | Historique des exports (date, type, empreinte) |
| GET | `/api/synchro` | Tout l'inventaire du compte (sans fichiers) pour le mode hors ligne |
| GET / PUT | `/api/preferences` | Relance par e-mail |
| GET | `/api/relance/arret?j=` | **public** : arrêt des e-mails en un clic (jeton signé, justifié dans le README) |
| Tâche quotidienne | `app.demarrage` | Purge des fichiers supprimés sur S3 ; relance annuelle (Brevo) |

## 6. Écrans (charte commune, ambiance Famille ; onglets **Accueil · Export · Compte**)

| Écran | Adresse | Contenu |
| --- | --- | --- |
| Connexion, inscription | socle | Écrans du socle aux couleurs d'Invento |
| Accueil | `#/accueil` | Grand titre « Mes logements » ; **`cercles`** = les logements (photo d'un objet ou initiales), dernier cercle « Ajouter » (`ajout`) ; chiffre clé : valeur totale et nombre d'objets ; **`photos`** = les objets les plus précieux ; carte de relance si l'inventaire a plus d'un an ; pastille hors ligne |
| Nouveau logement | `#/logements/nouveau` | Nom, statut, adresse, assureur, n° de contrat, pièces proposées à cocher |
| Logement | `#/logements/:id` | Pièces en cartes avec nombre d'objets et total (valeur à neuf et estimée), total général, ajouter / renommer / monter-descendre une pièce, modifier le logement, bouton PDF |
| Pièce | `#/pieces/:id` | **Grille de photos** des objets (nom, valeur), total de la pièce, gros bouton « Ajouter un objet » qui ouvre l'appareil photo |
| Objet | `#/objets/:id` et `#/pieces/:id/objet` | Photos, nom, catégorie, valeur, quantité, date d'achat, n° de série, description, valeur estimée, factures (Premium), supprimer |
| Export | `#/export` | Choix du logement, PDF (avec ou sans photos), ZIP (Premium), historique avec empreintes, relance par e-mail oui / non |
| Compte, Abonnement | socle | Dont « Supprimer mon compte » |

## 7. Livraison

`invento/invento-v1.0.0.zip` (sans `node_modules` ni `.env`), README (tables, variables, route publique justifiée, matrice, offre, mise en place S3 et clé de chiffrement), `store/store.json` rempli (catégorie `maison`, éditeur / adresse / contact en ⟦…⟧) + `store-app.js`, sorties « Conforme » de `verifier-app.js` et `recette-app.js` (PostgreSQL 16 de test), visuels des stores et captures dans `invento/`.
