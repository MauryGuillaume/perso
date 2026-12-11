# Kapsule — journal des changements

## v11 — Le fond s'assombrit jour par jour

- Du jour 1 au jour 7, le fond de l'app fonce un peu plus chaque jour :
  - jours 1 à 4 : le fond clair se grise puis se fonce (texte foncé et cartes claires conservés pour la lisibilité) ;
  - jour 5 : bascule dans la palette orageuse ;
  - jours 6 et 7 : le noir se creuse jusqu'au presque noir.
- Sur un téléphone en mode sombre, la même progression part du sombre et descend jusqu'au noir.
- La couleur de la barre du navigateur suit le fond du jour.

## v10 — Que des éclairs, et des boutons de test

- Pluie et aurore retirées : l'orage ne garde que les éclairs (flash, zigzag, grondement).
- Plus la série est longue, plus les éclairs sont fréquents :
  - Semaine 1 (jour 7) : un éclair toutes les 25 à 45 s
  - Semaine 2 : toutes les 12 à 22 s, parfois doublés
  - Semaine 3 : toutes les 6 à 12 s, en fourche, souvent doublés
  - Semaine 4 : toutes les 3 à 7 s, éclairs dorés
- Démo : barre de test toujours visible au-dessus du menu, avec les boutons Réel, 0, 1j à 7j, 2 sem, 3 sem, 4 sem, ⚡ (éclair immédiat) et ↺ (remise à zéro).

## v9 — Évolution sur 4 semaines et orages réguliers

À copier à la place de `apps/kapsule/`, puis `npm install` dans `web/`.

- **Évolution jour par jour (1 à 7), puis semaine par semaine jusqu'à 4 (maximum)** :
  - Semaine 1 (7 j) : ⛈️ Mode Orage, des orages éclatent de temps en temps (toutes les 35 à 70 s).
  - Semaine 2 (14 j) : 🌧️ Tempête, la pluie tombe sur l'app, orages toutes les 20 à 40 s.
  - Semaine 3 (21 j) : ⚡ Haute tension, éclairs en fourche, particules, boutons qui crépitent, orages toutes les 12 à 25 s.
  - Semaine 4 (28 j) : 🌟 Survolté, or blanc, aurore qui ondule en haut, pluie d'or, orages toutes les 10 à 20 s.
  Sur l'accueil, la jauge passe de 7 pas (jours) à 4 pastilles S1 à S4.
- **Orages** (`components/Meteo.vue`) : un éclair en zigzag tiré au hasard zèbre l'écran, le ciel flashe, le tonnerre
  gronde un instant après, petite vibration. Rien ne bloque l'écran ; en pause quand l'app est en arrière-plan ;
  coupé si l'appareil demande moins d'animations.
- **Démo en page web** : on arrive directement dans l'app sur le profil d'exemple (plus de questionnaire),
  panneau « 🎬 Démo » avec les jours 0 à 6, S1 à S4 et un bouton « Déclencher un orage ».

# Kapsule — transformation jour par jour et étincelle bien visible (12 novembre 2026)

À copier à la place de `apps/kapsule/`, puis `npm install` dans `web/`.

- **L'app se transforme un peu plus chaque jour de série**, de 0 à 7 :
  1 la série et le halo de l'éclair s'allument · 2 l'éclair crépite · 3 ✨ Étincelle, halo chaud sur toute l'app ·
  4 cartes à contour électrique · 5 le ciel s'assombrit (palette orageuse, éclairs en filigrane) ·
  6 titres électriques, courant sur la barre du bas · 7 ⛈️ Mode Orage complet avec flash et grondement.
  Les effets montent en intensité d'un jour à l'autre (contours, halos, filigrane). Chaque nouveau jour s'annonce.
  Sur l'accueil, une jauge de 7 pas montre où tu en es (« Jour 4 : courant · Mode Orage dans 3 j »).
- **Décharge progressive** : une série cassée fait redescendre les niveaux sur 2 jours au lieu de tout couper.
- **Étincelle bien plus visible** : un éclair lumineux avec une traînée part de la case cochée, flash au départ,
  impact avec onde de choc sur l'éclair. Si l'éclair du haut n'est pas à l'écran, un mini-éclair apparaît en haut
  avec la charge qui se met à jour.
- **Profil d'exemple au jour 6** : charge ton éclair à 75 % et le Mode Orage se déclenche en direct.
- Réglages → Aperçu : chaque jour 1 à 7, Haute tension, Survolté.
- **Démo en page web** : `npm run build:demo` (dossier `dist-demo/`, chemins relatifs, sans PWA, avec un panneau « 🎬 Démo »
  pour passer d'un jour de série à l'autre).

