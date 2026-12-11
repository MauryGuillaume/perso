# Meno

« Le jeu de rôle où tout le monde participe ». Meno mène une partie de loups-garous (et de jeux de rôle du même style)
sans téléphone qui passe de main en main : **chaque joueur reçoit son rôle sur son propre téléphone**, agit la nuit et
vote le jour avec la liste des participants. Le téléphone de l'hôte fait le **narrateur** (voix française du navigateur
et ambiances sonores générées), et l'hôte joue aussi s'il le souhaite.

App construite sur le kit « App complète » 1.7.0 de l'Atelier de Blocs (la référence est le KIT.md du kit), sur le modèle
de Buzzup pour la partie « joueurs sans compte ». Ambiance Gestion, couleur `#A68018`, vouvoiement. `public/univers.css`
et `UNIVERS.md` sont copiés tels quels depuis la charte fournie. Le logo fourni (loup doré sur fond vert) est dans
`public/icone*.png` et `public/icone.svg` ; il couvre toute l'icône, donc le fond `#FACF6B` n'apparaît pas.

## Démarrer

```bash
npm install
cp .env.example .env     # remplir DATABASE_URL ; DB_CREER_BASE=1 sur ta machine
npm start                # crée la base et les tables, puis http://localhost:3000
```

Première connexion : identifiant `admin`, mot de passe `adminadmin`, à remplacer immédiatement.
Les joueurs vont sur **`/jouer.html`** (code à 4 chiffres) ou scannent le QR code du salon. Il faut **5 joueurs au moins**.

## Déroulé d'une partie

1. **Nouvelle partie** : l'hôte ouvre un salon (et joue aussi, conseillé). Le code et le QR code s'affichent.
2. **Salon** : les joueurs rejoignent avec un prénom et un emoji. L'hôte range les joueurs dans l'ordre où ils sont
   assis, choisit la composition (3 propositions selon le nombre de joueurs : Découverte, Équilibrée, Chaos, toutes
   modifiables avec − / +), les options (capitaine, vote public ou secret, révélation à la mort, égalité) et les
   **durées** : étape de nuit par défaut, durée de chaque rôle, débat, vote, découverte du rôle.
3. **Découverte du rôle** : chacun appuie longuement sur sa carte pour la voir, à l'abri des regards.
4. **Nuit** : les rôles appelés agissent sur leur téléphone. Chaque étape dure **toujours le même temps**, même si le
   rôle n'est pas en jeu ou est mort, et les autres joueurs répondent à une question leurre (« Qui soupçonnez-vous ? »)
   pour que personne ne se trahisse en tapotant ou non son écran.
5. **Jour** : annonce des morts, élection du capitaine, débat chronométré, vote sur chaque téléphone, résultat.
6. **Fin** : camp gagnant, rôles de tous, récit de la partie, **Rejouer** avec les mêmes joueurs.

À tout moment, **🎴 Mon rôle** rappelle son rôle, ce qu'on doit faire et un conseil, et **📜 Rôles en jeu** liste la
composition. L'hôte peut mettre en pause, ajouter une minute, passer une étape, faire redire le narrateur, retirer un
joueur ou arrêter la partie.

## Rôles (66, plus les rôles maison)

| Famille | Nb | Rôles |
| --- | --- | --- |
| Jeu de base (Gratuit) | 8 | Villageois, Loup-garou, Voyante, Sorcière, Chasseur, Cupidon, Petite fille, Voleur |
| Nouvelle lune | 7 | Ancien, Bouc émissaire, Idiot du village, Protecteur, Charmeur, Médium, Corbeau |
| Personnages | 16 | Loup blanc, Grand loup, Père des loups, Enfant des bois, Chien-loup, Les deux sœurs, Les trois frères, Maître-chien, Renard, Dévouée, Ange, Juge, Chevalier, Comédien, Gourou, Villageois honnête |
| Le Pacte | 6 | Licorne, Pégase, Sirène, Louveteau, Louve chamane, Phénix |
| Anniversaire | 4 | Ventriloque, Singe curieux, Colosse, Matriarche des loups |
| Venus d'ailleurs (jeux du même style) | 25 | Enquêteur, Chef de meute, Garde du corps, Justicier, Rancunier, Tueur solitaire, Incendiaire, Survivant, Le Lassé, Maudit, Mal-aimé, Prince, Pacifiste, Apprentie voyante, Confrérie, Complice, Coriace, Malade, Rebouteuse, Empathe, Fossoyeur, Innocente, Tueur de loups, Ivrogne, Empoisonneuse |
| Rôles maison (Premium) | – | Créés par l'hôte : nom, emoji, camp, meute ou non, un pouvoir parmi aucun / voir un rôle / voir un camp / protéger / tuer / corbeau |

