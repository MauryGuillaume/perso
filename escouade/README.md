# Escouade

« Vos proches sont votre meilleur entraîneur. » Défis de pas, distance, minutes actives ou régularité entre amis, en
famille ou entre collègues : invitation par lien, classement du jour et de la période, équipes, fil d'encouragements,
trophées, anti-triche, défis publics saisonniers, lecture de Santé / Health Connect dans l'app mobile, notifications.
App construite sur le kit « App complète » **1.6.0** de l'Atelier de Blocs (référence : `KIT.md` du kit). Charte : ambiance
Sport « Sprint Énergique » (`public/univers.css`, `UNIVERS.md`), logo fourni (`public/icone*`).

## Démarrer

```bash
npm install
cp .env.example .env     # remplir DATABASE_URL ; DB_CREER_BASE=1 et INSCRIPTION_OUVERTE=1 sur ta machine
npm start                # crée la base et les tables, puis http://localhost:3000
```

Première connexion : identifiant `admin`, mot de passe `adminadmin`, à remplacer immédiatement.

## Mise en ligne à 0 € (Render + Neon, région Europe)

| Variable chez l'hébergeur | Valeur |
| --- | --- |
| `APP_ENV` | `production` |
| `APP_URL` | `https://escouade.onrender.com` (ou ton domaine) |
| `DATABASE_URL` | URL Neon (région **Frankfurt**, `eu-central-1`) |
| `DB_SSL` | `1` |
| `DB_CREER_BASE` | `0` |
| `ADMIN_API_KEY` | générée par l'Atelier (Gestion › Générer une clé) |
| `INSCRIPTION_OUVERTE` | **`1`** : sans elle, personne ne peut rejoindre un défi par lien |
| `ORIGINES` | `capacitor://localhost,https://localhost` (app mobile) |
| `JETON_SECRET` | 32 caractères aléatoires (app mobile, connexion par jetons) |

