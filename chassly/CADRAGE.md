# Chassly — cadrage avant développement (kit « App complète » 1.6.0)

> Code technique `chassly`. « Simple, rapide, toujours avec vous ». Ambiance **Gestion**, `#36568C` / `#2B7487`.
> À valider avant toute ligne de code. Les points **❓** attendent ta décision ; sans réponse, je pars sur ma proposition.

> **Validé le 08/12/2026** (« vasy ») : app distincte d’Abonnely, tout en v1, icône provisoire.

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Chassly et Abonnely** | Le prompt de Chassly décrit exactement Abonnely (livrée en v1.1.0 dans `abonnely/`, kit plus ancien, sans dossier `store/` ni pages publiques). | Chassly est une **app distincte** (nouveau nom, nouvel identifiant `fr.techview.chassly`, nouvelle base) partie du **kit 1.6.0 neuf**. Je reprends la logique déjà éprouvée d'Abonnely (détection CSV, avance des échéances, lettre PDF sans dépendance, rappels Brevo) en la relisant, plutôt que de tout réécrire. Abonnely n'est pas touchée. Autre choix : Chassly **remplace** Abonnely (même app renommée). |
| ❓2 | **Périmètre de la v1** | « Première version : saisie manuelle avec catalogue, total, rappels » ; import CSV et lettre PDF sont « prévus ». | **Tout livrer en v1** : la logique existe déjà, et l'import CSV et la lettre PDF sont justement ce qui rend Premium intéressant. Autre choix : v1 réduite (saisie, total, rappels, lien de résiliation), import et PDF en v1.1. |
| ❓3 | **Logo** | Aucune icône jointe (pas de `identite/icone*`). | Icône **provisoire** dessinée en SVG (calendrier + pièce, `#36568C` / `#2B7487`) aux 4 tailles, remplaçable par la tienne (mêmes noms). |
| 4 | Table `abonnements` | Le socle a déjà une table `abonnements` (l'offre Gratuit / Premium). | Les abonnements suivis vont dans **`souscriptions`** ; l'API garde `/api/abonnements` comme demandé. |
| 5 | Montants | Ton modèle dit `*_cts` ; KIT § 9 dit `numeric(12,2)`. | Je reprends **ton modèle exactement** : centimes en `integer` (aucun arrondi possible), affichés en euros par `fr.prix`. |
| 6 | Noms de colonnes | `compte`, `service` | Convention § 9 : `utilisateur_id`, `service_id`. Colonnes ajoutées *en italique*. |
| 7 | Render gratuit s'endort | La tâche quotidienne ne tourne que si le serveur est réveillé. | Tâche toutes les heures, une fois par jour à partir de `RAPPEL_HEURE`, avec **rattrapage au réveil**. Pour être sûr qu'elle passe chaque jour : un appel gratuit à `/api/sante` (cron-job.org) vers 8 h, décrit dans le README. Plus besoin avec Render Starter. |
| 8 | Agrément DSP2 | Point d'attention du prompt. | **Import CSV uniquement**, analysé en mémoire, fichier jamais gardé (seuls 3 compteurs sont enregistrés). Aucun agrégateur bancaire. |

## 1. Modèle de données

Toutes les tables : `id uuid primary key default gen_random_uuid()`, `cree_le timestamptz not null default now()`,
`modifie_le` + déclencheur `maj_modifie_le` (sauf `rappels`, jamais modifiée), `comment on` en français. Supprimer un compte supprime
ses `souscriptions` et `imports` (cascade, et `rgpd`), donc ses `rappels`.

### `services` — catalogue des services connus (partagé, géré depuis l'Atelier)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| nom | text (1–80) | oui | | oui (`lower(nom)`) | | unique | Netflix, Free Mobile… |
| categorie | text, check | oui | `autre` | | | oui | video, musique, box_internet, telephone, sport, presse, jeux, logiciel, cloud, autre |
| prix_type_cts | integer ≥ 0 | non | | | | | Prix indicatif TTC en centimes (pré-remplit le montant) |
| *periodicite_type* | text, check | oui | `mensuelle` | | | | Périodicité du prix indicatif |
| lien_resiliation | text `^https://` | non | | | | | Page de résiliation chez le service |
| *actif* | boolean | oui | `true` | | | | false = retiré du catalogue sans casser les abonnements |

Données de départ : ~40 services courants (vidéo, musique, box, mobile, salles de sport, presse, jeux, logiciels, cloud), `on conflict do nothing`.

### `souscriptions` — abonnements suivis (ton `abonnements`)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| utilisateur_id | uuid | oui | | | utilisateurs, **cascade** | `(utilisateur_id, prochaine_echeance)` | Propriétaire (seul à le voir) |
| service_id | uuid | non | | | services, **set null** | oui | Vide = saisi librement |
| libelle | text (1–80) | oui | | | | | Nom affiché |
| *categorie* | text, check | oui | `autre` | | | | Pour le graphique |
| montant_cts | integer 0–100 000 000 | oui | | | | | Montant par échéance, centimes TTC |
| periodicite | text, check | oui | `mensuelle` | | | | hebdomadaire, mensuelle, trimestrielle, semestrielle, annuelle |
| prochaine_echeance | date | oui | | | | partiel `where resilie_le is null` | Avancée automatiquement une fois passée |
| essai_fin | date | non | | | | partiel | Fin d'essai gratuit |
| *rappel_jours* | integer 0–30 | oui | `3` | | | | Délai du rappel (réglable en Premium) |
| *source* | text, check | oui | `manuel` | | | | manuel ou import |
| *resilie_le* | timestamptz | non | | | | | Archivage ; on n'efface pas |

### `imports` — relevés CSV analysés (le fichier n'est jamais gardé)
| Colonne | Type | Oblig. | Défaut | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- |
| utilisateur_id | uuid | oui | | utilisateurs, **cascade** | `(utilisateur_id, cree_le desc)` | Qui a importé |
| lignes | integer ≥ 0 | oui | `0` | | | Opérations lues |
| *detectes* / *ajoutes* | integer ≥ 0 | oui | `0` | | | Récurrents proposés / ajoutés |

### *`rappels`* — e-mails envoyés (anti-doublon)
| Colonne | Type | Oblig. | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- |
| souscription_id | uuid | oui | souscriptions, **cascade** | unique `(souscription_id, sorte, echeance)` | Abonnement rappelé |
| sorte | text, check | oui | | | echeance ou essai |
| echeance | date | oui | | | Date rappelée |
| envoye_le | timestamptz | oui (`now()`) | | | Heure d'envoi |

## 2. Rôles et matrice des droits

Rôles du socle seulement (`admin`, `vip`, `utilisateur`) ; ⟦Rôles métier⟧ vide → **aucun rôle métier**.

| Action | utilisateur Gratuit | utilisateur Premium | vip | admin |
| --- | --- | --- | --- | --- |
| Tableau de bord, totaux mois / an, graphique par catégorie | oui | oui | oui | oui |
| Chercher dans le catalogue | oui | oui | oui | oui |
| Ajouter un abonnement | **8 au plus** | illimité | illimité | illimité |
| Modifier, résilier (archiver), reprendre ses abonnements | oui | oui | oui | oui |
| Rappel e-mail (échéance, fin d'essai) | 3 jours avant | délai 0–30 j | réglable | réglable |
| Lien direct de résiliation | oui | oui | oui | oui |
| Importer un relevé CSV | **Premium** | oui | oui | oui |
| Lettre de résiliation PDF | **Premium** | oui | oui | oui |
| Voir les abonnements d'un autre compte | non | non | non | Atelier seulement |
| Catalogue, comptes, réglages | non | non | non | oui (Atelier, Dépannage) |
| Bandeau de pub (si `PUB_ACTIVE=1`) | oui | non | non | non |

## 3. Offre (format commun, pub et paiement éteints)

| Palier | Pub | Limites | Avantages | Prix TTC |
| --- | --- | --- | --- | --- |
| Gratuit | oui | 8 abonnements suivis | Catalogue, total mensuel et annuel, graphique, rappel 3 jours avant, lien de résiliation | 0 € |
| Premium | non | aucune | Illimité, import CSV, lettre PDF, délai de rappel réglable, sans pub ; essai 7 jours | **1,99 €/mois ou 14,99 €/an** (−37 %) |

## 4. Variables propres à l'app

| Variable | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `BREVO_API_KEY` | texte, **secrète**, oblig. en production | | Rappels par e-mail ; absente en développement = e-mail écrit dans le journal |
| `EMAIL_EXPEDITEUR` | texte, oblig. en production | | Adresse validée chez Brevo |
| `EMAIL_EXPEDITEUR_NOM` | texte | `Chassly` | Nom de l'expéditeur |
| `RAPPEL_HEURE` | entier | `8` | Heure (Paris) des rappels |
| `RAPPELS_ACTIFS` | booleen | `1` | 0 : aucun e-mail (tests) |
| `IMPORT_LIGNES_MAX` | entier | `5000` | Opérations lues au plus par relevé |

Réglages (Atelier › Réglages) : délai du rappel de fin d'essai (3 j), conservation des traces d'import (12 mois).
En production il faut aussi `INSCRIPTION_OUVERTE=1` (chacun crée son compte).

## 5. Routes de l'API (toutes avec compte ; aucune route publique)

| Route | Accès | Rôle |
| --- | --- | --- |
| `GET /api/tableau` | compte | Totaux mois / an, par catégorie, 5 prochains prélèvements, essais qui finissent |
| `GET /api/abonnements[?resilies=1]` · `GET /api/abonnements/:id` | compte | Ses abonnements |
| `POST /api/abonnements` | compte, limite 8 en Gratuit | Ajouter |
| `PATCH /api/abonnements/:id` | compte (délai de rappel ≠ 3 : Premium) | Modifier, résilier, reprendre |
| `DELETE /api/abonnements/:id` | compte | Archive (`resilie_le`), journalisé |
| `GET /api/services?q=` | compte | Recherche dans le catalogue |
| `POST /api/imports` | **Premium**, 3 Mo | CSV analysé en mémoire → propositions |
| `POST /api/imports/:id/ajouter` | **Premium** | Ajoute les propositions cochées |
| `GET /api/abonnements/:id/lettre.pdf` | **Premium** | Lettre A4 (coordonnées saisies à la demande, jamais enregistrées) |
| Tâche quotidienne (`demarrage`) | serveur | Échéances avancées, rappels Brevo (échéance et fin d'essai), purge des traces d'import |

## 6. Écrans (onglets : Accueil · Abonnements · Ajouter · Compte)

| Écran | Contenu |
| --- | --- |
| **Tableau de bord** `#/accueil` | Grand titre, `chiffre-cle` = total de la période, `segments` **Mois / Année**, barres par catégorie, prochains prélèvements (`montant` à droite), essais qui finissent |
| **Abonnements** `#/abonnements` | Liste triée par échéance, montant aligné, lien vers les résiliés ; fiche `#/abonnements/:id` (modifier, rappel) |
| **Ajouter** `#/ajouter` | Recherche dans le catalogue (montant pré-rempli) ou saisie libre ; lien « Importer un relevé » |
| **Importer un relevé** `#/importer` | Choix du CSV, propositions à cocher (Premium : invitation sinon) |
| **Résilier** `#/abonnements/:id/resilier` | Lien direct du service, lettre PDF (Premium), « Marquer comme résilié » |
| Compte, Abonnement, Dépannage | Écrans du socle |

## 7. Livraison prévue (`/mnt/project-files/chassly/`)

`chassly-v1.0.0.zip` (sans `node_modules` ni `.env`, avec `package-lock.json`, `.env.example`, `atelier-app.json`, README),
`store/` (fiche remplie, documents générés, visuels si le PostgreSQL de test marche), captures, et les sorties de
`verifier-app.js` et `recette-app.js` : **« Conforme »**. Dans `store.json`, je laisse en ⟦…⟧ : éditeur, adresse en ligne, contact.