Les noms trop marqués des jeux d'origine ont été remplacés et **tous les textes sont réécrits** : pas de nom de marque
dans l'app ni dans les stores. Les quatre rôles « Le Pacte » ont des pouvoirs inventés pour Meno. Le catalogue est dans
`public/roles.js` (le même fichier sert au serveur et au navigateur) et le moteur de jeu dans `app/moteur.js`.

## Coûts, poste par poste (départ à 0 €)

| Poste | Option gratuite (au départ) | Option payante (quand l'app rapporte) |
| --- | --- | --- |
| Hébergement de l'app | **Render gratuit : 0 €**. L'app s'endort après 15 min sans visite et met environ 1 min à se réveiller | Render **7 $/mois** (toujours éveillée, conseillé dès qu'on joue souvent) |
| Base PostgreSQL | **Neon gratuit : 0 €** (1 Go : des dizaines de milliers de parties) | Neon à l'usage : environ 1 à 5 $/mois à petite échelle |
| Voix et sons | **0 €** : voix du navigateur et sons générés dans le téléphone, aucun service tiers | – |
| Adresse | `meno.onrender.com` : **0 €** | Nom de domaine ≈ 10 €/an (facultatif) |
| Publicité | **Aucune**, dans aucun palier | – |
| Paiement | **0 €** (éteint) | Stripe ≈ 1,5 % + 0,25 € par paiement ; RevenueCat gratuit jusqu'à 2 500 $/mois ; Apple et Google prennent 15 % |
| Stores (app mobile) | – | Google Play 25 $ une fois ; Apple 99 $/an |

Une partie en cours survit à un redémarrage du serveur : son état est en base et les minuteries repartent au démarrage.

## Tables

| Table | Rôle |
| --- | --- |
| `compositions` | Compositions enregistrées par un hôte (nom, nombre de joueurs, rôles et nombre de chaque) |
| `roles_maison` | Rôles inventés par un hôte (Premium), archivés et jamais effacés tant qu'une partie s'en sert |
| `parties` | Une partie : code, statut (salon, en cours, finie, abandonnée), composition, options et durées, **état complet du jeu** (`etat`, JSON), résumé (camp gagnant, tours, durée) |
| `joueurs_partie` | Les joueurs d'une partie : prénom, emoji, place autour de la table, empreinte du jeton, exclu |

Les actions de nuit, les votes et le récit prévus dans le cadrage comme tables séparées sont rangés dans `parties.etat` :
le moteur lit et écrit tout l'état d'un coup, ce qui évite les incohérences en plein vote. Après `JOUEURS_JOURS` jours,
les joueurs et le détail (`etat`) d'une partie finie sont effacés ; le résumé reste pour l'historique de l'hôte.

## Variables propres à l'app

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `JOUEURS_MAX` | `30` | Joueurs par partie au plus (Premium), hôte compris. Le Gratuit est limité à 8 par l'offre |
| `DUREE_ETAPE_NUIT` | `20` | Secondes par étape de nuit proposées par défaut (chaque hôte peut les changer) |
| `DUREE_DEBAT` | `180` | Secondes de débat proposées par défaut (chaque hôte peut les changer) |
| `JOUEURS_JOURS` | `7` | Jours avant l'effacement des prénoms et du détail d'une partie finie |
| `PARTIE_INACTIVE_HEURES` | `6` | Une partie sans activité depuis ce nombre d'heures est abandonnée |

`PUB_ACTIVE=0` et `PAIEMENT_ACTIF=0`. Toutes les variables sont dans `.env.example`. Les réglages du narrateur (voix,
vitesse, ambiance, volume, vibration) et les durées préférées sont gardés dans le téléphone de l'hôte (écran Réglages).

## Routes

