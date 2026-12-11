# Meno : cadrage avant développement (kit « App complète » 1.7.0)

> Code technique `meno`. « Le jeu de rôle où tout le monde participe ». Ambiance **Gestion**, couleurs `#A68018` / `#83640E`, logo sur fond `#FACF6B`.
> **À valider avant toute ligne de code.** Les points **❓** attendent ta décision ; sans réponse, je pars sur ma proposition.
> Kit lu : `atelier-blocs/kits/app-complete/` (`kit.json` 1.7.0 : écrans sans compte, période **semaine**), `KIT.md` §§ 7, 8, 17.3, 19 ; modèle de partie à plusieurs téléphones repris de **Buzzup** (salon avec code, joueurs sans compte, flux en direct).
> Identité : `univers.css` et `UNIVERS.md` de ton message, copiés tels quels ; icônes tirées de ton logo (WebP décodé).

## Ce que tu as demandé (11/12), en clair

1. **Chaque joueur a son téléphone** : il y reçoit son rôle en secret, et **tous les votes** se font sur le téléphone, avec la liste des prénoms.
2. **Composition avant la partie** : on choisit les rôles et **le nombre de chacun**.
3. **Fiche « Mon rôle »** accessible à tout moment pendant le jeu : ce que je dois faire, quand je me réveille, comment je gagne.
4. **Tous les rôles actuels du Loup-Garou** (extensions comprises, jusqu'à l'édition 25 ans de septembre 2026) **+ ceux des jeux du même style**.
5. **Un seul prix : 3 € par semaine.** Rien d'autre.

## Décisions de Guillaume (11/12) — elles priment sur la suite du document