# Kapsule — ambiances de série : l'app s'électrise quand tu enchaînes (12 novembre 2026)

À copier à la place de `apps/kapsule/`, puis `npm install` dans `web/`. Tout est en CSS / SVG / canvas : aucune image à produire.

**Paliers** (jours chargés d'affilée, c'est-à-dire éclair à 75 % ou plus) :
- ✨ **Étincelle** (3 j) : l'éclair crépite à ses pointes, la série passe en jaune.
- ⛈️ **Mode Orage** (7 j) : toute l'app bascule en mode éclair, quel que soit le thème : fond orageux avec éclairs en filigrane qui défilent,
  cartes à contour néon qui respirent, titres en dégradé électrique animé, trait électrique qui court sur la barre du bas,
  flash d'éclair + grondement + vibration à l'ouverture de l'app (une fois par session).
- ⚡ **Haute tension** (14 j) : Orage + particules qui montent de l'éclair, boutons qui crépitent.
- 🌟 **Survolté** (30 j) : l'orage passe en or blanc (éclair, accents, titres).
- Annonce et flash à chaque nouveau palier ; badge du palier dans le Profil ; ligne « 4 j de plus pour Haute tension » sur l'accueil.
- **Décharge douce** : si la série casse, l'ambiance reste 2 jours en pâlissant (intensité 60 %, puis 30 %) avec
  « L'orage se dissipe… Recharge ton éclair, il revient vite. »

**Micro-effets** : une étincelle vole de la case cochée jusqu'à l'éclair ; flash et secousse de l'éclair à 100 % ;
les jours chargés de la frise brillent.

**Duel** : écran **K.O.** (une fois par semaine) quand tu bats ton ancien toi, avec le score adverse qui se fissure ;
bouton **Partager ma semaine** : carte image 1080 × 1350 (partage natif sur mobile, sinon téléchargement).

**Réglages** : « Effets d'ambiance » (on/off) et **Aperçu** pour essayer chaque ambiance sans attendre la série.
Le profil d'exemple arrive avec 10 jours chargés d'affilée : il démarre en Mode Orage.
Les animations respectent le réglage « réduire les animations » de l'appareil.

# Kapsule — nouvelle mécanique : l'éclair du jour et « Toi contre toi » (12 novembre 2026)

À copier à la place de `apps/kapsule/`, puis `npm install` dans `web/`.