Render : service web **Frankfurt**, commande `npm start`. L'offre gratuite s'endort après 15 min : le premier appel prend
~30 s, et la clôture des défis finis se fait au réveil (ou à l'ouverture du classement). Données de santé : tout reste dans l'UE.

## Tables

| Table | Rôle | Lien vers `utilisateurs` |
| --- | --- | --- |
| `profils` | Pseudo (unique), avatar emoji, objectif de pas du jour, source des données de santé, notifications | `compte_id` cascade |
| `defis` | Titre, type (`pas`, `distance`, `minutes`, `regularite`), règle (`cumul`, `objectif`), objectif, dates (93 jours max.), jeton d'invitation, équipes, défi public et saison, clôture | `createur_id` set null |
| `participants` | Compte inscrit à un défi : équipe, rôle `organisateur` / `participant`, `quitte_le` | `compte_id` cascade |
| `activites` | Un total par compte et par jour : pas, distance (m), minutes, source, `plafonne` | `compte_id` cascade |
| `reactions` | Fil d'encouragements : emoji d'un participant à un autre (pas de texte libre) | `auteur_id`, `cible_id` cascade |
| `trophees` | Badges : `premier_defi`, `10k`, `serie_7`, `serie_30`, `marathon`, `supporter`, `podium`, `victoire`, `equipe_gagnante` | `compte_id` cascade |
| `signalements` | Anti-triche : jour contesté ; l'admin passe `statut` à `retenu` (jour exclu du classement du défi) ou `rejete` | `auteur_id`, `cible_id` cascade |
| `appareils` | Jetons de notification Firebase des téléphones (retirés après 90 jours sans nouvelle) | `compte_id` cascade |
| `utilisateurs`, `sessions`, `jetons`, `abonnements`, `journal`, `reglages` | Socle du kit | |

Classement, série et semaine sont **calculés** à la lecture. Suppression du compte depuis l'app : tout ce qui précède est
effacé (règles `rgpd` + cascades) ; les défis créés restent pour les autres, sans créateur.

## Variables propres à l'app

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `CLASSEMENT_RAFRAICHIR_S` | `30` | Secondes entre deux rafraîchissements du classement ouvert (0 = jamais) |
| `FUSEAU_DEFAUT` | `Europe/Paris` | Fuseau qui fixe « aujourd'hui » côté serveur (fin des défis, dates acceptées) |
| `FCM_PROJET` | | Identifiant du projet Firebase ; vide = pas de notifications |
| `FCM_COMPTE_SERVICE` | | **Secrète.** Clé JSON du compte de service Firebase (collée telle quelle ou en base64) |

**Réglages** (Atelier › Réglages) : `plafond_pas` (60 000), `plafond_distance_m` (60 000), `plafond_minutes` (600),
`conservation_activites_mois` (13), `reactions_par_jour` (50). Toutes les variables : `.env.example`.

## Routes de l'app (toutes avec un compte ; aucune route publique)

| Méthode et adresse | Qui | Rôle |
| --- | --- | --- |
| `GET` / `PUT /api/profil` | compte | Profil (créé à la première visite) |
| `PUT /api/donnees-sante` | compte | Source des activités : `manuel`, `sante`, `health_connect` |
| `GET /api/accueil` | compte | Série, semaine, pas du jour, défis en cours et rang |
| `GET /api/defis` · `POST /api/defis` | compte | Mes défis et défis publics ouverts · créer (l'auteur devient organisateur) |
| `POST /api/defis-publics` | admin | Créer un défi public saisonnier |
| `GET` / `PATCH` / `DELETE /api/defis/:id` | participant (lecture aussi pour un défi public) · orga · orga | Détail · modifier · retirer (archive) |
| `GET /api/defis/:id/classement?jour=` | participant / défi public | Classement du jour, de la période, des équipes (moyenne par membre) |
| `POST /api/defis/:id/lien` | orga | Nouveau lien d'invitation (l'ancien ne marche plus) |
| `GET` / `POST /api/invitations/:jeton` | compte | Aperçu · rejoindre (équipe choisie ou la moins nombreuse) |
| `POST /api/defis/:id/rejoindre` | compte | Rejoindre un défi public |
| `POST /api/defis/:id/quitter` | participant | Quitter (l'organisation passe au plus ancien) |
| `PATCH` / `DELETE /api/defis/:id/participants/:compte` | soi ou orga · orga | Changer d'équipe · retirer |
| `GET` / `POST` / `DELETE /api/activites` | compte | Historique · lot de jours (saisie ou synchronisation, plafonné, 92 jours en arrière au plus) · tout effacer |
| `GET /api/defis/:id/fil` · `POST /api/reactions` · `DELETE /api/reactions/:id` | participant | Fil d'encouragements |
| `GET /api/trophees` | compte | Badges obtenus et à gagner |
| `POST /api/signalements` | participant | Signaler le jour d'un participant |
| `POST` / `DELETE /api/appareils` | compte | Enregistrer / retirer le jeton de notification du téléphone |

Journal : défi créé, modifié, retiré, lien renouvelé, rejoint, quitté, participant retiré, activité plafonnée, activités
effacées, source santé, signalement.

## Rôles et matrice des droits

Rôles du socle `admin`, `vip`, `utilisateur` ; **aucun rôle métier**. « Orga » = organisateur du défi (colonne de `participants`).

| Action | utilisateur (Gratuit ou Premium) | vip | admin |
| --- | --- | --- | --- |
| Profil, activités (saisie, synchronisation, effacement), suppression du compte | ✓ | ✓ | ✓ |
| Créer un défi (tous types, équipes), rejoindre par lien, rejoindre un défi public | ✓ | ✓ | ✓ |
| Voir classement, fil, participants d'un défi | participants (tous pour un défi public) | idem | idem |
| Modifier, retirer un défi, renouveler le lien, retirer un participant | Orga | Orga | Orga ; tout depuis l'Atelier |
| Réagir, signaler un jour, changer d'équipe | participants | participants | participants |
| Créer un défi public saisonnier | — | — | ✓ |
| Traiter les signalements, gérer comptes et données | — | — | ✓ (Atelier) |
| Bandeau de pub (`PUB_ACTIVE=1`) | Gratuit seulement | jamais | jamais |

## Offre

| Palier | Prix TTC | Pub | Limites | Avantages |
| --- | --- | --- | --- | --- |
| `gratuit` | 0 € | oui | aucune | Tout : défis illimités de tous types, équipes, réactions, trophées, défis publics |
| `premium` | 1,99 € / mois ou 14,99 € / an (−37 %), essai 7 jours | non | aucune | Sans publicité, soutien à l'app |

Pub et paiement : ceux du socle, éteints (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`) tant que tu ne les allumes pas.

## App mobile (Atelier › App mobile, Capacitor)

**Lecture de Santé / Health Connect** : extension [`@capgo/capacitor-health`](https://capgo.app/docs/plugins/health/getting-started/)
(`npm install @capgo/capacitor-health && npx cap sync`). Les écrans la détectent seuls (`Capacitor.Plugins.Health`) :
Réglages › « Autoriser la lecture », puis synchronisation à chaque ouverture de l'accueil. Lu : totaux par jour de `steps`,
`distance` et, sur iPhone, `exerciseTime`. Sans l'extension (web), saisie manuelle dans « Activité ».

- **Android** : `minSdkVersion` 26 ; les permissions de lecture des pas et de la distance sont déclarées par l'extension. Dans
  `res/values/strings.xml` : `<string name="health_connect_privacy_policy_url">APP_URL/confidentialite.html</string>`.
  Play Console : remplir la déclaration « Applis de santé » et le formulaire d'accès à Health Connect (lecture des pas et de la distance).
- **iPhone** (app de l'App Store seulement, compte Apple 99 $/an) : capacité HealthKit dans Xcode, `NSHealthShareUsageDescription`
  (« Escouade lit le total de tes pas, de ta distance et de tes minutes d'exercice de chaque jour pour tes défis. ») et
  `NSHealthUpdateUsageDescription` (exigée par l'extension, l'app n'écrit rien). La version installée depuis Safari ne peut pas lire Santé.

**Notifications** : extension `@capacitor/push-notifications` + `google-services.json` dans `android/app`. Côté serveur,
`FCM_PROJET` et `FCM_COMPTE_SERVICE` (Firebase › Paramètres › Comptes de service › Générer une clé). Envoyées pour : un
encouragement reçu, un nouveau participant (organisateur), un trophée, la fin d'un défi. Réglages › « Activer les notifications ».
Partage du lien d'invitation : extension `@capacitor/share` si présente, sinon partage du navigateur ou copie.

## Recette

```bash
npm run verifier                                                  # Conforme
npm run recette -- postgres://postgres@localhost:5432/postgres    # Conforme (34 scénarios)
```

## Stores

`store/store.json` rempli ; dossier généré par `node outils/store-app.js` (`store/*.md`, pages publiques de `public/`).
Visuels : `node outils/store-visuels.js postgres://…/postgres` (le compte de démo est créé admin pour poser les autres
participants des captures, puis repasse utilisateur). À compléter : éditeur, e-mail, adresse, copyright, adresse en
ligne (`urls.app`), contact de revue (`⟦…⟧` dans `store.json`), puis relancer `node outils/store-app.js`.
