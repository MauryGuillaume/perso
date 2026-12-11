# Dozo — cadrage de l'app « défi quotidien en une dose »

> Concept complet, à valider avant toute ligne de code. Les points **❓** attendent ta décision ; sans réponse, je pars sur ma proposition.
> Logo de départ : la gélule bleu / jaune (`defi-quotidien/logo-gelule.jpeg`).

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ✅1 | **Recouvrement avec Kapsule** (tranché le 12/11 : app séparée) | Kapsule (ex-Livora) a pour accroche « Ton rituel quotidien en une capsule par jour » et contient déjà des habitudes, des quêtes et de l'XP. Même image (capsule / gélule), même rythme (une par jour) : deux apps côte à côte sur un store sembleraient être la même. | **App séparée, clairement différente** : pas de sport, pas de repas, pas de programme, pas de personnage RPG. Une seule micro-action surprise par jour, sur toute la vie (relations, curiosité, calme, maison, planète…). Le nom et l'accroche **évitent le mot « capsule »** (voir § 9). Autre option : faire de la « dose du jour » un module de Kapsule. |
| ✅2 | **Nom** (tranché le 12/11 : Dozo) | « Kapsule » est pris. Le logo appelle la dose, la gélule, le pilulier. | **Dozo** (« dose » + *dōzo*, « je t'en prie » en japonais : court, doux, mémorisable). Autres idées au § 9. Recherche rapide : pas d'app de défis connue sous ce nom, dépôt INPI et stores à vérifier avant de figer. |
| ❓3 | **Ambiance de charte** | Quatre ambiances communes : Gestion, Sport, Bien-être, Famille. | **Bien-être** (arrondis 24 px, titres 600, animations lentes) avec les couleurs du logo plutôt que le turquoise par défaut. Le côté ludique vient de l'animation d'ouverture de la gélule, pas d'une charte criarde. |
| ❓4 | Couleurs | Bleu du logo ≈ `#1556C6`, jaune ≈ `#F5B731`. Texte blanc sur jaune : illisible (≈ 1,8:1). | Primaire bleu `#1556C6` + texte blanc (≈ 6:1). Accent jaune `#F5B731` avec texte brun très foncé `#3A2600` (≈ 9:1). Fond très clair légèrement bleuté. Mode sombre : fond bleu nuit `#0B1F45`. |
| ❓5 | **Image « médicament »** | Une gélule peut faire penser à une app de santé ou, en anglais, à « microdosing ». | Vocabulaire assumé mais léger : « ta dose du jour », « ton pilulier de la semaine », « une cure ». Jamais « traitement », « posologie », jamais « microdose ». Catégorie store : **Style de vie** (pas Santé / Médecine). |
| 6 | Défis risqués | Un défi « audace » ou « corps » mal choisi peut gêner ou blesser. | Catalogue **rédigé et relu à la main**, aucun défi physique intense, aucun jeûne, rien de dangereux, rien qui oblige à exposer quelqu'un. Bouton « passer » toujours visible, sans pénalité de série. |

## 1. La promesse

**Une dose de mieux par jour. 2 minutes, pas plus.**

Chaque matin, une gélule t'attend. Tu l'ouvres, elle te donne **un seul petit défi** faisable dans la journée : envoyer un message à quelqu'un que tu n'as pas vu depuis longtemps, boire un verre d'eau avant ton café, ranger un tiroir, apprendre un mot dans une autre langue, marcher 5 minutes sans téléphone. Le soir, tu dis si c'est fait. Rien à configurer, rien à planifier : l'app décide pour toi.

**Pourquoi ça marche** : les trackers d'habitudes demandent de choisir ses habitudes (fatigue de décision, abandon au bout de 10 jours). Ici, c'est l'inverse : la surprise donne envie d'ouvrir, la petite taille rend l'échec presque impossible, et la série se construit toute seule.

## 2. Cible

| Profil | Ce qu'il cherche | Ce que Dozo lui apporte |
| --- | --- | --- |
| **25–45 ans pressés** (cœur de cible) | « Je voudrais aller mieux mais je n'ai pas le temps ni l'énergie d'un programme. » | Une action de 2 minutes, décidée pour eux. |
| Personnes qui ont **abandonné** les trackers d'habitudes / défis 30 jours | Quelque chose de moins culpabilisant. | Pas de liste de tâches, une seule chose, et le droit de passer. |
| **Couples, amis, collègues** | Un petit rituel commun. | Le même défi pour tout le groupe, on voit qui l'a fait. |
| Étudiants | Sortir de la routine écran. | Défis curiosité, audace, déconnexion. |

## 3. Comment ça marche, une journée type

1. **8 h (heure choisie)** : notification « Ta dose du jour est prête 💊 ».
2. **Ouverture** : la gélule bleu / jaune tremble, on la touche, elle **s'ouvre en deux** (animation douce + petite vibration), le défi apparaît sur une carte de la couleur de son univers.
3. **Trois boutons** : « Je le fais » · « Une autre » (joker, 1 par jour en gratuit) · « Pas aujourd'hui » (la série n'est pas cassée si on passe moins de 2 fois par semaine).
4. **Dans la journée** : le défi reste en haut de l'accueil, avec un conseil si besoin (« Pas d'idée ? Écris à la dernière personne qui t'a fait rire »).
5. **Le soir (heure choisie)** : rappel doux si pas encore validé. On coche « Fait », on choisit un ressenti (😐 🙂 😄 🤩) et, si on veut, une note ou une photo souvenir.
6. **Récompense** : la case du jour du **pilulier de la semaine** se remplit (7 cases, comme un vrai pilulier). Semaine complète = une gélule dorée dans la collection.