**Retiré** (trop d'illustrations à produire) : personnage en calques, tenues, compagnons, monde, collection, coffres,
quêtes, défis, succès, XP et niveaux, ainsi que leurs écrans et leurs 550 images. L'app passe de 5,4 Mo à 0,9 Mo.
Tout ce qui reste est dessiné en code (SVG et CSS) : plus aucune image à produire.

**L'éclair du jour** (accueil) : l'éclair du logo se remplit du bas vers le haut en 4 parts de 25 % :
Bouger (séance ou activité, un jour de repos compte), Manger (repas cochés), Boire (eau du jour), Dormir (réveil, routine, coucher).
À 75 %, la journée compte comme « chargée » ; frise des 7 derniers jours et série de jours chargés d'affilée.
Annonce « Capsule pleine ! » avec son et vibration quand l'éclair atteint 100 %.

**Toi contre toi** (nouvel onglet « Duel », remplace « Agenda » dans la barre, l'agenda reste dans Profil et sur l'accueil) :
ta semaine (7 derniers jours) face à la même semaine il y a 4 semaines, ligne par ligne, un point par ligne gagnée :
charge moyenne, jours chargés, séances et activités, eau, sommeil (le plus proche de ta cible gagne), records battus, poids (selon ton objectif).
Avant 4 semaines d'historique, comparaison avec ta 1re semaine dès le 14e jour ; avant, un compte à rebours.
Carte résumé sur l'accueil (score), annonces « Nouveau record ! » et « Séance faite ! » pendant les séances.

**Profil d'exemple** : arrive avec 5 semaines d'historique (de plus en plus régulier, charges et poids qui progressent)
pour que le duel ait du sens tout de suite.

**Conservé** : programme, séances, express, charges et records, repas, courses, eau, sommeil, habitudes, ressenti, activités,
rappels, réglages (repris de l'ancienne version), mode démo des jours.

Côté API : les tables de gamification du schéma Prisma ne sont plus utilisées par l'app ; à retirer quand on branchera le backend.

# Kapsule — Livora change de nom (12 novembre 2026)

**Le dossier change de nom** : supprime `apps/livora/` et copie `kapsule/` à la place, dans `apps/kapsule/`.
Garde tes `.env` (recopie `api/.env` et `web/.env` depuis l'ancien dossier), puis `npm install` dans `web/` et `api/`,
et `npx prisma generate` dans `api/` (le client Prisma s'appelle maintenant `kapsule-client`).

- **Nom** : « Kapsule » partout (menu, écran d'accueil, À propos, Réglages, titre de l'onglet, app installée, API, paquets npm).
- **Accroche** « Ton rituel quotidien en une capsule par jour » : écran d'accueil, menu latéral, description du manifest,
  balises de partage et `docs/fiche-store.md` (fiche store complète).
- **Logo** : l'éclair rouge-jaune remplace le « Li » dans le menu et l'écran d'accueil ; toutes les icônes sont refaites
  (favicon, 192, 512, maskable, Apple) depuis le logo.
- **Couleurs reprises du logo** (`web/src/styles/tokens.css`) : graphite #403E39 pour les panneaux sombres et le fond de l'app installée,
  rouge #C81E1E pour les boutons (contraste AA), jaune #F5C518 pour l'or, dégradé rouge → jaune sur la barre d'XP et le halo du héros.
  Gris neutres réchauffés pour aller avec le graphite. En mode sombre, les boutons passent en fondu rouge → jaune.
- **Données conservées** : ce qui était enregistré dans le navigateur sous Livora est repris automatiquement au premier lancement.
- Base de données : l'exemple `api/.env.example` pointe vers `kapsule_db` ; ton `.env` actuel (`livora_db`) continue de marcher tel quel.

# Livora — nouvelle charte graphique, ambiance Sport (12 novembre 2026)

À copier à la place de `apps/livora/` comme d'habitude, puis `npm install` dans `web/`.

- **Charte commune des apps**, ambiance sport : police Inter intégrée (plus d'appel à Google Fonts, Anton retirée),
  titres en 800 italique majuscules, cartes sans bordure avec ombres diffuses, boutons en pastille avec fondu vermillon → orange et halo.
- **Couleurs de la marque conservées** : nuit #1C1B26 et vermillon #C9342A (légèrement ajusté en #C53027 pour le contraste).
  Fond de page clair avec un léger halo vermillon ; mode sombre recalculé (texte sombre sur les boutons vermillon clairs).
- **Navigation** : barre du bas translucide (flou) avec l'onglet actif en pastille vermillon ; sur ordinateur, menu latéral sans panneau noir.
- **Accueil** : le héros devient une carte sombre arrondie, halo vermillon qui « respire » derrière le personnage (plus de rayons ni de coupe en biais).
- Toutes les couleurs sont dans `web/src/styles/tokens.css` : changer de couleurs = changer ces blocs.

# Livora — skins Gemini et tenues portées (23 octobre 2026)

À copier à la place de `apps/livora/` comme la version précédente, puis `npm install` dans `web/`.

- **Toutes les skins Gemini** : corps homme sur 6 stades, corps femme sur 4 stades (elle garde le 4e à partir du niveau 15),
  31 coiffures homme et 31 coiffures femme de face, compagnons dragon, griffon, licorne et phénix.
- **Le personnage est habillé** : 31 tenues portées, chacune dessinée sur tous les stades (14 homme, 17 femme).
  Équiper une tenue ou des chaussures dans « Mon personnage » habille le personnage partout (accueil, profil, personnage).
  Sans tenue équipée, il porte la tenue de sport de départ (short pour l'homme, brassière et short pour la femme).
- **Tenues réservées à une silhouette** : une femme ne voit et ne gagne que les tenues femme, un homme que les tenues homme
  (collection, coffres, récompenses). Les autres objets restent communs aux deux.
- **Écran de création** : nombre de stades selon la silhouette, tenue équipée visible dans l'aperçu.
- Les anciennes coiffures femme (premières planches) sont remplacées : un personnage qui en portait une prend la première
  coiffure de face, à rechoisir dans « Modifier mon apparence ».
- Le profil d'exemple a quelques tenues débloquées pour essayer l'habillage.

Limites : ailes de l'Ange du défilé un peu rognées, léger halo jaune sur l'armure de samouraï, objets des planches catalogue
(auréole, lunettes, casquettes…) toujours affichés en vignette et pas encore portés.

# Livora — corrections et améliorations (22 octobre 2026)

À copier à la place de `apps/livora/` (les `.env` ne sont pas inclus : garde les tiens, ou recrée-les depuis les `.env.example`).
Puis, dans `web/` : `npm install` (le `package-lock.json` a été régénéré, l'ancien n'installait ni Vue ni Vite).

## À faire de ton côté

- **Régénère les deux secrets JWT** de `api/.env` (`openssl rand -hex 32` pour chacun) : l'ancien `.env` circulait dans `apps.zip`.
- Ajoute `CORS_ORIGINS` à `api/.env` (voir `api/.env.example`).

## Bugs corrigés

| Problème | Correction |
| --- | --- |
| Le programme généré à l'onboarding n'était jamais utilisé | Bouton « Commencer mon programme » : séances, repas, horaires et durée viennent du programme généré |
| Pas d'onboarding au premier lancement | Écran d'accueil, puis questionnaire (ou profil d'exemple) ; plus de navigation tant que rien n'est démarré |
| Un nouvel utilisateur démarrait avec les 2 850 XP et la série du profil d'exemple | Départ à zéro (niveau 1, 3 objets, un coffre de bienvenue) ; la progression d'exemple reste pour le profil démo |
| Niveaux décalés d'un cran (niveau 2 à 0 XP) | Seuils corrigés : niveau 1 de 0 à 499 XP |
| XP gagnable en boucle en cochant / décochant | Une seule fois par élément et par jour ; décocher retire l'XP et la progression de quête |
| Quêtes jamais renouvelées | Une quête quotidienne, une hebdomadaire et une mensuelle, renouvelées à chaque période |
| Images des compagnons chien, chat, renard, grenouille, paresseux introuvables | Dossiers renommés comme les clés du catalogue |
| Niveau sportif et durée de séance en dur | Lus depuis le profil |
| Liste de courses figée | Calculée depuis les repas de la semaine |
| Mode sombre : héros et barre de navigation illisibles | Couleur `--color-night` qui reste sombre dans les deux thèmes |
| Contraste trop faible (texte gris, rouge) | `--color-ink-faint` et `--color-accent` ajustés (AA) |
| Boutons imbriqués dans la timeline et les exercices | Structure corrigée, libellés accessibles |
| Bouton « Jour suivant » écrasé sur grand écran | Corrigé |
| PWA sans icônes, images non disponibles hors ligne | Icônes ajoutées, `.webp` mis en cache |
| API : 3 connexions Prisma, CORS ouvert à tous | Client partagé (`api/src/prisma/client.ts`), origines limitées par `CORS_ORIGINS` |
| Prompt Claude ambigu sur les jours (dayIndex) | 0 = lundi … 6 = dimanche, aligné sur l'onboarding |

## Nouveautés

- **Vraie date** : le jour du programme suit le calendrier. Le mode démo (Jour précédent / suivant) reste dans Réglages.
- **Personnage en calques** (pack avatars) partout à la place de l'ancien avatar, et **écran de création** (silhouette, peau, coiffure, couleurs, yeux, nez, barbe, expression, compagnon). Les 97 objets et les 3 nouveaux compagnons (griffon, licorne, phénix) sont dans les catalogues.
- **Ressenti du jour** (en forme, bof, fatigué, douleur) : le message du coach s'adapte et propose la séance express.
- **Séance express 10 min** : 3 exercices, 2 séries, repos réduit.
- **Activités en plus** (marche, course, vélo, handball, natation…) : XP, habitude « Bouger », quêtes marche.
- **Charges et records** par exercice, lien « Voir comment faire » pour chaque exercice.
- **Courbe de poids** avec saisie de la pesée, liste des records.
- **Rappels** (séance, eau, routine du soir) et **sons / vibrations** aux victoires, réglables.
- **Réglages**, page **À propos** (avertissement santé, données), bouton pour tout effacer.
- Générateur de secours plus réaliste : 3 types de séances selon le niveau et la durée, repas variés qui respectent régime, aliments détestés, allergies et temps de cuisine.

## Limites connues

- Le corps du personnage est encore nu : il faut les planches « tenues sur 6 stades » pour habiller le personnage et porter les objets.
- Tout reste stocké dans le navigateur ; les rappels n'arrivent que si l'app est ouverte ou en arrière-plan. Les comptes, la synchronisation et les notifications push demandent le backend (étape suivante).
- L'appel à Claude se fait encore depuis le navigateur : à déplacer dans l'API avant toute mise en ligne.
