# Relevo

**Votre quotidien, en plus simple.** Saisie rapide des relevés de compteurs (ou import du fichier de consommation
téléchargé depuis l'espace client), graphiques par jour et par mois, comparaison avec l'an dernier corrigée de la météo,
simulateur de tarifs (Base, Heures creuses, Tempo) et alertes de surconsommation et de fuite d'eau.

Pour tous les foyers, en particulier avec pompe à chaleur, voiture électrique ou panneaux solaires.

Version 1.0.0, construite sur le kit « App complète » 1.4.0 de l'Atelier de Blocs (référence : `KIT.md` du kit).
Node.js 18+ et PostgreSQL ; seule dépendance : `pg`.

## Démarrer

```bash
npm install
cp .env.example .env     # remplir DATABASE_URL ; DB_CREER_BASE=1 sur ta machine
npm start                # crée la base et les tables, puis http://localhost:3000
```

Première connexion : identifiant `admin`, mot de passe `adminadmin`, à remplacer immédiatement (imposé par l'app).

## Tables

Toutes les tables de l'app ont `id uuid`, `cree_le` et (si modifiables) `modifie_le` avec déclencheur. Les données d'un
foyer portent `utilisateur_id` (`on delete cascade`) : export RGPD complet et suppression du compte depuis l'app.

| Table | Rôle | Liens |
| --- | --- | --- |
| `logements` | Logement : nom, surface, chauffage, voiture électrique, panneaux solaires, code postal (et coordonnées déduites) ; archivé, jamais effacé | `utilisateurs` (cascade) |
| `compteurs` | Électricité, gaz, eau ou production solaire ; unité (kWh, m3), option tarifaire, puissance, heures creuses ; archivé | `utilisateurs`, `logements` (cascade) |
| `releves` | Index saisis (cadran total, HP ou HC) ou consommations importées d'une période (`duree_min`) ; unique par compteur, nature, cadran et horodatage | `utilisateurs`, `compteurs`, `imports` (cascade) |
| `imports` | Fichiers CSV importés (format reconnu, lignes ajoutées et ignorées, période) ; supprimer un import efface ses relevés | `utilisateurs`, `compteurs` (cascade) |
| `tarifs` | Grilles TTC du simulateur : `prix` (abonnement mensuel par kVA, prix du kWh par cadran et couleur Tempo), `plages`, `valide_du` | — |
| `meteo` | Température moyenne du jour par code postal (Open-Meteo) et degrés-jours base 18 °C (colonne calculée) | — |
| `alertes` | Surconsommation, fuite d'eau suspectée la nuit, relevé oublié ; une par compteur, type et jour | `utilisateurs`, `compteurs` (cascade) |
| `utilisateurs`, `sessions`, `journal`, `reglages`, `jetons`, `abonnements` | Socle du kit | |

**Tarifs de départ** : la migration insère le tarif réglementé (Base, Heures creuses, Tempo, en vigueur au 1er août 2025)
avec des **prix indicatifs à vérifier**. Ils se corrigent depuis l'Atelier (Données › Tarifs du simulateur) ; pour une
nouvelle grille, ajouter une ligne avec un nouveau `valide_du` : le simulateur prend la plus récente déjà en vigueur.

## Variables propres à l'app

| Variable | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `METEO_ACTIVE` | booleen | `1` | Tâche quotidienne qui récupère les températures (Open-Meteo) ; 0 : comparaison sans correction météo |
| `METEO_URL` | url | `https://archive-api.open-meteo.com/v1/archive` | Historique des températures |
| `METEO_PREVISION_URL` | url | `https://api.open-meteo.com/v1/forecast` | Températures des 7 derniers jours |
| `GEOCODAGE_URL` | url | `https://geo.api.gouv.fr/communes` | Coordonnées d'un code postal (API Géo de l'État) |
| `TACHE_HEURE` | entier | `5` | Heure (Europe/Paris) de la tâche quotidienne : météo puis alertes |
| `IMPORT_MAX_MO` | entier | `5` | Taille maximale d'un fichier importé, en Mo |

Aucune clé ni secret en plus du socle : Open-Meteo et l'API Géo sont gratuites et sans clé. Seul le centre de la
commune (latitude, longitude) est envoyé à Open-Meteo, jamais une donnée du compte. Toutes les variables : `.env.example`.

Réglages partagés (Atelier › Réglages) : `seuil_surconso_pct` (30), `seuil_fuite_litres` (20), `rappel_releve_jours` (30),
`message_tarifs` (mention sous le simulateur).

## Routes de l'API

Aucune route n'est ouverte sans compte. Chaque requête filtre sur le compte connecté : un foyer ne lit ni ne modifie
jamais les données d'un autre (404).

| Route | Rôle | Palier |
| --- | --- | --- |
| `GET /api/tableau-de-bord` | Conso du mois par compteur, tendance, dernier relevé, alertes non lues | |
| `GET POST /api/logements`, `PUT DELETE /api/logements/:id` | Logements (suppression = archivage, avec ses compteurs) | 1 logement en Gratuit |
| `GET POST /api/compteurs`, `GET PUT DELETE /api/compteurs/:id` | Compteurs (suppression = archivage) | 3 compteurs en Gratuit |
| `GET POST /api/releves`, `PUT DELETE /api/releves/:id` | Relevés ; un index ne peut ni baisser ni dépasser un relevé plus récent ; `valeur_hp` + `valeur_hc` pour deux cadrans | |
| `POST /api/compteurs/:id/import` | Import CSV (`apercu: true` pour vérifier sans enregistrer) : consommation journalière, courbe de charge (W, kW, Wh, kWh), liste d'index, eau en m³ ou litres ; doublons ignorés | premium |
| `GET /api/imports?compteur=`, `DELETE /api/imports/:id` | Historique ; annuler un import efface ses relevés | premium |
| `GET /api/conso?compteur=&pas=jour\|mois&du=&au=` | Consommation par jour ou par mois (écarts d'index répartis au prorata du temps ; les consommations importées priment) | 12 mois en Gratuit |
| `GET /api/comparaison?compteur=` | 12 derniers mois face à l'an dernier, N-1 corrigée des degrés-jours pour la part chauffage | premium |
| `GET /api/simulation?compteur=` | Coût annuel Base et Heures creuses, économie par rapport à l'option actuelle | |
| `GET /api/simulation/tempo?compteur=` | Coût annuel Tempo (jours rouges et blancs en hiver) | premium |
| `GET /api/tarifs` | Tarifs en vigueur | |
| `GET /api/alertes`, `PATCH /api/alertes/:id`, `POST /api/alertes/lues` | Alertes, marquer lue, tout marquer lu | |

**Tâche quotidienne** (`app.demarrage`, à `TACHE_HEURE` et une minute après le démarrage) : coordonnées des codes
postaux manquantes, températures jusqu'à hier (2 ans au premier passage), puis alertes : relevé oublié (toutes les
offres) ; surconsommation (7 derniers jours au-dessus des 4 semaines précédentes de `seuil_surconso_pct`) et fuite d'eau
(plus de `seuil_fuite_litres` entre 1 h et 5 h, d'après une courbe horaire ou deux index saisis la même nuit) pour
Premium. Un service indisponible ne bloque rien : nouvel essai le lendemain.

**Calculs.** Correction météo : conso de base par jour = le plus bas des mois d'été de l'an dernier ; la part au-dessus
est multipliée par DJU(N) / DJU(N-1), seulement si le compteur chauffe le logement (électricité avec chauffage électrique
ou pompe à chaleur, gaz avec chauffage au gaz). Part d'heures creuses : courbe de charge importée si elle existe, sinon
index HP / HC, sinon estimation (32 %, 44 % avec voiture électrique), toujours affichée à l'écran.

## Rôles et droits

Rôles du socle seulement (`admin`, `vip`, `utilisateur`) ; aucun rôle métier : chaque foyer gère ses propres données.

| Action | Utilisateur Gratuit | Utilisateur Premium | vip | admin | Palier |
| --- | --- | --- | --- | --- | --- |
| Logements : voir, créer, modifier, archiver | 1 logement | illimité | illimité | illimité | limite Gratuit |
| Compteurs : voir, créer, modifier, archiver | 3 compteurs | illimité | illimité | illimité | limite Gratuit |
| Relevés : saisir, corriger, supprimer | oui | oui | oui | oui | |
| Graphiques jour et mois | 12 derniers mois | tout l'historique | tout | tout | premium |
| Simulateur Base / Heures creuses | oui | oui | oui | oui | |
| Simulateur Tempo | non | oui | oui | oui | premium |
| Import CSV, annuler un import | non | oui | oui | oui | premium |
| Comparaison N-1 corrigée de la météo | non | oui | oui | oui | premium |
| Alertes surconsommation et fuite | non | oui | oui | oui | premium |
| Rappel « relevé oublié » | oui | oui | oui | oui | |
| Tarifs, météo, réglages, comptes, journal, RGPD, sauvegarde | non | non | non | oui (Atelier) | |
| Publicité (`PUB_ACTIVE=1`) | bandeau | aucune | aucune | aucune | |
| Supprimer son compte et ses données | oui | oui | oui | sauf dernier admin | |

## Offre

| Palier | Pub | Limites | Avantages | Prix TTC | Essai |
| --- | --- | --- | --- | --- | --- |
| Gratuit | oui | 1 logement, 3 compteurs, 12 mois d'historique | Relevés manuels, graphiques jour et mois, simulateur Base / Heures creuses, rappel de relevé | 0 € | |
| Premium | non | aucune | Illimité, import CSV, comparaison N-1 corrigée de la météo, Tempo, alertes, historique complet, sans publicité | 2,49 €/mois ou 17,99 €/an | 14 jours |

Pub et paiement éteints (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`) : l'écran Abonnement affiche « Bientôt disponible ».

## Écrans

Onglets : Accueil (`#/accueil`, tableau de bord et assistant de premier lancement), Compteurs (`#/mes-compteurs`,
fiche `#/mes-compteurs/:id` avec graphiques, comparaison N-1 et relevés), Saisir (`#/releve`), Tarifs (`#/tarifs`),
Compte (socle). Depuis l'accueil et les fiches : Importer un fichier (`#/import`), Alertes (`#/alertes`),
Logement (`#/logement`).

## Recette

```bash
npm run verifier                                                   # Conforme (30 règles)
npm run recette -- postgres://postgres:…@localhost:5432/postgres   # Conforme (34 scénarios)
```

## Stores

Fiche : `store/store.json` (identifiant `fr.techview.relevo`, catégories Maison et Outils, compte de démo
`demo@relevo.fr`). Restent à compléter : éditeur, adresse en ligne, hébergeur, contact de revue (⟦…⟧).
`node outils/store-app.js` régénère le dossier `store/` et les pages publiques ; `node outils/store-visuels.js
postgres://…/postgres` les icônes, la bannière et les captures (`store/visuels/`).