- ❓1 kit App complète + serveur, ❓2 seul l'hôte a un compte, joueurs avec code : **validés**. Les autres ❓ partent sur ma proposition.
- **Durées réglables** : durée de chaque étape de nuit (une durée par défaut + une durée propre à chaque rôle si on veut) et durée du débat, dans Réglages (valeurs par défaut) et dans le salon (pour cette partie). Les étapes d'un rôle absent ou mort durent quand même leur temps.
- **3 compositions proposées** dès qu'on saisit le nombre de joueurs (ex. *Découverte*, *Équilibrée*, *Chaos*), toujours modifiables avec les compteurs − / + avant de lancer.
- **Offre** : Gratuit **sans pub**, **rôles du jeu de base seulement** (§ 1.1 : Villageois, Loup-garou, Voyante, Sorcière, Chasseur, Cupidon, Petite fille, Voleur, Capitaine) et **8 joueurs au plus** ; Premium **3 € / semaine** : tout le reste (≈ 70 rôles, 30 joueurs, rôles maison, compositions enregistrées illimitées, 3 ambiances). Les colonnes « G » et le tableau du § 4 sont remplacés par cette règle.

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Plusieurs téléphones = il faut un serveur** | Ton prompt part du socle PWA « sans API, un seul téléphone, hors ligne ». Dès que chaque joueur a son téléphone, les téléphones doivent se parler : impossible sans serveur. | **Kit « App complète » 1.7.0** (Node + PostgreSQL), comme Buzzup : flux en direct (SSE) du serveur vers chaque téléphone, choix et votes par simple envoi. Il faut Internet sur chaque téléphone (4G ou wifi). Coût de départ **0 €** (Render + Neon gratuits, § 4). Le socle PWA reste valable pour la charte et les icônes. |
| ❓2 | **Qui a un compte, qui paie** | Une colo ou une soirée : demander un compte à 15 joueurs tue l'usage (et ce sont parfois des mineurs). | **Seul l'hôte (celui qui lance la partie) a un compte et paie.** Les joueurs rejoignent **sans compte** avec un **code à 4 chiffres** (ou le QR code affiché par l'hôte) + prénom + emoji. Écrans et routes `public` (kit 1.6.1), justifiés dans le README. 30 joueurs au plus. |
| ❓3 | **Gratuit ou pas du tout ?** | Le kit impose toujours un palier « Gratuit » (on peut le rendre très limité). « 3 €/semaine et c'est tout » peut vouloir dire « pas de pub, pas de mensuel » ou « rien de gratuit ». | **Gratuit sans pub, limité** : 10 rôles classiques, 10 joueurs au plus. **Premium 3 €/semaine** (sans essai, sans mensuel ni annuel) : tous les rôles, 30 joueurs, rôles maison, compositions enregistrées illimitées. Sans palier gratuit utile, personne ne découvre l'app sur les stores. *Décision posée en carte dans le fil.* |
| ❓4 | **Le meneur** | Tout le monde joue : l'app est le meneur. | **L'hôte joue aussi** (case « Je joue aussi », cochée). Son téléphone (ou une tablette posée au milieu) est le **téléphone narrateur** : voix française et ambiance sonore. Il garde quelques boutons de maître du jeu (pause, prolonger le débat, exclure un joueur) qui **ne montrent aucun rôle**. |
| ❓5 | **La nuit ne doit rien trahir** | Si seuls les rôles qui agissent touchent leur écran, on devine qui ils sont. | **Tous les téléphones affichent le même écran de nuit sombre.** Celui qui a un rôle à jouer voit ses choix ; les autres répondent à une question leurre (« Qui soupçonnez-vous ? ») qui sert aussi au récap de fin. Chaque étape de la nuit dure **le même temps**, que le rôle soit en jeu, vivant ou mort. Petite vibration quand c'est son tour (réglable). |
| ❓6 | **Rôles révélés à la mort ?** | Les variantes changent selon les groupes. | Option de partie : **rôle révélé** (défaut), **camp seulement**, ou **rien**. Les morts passent en **spectateur** (voient tous les rôles, ne votent plus). |
| ❓7 | **Rôles maison** | Ton prompt les cite dans la « différence ». | **V1** (Premium) : nom, camp, texte d'explication, et un **pouvoir pris dans la liste des pouvoirs existants** (voir un rôle, protéger, tuer, se lier…) ou aucun. Pas d'éditeur de pouvoir libre. |
| ❓8 | **Noms et textes des rôles** | « Loups-Garous de Thiercelieux » est une marque (Zygomatic / Asmodee) ; les mécaniques ne sont pas protégées, les noms originaux, textes et illustrations des cartes le sont. | **Aucun nom de jeu existant dans l'app ni sur les stores.** Noms communs gardés (Loup-garou, Voyante, Sorcière, Chasseur…), noms distinctifs **renommés** (ex. « Joueur de flûte » → *Charmeur*), **tous les textes écrits par moi**, icônes dessinées pour Meno. |
| 9 | **Narration** | Pas de service externe. | Voix **de synthèse du téléphone** (fr-FR, gratuite, sans réseau) qui lit des textes écrits par moi, dans l'ordre des réveils ; **3 ambiances** sonores (forêt, orage, village) fabriquées dans le téléphone (Web Audio) : aucun son sous licence d'un tiers. |
| 10 | **Charte Gestion pour un jeu** | `UNIVERS.md` impose l'accueil « chiffre clé + segments + montants ». | Accueil : chiffre clé = **parties jouées** sur la période (segments Semaine / Mois / Année), dernières parties avec le **nombre de joueurs aligné à droite** et le camp gagnant. Écrans de nuit **sombres** en inversant les variables (`--texte` en fond, `--fond` en texte) : aucune couleur en dur. Vouvoiement comme le veut `UNIVERS.md`. |
| 11 | **Plus tard** | | Mode « un seul téléphone » sans réseau (ton prompt d'origine) ; événements de lune ; lieux du village ; chat des loups ; partage d'un résumé en image. |

## 1. Les rôles (V1 : tous)

Camps : 🏠 Village, 🐺 Loups, ⭐ Solitaire. Colonne « Origine » = d'où vient la mécanique (pour toi, jamais affiché).
Chaque rôle a dans l'app : nom, camp, niveau (Découverte / Confirmé / Expert), « Votre but », « Quand vous jouez », « Comment faire sur le téléphone », conseils. **G** = disponible en Gratuit (❓3).

### 1.1 Jeu de base
| Rôle Meno | Camp | Pouvoir (réécrit) | |
| --- | --- | --- | --- |
| Villageois | 🏠 | Aucun pouvoir : il débat et vote. | G |
| Loup-garou | 🐺 | Chaque nuit, les loups choisissent ensemble une victime (vote sur leurs téléphones, majorité). | G |
| Voyante | 🏠 | Chaque nuit, découvre le rôle d'un joueur. | G |
| Sorcière | 🏠 | Une potion pour sauver la victime de la nuit, une pour éliminer quelqu'un. | G |
| Chasseur | 🏠 | En mourant, élimine aussitôt un joueur de son choix. | G |
| Cupidon | 🏠 | La 1re nuit, lie deux amoureux : si l'un meurt, l'autre aussi ; un couple loup + villageois joue pour lui seul. | G |
| Petite fille | 🏠 | *Adaptation téléphone* : pendant le tour des loups, peut « entrouvrir les yeux » et voir le prénom d'un loup au hasard ; 1 chance sur 4 que les loups voient le sien. | G |
| Voleur | 🏠 | La 1re nuit, échange son rôle contre l'un des 2 rôles non distribués. | |
| Capitaine (élection) | — | Élu le 1er jour, sa voix compte double ; en mourant, désigne son successeur. Option de partie. | G |

### 1.2 Extension « Nouvelle Lune »
| Rôle Meno | Camp | Pouvoir | |
| --- | --- | --- | --- |
| Ancien | 🏠 | Survit à la 1re attaque des loups ; si le village l'élimine, tous les villageois perdent leurs pouvoirs. | G |
| Bouc émissaire | 🏠 | En cas d'égalité au vote, c'est lui qui part ; il choisit qui pourra voter le lendemain. | |
| Idiot du village | 🏠 | Éliminé par le vote, il est épargné mais ne vote plus. | G |
| Protecteur *(ex-Salvateur)* | 🏠 | Chaque nuit, protège un joueur des loups, jamais deux nuits de suite le même. | G |
| Charmeur *(ex-Joueur de flûte)* | ⭐ | Charme 2 joueurs par nuit ; gagne quand tous les vivants sont charmés. | |
| Médium *(ex-Gitane)* | 🏠 | Certaines nuits, fait poser une question oui/non à un mort, qui répond sur son téléphone. | |
| Corbeau | 🏠 | Chaque nuit, désigne un suspect qui commence le vote avec 2 voix contre lui. | |

### 1.3 Extension « Personnages »
| Rôle Meno | Camp | Pouvoir | |
| --- | --- | --- | --- |
| Loup blanc | ⭐ | Loup avec les loups, mais une nuit sur deux peut dévorer un loup ; gagne seul. | |
| Grand loup | 🐺 | Dévore une 2e victime tant qu'aucun loup n'est mort. | |
| Père des loups *(ex-Infect…)* | 🐺 | Une fois, transforme la victime des loups en loup au lieu de la tuer. | |
| Enfant des bois *(ex-Enfant sauvage)* | 🏠→🐺 | Choisit un modèle la 1re nuit ; si le modèle meurt, il devient loup. | |
| Chien-loup | 🏠/🐺 | Choisit son camp la 1re nuit. | |
| Les deux sœurs / Les trois frères | 🏠 | Se connaissent et se concertent certaines nuits (sur leurs téléphones). | |
| Maître-chien *(ex-Montreur d'ours)* | 🏠 | Chaque matin, son chien aboie si l'un de ses voisins de table est un loup. | |
| Renard | 🏠 | Flaire un groupe de 3 voisins : s'il n'y a aucun loup, il perd son flair. | |
| Dévouée *(ex-Servante dévouée)* | 🏠 | Peut prendre le rôle d'un joueur éliminé au vote, avant qu'il soit révélé. | |
| Ange | ⭐ | Gagne seul s'il est éliminé au tout premier vote ; sinon devient villageois. | |
| Juge *(ex-Juge bègue)* | 🏠 | Une fois, déclenche un second vote le même jour. | |
| Chevalier *(ex-…à l'épée rouillée)* | 🏠 | Dévoré, il blesse le 1er loup à sa gauche, qui meurt la nuit suivante. | |
| Comédien | 🏠 | 3 rôles sont posés devant lui ; chaque nuit, il en emprunte un. | |
| Gourou *(ex-Abominable sectaire)* | ⭐ | Le village est coupé en deux groupes ; il gagne quand l'autre groupe a disparu. | |
| Villageois honnête *(ex-Villageois-villageois)* | 🏠 | Son rôle est connu de tous : on peut lui faire confiance. | |

### 1.4 Extension « Le Pacte » (6 personnages)
| Rôle Meno | Camp | Pouvoir |
| --- | --- | --- |
| Licorne | 🏠 | Une fois, sauve un joueur ; chaque nuit, peut doubler la voix d'un joueur au vote du lendemain. |
| Pégase | 🏠 | Une fois, élimine un joueur ; peut retirer à quelqu'un son droit de vote. |
| Sirène | ⭐ | Envoûte un joueur qui doit voter comme elle. |
| Louveteau *(ex-Loup-garou junior)* | 🐺 | S'il meurt, les loups dévorent deux victimes la nuit suivante. |
| Louve chamane | 🐺 | Chaque nuit, apprend si un joueur a un pouvoir. |
| Phénix | 🏠 | Une fois, renaît après sa mort. |

> ⚠️ Pour ces 6 rôles, je n'ai trouvé que les pouvoirs de la Licorne et du Pégase ; les 4 autres sont **des pouvoirs Meno** inspirés de leur nom. Comme les textes sont réécrits de toute façon, ça ne change rien pour l'app.

### 1.5 Édition 25 ans (septembre 2026)
| Rôle Meno | Camp | Pouvoir |
| --- | --- | --- |
| Ventriloque *(ex-Marionnettiste)* | 🏠 | Sa marionnette meurt à sa place la 1re fois ; ensuite il ne parle plus que par gestes. |
| Singe curieux *(ex-Singe savant)* | 🏠 | Une nuit, regarde autant de rôles qu'il veut… mais meurt s'il tombe sur un loup. |
| Colosse | 🏠 | Attaqué par les loups, il entraîne l'un d'eux dans la mort. |
| Matriarche *(ex-Puissante Mère des loups)* | 🐺 | Renforce la meute et peut annuler le pouvoir d'un joueur pour une nuit. |

### 1.6 Jeux du même style (mécaniques reprises, noms et textes Meno)
| Rôle Meno | Camp | Pouvoir | Origine |
| --- | --- | --- | --- |
| Enquêteur | 🏠 | Chaque nuit, apprend le **camp** (pas le rôle) d'un joueur. | Mafia (shérif) |
| Chef de meute | 🐺 | Loup qui paraît « Village » à l'Enquêteur et à la Voyante. | Mafia (parrain) |
| Garde du corps | 🏠 | Protège un joueur et meurt à sa place s'il est attaqué. | Mafia / Town of Salem |
| Justicier | 🏠 | Peut tuer la nuit ; s'il tue un innocent, il meurt de remords. | Town of Salem |
| Rancunier | ⭐ | Reçoit une cible : gagne si elle est éliminée par le vote. | Town of Salem |
| Tueur solitaire | ⭐ | Tue une personne chaque nuit ; gagne s'il reste seul. | Town of Salem |
| Incendiaire | ⭐ | Asperge un joueur par nuit, puis embrase tous les aspergés d'un coup. | Town of Salem |
| Survivant | ⭐ | Gagne s'il est en vie à la fin, quel que soit le vainqueur ; 2 protections. | Town of Salem |
| Le Lassé | ⭐ | Gagne s'il est éliminé par le vote, à n'importe quel moment. | One Night (tanneur) |
| Maudit | 🏠→🐺 | Attaqué par les loups, il ne meurt pas : il devient loup. | Ultimate Werewolf |
| Mal-aimé | 🏠 | Villageois que la Voyante voit comme un loup. | Ultimate Werewolf (lycan) |
| Prince | 🏠 | Désigné par le vote, il révèle son rôle et ne part pas (une fois). | Ultimate Werewolf |
| Pacifiste | 🏠 | Vote toujours « grâce » : ne peut éliminer personne. | Ultimate Werewolf |
| Apprentie voyante | 🏠 | Devient Voyante quand la Voyante meurt. | Ultimate Werewolf |
| Confrérie | 🏠 | 2 ou 3 joueurs qui se connaissent dès la 1re nuit. | Ultimate Werewolf (francs-maçons) |
| Complice | 🐺 | Connaît les loups mais n'est pas loup (la Voyante le voit villageois). | Ultimate Werewolf (sbire) |
| Coriace | 🏠 | Attaqué par les loups, il meurt seulement la nuit suivante. | Ultimate Werewolf |
| Malade | 🏠 | S'il est dévoré, les loups ne peuvent pas tuer la nuit suivante. | Ultimate Werewolf |
| Rebouteuse | 🏠 | Chaque nuit, condamne un joueur au silence pendant le débat du lendemain. | Ultimate Werewolf (vieille sorcière) |
| Empathe | 🏠 | Chaque matin, apprend combien de ses 2 voisins vivants sont des loups. | Blood on the Clocktower |
| Fossoyeur | 🏠 | Apprend le rôle exact de chaque éliminé du jour (utile si les rôles ne sont pas révélés). | Blood on the Clocktower |
| Innocente | 🏠 | Le premier à l'accuser au vote meurt s'il est du village (une fois). | Blood on the Clocktower (vierge) |
| Tueur de loups | 🏠 | Une fois, accuse publiquement un joueur : si c'est un loup, il meurt. | Blood on the Clocktower (pourfendeur) |
| Ivrogne | 🏠 | Croit avoir un autre rôle du village… mais ses informations sont fausses. Il ne le saura qu'à la fin. | Blood on the Clocktower |
| Empoisonneuse | 🐺 | Chaque nuit, empoisonne un joueur : son pouvoir échoue jusqu'au matin. | Blood on the Clocktower |

**≈ 70 rôles** au total. Les rôles « physiques » (voisins de table) utilisent l'**ordre autour de la table**, que l'hôte règle dans le salon. Je laisse de côté les jeux à mécanique différente (Avalon, Secret Hitler : missions, pas de nuit). Les cartes « événements » et les « lieux » des extensions viennent plus tard (§ 0, point 11).

**Composition** : écran avec un compteur − / + par rôle, filtres par camp et par niveau, contrôle en direct (« 14 rôles pour 12 joueurs », +2 avec le Voleur, au moins 1 loup), bouton « Proposer une composition » (équilibre selon le nombre de joueurs), et enregistrement comme modèle (« Colo 15 joueurs »).

## 2. Déroulé d'une partie sur les téléphones

1. **Salon** : l'hôte crée la partie → code à 4 chiffres + QR code. Les joueurs rejoignent (prénom + emoji) ; l'hôte les range dans l'ordre de la table, choisit la composition et les options (durée du débat, vote public ou secret, rôles révélés, capitaine).
2. **Distribution** : chaque téléphone affiche « Touchez et maintenez pour voir votre rôle » (rien ne s'affiche si on relâche : le voisin ne voit rien). Bouton « J'ai compris » ; la partie démarre quand tout le monde a validé.
3. **Nuit** : le narrateur parle, rôle par rôle, dans l'ordre officiel ; même écran sombre pour tous (❓5). Choix sur la liste des prénoms vivants.
4. **Matin** : le narrateur annonce les victimes, chaque téléphone les affiche ; les éliminés passent en spectateur.
5. **Débat** : chronomètre sur tous les téléphones (3 min par défaut, l'hôte peut prolonger ou couper).
6. **Vote** : sur chaque téléphone, la liste des prénoms vivants ; résultat affiché quand tout le monde a voté (ou à la fin du temps), avec qui a voté qui si le vote est public ; égalité : second tour entre les ex-aequo, puis personne (ou le Bouc émissaire).
7. **Fin** : camp gagnant, tous les rôles révélés, **récit de la partie** (nuit par nuit, qui a fait quoi).

**Toujours à portée de doigt** pendant la partie : **« Mon rôle »** (fiche complète, affichée en maintenant appuyé) et **« Rôles en jeu »** (la composition, sans dire qui a quoi). Un téléphone qui se verrouille ou perd le réseau **revient dans la partie tout seul** (jeton gardé sur le téléphone).

## 3. Modèle de données

Toutes les tables : `id uuid`, `cree_le`, `modifie_le` + déclencheur, `comment on` en français, index sur chaque lien. Le **catalogue des rôles est dans le code** (`app/roles.js`, aussi servi aux écrans) : rien en base, mis à jour par une nouvelle version.

| Table | Colonnes principales | Notes |
| --- | --- | --- |
| `compositions` | `auteur_id` (cascade), `nom`, `roles jsonb` (`{ "voyante": 1, "loup": 3 }`), `nb_joueurs`, `options jsonb` | Modèles de l'hôte ; limite Gratuit : 1 |
| `roles_maison` | `auteur_id` (cascade), `nom`, `camp` check, `pouvoir` check (liste du catalogue ou `aucun`), `texte` (≤ 600) | Premium (❓7) |
| `parties` | `hote_id` (cascade), `code` char(4) (unique parmi les parties non finies), `statut` check (`salon`,`en_cours`,`finie`,`abandonnee`), `composition jsonb` (copie), `options jsonb`, `phase`, `tour`, `etat jsonb` (machine à états, survit à un redémarrage), `camp_gagnant`, `commencee_le`, `finie_le` | |
| `joueurs_partie` | `partie_id` (cascade), `prenom` (≤ 20), `emoji`, `place`, `jeton_hash`, `role`, `camp`, `vivant`, `mort_tour`, `cause`, `est_hote` | Pas de compte ; **effacés 7 jours après la partie** (seuls restent le nombre de joueurs et le gagnant) |
| `actions` | `partie_id`, `tour`, `etape`, `joueur_id`, `cibles uuid[]`, `valeur jsonb` | Choix de nuit, leurres compris |
| `votes` | `partie_id`, `tour`, `scrutin`, `votant_id`, `cible_id` (vide = aucun) | |
| `recit` | `partie_id`, `tour`, `phase`, `texte`, `visible` (`tous`, `fin`) | Le récit de fin |

## 4. Rôles, offre, coûts

**Rôles de l'app** : `admin`, `vip`, `utilisateur` du socle ; **aucun rôle métier**. Les joueurs n'ont pas de compte.

| Action | Joueur (sans compte) | Utilisateur Gratuit | Premium (vip, admin) |
| --- | --- | --- | --- |
| Rejoindre une partie, voir son rôle, jouer, voter | ✅ | ✅ | ✅ |
| Lancer une partie | – | ✅ 10 joueurs, 10 rôles **G** | ✅ 30 joueurs, ≈ 70 rôles |
| Compositions enregistrées | – | 1 | illimitées |
| Rôles maison | – | – | ✅ |
| Ambiances sonores | – | 1 (forêt) | 3 |

**Offre (❓3)** : Gratuit **sans pub** ; Premium **3 € TTC / semaine**, `prix: { semaine: 3 }`, sans essai, aucun autre achat. Sur l'écran Abonnement du socle, une seule carte, pas de bascule de période. Sur mobile, paquet `$rc_weekly` (Apple et Google prennent 15 % : ≈ 2,55 € net). Pub et paiement éteints (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`) jusqu'à ce que tu les allumes ; le prix reste modifiable depuis l'Atelier (Gestion › Offre et prix).

**Coûts au départ : 0 €** — Render gratuit (l'app s'endort après 15 min sans visite, ≈ 1 min de réveil à la première ouverture), Neon gratuit (base à Francfort), adresse `meno.onrender.com`, voix et sons fabriqués dans le téléphone. Ensuite : Render 7 $/mois pour une app toujours éveillée, Google Play 25 $ une fois, Apple 99 $/an.

## 5. Variables propres à l'app

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `JOUEURS_MAX` | `30` | Joueurs par partie au plus (Premium) |
| `DUREE_ETAPE_NUIT` | `20` | Secondes par étape de nuit (identique pour tous les rôles) |
| `DUREE_DEBAT` | `180` | Durée de débat par défaut, en secondes |
| `JOUEURS_JOURS` | `7` | Jours avant l'effacement des prénoms d'une partie finie |
| `PARTIE_INACTIVE_HEURES` | `6` | Une partie sans activité est abandonnée |

## 6. Routes (résumé)

- **Hôte (compte)** : `GET|POST|PUT|DELETE /api/compositions`, `/api/roles-maison` (Premium), `POST /api/parties` (crée le salon), `PUT /api/parties/:id/salon` (ordre, composition, options), `POST /api/parties/:id/lancer|pause|prolonger|exclure`, `GET /api/parties` (historique, chiffre clé).
- **Joueurs (`public`, justifiées dans le README)** : `POST /api/table/rejoindre` (code + prénom ; 10 codes faux par minute et par adresse au plus ; jeton dans un cookie HttpOnly limité à la partie), `GET /api/table/flux` (flux en direct, chaque téléphone ne reçoit **que ce qu'il a le droit de voir** : son rôle, ses choix, jamais l'état complet), `POST /api/table/action`, `POST /api/table/vote`, `POST /api/table/pret`.
- Le serveur décide de tout (ordre de nuit, résolution des pouvoirs, victoire) : un téléphone ne peut pas tricher en lisant le code de la page.

## 7. Écrans

| Écran | Onglet | Contenu | Actions |
| --- | --- | --- | --- |
| Accueil | Accueil (accueil) | Chiffre clé « parties jouées », segments Semaine / Mois / Année, dernières parties (joueurs à droite, camp gagnant) | **Lancer une partie**, Rejoindre une partie |
| Rôles | Rôles (liste) | Catalogue des ≈ 70 rôles, filtres camp / niveau / origine, fiche détaillée | Voir une fiche, créer un rôle maison (Premium) |
| Compositions | Compositions (document) | Modèles enregistrés | Créer, modifier (compteurs − / +), proposer automatiquement |
| Réglages | Réglages (reglages) | Voix (choix, vitesse, test), volume et ambiance, durées, options par défaut, vibration | Enregistrer |
| Compte / Abonnement | Compte (compte) | Écrans du socle | |
| Salon (hôte) | – | Code + QR, joueurs arrivés, ordre de table, composition, options | Lancer |
| Rejoindre (public) | – | Code, prénom, emoji | Entrer |
| Partie (public, hôte et joueurs) | – | Révélation du rôle → nuit → matin → débat → vote → spectateur → fin et récit ; barre fixe **Mon rôle** / **Rôles en jeu** ; chez l'hôte, voix, ambiance et boutons de maître du jeu | Choisir, voter, « J'ai compris » |

## 8. Livraison prévue

ZIP `meno-v1.0.0.zip` (app complète sans `node_modules`), `CADRAGE.md`, README (lancement, déploiement Render + Neon, routes publiques justifiées, variables), `store/` (fiche, pages, visuels), captures ; `verifier-app.js` et `recette-app.js` **« Conforme »**, plus une **recette de partie simulée** (8 puis 20 joueurs robots, toutes les combinaisons de rôles délicates : amoureux, Ancien, Ivrogne, Voleur, égalités).