Routes avec compte (l'hôte) :

| Route | Rôle |
| --- | --- |
| `GET /api/catalogue` | Rôles, familles, rôles maison et rôles jouables selon le palier |
| `GET/POST /api/compositions`, `PUT/DELETE /api/compositions/:id` | Compositions enregistrées (Gratuit : 1) |
| `GET/POST /api/roles-maison`, `PUT/DELETE /api/roles-maison/:id` | Rôles maison (création et modification : **Premium**) |
| `GET /api/parties`, `POST /api/parties` | Historique (`?periode=`) ; ouvrir un salon (ferme le précédent) |
| `GET /api/parties/:id`, `PUT /api/parties/:id/salon` | État ; composition, options, durées et ordre des joueurs |
| `POST /api/parties/:id/exclure`, `…/lancer`, `…/commande`, `…/terminer`, `…/rejouer` | Mener la partie |
| `GET /api/parties/:id/flux` | Flux en direct (SSE) de l'hôte |

**Routes publiques** (`{ role: 'public' }`), utilisées par `jouer.html` :

| Route | Rôle |
| --- | --- |
| `GET /api/table/:code` | La partie existe-t-elle ? (statut, nombre de joueurs, complet) |
| `POST /api/table/:code/rejoindre` | Prénom et emoji, puis pose du jeton de joueur |
| `GET /api/table/:code/flux` | Flux en direct (SSE) du joueur : il ne reçoit que **sa** vue (son rôle, ses actions) |
| `POST /api/table/:code/agir`, `…/voter`, `…/quitter` | Action de nuit ou du jour, vote, quitter |

Pourquoi elles sont publiques : les joueurs n'ont pas de compte (décision validée au cadrage), pour rejoindre une partie
à table en quelques secondes. Garde-fous :
- Le code à 4 chiffres ne vaut que pendant la partie (et 3 h après la fin, pour revoir le résultat avec son jeton).
- Une même adresse ne peut pas essayer plus de 10 codes faux par minute.
- Le jeton de joueur est aléatoire, dans un cookie `HttpOnly` limité à `/api/table`, et seule son empreinte SHA-256 est gardée en base.
- Le serveur calcule la vue de chaque joueur : **aucun rôle caché n'est envoyé** à un autre joueur (vérifié par la simulation).
- Une partie accepte 8 joueurs (Gratuit) ou 30 (Premium) au plus, et l'hôte peut retirer un joueur.
- Aucune donnée de compte n'est exposée : on ne voit que le prénom et l'emoji.

## Rôles et droits

L'app n'utilise que les rôles du socle (`admin`, `vip`, `utilisateur`). Le joueur n'est pas un rôle : c'est une personne
sans compte, dans une seule partie. Seul l'hôte paie, jamais les joueurs.

| Action | Joueur (sans compte) | Gratuit | Premium | vip | admin |
| --- | --- | --- | --- | --- | --- |
| Rejoindre avec le code, voir son rôle, agir, voter | ✅ | ✅ | ✅ | ✅ | ✅ |
| Ouvrir et mener une partie, régler les durées, rejouer | ❌ | ✅ | ✅ | ✅ | ✅ |
| Rôles jouables | – | 8 (jeu de base) | 66 + rôles maison | tous | tous |
| Joueurs par partie | – | 8 | 30 | 30 | 30 |
| Compositions enregistrées | – | 1 | illimitées | illimitées | illimitées |
| Rôles maison | ❌ | ❌ (invitation) | ✅ (50 au plus) | ✅ | ✅ |
| Ambiances sonores | – | Forêt | Forêt, Orage, Village | toutes | toutes |
| Supprimer son compte | – | ✅ | ✅ | ✅ | ✅ (sauf le dernier admin) |

## Offre

| Palier | Prix TTC | Pub | Limites | Avantages |
| --- | --- | --- | --- | --- |
| Gratuit | 0 € | aucune | `joueurs: 8`, `compositions: 1`, rôles du jeu de base | Narration, ambiance Forêt, rôles et votes sur chaque téléphone |
| Premium | **3 € par semaine**, seule formule, sans essai gratuit | aucune | aucune | Les 66 rôles, 30 joueurs, rôles maison, compositions illimitées, 3 ambiances |

Paiement éteint (`PAIEMENT_ACTIF=0`) : l'écran Abonnement présente l'offre sans encaisser. Le prix se change aussi depuis
l'Atelier (Gestion › « Offre et prix »).

## Recette

- `node outils/verifier-app.js` : **Conforme**.
- `node outils/recette-app.js postgres://…/postgres` : **Conforme** (37 scénarios du kit).
- `npm run simuler` (`outils/simuler-parties.js`) : 3 000 parties jouées par des robots avec des compositions tirées au
  hasard (rôles maison et options compris) : aucune erreur, chaque partie se termine, aucun rôle caché ne fuit vers un
  autre joueur. Les 3 compositions proposées sont valides de 5 à 30 joueurs, dans les deux paliers.
- Essai complet dans le navigateur (hôte + joueurs) : captures dans `captures/`, livrées à côté du ZIP.

## Stores

`store/store.json` est rempli : Divertissement, 13 ans et plus (violence fictive et suggérée, contenus partagés : prénoms
et rôles maison), aucune pub, données déclarées. Le dossier est généré par `node outils/store-app.js`, et les visuels par
`node outils/store-visuels.js`. **Il reste à remplir** l'éditeur, le copyright, l'adresse en ligne, l'hébergeur et le
contact (champs ⟦…⟧), puis à relancer les deux commandes.
