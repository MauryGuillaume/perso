# Animauz

« Animauz : on s’en occupe. » Le carnet de santé des chiens, chats et NAC : une fiche par animal, les vaccins et
traitements avec leur périodicité, des rappels automatiques par e-mail et notification, la courbe de poids, les
documents (ordonnances, factures) et une fiche à partager temporairement avec la pension ou le pet-sitter.

**Aucun conseil médical** : l'app enregistre ce que le vétérinaire a prescrit et rappelle les dates (« Animauz rappelle,
votre vétérinaire prescrit », sur les fiches, les formulaires de soin, les e-mails et la fiche partagée).

App construite sur le kit « App complète » **1.5.0** de l'Atelier de Blocs (référence : `KIT.md` du kit). Univers
graphique « Soin et confiance », couleurs douces : `public/univers.css` et `UNIVERS.md`.

## Démarrer

```bash
npm install
cp .env.example .env     # remplir DATABASE_URL ; DB_CREER_BASE=1 sur ta machine ; INSCRIPTION_OUVERTE=1
npm run vapid            # affiche VAPID_PUBLIQUE et VAPID_PRIVEE à copier dans .env (notifications)
npm start                # crée la base et les tables, puis http://localhost:3000
```

Première connexion : identifiant `admin`, mot de passe `adminadmin`, à remplacer immédiatement.
En production : `INSCRIPTION_OUVERTE=1` (chaque propriétaire crée son compte), `BREVO_API_KEY` et `EMAIL_EXPEDITEUR`
(rappels par e-mail), `VAPID_PUBLIQUE` et `VAPID_PRIVEE` (notifications ; ne plus les changer ensuite, sinon les
appareils abonnés doivent réactiver les notifications). Les notifications web demandent HTTPS.

## Tables

Toutes : `id uuid`, `cree_le`, `modifie_le` (déclencheur `maj_modifie_le`, sauf `rappels_envoyes`, en ajout seul), une
clé étrangère indexée par lien, `check` pour les valeurs fermées, `comment on` en français. Supprimer un compte efface
tout en cascade (animaux, soins, pesées, documents, liens, appareils, préférences).

