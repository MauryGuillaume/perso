# Doudouzzz : cadrage avant développement (kit « App complète » 1.6.0)

> Code technique `doudouzzz`. « Les contes du soir inspirés par son doudou ». Ambiance **Famille et souvenirs**, couleurs `#AA7E17` / `#6E658D`, logo sur fond `#FBC967`.
> **Validé par guillaume le 10/12/2026** (points 2, 3 et 4 ; offre corrigée : Gratuit 2 histoires/semaine de 5 min max, Premium 5 €/mois ou 45 €/an). Ce qui suit est le cadrage initial ; le README de l’app fait foi. Kit lu : `atelier-blocs/kits/app-complete` (`kit.json` 1.6.0) : KIT.md en entier, `modele/app/app.js`, `0001_init.sql`, `app-ecrans.js`, `noyau/http.js`, `noyau/offre.js`.

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Lecture vocale et socle** | `noyau/http.js` l. 67 : `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`. La **synthèse vocale** (`speechSynthesis`) n'est soumise ni à cette politique ni à la CSP (voix de l'appareil, aucun appel réseau de la page) : **elle marche, pas d'évolution du kit nécessaire** (contrairement au GPS d'Urbanio). `screen-wake-lock` n'est pas bloqué non plus. | Web Speech API en V1, voix française de l'appareil, vitesse lente (0,85) et voix plus grave réglables. |
| ❓2 | **« Lues écran éteint »** : vraie limite | Les navigateurs **coupent `speechSynthesis` quand l'écran se verrouille** (iPhone toujours, Android dès que l'onglet passe en arrière-plan). Et la **WebView Android** de l'app Google Play générée par l'Atelier ne fournit pas `speechSynthesis` (à confirmer sur ton téléphone). | **V1 : « écran nuit »** : écran noir (pixels éteints sur OLED), texte masqué, un seul gros bouton pause à peine visible, l'écran reste allumé (Wake Lock) et s'éteint seul à la fin de l'histoire. **Vraie lecture écran verrouillé** = fichier audio produit par le serveur (Gemini TTS) joué par `<audio>` + Media Session : je le prévois en **Premium en V1.1** (le quota TTS gratuit de Gemini est très faible). Pour l'app Android : extension Capacitor `text-to-speech` côté Atelier › App mobile, ou l'audio serveur. |
| ❓3 | **Où vit la bibliothèque ?** | Ta fiche dit « sur l'appareil (IndexedDB), aucune donnée personnelle sur le serveur », alors que le kit est fait pour des comptes et des tables. | **Je suis ta fiche** : héros (prénom, âge, doudou), histoires, favoris et réglages **dans IndexedDB**, lisibles hors connexion le soir. Le serveur garde le compte, un compteur d'histoires (sans texte ni prénom) et le cache. Conséquence assumée : changer de téléphone = bibliothèque perdue (un export/import de fichier est prévu dans Réglages ; une sauvegarde dans le compte pourra venir plus tard). |
| ❓4 | **Le prénom de l'enfant ne quitte jamais le téléphone** | Une histoire porte le prénom d'un enfant de 3 à 8 ans ; l'offre gratuite de Gemini peut utiliser les contenus envoyés pour améliorer ses produits. | L'IA écrit avec des **repères** `{HEROS}` et `{DOUDOU}` (+ genre il/elle et âge), **le téléphone les remplace** par les vrais prénoms. Bonus : une histoire sans prénom est **réutilisable** → c'est le **cache** de ta fiche (moins d'appels, et repli si l'IA ne répond plus). |
| ❓5 | **Repli si l'IA tombe** (point d'attention) | Quota gratuit atteint, clé absente, panne. | Ordre : IA choisie → l'autre IA si sa clé est définie → une histoire du **cache** jamais lue par ce compte → une des **12 histoires de secours** écrites à la main (table éditable depuis l'Atelier). Chaque histoire affiche sa source et sa date : « Écrite par Gemini le 10 décembre » / « Histoire de la bibliothèque Doudouzzz ». |
| ❓6 | **Comptes** | Le kit exige un compte ; une app grand public a besoin de `INSCRIPTION_OUVERTE=1`. | Compte du parent (e-mail + mot de passe), obligatoire pour générer (quota par compte). Aucun compte enfant. |
| ❓7 | **Public des stores** | Si l'app se déclare « pour enfants » : programme Familles de Google / catégorie Enfants d'Apple (pub interdite ou certifiée, contrôle parental, règles strictes). | **App pour les parents** (`age: tous`, `enfants: false`), catégories `parents` + `livres`. L'enfant n'utilise que l'écran de lecture. |
| 8 | Rôles métier | ⟦Rôles métier⟧ vide. Pas de contenu entre utilisateurs. | **Aucun rôle métier.** `admin`, `vip`, `utilisateur` du socle suffisent. |
| 9 | Sécurité du contenu | Contes pour 3–8 ans. | Consigne système stricte (douceur, fin apaisée, pas de violence ni de peur durable, vocabulaire de l'âge), filtres de sécurité Gemini au plus strict, champs libres courts (doudou 30 car., « autre souci » 120 car.) et nettoyés. |
| 10 | Pub | Bandeau du socle. | `pub: false` sur l'écran de lecture et sur les écrans du coucher ; `PUB_ACTIVE=0` conseillé durablement (app vue par des enfants). |

## 1. Modèle de données (serveur)

Toutes les tables : `id uuid primary key default gen_random_uuid()`, `cree_le timestamptz not null default now()`, `modifie_le` + déclencheur sur les tables modifiables, `comment on` en français, index sur chaque clé étrangère. **Aucun prénom ni texte d'histoire lié à un compte.**

### `generations` (compteur d'histoires, pour le quota et les statistiques)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | | utilisateurs, **cascade** | `(compte_id, cree_le desc)` | Parent qui a demandé l'histoire |
| sorte | text check (`personnalisee`,`souci`) | oui | `personnalisee` | | | | Écran d'origine |
| theme | text (≤ 40) | non | | | | | Code du thème (`foret`, `espace`…) |
| souci | text (≤ 40) | non | | | | | Code du souci (`peur_noir`, `dispute`…, `autre`) ; le texte libre n'est pas gardé |
| duree_min | integer check (3, 5, 10, 15) | oui | 5 | | | | Durée demandée |
| source | text check (`gemini`,`claude`,`cache`,`secours`) | oui | | | | `(source, cree_le)` | Qui a fourni l'histoire |
| modele | text (≤ 60) | non | | | | | Ex. `gemini-2.5-flash` |
| histoire_id | uuid | non | | | cache_histoires, set null | oui | Histoire du cache servie |
| secours_id | uuid | non | | | histoires_secours, set null | oui | Histoire de secours servie |
| statut | text check (`ok`,`refus`,`erreur`) | oui | `ok` | | | | Refus = sécurité ou quota |
| duree_ms | integer ≥ 0 | non | | | | | Temps de réponse de l'IA |

### `cache_histoires` (histoires de l'IA, sans prénom, réutilisables)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| cle | text (64) | oui | | | | `(cle)` | Empreinte SHA-256 de la demande : sorte, thème/souci, émotion, durée, tranche d'âge, genre, type de doudou |
| titre | text (2–120) | oui | | | | | Avec repères `{HEROS}` / `{DOUDOU}` |
| texte | text (≤ 20 000) | oui | | | | | Avec repères |
| nb_mots | integer > 0 | oui | | | | | |
| fournisseur | text check (`gemini`,`claude`) | oui | | | | | |
| modele | text (≤ 60) | oui | | | | | |
| nb_lectures | integer ≥ 0 | oui | 0 | | | | Combien de fois servie |
| actif | boolean | oui | true | | | | Décoché depuis l'Atelier = plus jamais servie |

### `histoires_secours` (12 contes écrits à la main, données de départ)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| titre | text (2–120) | oui | | **oui** | | (unique) | Avec repères |
| texte | text (≤ 20 000) | oui | | | | | Avec repères |
| souci | text (≤ 40) | non | | | | `souci` | Souci traité, ou null (conte libre) |
| duree_min | integer check (3, 5, 10, 15) | oui | 5 | | | | |
| actif | boolean | oui | true | | | | |

### Sur le téléphone (IndexedDB, jamais envoyé)
`heros` (prénom, genre, âge, nom et type du doudou, couleur), `histoires` (titre et texte avec les vrais prénoms, source, date, favori, dernière lecture), `reglages` (voix, vitesse, durée par défaut, écran nuit, minuterie).

## 2. Rôles et matrice des droits

| Action | `utilisateur` Gratuit | `utilisateur` Premium | `vip` | `admin` |
| --- | --- | --- | --- | --- |
| Créer un compte, se connecter, supprimer son compte | ✅ | ✅ | ✅ | ✅ (sauf dernier admin) |
| Héros, bibliothèque, favoris, réglages (sur l'appareil) | ✅ | ✅ | ✅ | ✅ |
| Histoire personnalisée / petit souci du jour | ✅ **5 par semaine** | ✅ (plafond `HISTOIRES_JOUR_MAX` par jour) | ✅ | ✅ |
| Durée 3 ou 5 min | ✅ | ✅ | ✅ | ✅ |
| Durée 10 ou 15 min | ❌ → **Premium** | ✅ | ✅ | ✅ |
| « Autre souci » écrit librement | ❌ → **Premium** | ✅ | ✅ | ✅ |
| Lecture vocale, écran nuit, mode parent | ✅ | ✅ | ✅ | ✅ |
| Plusieurs héros (fratrie) | 1 héros | illimités | illimités | illimités |
| Bandeau de pub (si `PUB_ACTIVE=1`) | oui, jamais pendant la lecture | non | non | non |
| Cache, histoires de secours, comptes, réglages, journal | ❌ | ❌ | ❌ | ✅ (Atelier) |

## 3. Offre

| Palier | Prix TTC | Limites | Avantages |
| --- | --- | --- | --- |
| `gratuit` (pub) | 0 € | `histoires_semaine: 5`, `heros: 1` | Histoires personnalisées et petits soucis du jour, lecture vocale douce, écran nuit, bibliothèque |
| `premium` (sans pub) | **2,99 €/mois**, **19,99 €/an** (−44 %), essai 7 jours | aucune (plafond anti-abus par jour) | Histoires sans limite, histoires de 10 et 15 min, « autre souci » libre, toute la fratrie, sans publicité ; *V1.1 : lecture écran verrouillé* |

Contrôles : `offre.limite(ctx, 'histoires_semaine', n)` (n = générations `ok` des 7 derniers jours) ; `offre.exiger(ctx, 'premium')` pour 10/15 min et « autre souci ». La limite de héros est appliquée par l'écran (les héros sont sur le téléphone) à partir de `appli.offre().limites`.

## 4. Variables propres à l'app

| Variable | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `IA_FOURNISSEUR` | choix (`gemini`, `claude`) | `gemini` | IA utilisée en premier |
| `GEMINI_CLE` | texte, **secrète** | | Clé Google AI Studio |
| `GEMINI_MODELE` | texte | `gemini-2.5-flash` (vérifié au codage) | Modèle Gemini |
| `CLAUDE_CLE` | texte, **secrète** | | Clé Anthropic (facultative, sert aussi de secours) |
| `CLAUDE_MODELE` | texte | `claude-haiku-5-5` | Modèle Claude |
| `IA_DELAI_S` | entier | `40` | Délai max d'une réponse avant repli |
| `HISTOIRES_JOUR_MAX` | entier | `10` | Plafond anti-abus par compte et par jour (tous paliers sauf admin) |
| `CACHE_PART` | entier (0–100) | `30` | % de demandes servies depuis le cache quand il a une histoire jamais lue par ce compte (0 = toujours une histoire neuve) |

Réglages Atelier : `ia_active` (non = histoires du cache et de secours seulement), `message_accueil` (phrase sous le titre de l'accueil).

## 5. Routes de l'API (toutes réservées aux comptes connectés)

| Méthode et adresse | Rôle | Réponse |
| --- | --- | --- |
| `GET /api/contes/catalogue` | Thèmes, émotions, soucis, durées, quota restant de la semaine | `{ themes, emotions, soucis, durees, quota }` |
| `POST /api/contes/generer` | `{ sorte, theme?, souci?, souci_libre?, emotion?, duree_min, age, genre, doudou_type, style? }` (jamais de prénom) → IA ou repli | `{ conte: { titre, texte, source, modele, date } }` avec repères |
| `GET /api/contes/stats` (admin) | Générations par jour et par source | pour l'Atelier / Dépannage |

## 6. Écrans (onglets : Accueil, Histoire, Soucis, Bibliothèque, Compte)

| Écran | Contenu |
| --- | --- |
| **Accueil** `#/` | « Bonsoir 🌙 » ; rangée de `cercles` : les héros (initiale + doudou), dernier cercle « Ajouter » ; gros bouton « Une histoire ce soir » ; `photos` → les 4 dernières histoires et favoris en tuiles illustrées ; bouton Réglages |
| **Histoire personnalisée** `#/histoire` | Héros (cercles), doudou (nom + type : lapin, ours, chat, chien, éléphant, licorne, dinosaure, autre), thème en tuiles (forêt, espace, mer, ferme, château, dinosaures, voyage, magie), durée en `segments` 3/5/10/15 (10–15 Premium), « Écrire l'histoire » |
| **Petits soucis du jour** `#/soucis` | « Comment s'est passée sa journée ? » en `humeurs` (joyeux, triste, en colère, inquiet, fier) ; soucis en tuiles : peur du noir, cauchemar, dispute avec un copain, jalousie (petit frère/sœur), premier jour d'école, colère, doudou perdu, déménagement, séparation du soir, chagrin ; « autre souci » libre (Premium) |
| **Lecture** `#/lecture/:id` (`pub: false`) | Écran sombre (jetons `--texte`/`--fond` inversés dans `app.css`), lecture/pause, vitesse, minuterie « Bonne nuit », « Écran nuit » (noir total + Wake Lock), **mode parent** (texte en grand, sans voix, défilement doux) ; source et date en bas |
| **Bibliothèque** `#/bibliotheque` | Histoires de l'appareil, filtre Toutes / Favoris / par héros, recherche, relire, ♥, supprimer |
| **Réglages** `#/reglages` | Héros (ajout, modification), voix et vitesse (essai), durée par défaut, minuterie, export/import de la bibliothèque (fichier), « Effacer les données de l'appareil » |
| Compte | Écran du socle (offre, abonnement, supprimer mon compte) |

## 7. Stores (aperçu)

Catégories `parents` + `livres`, `age: tous`, `enfants: false`, contenu tout à `false`. Données déclarées : `email`/compte (socle), `contenu` (choix de thème et de souci : fonctionnement, 12 mois, table `generations`), `interactions`. Compte de démo en Gratuit, captures : accueil, histoire, soucis, lecture, bibliothèque, abonnement. À compléter par toi : ⟦éditeur⟧, ⟦adresse en ligne⟧, ⟦contact⟧. Sous-traitants : Render, Neon, Google (Gemini), Anthropic (si clé Claude).

## 8. Livraison

`/mnt/project-files/doudouzzz/` : `doudouzzz-v1.0.0.zip` (app complète, README, `store/`), captures, sorties « Conforme » de `verifier-app.js` et `recette-app.js`.