## 4. Les univers de défis

Chaque défi appartient à un univers, avec sa couleur et son icône. Le tirage alterne les univers pour ne jamais tomber deux fois de suite sur le même.

| Univers | Exemples de doses |
| --- | --- |
| **Lien** (les autres) | Remercier quelqu'un par écrit · appeler un grand-parent · faire un vrai compliment à un collègue |
| **Calme** (la tête) | 3 respirations lentes avant de déverrouiller ton téléphone · 10 minutes sans écran après le dîner |
| **Corps** (doux) | Monter les escaliers · s'étirer 2 minutes · boire un verre d'eau au réveil |
| **Curiosité** | Apprendre un mot dans une langue au hasard · écouter un morceau d'un genre que tu ne connais pas |
| **Chez moi** | Vider un tiroir · trier 5 photos · laver une seule chose qui traîne |
| **Planète** | Débrancher un appareil en veille · finir un reste au lieu de cuisiner |
| **Audace** | Parler à un commerçant · tester un plat jamais goûté · dire non à une chose qui ne te plaît pas |
| **Gratitude** | Écrire 3 choses qui se sont bien passées aujourd'hui |

**Niveaux de dose** : 💊 *Légère* (2 min, par défaut) · 💊💊 *Normale* (10 min) · 💊💊💊 *Forte* (un peu de courage). Le niveau se choisit dans les réglages (Premium) ou s'ajuste tout seul : après 3 « trop facile », l'app propose de monter.

