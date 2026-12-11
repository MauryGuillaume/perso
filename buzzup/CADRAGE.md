# Quizio — cadrage avant développement (kit « App complète » 1.6.0)

> Code technique `quizio`. « Quiz : on s'en occupe ». À valider avant toute ligne de code.
> Les points **❓** attendent ta décision ; sans réponse, je pars sur ma proposition.
> Kit lu : `atelier-blocs/kits/app-complete/` (kit.json 1.6.0), `KIT.md` en entier, `modele/app/app.js`,
> `modele/db/migrations/0001_init.sql`, `modele/public/app-ecrans.js`, plus `noyau/http.js` (temps réel, CSP),
> `noyau/offre.js` et `public/noyau.js` (routage sans compte).
> Identité : `univers.css` et `UNIVERS.md` de ton message, copiés tels quels (Famille et souvenirs, `#C2493A` / `#B2491E`).
> **Aucun logo fourni** : je dessine une icône provisoire (bulle avec un point d'interrogation, dans les 2 couleurs), remplaçable par la tienne (mêmes noms de fichiers).

## Décisions de Guillaume (27/11) — elles priment sur la suite du document

- ❓1 temps réel par flux SSE, ❓2 joueurs sans compte (`jouer.html`), ❓3 pas de boutique ni de table `achats` : **validés**. Seul l'hôte paie (abonnement), jamais les joueurs.
- ❓4 IA : **doit rester gratuite** → éteinte tant qu'il n'y a pas de clé (0 €) ; `claude-haiku-5-5` si un jour elle est allumée, réservée à Premium.
- ❓5 V1 **complète** : salon, chrono, points, classement animé, **mode équipes, buzzer, partage des résultats**, Rejouer, quiz à soi.
- **Questions : 10 thèmes × 300 = 3 000 questions** écrites et vérifiées par Claude, datées à partir de 2026 (colonne `annee`), dans des fichiers `db/questions/<theme>.json` chargés au démarrage : les rafraîchir = livrer un nouveau fichier. Thèmes : Culture générale, Cinéma, Musique, Animé, Mode, People, Séries TV, Sport, Histoire et Géographie, Jeux vidéo.
- **Offre (remplace le § 3)** — **aucune publicité** dans aucun palier :
  - **Gratuit** : 3 thèmes (Culture générale, Cinéma, Musique), 10 questions par partie au plus, tirées d'un **échantillon fixe de 50 questions** (toujours les mêmes) ; pas de quiz à soi.
  - **Premium** : **4,99 € / mois** ou **34,99 € / an**, **sans essai gratuit** ; les 10 thèmes et leurs 3 000 questions, jusqu'à 30 questions par partie, quiz à soi illimités (et brouillons IA si allumée).
  - Limites du socle : `themes: 3`, `questions_par_partie: 10`, `questions: 50` en Gratuit ; route `{ palier: 'premium' }` pour les quiz à soi.
- Équipes : 2 à 4 équipes, répartition automatique équilibrée ; score d'équipe = moyenne de ses joueurs (équitable si les équipes sont inégales).
- Buzzer : format de partie « Buzzer » : le premier qui buzze a 5 s pour répondre ; juste = 1 000 points, faux = −250 (jamais sous 0) et le buzzer se rouvre pour les autres jusqu'à la fin du chrono.
- Partage : image du podium dessinée dans le téléphone (aux couleurs de l'app), envoyée par le partage du téléphone (WhatsApp, Messages…) ou téléchargée.

## 0. Points à trancher (cadrage initial)

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Temps réel : WebSocket** | Le socle (`noyau/http.js`, intouchable) ne gère pas les WebSocket, et une bibliothèque WebSocket ajouterait une dépendance (règle 04). | **Flux en direct (SSE, `EventSource`) + envois classiques** : le serveur pousse questions, chrono et classement à chaque téléphone ; les réponses partent par un simple `POST`. Aucune dépendance, marche chez Render, Railway et Scalingo, délai de l'ordre de 0,1 s : à table, personne ne voit la différence. `/ws/parties/:code` devient `/api/salons/:code/flux`. |
| ❓2 | **Joueurs sans compte** | Le routeur du socle renvoie vers la connexion toute personne non connectée (`public/noyau.js`, intouchable). Or un joueur doit juste taper un code et un pseudo. | Comme Albuméo : une **page séparée `jouer.html`** (même charte, sans compte, sans pub). Seul **l'hôte a un compte** (inscription ouverte). Les routes joueurs sont **publiques, justifiées dans le README** : code à 4 chiffres valable seulement pendant la partie, 10 codes faux par minute et par adresse au plus, jeton de joueur dans un cookie HttpOnly limité à la partie, 20 joueurs au plus, l'hôte peut exclure. |
| ❓3 | **Boutique de packs et achats** | Tu veux Gratuit avec pub / Premium sans pub, sans autre limite. Vendre des packs un par un demanderait un paiement hors socle (interdit, règle 23) ou une évolution du kit. | **Tous les packs gratuits**, l'écran s'appelle « Packs » au lieu de « Boutique ». **Pas de table `achats`** ni de `POST /api/achats/verifier`. Si un jour tu veux vendre des packs : évolution du kit (achats à l'unité dans le socle), dans un fil à part. |
| ❓4 | **IA : modèle et coût** | Tu as mis Réplique en pause pour le coût de l'IA. Ici l'IA ne sert qu'à **proposer un brouillon** de quiz, relu ensuite. | **Coût nul au départ** : sans clé `ANTHROPIC_API_KEY`, le bouton « Générer avec l'IA » est remplacé par « Bientôt » et tout le reste marche (création à la main, pack écrit par moi). Quand tu l'allumes : **`claude-haiku-5-5`** par défaut, ≈ **0,1 centime par quiz de 10 questions** (≈ 1 € pour 1 000 quiz générés). `claude-opus-5-5` fait des questions plus justes et plus fines mais coûte ≈ **4 centimes** par quiz (40 fois plus). Changeable chez l'hébergeur sans nouvelle version. Garde-fous : 5 générations par compte et par jour, 200 par jour pour toute l'app, interrupteur `ia_active` dans Atelier › Réglages. |
| ❓5 | **Périmètre de la V1** | V1 demandée : salon avec code, 1 pack, questions en direct, classement. | **V1** = salon avec code (20 joueurs), **1 pack de 45 questions** écrit par moi (15 faciles, 15 moyennes, 15 difficiles), questions en direct avec **chrono**, **points selon la rapidité**, **classement animé** après chaque question et podium final, **Rejouer** ; « Mes quiz » avec **création à la main** et génération IA (éteinte, ❓4). **Plus tard** : mode équipes, buzzer, partage des résultats (image), images dans les questions, autres packs. |
| ❓6 | **Quiz « public »** | Un quiz partagé avec tous les utilisateurs est un contenu publié par des inconnus : les stores exigent alors signalement et modération. | **V1 : quiz personnels privés** (seul l'auteur les lance ; les joueurs les voient pendant la partie). La colonne `public` existe, à `false`, pour plus tard. |
| ❓7 | **Prix Premium** | Premium = sans pub, rien d'autre. | **0,99 € / mois ou 7,99 € / an** (−33 %), essai 7 jours, comme Baluchon. |
| 8 | Écran de l'hôte | Pas forcément de télé à table. | L'hôte lance depuis son téléphone (ou une tablette, ou l'ordinateur branché sur la télé). **Chaque joueur voit aussi la question** sur son téléphone, avec 4 grands boutons A B C D. Case « **Je joue aussi** » (cochée) : l'hôte répond depuis son écran comme les autres. |
| 9 | Haut de l'accueil (ambiance Famille) | `cercles` puis `photos`. | **Cercles** = les thèmes (le pack Quizio, puis tes quiz), dernier cercle « **Ajouter** » = créer un quiz. **Photos** = tes **dernières parties** en cartes illustrées (podium : les 3 premiers et leur avatar). Grand bouton « Lancer une partie ». |
| 10 | Rôles métier | ⟦Rôles métier⟧ vide. | **Aucun rôle métier**. Le pack Quizio se gère par toi (admin) depuis l'Atelier › Données. |
| 11 | Ton et noms de colonnes | `UNIVERS.md` : tutoiement. Ton modèle dit `auteur`, `quiz`, `partie`, `hote`. | **Tutoiement** partout. Convention § 9 : `auteur_id`, `quiz_id`, `partie_id`, `hote_id`. `comptes(id, pseudo)` = table `utilisateurs` du socle (le pseudo est son `nom`) : pas de table en plus. Colonnes ajoutées *en italique*. |

## 1. Modèle de données

Toutes les tables : `id uuid primary key default gen_random_uuid()`, `cree_le timestamptz not null default now()`,
`modifie_le` + déclencheur `maj_modifie_le` sur les tables modifiables, `comment on` en français, index sur chaque lien.
**Supprimer un compte supprime ce qui est à lui** (cascade) : la suppression depuis l'app marche.

### `quiz` — packs Quizio et quiz personnels
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| auteur_id | uuid | non | | | utilisateurs, cascade | `(auteur_id, modifie_le desc)` | Vide = pack Quizio |
| *sorte* | text check (`pack`,`perso`) | oui | `perso` | | | `(sorte, statut)` | `check` : `pack` ⇔ pas d'auteur |
| titre | text (1–80) | oui | | | | | « Culture générale en famille » |
| theme | text (1–40) | oui | | | | | Thème affiché dans les cercles |
| *description* | text (≤ 200) | non | | | | | |
| *icone* | text check (`etoile`,`coeur`,`carte`,`sport`,`photo`,`musique`,`cuisine`,`animal`) | oui | `etoile` | | | | Pictogramme du cercle |
| public | boolean | oui | false | | | | Réservé pour plus tard (❓6) |
| *origine* | text check (`quizio`,`manuel`,`ia`) | oui | `manuel` | | | | `ia` : brouillon généré, à relire |
| *statut* | text check (`brouillon`,`pret`) | oui | `brouillon` | | | | `pret` : jouable (toutes les questions relues, 5 au moins) |
| *ordre* | integer | oui | 0 | | | | Ordre des packs |
| *archive_le* | timestamptz | non | | | | | Retiré sans effacer l'historique |

### `questions`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| quiz_id | uuid | oui | | | quiz, cascade | `(quiz_id, ordre)`, `(quiz_id, difficulte)` | |
| *ordre* | integer | oui | 0 | | | | |
| texte | text (5–200) | oui | | | | | La question |
| choix | jsonb | oui | | | | | Tableau de 2 à 4 textes (`check` : tableau, 2 à 4 éléments) |
| bonne | smallint | oui | | | | | Rang de la bonne réponse (0 à 3, `check` < nombre de choix) |
| *difficulte* | text check (`facile`,`moyen`,`difficile`) | oui | `moyen` | | | | Sert au tirage de la partie |
| *explication* | text (≤ 200) | non | | | | | Montrée après la réponse (« Le saviez-tu ? ») |
| image | text | non | | | | | Gardée pour plus tard (❓5), vide en V1 |
| *verifiee* | boolean | oui | true | | | | `false` pour une question proposée par l'IA tant que l'auteur ne l'a pas relue |

### `parties`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| quiz_id | uuid | non | | | quiz, set null | `(quiz_id)` | Le quiz joué |
| *titre* | text (1–80) | oui | | | | | Copié du quiz : l'historique reste lisible si le quiz disparaît |
| hote_id | uuid | oui | | | utilisateurs, cascade | `(hote_id, cree_le desc)` | |
| code | text `^[0-9]{4}$` | oui | tiré au hasard | parmi les parties en cours | | index unique partiel `where etat in ('attente','question','correction')` | Code à 4 chiffres |
| etat | text check (`attente`,`question`,`correction`,`terminee`,`abandonnee`) | oui | `attente` | | | `(etat, modifie_le)` | |
| *difficulte* | text check (`facile`,`moyen`,`difficile`,`melange`) | oui | `melange` | | | | |
| *nb_questions* | smallint (5–30) | oui | 10 | | | | |
| *duree_s* | smallint (10–60) | oui | 20 | | | | Chrono par question |
| *tirage* | jsonb | oui | `[]` | | | | Identifiants des questions tirées, figés au départ |
| *question_num* | smallint | oui | 0 | | | | Question en cours (0 = salon d'attente) |
| *question_fin_le* | timestamptz | non | | | | | Fin du chrono (heure du serveur) |
| *hote_joue* | boolean | oui | true | | | | « Je joue aussi » |
| *demarre_le*, *termine_le* | timestamptz | non | | | | | |

Une partie oubliée passe en `abandonnee` après 2 h sans activité ; les parties sont **effacées 90 jours** après la fin (`PARTIES_JOURS`), purge chaque jour.

### `joueurs_partie`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| partie_id | uuid | oui | | `(partie_id, lower(pseudo))` | parties, cascade | (unique) | |
| pseudo | text (1–20) | oui | | | | | Choisi en rejoignant |
| *avatar* | text check (12 animaux : `chat`,`chien`,`lapin`,`renard`…) | oui | `chat` | | | | Pastille ronde illustrée |
| score | integer ≥ 0 | oui | 0 | | | | |
| *compte_id* | uuid | non | | | utilisateurs, set null | `(compte_id)` | Rempli pour l'hôte qui joue (ou un joueur connecté) |
| *jeton_empreinte* | text | oui | | oui | | (unique) | Empreinte du jeton du joueur (cookie) ; masquée dans l'Atelier |
| *exclu* | boolean | oui | false | | | | Retiré par l'hôte |

### *`reponses`* — une ligne par joueur et par question (points, rapidité, résultats)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| joueur_id | uuid | oui | | `(joueur_id, question_id)` | joueurs_partie, cascade | (unique) | |
| partie_id | uuid | oui | | | parties, cascade | `(partie_id, question_id)` | |
| question_id | uuid | oui | | | questions, cascade | `(question_id)` | |
| choix | smallint (0–3) | oui | | | | | |
| correcte | boolean | oui | | | | | |
| temps_ms | integer ≥ 0 | oui | | | | | Mesuré par le serveur |
| points | integer ≥ 0 | oui | 0 | | | | Bonne réponse : 500 + jusqu'à 500 selon la rapidité |

Pas de `modifie_le` : une réponse ne se change pas.

### *`usage_ia`* — générations par compte et par jour (garde-fou du coût, ❓4)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | `(compte_id, jour)` | utilisateurs, cascade | (unique) | |
| jour | date | oui | | | | `(jour)` | Jour à l'heure de Paris |
| generations | integer ≥ 0 | oui | 0 | | | | |
| ia_entree, ia_sortie | integer ≥ 0 | oui | 0 | | | | Jetons consommés : coût réel visible dans l'Atelier |

Données de départ : le pack **« Culture générale en famille »** (45 questions, `on conflict do nothing`).

**RGPD** (`app.rgpd`) : `quiz` par `auteur_id` → supprimer (questions en cascade), conservation « tant que le compte existe » ;
`parties` par `hote_id` → supprimer (joueurs et réponses en cascade), « 90 jours après la partie » ; `joueurs_partie.compte_id`
→ anonymiser, « 90 jours » ; `usage_ia` → supprimer, « 13 mois ». Les joueurs sans compte ne laissent qu'un pseudo,
effacé avec la partie.

## 2. Rôles et matrice des droits

Socle seul : `admin`, `vip`, `utilisateur`. Le **joueur** n'est pas un rôle : c'est une personne sans compte, dans une seule partie.

| Action | Joueur (sans compte) | utilisateur Gratuit | utilisateur Premium | vip | admin |
| --- | --- | --- | --- | --- | --- |
| Rejoindre une partie avec le code, choisir pseudo et avatar | ✅ | ✅ | ✅ | ✅ | ✅ |
| Répondre, voir son score et le classement | ✅ | ✅ | ✅ | ✅ | ✅ |
| Lancer une partie (pack ou quiz à soi, difficulté, nombre de questions, chrono) | ❌ | ✅ | ✅ | ✅ | ✅ |
| Mener la partie : démarrer, question suivante, exclure un joueur, arrêter, rejouer | ❌ | ✅ (ses parties) | ✅ | ✅ | ✅ |
| Créer, modifier, archiver ses quiz et questions à la main | ❌ | ✅ | ✅ | ✅ | ✅ |
| Générer un brouillon de quiz par l'IA (si allumée), puis relire | ❌ | ✅ 5 / jour | ✅ 5 / jour | ✅ | ✅ |
| Voir ses dernières parties et leurs podiums | ❌ | ✅ | ✅ | ✅ | ✅ |
| Supprimer son compte | – | ✅ | ✅ | ✅ | ✅ (sauf dernier admin) |
| Gérer les packs Quizio, voir la consommation IA, couper l'IA | ❌ | ❌ | ❌ | ❌ | ✅ (Atelier) |
| Comptes, réglages, dépannage | ❌ | ❌ | ❌ | ❌ | ✅ |
| Bandeau de pub (si `PUB_ACTIVE=1`) | jamais | oui, sauf pendant la partie | non | non | non |

Aucune fonction réservée à Premium : Premium retire la pub, rien d'autre. Les 5 générations IA par jour sont un garde-fou de coût pour tous, pas une limite de l'offre.

## 3. Offre

| Palier | Prix TTC | Pub | Limites | Avantages |
| --- | --- | --- | --- | --- |
| Gratuit | 0 € | oui (accueil, Mes quiz, Packs ; jamais pendant une partie ni chez les joueurs) | aucune | Tout Quizio |
| Premium | **0,99 € / mois** ou **7,99 € / an** (−33 %), essai 7 jours | non | aucune | Sans publicité |

Pub et paiement éteints (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`) jusqu'à ce que tu les allumes.

## 4. Coûts, poste par poste (départ à 0 €)

| Poste | Au départ | Quand l'app rapporte |
| --- | --- | --- |
| Hébergement de l'app (Node, flux en direct) | **Render gratuit : 0 €**. L'app s'endort après 15 min sans visite et met ≈ 1 min à se réveiller à la première ouverture ; ensuite tout est fluide | Render payant **7 $/mois** (512 Mo, toujours éveillée) |
| Base PostgreSQL | **Neon gratuit : 0 €** (1 Go : des dizaines de milliers de parties ; se met en pause après 5 min sans requête et repart en une seconde). Pas la base gratuite de Render, qui expire au bout de 30 jours | Neon « Launch » à l'usage, sans minimum : ≈ 1 à 5 $/mois à petite échelle |
| IA (brouillons de quiz) | **0 €** : éteinte sans clé (❓4) | Haiku 5.5 ≈ 0,1 c€ par quiz ; plafond de 200 générations/jour ≈ 0,20 € par jour au pire |
| Adresse de l'app | `quizio.onrender.com` : **0 €** | Nom de domaine ≈ 10 €/an (facultatif) |
| Pub | 0 € (bandeau maison sur le web) | AdMob gratuit, il te reverse des revenus |
| Paiement | 0 € (éteint) | Stripe ≈ 1,5 % + 0,25 € par paiement ; RevenueCat gratuit jusqu'à 2 500 $ de revenus/mois ; Apple et Google prennent 15 % |
| Stores (seulement pour publier l'app mobile) | – | Google Play 25 $ une fois ; Apple 99 $/an |

Limite de la formule gratuite : un seul processus Node garde les parties en cours en mémoire (et en base). Il tient
largement **plusieurs dizaines de salons simultanés de 20 joueurs** ; au-delà, il faudra plusieurs instances payantes
et un relais entre elles (évolution prévue, pas en V1). Une partie en cours survit à un redémarrage du serveur : l'état est en base.

## 5. Variables propres à l'app

| Variable | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `ANTHROPIC_API_KEY` | texte, **secrète** | | Clé de l'API Claude ; vide = génération IA éteinte (coût nul) |
| `IA_MODELE` | texte | `claude-haiku-5-5` | Modèle Claude des brouillons (❓4 : `claude-opus-5-5` plus juste, 40 fois plus cher) |
| `IA_GENERATIONS_JOUR` | entier | `5` | Générations par compte et par jour |
| `IA_GENERATIONS_JOUR_MAX` | entier | `200` | Plafond par jour pour toute l'app |
| `IA_DELAI_MS` | entier | `45000` | Attente maximale de l'IA |
| `JOUEURS_MAX` | entier | `20` | Joueurs par salon |
| `PARTIES_JOURS` | entier | `90` | Conservation des parties terminées, en jours |
| `FUSEAU` | texte | `Europe/Paris` | Changement de jour des quotas |

Réglages partagés (Atelier › Réglages) : `ia_active` (oui par défaut, ne sert que si la clé existe), `message_accueil`.
`INSCRIPTION_OUVERTE=1` dans `.env.example` (les hôtes créent leur compte).

## 6. Routes de l'API

**Hôte (avec compte)**

| Route | Rôle |
| --- | --- |
| `GET /api/packs` | Packs Quizio prêts (nombre de questions par difficulté) |
| `GET /api/quiz` · `POST /api/quiz` | Mes quiz ; créer |
| `GET /api/quiz/:id` · `PUT /api/quiz/:id` · `DELETE /api/quiz/:id` | Un quiz et ses questions ; modifier ; archiver |
| `POST /api/quiz/:id/questions` · `PATCH /api/questions/:id` · `DELETE /api/questions/:id` | Questions : ajouter, modifier (dont « relue »), retirer |
| `POST /api/quiz/generer {theme, difficulte, nombre}` | Brouillon par l'API Claude (quota, plafond, interrupteur) : quiz `ia` en `brouillon`, questions `verifiee=false` |
| `GET /api/ia` | IA disponible ? générations restantes aujourd'hui |
| `POST /api/parties {quiz_id, difficulte, nb_questions, duree_s, hote_joue}` | Ouvre le salon, renvoie le code |
| `GET /api/parties` · `GET /api/parties/:id` | Mes dernières parties (podiums) ; une partie |
| `POST /api/parties/:id/demarrer` · `/suivante` · `/arreter` · `/rejouer` | Mener la partie ; « Rejouer » ouvre un nouveau salon avec les mêmes joueurs invités |
| `POST /api/parties/:id/exclure {joueur_id}` | Retirer un joueur |
| `GET /api/parties/:id/flux` | Flux en direct de l'hôte (joueurs qui arrivent, réponses reçues, classement) |

**Joueurs (publiques, justifiées dans le README, ❓2)**

| Route | Rôle |
| --- | --- |
| `GET /api/salons/:code` | Le salon existe-t-il et accepte-t-il encore des joueurs ? (titre, nombre de joueurs) |
| `POST /api/salons/:code/rejoindre {pseudo, avatar}` | Entre dans le salon, pose le cookie du joueur |
| `GET /api/salons/:code/flux` | Flux en direct du joueur : salon, question et fin du chrono, bonne réponse, classement, podium |
| `POST /api/salons/:code/reponse {question_id, choix}` | Une réponse par question, temps mesuré par le serveur |

## 7. Écrans

App de l'hôte (`index.html`, onglets : **Accueil · Mes quiz · Packs · Compte**) et page des joueurs (`jouer.html`, sans compte, sans pub).

| Écran | Adresse | Contenu |
| --- | --- | --- |
| **Accueil** (créer / rejoindre) | `#/accueil` | Grand titre « Quizio », `cercles` des thèmes + « Ajouter », `photos` des dernières parties (podiums), bouton « Lancer une partie », lien « Rejoindre une partie » vers `jouer.html` |
| Lancer une partie | `#/lancer` | Quiz (pack ou à moi), difficulté en `segments`, nombre de questions, chrono, « Je joue aussi » |
| **Salon d'attente** (hôte) | `#/partie/:id` (sans pub) | Code en très grand, adresse à taper ou montrer, joueurs qui arrivent en `cercles` avec leur avatar, exclure, « C'est parti » (2 joueurs au moins) |
| **Question** (hôte) | même adresse | Question, chrono en `progres`, réponses reçues « 6 / 8 », boutons si « Je joue aussi » ; fin du chrono ou tout le monde a répondu → bonne réponse et explication |
| **Classement** | même adresse | Classement animé (les lignes glissent, « +820 »), puis « Question suivante » ; à la fin, podium, « Rejouer » |
| Rejoindre (joueur) | `jouer.html` | Code à 4 chiffres (pré-rempli par `jouer.html?code=1234`), pseudo, avatar |
| **Réponse** (joueur) | `jouer.html` | Salon d'attente, question + 4 grands boutons A B C D, « Réponse envoyée », juste / faux et points, classement, podium |
| **Mes quiz** | `#/quiz` | Mes quiz (prêt / brouillon), créer, « Générer avec l'IA » (ou « Bientôt » sans clé) |
| Éditeur de quiz | `#/quiz/:id` | Titre, thème, icône ; questions (texte, 2 à 4 choix, bonne réponse, difficulté, explication) ; questions IA marquées « À relire » jusqu'à validation ; « Prêt à jouer » |
| **Packs** | `#/packs` | Les packs Quizio (1 en V1), aperçu de 3 questions, « Lancer » |
| Compte, Abonnement | socle | inchangés |

## 8. Livraison prévue

`/mnt/project-files/quizio/` : `quizio-v1.0.0.zip` (app, README, `.env.example`, `atelier-app.json`), `identite/`
(icône provisoire), `store/` (fiche remplie, documents, visuels), `captures/`, sorties **« Conforme »** de
`verifier-app.js` et `recette-app.js`. Store : catégorie `divertissement` (2ᵉ `evenements`), public `tous`, contenu
`false` partout, données déclarées : contenu (quiz et questions), interactions (parties, scores), Anthropic en
sous-traitant seulement si l'IA est allumée. Restera à toi dans `store.json` : éditeur, adresse en ligne, contact (⟦…⟧).
