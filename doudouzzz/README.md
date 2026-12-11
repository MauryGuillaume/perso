# Doudouzzz

« Les contes du soir inspirés par son doudou ». On choisit le héros, le doudou, le thème et la durée ; l'IA écrit
l'histoire, l'app la lit d'une voix douce sur un écran sombre et la garde dans la bibliothèque de l'enfant.
Pour les parents d'enfants de 3 à 8 ans. App construite sur le kit « App complète » 1.6.0 de l'Atelier de Blocs.

## Démarrer

```bash
npm install
cp .env.example .env     # remplir DATABASE_URL, GEMINI_CLE ; DB_CREER_BASE=1 et INSCRIPTION_OUVERTE=1 sur ta machine
npm start                # crée la base et les tables, puis http://localhost:3000
```

Première connexion : identifiant `admin`, mot de passe `adminadmin`, à remplacer immédiatement.
En ligne : `INSCRIPTION_OUVERTE=1` (chaque parent crée son compte).

## Confidentialité : le prénom reste à la maison

- **Sur le téléphone (IndexedDB)** : les héros (prénom, genre, âge, nom et type du doudou), la bibliothèque (texte des
  histoires avec les vrais prénoms, favoris) et les réglages de voix. Export / import de fichier dans Réglages.
- **Sur le serveur** : le compte du parent (socle), un compteur d'histoires sans prénom ni texte (`generations`, 12 mois),
  les histoires de l'IA **sans prénom** (`cache_histoires`) et les contes de secours.
- **Vers l'IA** : thème ou souci, émotion, durée, tranche d'âge, genre et type de doudou. L'IA écrit `{HEROS}` et `{DOUDOU}`,
  l'écran les remplace. Un souci écrit librement par le parent n'est jamais gardé (le prénom y est retiré avant l'envoi).

## Écrire une histoire : ordre de repli

1. Cache (part réglée par `CACHE_PART`) : une histoire déjà écrite pour la même demande et jamais lue par ce compte.
2. IA choisie (`IA_FOURNISSEUR`), puis l'autre si sa clé est définie. Consigne stricte (douceur, fin apaisée, pas de
   violence ni de marque) et filtres de sécurité Gemini au plus strict.
3. Cache, quel que soit le tirage.
4. Un des 12 contes de secours écrits à la main (un par petit souci), modifiables depuis l'Atelier.

Chaque histoire affiche sa source et sa date : « Écrite par l'IA Gemini · 10 décembre 2026 » ou « Un conte de la
bibliothèque Doudouzzz ». Réglage Atelier `ia_active` = non : plus d'appel à l'IA (cache et secours seulement).

## Lecture vocale

Ordre : extension Capacitor `TextToSpeech` (`@capacitor-community/text-to-speech`, option « Lecture vocale » de
l'Atelier v1.42 › App mobile › Fonctions : voix native, continue écran verrouillé, texte envoyé par paragraphes entiers), sinon Web Speech API (`speechSynthesis`, voix française de l'appareil, lue phrase
par phrase pour reprendre où on en était), sinon mode parent. Ni la CSP ni la `Permissions-Policy` du socle ne bloquent
la synthèse vocale ni le Wake Lock.

- **Écran nuit** : écran noir total (luminosité nulle), l'écran reste allumé (Wake Lock) pour que la voix continue,
  deux touchers pour revenir, écran rendu à la veille 20 s après la fin.
- **Mode parent** : texte en grand, sans voix.
- Limite connue : dans un navigateur, la voix s'arrête si le téléphone se verrouille (d'où l'écran nuit).

## Tables

| Table | Rôle |
| --- | --- |
| `generations` | Une ligne par histoire demandée : compte, sorte, thème ou souci (code), durée, source, statut, temps de réponse. Quota de l'offre et statistiques. Supprimée avec le compte (`cascade`), purgée après 12 mois |
| `cache_histoires` | Histoires écrites par l'IA, sans prénom, réutilisables (clé SHA-256 de la demande) ; `actif` décoché = plus jamais servie |
| `histoires_secours` | 12 contes écrits à la main, servis quand l'IA ne répond pas |
| `utilisateurs`, `sessions`, `journal`, `reglages`, `jetons`, `abonnements` | Socle du kit |