**Catalogue** : 400 défis rédigés à la main au lancement (plus d'un an sans répétition), enrichi chaque mois. Les défis dépendants de la météo ou du jour (week-end, lundi) sont tirés au bon moment. Pas d'IA nécessaire au départ ; une génération personnalisée pourra venir plus tard.

## 5. Gamification (légère, jamais culpabilisante)

| Mécanique | Détail |
| --- | --- |
| **Pilulier de la semaine** | 7 cases qui se remplissent ; l'élément visuel central de l'app. |
| **Série** | Nombre de jours d'affilée. Passer une fois par semaine ne la casse pas. **Gélule de secours** : rattrape un jour oublié (1 par mois en gratuit, 1 par semaine en Premium). |
| **Collection de gélules** | Chaque univers a sa gélule ; une semaine complète donne une gélule dorée, un mois complet une gélule rare (motif saisonnier). Vitrine dans le profil. |
| **Boîte du mois** | Le 1er du mois, bilan visuel : jours faits, univers préférés, ressenti moyen, meilleur souvenir (photo / note), à partager en image. |
| **Cures** (Premium) | Programmes de 7 ou 21 jours sur un thème : « Cure anti-écrans 7 j », « Cure confiance 21 j », « Cure gratitude 7 j », « Cure maison zen 7 j », « Cure couple 7 j ». Pendant une cure, la dose du jour vient de la cure. |
| **Tribu** | Groupe d'amis / famille / collègues qui reçoit **la même dose le même jour**. Fil du jour : qui l'a fait, réactions (❤️ 😂 👏), photos si partagées. Pas de classement, juste « ensemble ». Duo gratuit (2 personnes), tribu jusqu'à 10 en Premium. |

Pas d'XP, pas de niveaux, pas de personnage : c'est ce qui la distingue de Kapsule.

## 6. Écrans (onglets **Aujourd'hui · Pilulier · Tribu · Moi**)

| Écran | Contenu |
| --- | --- |
| Accueil / bienvenue | Gélule animée, accroche, « Commencer » ; 3 questions rapides (heures matin / soir, univers à éviter, niveau). Fonctionne sans compte au départ. |
| **Aujourd'hui** | Gélule fermée → animation d'ouverture → carte du défi (univers, texte, astuce), boutons Je le fais / Une autre / Pas aujourd'hui, puis « C'est fait ! » + ressenti + note / photo. |
| **Pilulier** | Semaine en 7 cases, série en cours, calendrier du mois (couleur = univers), historique des doses avec ressentis et souvenirs. |
| Collection | Gélules gagnées, gélules à débloquer (silhouettes). |
| Boîte du mois | Bilan mensuel partageable en image. |
| Cures | Liste des cures, progression de la cure en cours. |
| **Tribu** | Mes tribus, dose du jour commune, qui l'a fait, réactions ; inviter par lien / code. |
| **Moi** | Heures des rappels, univers activés, niveau, compte (pour sauvegarder et rejoindre une tribu), offre Premium. |

## 7. Offre gratuite / payante

| Palier | Contenu | Prix TTC |
| --- | --- | --- |
| **Gratuit** | 1 dose par jour, 5 univers (Lien, Calme, Corps, Curiosité, Chez moi), niveau Légère, 1 joker par jour, pilulier, série, collection, 1 gélule de secours par mois, duo avec 1 personne. Sans publicité (une pub casserait le côté « petit moment pour soi »). | 0 € |
| **Premium** | Tous les univers, choix du niveau, 3 jokers par jour, **cures**, tribus jusqu'à 10, 1 gélule de secours par semaine, historique complet et boîtes du mois, photos souvenirs illimitées, gélules saisonnières, widget écran d'accueil. | **1,99 €/mois** ou **14,99 €/an**, essai 7 jours |

Option plus tard : cures vendues à l'unité (0,99 €) pour ceux qui ne veulent pas d'abonnement.

## 8. Concurrence et positionnement

| App | Ce qu'elle fait | Pourquoi Dozo est différente |
| --- | --- | --- |
| Trackers d'habitudes (Habit Tracker, HabitLift, Productive…) | Tu crées tes habitudes, tu coches. | Rien à créer : l'app choisit pour toi, et c'est une surprise. |
| Habitica | Tâches transformées en jeu de rôle. | Pas de jeu de rôle, pas de gestion de tâches. 2 minutes par jour. |
| Fabulous, Niki Coach | Coaching de routines, programmes longs. | Pas de programme imposé (sauf cures courtes, au choix), pas d'engagement lourd. |
| Kapsule (la nôtre) | Programme complet sport / repas / sommeil, RPG. | Aucune séance ni repas : micro-actions de vie, ton léger, social. Les deux peuvent se recommander l'une l'autre. |
| Apps « défi 30 jours » | Un même défi répété 30 jours. | Un défi **différent** chaque jour, varié. |

**Positionnement en une phrase** : « Le rendez-vous surprise de la journée, comme une gélule de bonne humeur, à faire en 2 minutes, seul ou à plusieurs. »

## 9. Nom et accroche

| Nom | Pour | Contre |
| --- | --- | --- |
| **Dozo** (recommandé) | Court, joue sur « dose », doux (« je t'en prie » en japonais), facile à prononcer partout. | Sens japonais inconnu de la plupart, mais sans danger. |
| Unedose | Clair en français. | Long, moins « marque ». |
| Gélo | Lien direct avec le logo. | Proche de « gel », « gélo » = nom de chaînes de magasins en Europe, à vérifier. |
| Piluly | Dans la lignée Abonnely, Respiraly… | Trop médical. |

**Accroches** (30 caractères max pour l'App Store) :

- « Une dose de mieux par jour » (26) ← recommandée
- « Ta dose du jour, en 2 min » (26)
- « Un petit défi, chaque jour » (27)

**Description courte (Google Play)** : « Chaque jour, une gélule, un mini-défi de 2 minutes. Seul ou entre amis. »

## 10. Côté technique (si validé)

- Même socle que les autres apps : kit **« App complète »** (Node + PostgreSQL, rôles du socle, offre Gratuit / Premium, paiement éteint au départ). Code technique proposé : `dozo`.
- Tables principales : `defis` (catalogue : texte, astuce, univers, niveau, conditions jour / météo), `doses` (une par compte et par jour : défi, statut tiré / fait / passé, ressenti, note, photo), `cures` et `cures_suivies`, `tribus`, `membres_tribu`, `reactions`, `collection`, `preferences`, `appareils_push` (repris d'Animauz).
- Tâche quotidienne : tirage de la dose de chaque compte (et de chaque tribu) à l'heure du matin, rappel du soir. Notifications push sans dépendance, comme Animauz.
- Mode invité : tout fonctionne sur l'appareil sans compte ; le compte devient utile pour sauvegarder et rejoindre une tribu.
- Livraison habituelle : ZIP, README, fiche store, captures téléphone.