| Table | Rôle |
| --- | --- |
| `animaux` | Un animal : `compte_id`, nom, espèce (`chien`, `chat`, `lapin`, `rongeur`, `furet`, `oiseau`, `reptile`, `autre`), race, sexe, stérilisé, naissance, puce / tatouage, vétérinaire, habitudes et consignes, `archive_le` (décédé ou donné : historique gardé, plus de rappel) |
| `soins` | Vaccin, vermifuge, antiparasitaire, traitement, visite : produit, `date_le`, `periodicite_jours`, `prochain_le` (calculé ou saisi : c'est lui qui est rappelé), `rappel_jours` (prévenir N jours avant), note, `fait_le` (rappel clos quand le soin suivant est saisi ou « ne plus rappeler ») |
| `pesees` | Une pesée par animal et par jour, `poids_g` en grammes (affiché en kg) |
| `documents` | Ordonnances, factures, analyses, certificats : titre, type, date, `nom_fichier`, `mime` (PDF, JPEG, PNG, WebP, contrôlé sur le contenu), `taille`, **`contenu` (bytea, le fichier dans la base, masqué dans l'Atelier et la sauvegarde)**, `partage` (visible par le gardien) |
| `partages` | Liens temporaires vers la fiche : `jeton` aléatoire de 256 bits (masqué), destinataire, `expire_le`, `revoque_le`, nombre de vues. Effacés 90 jours après expiration |
| `rappels_envoyes` | Un rappel par soin, échéance et canal (`email`, `push`) : jamais deux fois le même, même après un redémarrage |
| `appareils_push` | Navigateurs abonnés aux notifications (adresse et clés masquées). Supprimés quand le service répond qu'ils n'existent plus |
| `preferences` | Rappels par e-mail et par notification (oui par défaut), `jeton_arret` du lien « ne plus recevoir ces e-mails » (masqué) |
| `utilisateurs`, `sessions`, `journal`, `reglages`, `jetons`, `abonnements` | Socle du kit |

Écarts validés avec le modèle d'origine : noms du kit (`compte_id`, `animal_id`, `date_le`), `documents.chemin`
remplacé par le fichier gardé dans la base (`nom_fichier`, `contenu`), colonnes ajoutées (sexe, stérilisé,
vétérinaire, notes, archive ; périodicité, délai et état du rappel ; titre et partage des documents ; destinataire,
coupure et vues des liens), trois tables techniques (`rappels_envoyes`, `appareils_push`, `preferences`).

## Variables propres à l'app

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `BREVO_API_KEY` | | Clé de l'API transactionnelle Brevo, secrète, obligatoire en production. Absente en développement : les e-mails sont écrits dans le journal du serveur |
| `EMAIL_EXPEDITEUR` | | Adresse d'expédition validée chez Brevo, obligatoire en production |
| `EMAIL_EXPEDITEUR_NOM` | `Animauz` | Nom affiché de l'expéditeur |
| `VAPID_PUBLIQUE` | | Clé publique des notifications web push (`npm run vapid`) ; vide = notifications désactivées (l'écran ne les propose pas) |
| `VAPID_PRIVEE` | | Clé privée correspondante, secrète |
| `VAPID_CONTACT` | `mailto:contact@animauz.fr` | Contact exigé par les services de notification : mets ton adresse |
| `RAPPEL_HEURE` | `8` | Heure (Paris) à partir de laquelle la tâche quotidienne envoie les rappels |
| `RAPPELS_ACTIFS` | `1` | 0 : aucun rappel envoyé (préproduction, tests) |
| `DOCUMENT_MO` | `5` | Taille maximale d'un document, en Mo (20 au plus) |
| `PARTAGE_JOURS_MAX` | `30` | Durée maximale d'un lien de partage, en jours |

Réglages (Atelier › Réglages) : `rappel_jours_defaut` (3, délai proposé pour un nouveau soin), `partage_jours_defaut`
(14, durée proposée d'un lien). Toutes les variables : `.env.example`.

## Rappels

Tâche quotidienne (`app.demarrage`, contrôle chaque heure, une fois par jour à partir de `RAPPEL_HEURE`) : chaque soin
dont `prochain_le − rappel_jours` est atteint (et pas plus vieux que 30 jours) est rappelé **une fois** par e-mail et une
fois par notification ; un seul e-mail et une seule notification par compte, qui listent tous ses soins. Chaque e-mail
contient le lien « ne plus recevoir ces e-mails ». Les notifications sont chiffrées et signées sans dépendance (module
`crypto` de Node : VAPID ES256, chiffrement `aes128gcm`, RFC 8291 et 8292) ; le service worker (`public/sw.js`) les
affiche et ouvre l'écran « À venir ».

## Routes de l'API

Toutes demandent un compte, sauf mention ; chaque compte ne voit et ne modifie que ses propres animaux (404 sinon).

| Méthode | Adresse | Rôle |
| --- | --- | --- |
| GET, POST | `/api/animaux` (`?archives=1`) | Liste (prochain soin, dernier poids) ; ajout, limite `animaux` |
| GET, PUT, DELETE | `/api/animaux/:id` | Fiche complète ; modification (`archive: true/false`) ; archivage, `?definitif=1` efface un animal déjà archivé (journalisé) |
| GET, POST | `/api/soins` (`?animal=`) | Soins d'un animal ; ajout (prochain soin calculé, `remplace_id` clôt le rappel du soin refait) |
| GET, PUT, DELETE | `/api/soins/:id` | Lecture ; modification (`fait: true` = ne plus rappeler) ; suppression |
| GET | `/api/rappels` | Soins à venir et en retard, tous animaux actifs |
| GET, POST | `/api/pesees` (`?animal=`) | Courbe (6 mois en Gratuit) ; pesée (remplace celle du jour) |
| PUT, DELETE | `/api/pesees/:id` | |
| GET, POST | `/api/animaux/:id/documents` | Liste sans le contenu ; envoi en base64 dans le JSON, limite `documents` |
| GET, PATCH, DELETE | `/api/documents/:id` | Le fichier (`?telecharger=1`), titre / type / date / visible par le gardien, suppression |
| GET, POST | `/api/animaux/:id/partage` | Liens de l'animal ; création **Premium** (`{ palier: 'premium' }`) |
| DELETE | `/api/partages/:id` | Couper un lien |
| GET, PUT | `/api/preferences` | Rappels e-mail / notification, appareils, clé publique VAPID |
| POST, DELETE | `/api/push` | Abonner / désabonner un appareil ; `POST /api/push/essai` envoie une notification d'essai |

### Routes publiques (sans compte), justifiées

| Adresse | Pourquoi |
| --- | --- |
| `GET /api/partages/:jeton` | Fiche du gardien (pension, pet-sitter), qui n'a pas de compte : c'est le principe du partage. Le jeton est aléatoire (256 bits), le lien expire à la date choisie (30 jours au plus) et peut être coupé ; seules les informations utiles au gardien sont renvoyées (pas d'identifiant, pas de compte, pas d'e-mail) ; chaque ouverture est comptée |
| `GET /api/partages/:jeton/documents/:doc` | Les documents que le propriétaire a cochés « visible par le gardien », mêmes conditions |
| `POST /api/rappels/arret` | Désinscription des e-mails en un clic depuis le lien de chaque rappel (obligation des e-mails automatiques) ; le jeton aléatoire du compte ne permet rien d'autre |

Pages publiques : `/fiche.html#<jeton>` (fiche du gardien) et `/fiche.html#arret=<jeton>` (désinscription) ; le jeton
est après `#`, il n'apparaît donc ni dans les journaux du serveur ni dans l'en-tête Referer. Le kit impose des routes
sous `/api/` : l'adresse `GET /a/:jeton` du cahier des charges est devenue `/fiche.html#<jeton>`.

## Écrans

Onglets **Animaux · À venir · Compte**. Mes animaux (`#/animaux`), nouvel animal, fiche animal (`#/animaux/:id` : poids,
documents, partages, soins à venir avec « C'est fait », identité, historique), modifier / archiver, ajouter un soin
(raccourcis 1 mois / 3 mois / 6 mois / 1 an / 3 ans, prochain soin calculé), modifier un soin (`#/soins/:id`), poids
(courbe SVG), documents, partage, À venir (`#/rappels` : en retard, cette semaine, ce mois-ci, plus tard ; rappels par
e-mail et notifications), animaux archivés. Écrans Compte, Abonnement et Dépannage du socle.

## Rôles et matrice des droits

Rôles du socle seulement : `admin`, `vip`, `utilisateur`. **Aucun rôle métier** : le gardien n'a pas de compte.

| Action | utilisateur Gratuit | utilisateur Premium | vip | admin | gardien (lien) |
| --- | --- | --- | --- | --- | --- |
| Voir, créer, modifier, archiver ses animaux | ✅ 2 animaux actifs | ✅ illimité | ✅ illimité | ✅ les siens ; tout depuis l'Atelier | — |
| Soins : ajouter, modifier, supprimer, « c'est fait » | ✅ | ✅ | ✅ | ✅ | — |
| Rappels par e-mail et notification | ✅ | ✅ | ✅ | ✅ | — |
| Pesées et courbe de poids | ✅ courbe sur 6 mois | ✅ historique complet | ✅ | ✅ | — |
| Documents : ajouter, voir, cocher, supprimer | ✅ 3 au total | ✅ illimité | ✅ | ✅ | — |
| Créer / couper un lien de partage | ❌ → **Premium** | ✅ | ✅ | ✅ | — |
| Voir la fiche partagée et les documents cochés | — | — | — | — | ✅ jusqu'à l'expiration |
| Supprimer son compte et toutes ses données | ✅ | ✅ | ✅ | sauf dernier admin | — |
| Comptes, réglages, données, RGPD, journal | ❌ | ❌ | ❌ | ✅ | — |

## Offre

| Palier | Pub | Limites | Avantages | Prix TTC |
| --- | --- | --- | --- | --- |
| Gratuit | oui (bandeau du socle ; `PUB_ACTIVE=0` par défaut) | 2 animaux actifs, 3 documents, courbe sur 6 mois | Fiches, soins, rappels e-mail et notification, suivi du poids | 0 € |
| Premium | non | aucune | Animaux et documents illimités, fiche à partager, historique complet du poids, sans publicité | 1,99 €/mois ou 14,99 €/an (−37 %), essai 7 jours |

Paiement éteint (`PAIEMENT_ACTIF=0`) : l'écran Abonnement affiche « Bientôt disponible » ; les comptes vip et les
abonnements offerts depuis l'Atelier marchent déjà.

## RGPD

`animaux` (et tout ce qui en dépend), `appareils_push` et `preferences` sont supprimés avec le compte (Atelier › RGPD ou
« Supprimer mon compte » dans l'app). Données de santé humaines : aucune.

## Recette

```bash
npm run verifier                                                 # Conforme (30 règles)
npm run recette -- postgres://postgres@localhost:5432/postgres   # Conforme (34 scénarios)
```

Sorties dans `RECETTE.txt`, avec les 52 tests métier et le test des notifications de bout en bout.

## Stores

Fiche : `store/store.json` (identifiant `fr.techview.animauz`, catégorie Style de vie, 13 ans et plus). À compléter :
les ⟦…⟧ (éditeur, adresse en ligne, hébergeur, contact de revue). `node outils/store-app.js` régénère le dossier
`store/` et les pages publiques ; `store/visuels/` contient icônes, bannière et captures aux tailles des deux stores.