## Variables propres à l'app

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `IA_FOURNISSEUR` | `gemini` | IA appelée en premier (`gemini` ou `claude`) |
| `GEMINI_CLE` | | Clé Google AI Studio (secrète) |
| `GEMINI_MODELE` | `gemini-3.1-flash-lite` | Modèle Gemini (offre gratuite) ; `gemini-3.6-flash` pour une meilleure plume |
| `CLAUDE_CLE` | | Clé Anthropic, facultative (secrète) |
| `CLAUDE_MODELE` | `claude-haiku-5-5` | Modèle Claude |
| `IA_DELAI_S` | `40` | Délai maximal de réponse de l'IA avant repli |
| `HISTOIRES_JOUR_MAX` | `10` | Plafond anti-abus par compte et par jour (sauf admin) |
| `CACHE_PART` | `30` | % de demandes servies depuis le cache quand il a une histoire neuve pour ce compte |

Toutes les variables : `.env.example`. Aucune route de l'app n'est ouverte sans compte.

## Routes

| Route | Accès | Rôle |
| --- | --- | --- |
| `GET /api/contes/catalogue` | compte | Thèmes, émotions, soucis, types de doudou, durées, quota de la semaine, phrase d'accueil |
| `POST /api/contes/generer` | compte | Écrit une histoire (jamais de prénom dans la demande) ; 402 au-delà de l'offre |
| `GET /api/contes/stats` | admin | Histoires des 30 derniers jours par source et statut, taille du cache |

## Rôles et droits

Rôles du socle `admin`, `vip`, `utilisateur` ; **aucun rôle métier**.

| Action | Gratuit | Premium | vip | admin |
| --- | --- | --- | --- | --- |
| Compte : créer, se connecter, supprimer | ✅ | ✅ | ✅ | ✅ (sauf dernier admin) |
| Héros, bibliothèque, favoris, réglages (sur le téléphone) | 1 héros | illimité | illimité | illimité |
| Histoire personnalisée, petit souci du jour | 2 par semaine | ✅ (10 / jour max) | ✅ | ✅ |
| Durée 3 ou 5 min | ✅ | ✅ | ✅ | ✅ |
| Durée 10 ou 15 min | Premium | ✅ | ✅ | ✅ |
| « Autre souci » écrit librement | Premium | ✅ | ✅ | ✅ |
| Lecture vocale, écran nuit, mode parent | ✅ | ✅ | ✅ | ✅ |
| Bandeau de pub (si `PUB_ACTIVE=1`) | oui, jamais pendant la lecture | non | non | non |
| Cache, contes de secours, comptes, réglages, statistiques | | | | ✅ (Atelier) |

Les histoires de secours (servies quand l'IA est indisponible) ne comptent pas dans la limite de la semaine.

## Offre

| Palier | Prix TTC | Limites | Avantages |
| --- | --- | --- | --- |
| `gratuit` (pub) | 0 € | `histoires_semaine: 2`, `heros: 1`, 3 ou 5 min | Petits soucis du jour, lecture vocale douce, écran nuit, bibliothèque |
| `premium` (sans pub) | 5 €/mois, 45 €/an, essai 7 jours | aucune | Histoires illimitées, 10 et 15 min, souci écrit avec ses mots, toute la fratrie, sans publicité |

## Recette

```bash
npm run verifier                                                  # Conforme
npm run recette -- postgres://postgres@localhost:5432/postgres    # Conforme
```

## Stores

Fiche : `store/store.json` (catégories Parents et Livres, public « tous », app pour les parents). `node outils/store-app.js`
génère le dossier `store/` et les pages publiques ; `node outils/store-visuels.js postgres://…/postgres` les icônes, la
bannière et les captures (l'écran `#/demo` remplit le téléphone de démonstration avec deux héros et quatre histoires,
seulement s'il est vide).
