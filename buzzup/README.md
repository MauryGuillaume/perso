# Buzzup

« Le quiz en direct qui réveille vos soirées ». L'hôte ouvre un salon. Les joueurs rejoignent avec un **code à 4 chiffres** sur leur
téléphone, sans compte. Les questions arrivent en direct avec un chrono, et les points dépendent de la rapidité. Après
chaque question, le classement s'anime. L'app propose aussi le **mode équipes**, le **format buzzer**, le **partage du
podium** en image et **Rejouer**. On peut jouer un thème seul ou **mélanger plusieurs thèmes** dans une même partie (version 1.0.1). Elle compte **10 thèmes et 3 000 questions**, et chacun peut écrire ses propres quiz
(Premium).
L'app est construite sur le kit « App complète » 1.7.0 de l'Atelier de Blocs (la référence est le KIT.md du kit). Ambiance
Gestion, couleurs `#16494B` / `#F3AA34` (`public/univers.css`, `UNIVERS.md`, charte fournie le 10/12), tutoiement.

> **Nom et logo (1.1.0)** : l'app s'appelait Quizio, elle s'appelle maintenant **Buzzup**. Le logo est celui fourni par
> Guillaume : une étoile au-dessus d'un buzzer rouge, sur fond vert sapin. Il est dans `public/icone*.png` et `public/icone.svg`
> (l'image est intégrée dans le SVG). `univers.css` et `UNIVERS.md` sont copiés tels quels depuis la charte fournie
> le 10/12 (vert sapin et or, comme le logo) ; leur en-tête dit encore « Quizio ».

## Démarrer

```bash
npm install
cp .env.example .env     # remplir DATABASE_URL ; DB_CREER_BASE=1 sur ta machine
npm start                # crée la base, les tables et les 10 thèmes, puis http://localhost:3000
```

Première connexion : identifiant `admin`, mot de passe `adminadmin`, à remplacer immédiatement.
Les joueurs vont sur **`/jouer.html`**, ou scannent le QR code du salon.

## Nouveautés de la 1.1.0

- L'app s'appelle **Buzzup** (avant : Quizio). Accroche : « Le quiz en direct qui réveille vos soirées ».
- Logo de Guillaume et nouvelle charte vert sapin et or (ambiance Gestion, mais l'app garde le tutoiement, choix de Guillaume).
- Offre : Premium à **4 € par semaine**, seule formule payante ; le palier Gratuit ne change pas.
- Kit « App complète » 1.7.0 (depuis 1.6.0) : abonnement à la semaine, question secrète pour le mot de passe oublié
  (`QUESTION_SECRETE=1`), prix modifiables depuis l'Atelier. Migrations du socle `0004` et `0005`, appliquées au démarrage.

## Nouveautés de la 1.0.1

- **Mélanger les thèmes** : à l'écran « Lancer une partie », on coche un ou plusieurs thèmes (par exemple Histoire et
  Géographie + Culture générale). Chaque thème fournit sa part des questions, dans un ordre battu, et le thème s'affiche
  au-dessus de chaque question. Rejouer garde le même mélange. En Gratuit, seuls les 3 thèmes gratuits se mélangent
  (leur échantillon). Un quiz à soi se joue seul.
- Migration `db/migrations/0002_melange_themes.sql` : colonne `parties.themes`, appliquée toute seule au démarrage.

## Coûts, poste par poste (départ à 0 €)

| Poste | Option gratuite (au départ) | Option payante (quand l'app rapporte) |
| --- | --- | --- |
| Hébergement de l'app | **Render gratuit : 0 €**. L'app s'endort après 15 min sans visite et met environ 1 min à se réveiller | Render **7 $/mois** (toujours éveillée) |
| Base PostgreSQL | **Neon gratuit : 0 €** (1 Go, soit des dizaines de milliers de parties) | Neon à l'usage : environ 1 à 5 $/mois à petite échelle |
| IA (brouillons de quiz) | **0 €** : éteinte tant que `ANTHROPIC_API_KEY` est vide | Claude Haiku 5.5 ≈ 0,1 centime par quiz ; plafond de 200 par jour, soit 0,20 € par jour au pire. Claude Opus 5.5 ≈ 4 centimes par quiz |
| Adresse | `buzzup.onrender.com` : **0 €** | Nom de domaine ≈ 10 €/an (facultatif) |
| Publicité | **Aucune**, dans aucun palier | – |
| Paiement | **0 €** (éteint) | Stripe ≈ 1,5 % + 0,25 € par paiement ; RevenueCat gratuit jusqu'à 2 500 $/mois ; Apple et Google prennent 15 % |
| Stores (app mobile) | – | Google Play 25 $ une fois ; Apple 99 $/an |

Un seul serveur tient plusieurs dizaines de salons de 20 joueurs en même temps. Une partie en cours survit à un
redémarrage, parce que son état est en base.

## Tables

| Table | Rôle |
| --- | --- |
| `quiz` | Les 10 thèmes Buzzup (`sorte = 'pack'`, sans auteur) et les quiz personnels des hôtes (`perso`) |
| `questions` | Questions à 4 choix : difficulté, explication, année (`annee`), `echantillon` (les 50 du palier Gratuit), `verifiee` (fausse tant qu'un brouillon IA n'est pas relu) |
| `parties` | Salon et partie : code, état, format (`choix` ou `buzzer`), équipes, chrono, tirage figé des questions, `themes` (thèmes mélangés, 1.0.1) |
| `joueurs_partie` | Joueurs d'une partie (pseudo, avatar, équipe, score), empreinte du jeton de joueur |
| `reponses` | Une réponse par joueur et par question : choix, temps mesuré par le serveur, points |
| `usage_ia` | Brouillons IA par compte et par jour, avec les jetons consommés (garde-fou du coût) |
| `utilisateurs`, `sessions`, `journal`, `reglages`, `jetons`, `abonnements` | Socle du kit |

Les tables de l'app pointent vers `utilisateurs` en `on delete cascade` et figurent dans `rgpd`. Les parties sont effacées
90 jours après la fin (`PARTIES_JOURS`), et une partie oubliée passe en « abandonnée » après 2 h.

## Questions : les rafraîchir

Les thèmes sont chargés au démarrage depuis `db/questions/01-…json` à `10-…json` (300 questions chacun : 100 faciles,
100 moyennes, 100 difficiles). Le chargement est idempotent : les questions disparues d'un fichier sont retirées, et les
parties passées restent lisibles. Les sources se lisent ligne par ligne dans `db/questions/sources/*.txt` :

```
F|M|D | question | bonne réponse | faux 1 | faux 2 | faux 3 | explication | année
```

Corrige ou remplace des lignes, puis lance `npm run questions`. La commande vérifie les doublons et les longueurs,
régénère les JSON et tire l'échantillon Gratuit (17 + 17 + 16 questions faciles et moyennes sur les 3 thèmes gratuits).
Redémarre ensuite l'app. Les questions sont datées de 2026 : prévois de les revoir régulièrement (actualité, sport,
people, séries).

## Variables propres à l'app

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | (vide) | Clé de l'API Claude, **secrète**. Vide : génération IA éteinte (0 €) |
| `IA_MODELE` | `claude-haiku-5-5` | Modèle des brouillons (le moins cher d'abord ; `claude-opus-5-5` est plus juste mais 40 fois plus cher) |
| `IA_GENERATIONS_JOUR` | `5` | Brouillons IA par compte et par jour |
| `IA_GENERATIONS_JOUR_MAX` | `200` | Plafond de brouillons par jour pour toute l'app |
| `IA_DELAI_MS` | `45000` | Attente maximale de l'IA |
| `JOUEURS_MAX` | `20` | Joueurs par salon, hôte compris |
| `PARTIES_JOURS` | `90` | Conservation des parties terminées, en jours |
| `FUSEAU` | `Europe/Paris` | Changement de jour des quotas IA |

Réglages (Atelier › Réglages) : `ia_active` (interrupteur de l'IA), `message_accueil`. `PUB_ACTIVE=0` et
`PAIEMENT_ACTIF=0`. Toutes les variables sont dans `.env.example`.

**IA** : le code est écrit (appel à l'API Messages, puis brouillon « à relire » où chaque question doit être validée
avant de jouer), mais il **n'a pas été testé avec une vraie clé**. Avant de l'allumer, teste-le avec une clé, puis ajoute
Anthropic aux sous-traitants de `store/store.json` et régénère le dossier store.

## Routes

Routes avec compte (l'hôte) :

| Route | Rôle |
| --- | --- |
| `GET /api/packs`, `GET /api/packs/:id/apercu` | Thèmes (accessibles ou non selon le palier) et 3 exemples |
| `GET /api/quiz`, `GET /api/quiz/:id`, `DELETE /api/quiz/:id` | Mes quiz : liste, détail, archive |
| `POST /api/quiz`, `PUT /api/quiz/:id` | Créer ou modifier un quiz (**Premium**) |
| `POST /api/quiz/:id/questions`, `PATCH /api/questions/:id`, `DELETE /api/questions/:id` | Questions d'un quiz (ajout et relecture : **Premium**) |
| `GET /api/ia`, `POST /api/quiz/generer` | État de l'IA ; brouillon de quiz par l'IA (**Premium**, éteint sans clé) |
| `POST /api/parties`, `GET /api/parties` | Ouvrir un salon (limites du palier) ; `quiz_ids` : 1 à 10 thèmes à mélanger, ou un quiz à soi seul (`quiz_id` accepté aussi) ; mes dernières parties et leurs podiums |
| `GET /api/parties/:id`, `GET /api/parties/:id/flux` | État de la partie ; flux en direct (SSE) de l'hôte |
| `POST /api/parties/:id/demarrer`, `…/suivante`, `…/arreter`, `…/exclure`, `…/equipe`, `…/rejouer` | Mener la partie |
| `POST /api/parties/:id/reponse`, `…/buzz` | L'hôte qui joue aussi |

**Routes publiques** (`{ role: 'public' }`), utilisées par `jouer.html` :

| Route | Rôle |
| --- | --- |
| `GET /api/salons/:code` | Le salon existe-t-il ? (titre, nombre de joueurs, équipes) |
| `POST /api/salons/:code/rejoindre` | Pseudo et avatar, puis pose du jeton de joueur |
| `GET /api/salons/:code/flux` | Flux en direct (SSE) du joueur |
| `POST /api/salons/:code/reponse`, `…/buzz`, `…/quitter` | Répondre, buzzer, quitter |

Pourquoi elles sont publiques : les joueurs n'ont pas de compte (décision validée), parce qu'on rejoint une partie à
table en 10 secondes. Voici les garde-fous :
- Le code à 4 chiffres ne vaut que pendant la partie.
- Une même adresse ne peut pas essayer plus de 10 codes faux par minute.
- Le jeton de joueur est aléatoire, dans un cookie `HttpOnly` limité à `/api/salons`, et seule son empreinte SHA-256 est gardée en base.
- Un salon accepte 20 joueurs au plus, et l'hôte peut exclure un joueur.
- Aucune donnée de compte n'est exposée : on ne voit que le pseudo, l'avatar et le score.

## Rôles et droits

L'app n'utilise que les rôles du socle (`admin`, `vip`, `utilisateur`), sans rôle métier. Le joueur n'est pas un rôle :
c'est une personne sans compte, dans une seule partie. Seul l'hôte paie, jamais les joueurs.

| Action | Joueur (sans compte) | Gratuit | Premium | vip | admin |
| --- | --- | --- | --- | --- | --- |
| Rejoindre avec le code, répondre, buzzer, voir le classement, partager le podium | ✅ | ✅ | ✅ | ✅ | ✅ |
| Lancer une partie, équipes, buzzer, mener la partie, rejouer | ❌ | ✅ | ✅ | ✅ | ✅ |
| Thèmes (seuls ou mélangés) | – | 3 (Culture générale, Cinéma, Musique) | les 10 | les 10 | les 10 |
| Questions par partie | – | 10 au plus | 30 au plus | 30 | 30 |
| Questions tirées | – | échantillon fixe de 50 | 3 000 | 3 000 | 3 000 |
| Quiz à soi (création, modification) | ❌ | ❌ (invitation) | ✅ illimités | ✅ | ✅ |
| Brouillons IA (si allumée) | ❌ | ❌ | ✅ 5 par jour | ✅ | ✅ |
| Supprimer son compte | – | ✅ | ✅ | ✅ | ✅ (sauf le dernier admin) |
| Thèmes, consommation IA, interrupteur, comptes (Atelier) | ❌ | ❌ | ❌ | ❌ | ✅ |

## Offre

| Palier | Prix TTC | Pub | Limites | Avantages |
| --- | --- | --- | --- | --- |
| Gratuit | 0 € | aucune | `themes: 3`, `questions_par_partie: 10`, `questions: 50` | Salon jusqu'à 20 joueurs, équipes, buzzer, partage |
| Premium | **4 € par semaine**, seule formule, sans essai gratuit | aucune | aucune | Les 10 thèmes et leurs 3 000 questions, 30 questions par partie, quiz à soi illimités, nouvelles questions |

Paiement éteint (`PAIEMENT_ACTIF=0`) : l'écran Abonnement présente l'offre sans encaisser. Produits des stores :
`premium_hebdo` / `fr.techview.buzzup.premium.hebdo`, paquet RevenueCat `$rc_weekly`. Le prix se change aussi depuis
l'Atelier (Gestion › « Offre et prix »).

## Recette

- `node outils/verifier-app.js` : **Conforme**.
- `node outils/recette-app.js postgres://…/postgres` : **Conforme**.
- Les sorties complètes sont dans `recette/` (livrées à côté de ce ZIP).

## Stores

`store/store.json` est rempli : Divertissement et Événements, 13 ans et plus (contenus partagés : pseudos et quiz à soi),
aucune pub, données déclarées. Le dossier est généré par `node outils/store-app.js`, et les visuels par
`node outils/store-visuels.js`. **Il reste à remplir** l'éditeur, le copyright, l'adresse en ligne, l'hébergeur et le
contact (champs ⟦…⟧), puis à relancer les deux commandes.
