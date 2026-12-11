# Animauz — cadrage avant développement (kit « App complète » 1.5)

> Code technique `animauz`. À valider avant toute ligne de code. Les points **❓** attendent ta décision ; sans réponse, je pars sur ma proposition.

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Lien de partage `GET /a/:jeton`** | La règle 12 du kit impose que toutes les routes de l'app soient sous `/api/`. | Lien donné au gardien : `https://<app>/#/a/<jeton>` (écran public du front) qui lit `GET /api/partages/:jeton` (route `public`, justifiée dans le README). Même résultat pour le gardien, sans compte. |
| ❓2 | **Où sont gardés les documents** | Ton modèle prévoit `documents.chemin` (fichier sur disque). Aucun stockage (S3…) n'est cité, et le disque des hébergeurs (Render, Scalingo…) est effacé à chaque déploiement. | Fichiers **dans PostgreSQL** (colonne `contenu bytea`, masquée dans l'Atelier et la sauvegarde), 5 Mo max, PDF / JPEG / PNG / WebP. `chemin` devient `nom_fichier`. Si tu préfères S3 / R2 (variable `CSP_MEDIAS` du socle), dis-le. |
| ❓3 | **Notifications web push** | Il faut des clés VAPID et un chiffrement spécifique ; la seule dépendance permise est `pg`. | Push écrit **sans dépendance** (module `crypto` de Node : VAPID ES256 + aes128gcm). Ajout dans `public/sw.js` (non contrôlé par empreinte) des évènements `push` et `notificationclick`. Push désactivé tant que `VAPID_PUBLIQUE`/`VAPID_PRIVEE` sont vides. |
| ❓4 | Rôles métier | ⟦Rôles métier⟧ non rempli. | **Aucun rôle métier** : chaque `utilisateur` gère ses animaux ; le gardien / la pension n'a pas de compte (lien temporaire). |
| ❓5 | Identité | `identite/icone*` **non joints**. | Je dessine une icône (patte + cœur, bleu nuit / orange) aux 4 tailles. Remplaçable ensuite. |
| ❓6 | Couleurs | Texte blanc sur l'orange `#F97316` : 2,8:1 (illisible, le kit exige 4,5:1). | Accent `#F97316` gardé, `--sur-accent` brun foncé `#431407` (7:1). Bleu `#1E3A8A` + blanc : 10:1. Intensité **douce** (fond bleuté très clair). |
| 7 | Accroche | « Animau**s** : on s'en occupe ». | Je corrige en « Animau**z** : on s'en occupe » (dis-moi si c'était voulu). |
| 8 | Noms de colonnes | Ton modèle dit `compte`, `animal`, `date`. | Convention du kit (§ 9) : `compte_id`, `animal_id`, `date_le`. Colonnes ajoutées *en italique*. |
| 9 | Inscription | Les propriétaires créent leur compte eux-mêmes. | `INSCRIPTION_OUVERTE=1` chez l'hébergeur (variable du socle, 0 par défaut). |
| 10 | Conseil médical | Point d'attention. | Aucune posologie calculée ni conseil : l'app enregistre ce que le vétérinaire a prescrit et rappelle la date. Mention « Animauz rappelle, votre vétérinaire prescrit » sur la fiche, le formulaire de soin, les e-mails et la fiche partagée. Store : pas d'app médicale. |

## 1. Modèle de données

Tables du socle inchangées. Toutes les tables de l'app : `id uuid primary key default gen_random_uuid()`, `cree_le timestamptz not null default now()`, `modifie_le` + déclencheur `maj_modifie_le` (sauf tables en ajout seul), `comment on` en français. Suppression d'un compte → tout part en **cascade**.

### `animaux` — un animal du foyer

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | | utilisateurs, cascade | `(compte_id) where archive_le is null` | Propriétaire |
| nom | text (1–60) | oui | | | | | « Pixel » |
| espece | text check (`chien`,`chat`,`lapin`,`rongeur`,`furet`,`oiseau`,`reptile`,`autre`) | oui | | | | | |
| race | text (≤ 80) | non | | | | | |
| *sexe* | text check (`male`,`femelle`,`inconnu`) | oui | `inconnu` | | | | |
| *sterilise* | boolean | non | | | | | Stérilisé / castré |
| naissance | date | non | | | | | Date de naissance (ou approximative) |
| puce | text (≤ 30) | non | | | | | N° de puce ou de tatouage (I-CAD) |
| *veterinaire* | text (≤ 160) | non | | | | | Nom et téléphone du vétérinaire, repris sur la fiche partagée |
| *notes* | text (≤ 1000) | non | | | | | Habitudes, alimentation, consignes pour le gardien |
| *archive_le* | timestamptz | non | | | | | Animal décédé ou donné : masqué, historique gardé |

### `soins` — vaccin, traitement, visite

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| animal_id | uuid | oui | | | animaux, cascade | `(animal_id, date_le desc)` | |
| type | text check (`vaccin`,`vermifuge`,`antiparasitaire`,`traitement`,`visite`,`autre`) | oui | | | | | |
| produit | text (1–120) | oui | | | | | Nom du vaccin / produit tel que prescrit |
| date_le | date | oui | aujourd'hui | | | | Date du soin |
| *periodicite_jours* | integer (1–3650) | non | | | | | Ex. 365 (vaccin), 90 (vermifuge) ; calcule `prochain_le` |
| prochain_le | date | non | | | | `(prochain_le) where prochain_le is not null` | Prochain soin = date du rappel |
| *rappel_jours* | integer (0–30) | oui | 3 | | | | Prévenir N jours avant |
| *note* | text (≤ 500) | non | | | | | |
| *fait_le* | timestamptz | non | | | | | Rappel traité (le soin suivant a été saisi) : plus de rappel |

### `pesees` — une pesée

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| animal_id | uuid | oui | | `(animal_id, date_le)` | animaux, cascade | (unique) | Une pesée par jour (la nouvelle remplace) |
| date_le | date | oui | aujourd'hui | | | | |
| poids_g | integer (1–2 000 000) | oui | | | | | Poids en grammes (affiché en kg) |

### `documents` — ordonnance, facture…

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| animal_id | uuid | oui | | | animaux, cascade | `(animal_id, date_le desc)` | |
| type | text check (`ordonnance`,`facture`,`analyse`,`certificat`,`autre`) | oui | `autre` | | | | |
| *titre* | text (1–120) | oui | | | | | « Ordonnance otite » |
| *date_le* | date | oui | aujourd'hui | | | | Date du document |
| nom_fichier | text (≤ 160) | oui | | | | | Remplace `chemin` (point 2) |
| *mime* | text check (pdf, jpeg, png, webp) | oui | | | | | |
| *taille* | integer (1 – 5 Mo) | oui | | | | | Octets |
| *contenu* | bytea | oui | | | | | Le fichier (masqué dans l'Atelier) |
| *partage* | boolean | oui | false | | | | Visible sur la fiche partagée |

### `partages` — lien temporaire pour la pension / le pet-sitter

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| animal_id | uuid | oui | | | animaux, cascade | oui | |
| jeton | text (43 car., aléatoire 256 bits) | oui | | **oui** | | (unique) | Masqué dans l'Atelier |
| *destinataire* | text (≤ 80) | non | | | | | « Pension Les Pins » |
| expire_le | timestamptz | oui | | | | oui | Lien mort après cette date (30 jours max) |
| *revoque_le* | timestamptz | non | | | | | Coupé à la main avant l'expiration |
| *vues* | integer | oui | 0 | | | | Nombre d'ouvertures |
| *vu_le* | timestamptz | non | | | | | Dernière ouverture |

### `rappels_envoyes` — pour ne jamais envoyer deux fois le même rappel (ajout seul)

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| soin_id | uuid | oui | | `(soin_id, echeance, canal)` | soins, cascade | (unique) | |
| echeance | date | oui | | | | | `prochain_le` rappelé |
| canal | text check (`email`,`push`) | oui | | | | | |
| *statut* | text check (`envoye`,`echec`) | oui | `envoye` | | | | |

### `appareils_push` — navigateurs abonnés aux notifications

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | | utilisateurs, cascade | oui | |
| endpoint | text | oui | | **oui** | | (unique) | Adresse du service push (masquée) |
| cle_p256dh, cle_auth | text | oui | | | | | Clés de chiffrement (masquées) |
| libelle | text (≤ 80) | non | | | | | « Chrome · Android » |

### `preferences` — choix de rappels du compte

| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | **oui** | utilisateurs, cascade | (unique) | |
| rappels_email | boolean | oui | true | | | | Lien « ne plus recevoir » dans chaque e-mail |
| rappels_push | boolean | oui | true | | | | |

## 2. Rôles et matrice des droits

Rôles du socle seulement (`admin`, `vip`, `utilisateur`), **aucun rôle métier**. Chaque compte ne voit et ne modifie que ses propres animaux (contrôle `compte_id` dans chaque requête). Le gardien n'a pas de compte.

| Action | utilisateur Gratuit | utilisateur Premium | vip | admin | gardien (lien) |
| --- | --- | --- | --- | --- | --- |
| Voir / créer / modifier / archiver ses animaux | ✅ (**2 animaux actifs**) | ✅ illimité | ✅ illimité | ✅ (les siens) + tout via l'Atelier | — |
| Soins : ajouter, modifier, supprimer, « fait » | ✅ | ✅ | ✅ | ✅ | — |
| Rappels par e-mail | ✅ | ✅ | ✅ | ✅ | — |
| Rappels par notification (push) | ✅ | ✅ | ✅ | ✅ | — |
| Pesées et courbe de poids | ✅ (courbe 6 derniers mois) | ✅ historique complet | ✅ | ✅ | — |
| Documents : ajouter, voir, supprimer | ✅ (**3 documents au total**) | ✅ illimité | ✅ | ✅ | — |
| Créer / couper un lien de partage | ❌ → **Premium** | ✅ | ✅ | ✅ | — |
| Voir la fiche partagée (animal, soins à venir, poids, véto, consignes, documents cochés) | — | — | — | — | ✅ jusqu'à `expire_le` |
| Supprimer son compte (tout effacé) | ✅ | ✅ | ✅ | sauf dernier admin | — |
| Comptes, réglages, données, RGPD, journal | ❌ | ❌ | ❌ | ✅ | — |

## 3. Offre

| Palier | Pub | Limites | Avantages | Prix TTC |
| --- | --- | --- | --- | --- |
| **Gratuit** | oui (bandeau du socle, éteint : `PUB_ACTIVE=0`) | 2 animaux actifs, 3 documents, courbe sur 6 mois | Fiches, soins, rappels e-mail et notifications, suivi du poids | 0 € |
| **Premium** | non | aucune | Animaux et documents illimités, fiche à partager (pension, pet-sitter), historique complet du poids, sans publicité | **1,99 €/mois** ou **14,99 €/an** (−37 %), essai 7 jours |

Fonctions payantes par `{ palier: 'premium' }` (création de partage) et `offre.limite(ctx, 'animaux' | 'documents', n)`. Paiement éteint (`PAIEMENT_ACTIF=0`).

## 4. Variables d'environnement propres à l'app

| Variable | Type | Défaut | Secret | Rôle |
| --- | --- | --- | --- | --- |
| `BREVO_CLE` | texte | | oui | Clé API Brevo pour les e-mails de rappel ; vide = pas d'e-mail (journal seulement) |
| `EMAIL_EXPEDITEUR` | texte | | | Adresse d'envoi validée dans Brevo (rappels@…) |
| `EMAIL_EXPEDITEUR_NOM` | texte | `Animauz` | | Nom affiché de l'expéditeur |
| `VAPID_PUBLIQUE` | texte | | | Clé publique VAPID (notifications) ; vide = push désactivé |
| `VAPID_PRIVEE` | texte | | oui | Clé privée VAPID |
| `VAPID_CONTACT` | texte | | | `mailto:` de contact exigé par les services push |
| `RAPPELS_HEURE` | entier | `8` | | Heure (Europe/Paris) de la tâche quotidienne des rappels |
| `DOCUMENT_MO` | entier | `5` | | Taille maximale d'un document, en Mo |
| `PARTAGE_JOURS_MAX` | entier | `30` | | Durée maximale d'un lien de partage |

`npm run vapid` (script de l'app) génère une paire de clés VAPID.
Réglages (Atelier) : `rappel_jours_defaut` (3), `mention_veterinaire` (texte affiché sur fiches et e-mails).

## 5. API (toutes avec compte, sauf mention)

| Méthode | Adresse | Rôle |
| --- | --- | --- |
| GET / POST | `/api/animaux` | Liste (avec prochain soin, dernier poids) / création (limite `animaux`) |
| GET / PUT / DELETE | `/api/animaux/:id` | Fiche complète / modification / archivage |
| GET / POST | `/api/soins?animal=` | Soins d'un animal / ajout (calcule `prochain_le`) |
| PUT / DELETE | `/api/soins/:id` | Modification / suppression |
| GET | `/api/rappels` | Soins à venir et en retard, tous animaux |
| GET / POST | `/api/pesees?animal=` | Courbe / pesée (remplace celle du jour) |
| PUT / DELETE | `/api/pesees/:id` | |
| GET / POST | `/api/animaux/:id/documents` | Liste / envoi (base64 dans le JSON, limite `documents`) |
| GET / PATCH / DELETE | `/api/documents/:id` | Fichier / « visible sur le partage » / suppression |
| GET / POST | `/api/animaux/:id/partage` | Liens de l'animal / création (**Premium**) |
| DELETE | `/api/partages/:id` | Couper un lien |
| GET | `/api/partages/:jeton` et `/api/partages/:jeton/documents/:doc` | **public** : fiche du gardien, jeton aléatoire 256 bits, expirée = 404 |
| GET / PUT | `/api/preferences` | Rappels e-mail / push |
| GET / POST / DELETE | `/api/push` | Clé publique VAPID / abonner / désabonner cet appareil |
| GET | `/api/rappels/arret?j=` | **public** : désinscription des e-mails en un clic (jeton signé) |
| Tâche quotidienne | `app.demarrage` | Chaque jour à `RAPPELS_HEURE` : soins dont `prochain_le - rappel_jours ≤ aujourd'hui`, e-mail Brevo + push, une seule fois par échéance |

## 6. Écrans (charte du kit, onglets **Animaux · À venir · Compte**)

| Écran | Adresse | Contenu |
| --- | --- | --- |
| Mes animaux | `#/animaux` | Cartes : nom, espèce, âge, prochain soin (pastille « en retard » / « dans 3 j »), dernier poids ; bouton « Ajouter un animal » |
| Fiche animal | `#/animaux/:id` | Identité (race, sexe, naissance, puce, véto, consignes), soins à venir, historique, mini-courbe, raccourcis Poids · Documents · Partage, modifier / archiver |
| Ajouter un soin | `#/animaux/:id/soin` | Type, produit, date, périodicité (raccourcis 1 mois / 3 mois / 1 an), prochain le (calculé, modifiable), prévenir N jours avant, note, mention « le vétérinaire prescrit » |
| Poids | `#/animaux/:id/poids` | Saisie (kg), courbe SVG, tableau des pesées avec écart |
| Documents | `#/animaux/:id/documents` | Envoi (photo ou PDF), liste par type, ouvrir, cocher « visible sur le partage », supprimer |
| Partage | `#/animaux/:id/partage` | Destinataire, durée (jusqu'au …), lien à copier / partager, liens actifs avec nombre de vues, couper |
| À venir | `#/rappels` | Tous les soins à venir et en retard ; préférences rappels (e-mail, activer les notifications sur cet appareil) |
| Fiche gardien (public) | `#/a/:jeton` | Lecture seule : animal, consignes, véto, soins à venir, poids actuel, documents cochés, date d'expiration |

## 7. Livraison

ZIP `animauz-v1.0.0.zip` (sans `node_modules` ni `.env`), README (tables, variables, routes publiques justifiées, matrice, offre), `store/store.json` rempli + `store-app.js`, sorties « Conforme » de `verifier-app.js` et `recette-app.js` (PostgreSQL 16 de test), captures téléphone dans `animauz/captures/`.
