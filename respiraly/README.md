# Respiraly

**Prenez le temps de respirer.** Exercices de respiration guidés par une animation (cercle, vague ou carré), un son
doux, une voix, des ambiances sonores et la vibration ; un moment pour chaque situation (stress, examen, travail,
coucher, réveil) ; trois programmes sur plusieurs jours ; un mode sommeil ; le ressenti avant et après ; un objectif
du jour, un calendrier, des statistiques et des jalons. Tout reste sur le téléphone.

Pour les personnes stressées, les étudiants avant un examen, ceux qui ont du mal à s'endormir.
Respiraly n'est pas un dispositif médical : aucune allégation de soin, vocabulaire de détente uniquement.

Version 1.2.0, construite sur le kit « Socle PWA » 2.0 de l'Atelier de Blocs (référence : `KIT.md` du kit), avec la
charte commune « Bien-être » de la 1.1 (`charte-commune.css`, police Inter embarquée).
HTML, CSS et JavaScript vanilla : aucun framework, aucun build, aucune dépendance, aucun serveur d'API.

## Nouveautés de la 1.2

| Lot | Ajouts |
| --- | --- |
| Cœur de l'expérience | Accueil par moment (Coup de stress, Avant un examen, Pause au travail, S'endormir, Bien démarrer, Cohérence du jour) ; 4 nouvelles techniques (apaisante 4-6, soupir physiologique, rythme progressif 4-4 → 4-8, dynamisante 4-2) ; voix qui guide (synthèse vocale du téléphone) ; ambiances générées (pluie, océan, bol chantant, bruit doux) ; mode sommeil (écran presque noir, son qui baisse sur le dernier tiers, ambiance qui s'éteint en 20 s, écran de fin sombre) ; ressenti de 1 à 5 avant et après |
| Progression | Objectif du jour (minutes ou séances) avec anneau ; calendrier du mois ; répartition par technique ; ressenti moyen ; 11 jalons ; programmes Découvrir en 7 jours, Préparer ses examens (14 jours), Mieux dormir en 7 soirs (un jour par jour calendaire) |
| Finitions | Animations cercle, vague et carré (au choix ou automatique) ; première ouverture guidée (objectif, rappels, essai d'une minute) ; thème clair, sombre ou comme le téléphone ; sauvegarde et restauration (fichier JSON) ; raccourcis sur l'icône (Coup de stress, S'endormir, Cohérence du jour, Historique) ; 6 fiches « Comprendre » |

Données de la 1.0 et de la 1.1 reprises telles quelles (même base, version 1) ; la présentation de première ouverture
n'est pas imposée à qui utilisait déjà l'app.

## Lancer en local

Le service worker ne fonctionne pas en `file://` : il faut un petit serveur (Node 18+).

```bash
node outils/servir.js . 8080      # outil du kit Socle PWA, puis http://localhost:8080
# ou : npx serve .   /   python3 -m http.server 8080
```

Sur téléphone : même réseau Wi-Fi, adresse IP de l'ordinateur. Le son, la voix, la vibration, le Wake Lock et les
notifications demandent **HTTPS** hors `localhost` : pour un vrai test sur téléphone, déployer ou passer par un tunnel HTTPS.

## Déployer

Copier **tout le dossier, à plat** (sauf `outils/`, inutile en ligne), sur n'importe quel hébergement statique en
HTTPS : Netlify (glisser-déposer), Vercel, GitHub Pages, Cloudflare Pages, OVH… Aucune variable, aucun build, aucune base.
L'app peut être servie à la racine ou dans un sous-dossier (chemins relatifs, `start_url` et `scope` à `./`).

Installer sur l'écran d'accueil : Android/Chrome, menu › « Installer l'application » ; iPhone/Safari,
Partager › « Sur l'écran d'accueil » (nécessaire sur iPhone pour les notifications). Les raccourcis apparaissent par
un appui long sur l'icône (Android ; iOS ne les propose pas aux PWA).

## Mettre à jour

1. Modifier les fichiers.
2. **Changer `VERSION` dans `sw.js`** (ex. `respiraly-v1.2.1`) et `R.VERSION` dans `ecran-reglages.js` (« À propos ») ;
   ajouter tout nouveau fichier à la liste `FICHIERS` de `sw.js`.
3. `node outils/verifier-pwa.js .` → « Conforme ».
4. Redéployer. Les téléphones prennent la nouvelle version à la réouverture suivante de l'app.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html` | Coquille du socle (barre, `#vue`, onglets, toast), CSP, liste des scripts |
| `style.css` | Variables de la charte, classes, thème sombre ; aucune couleur hors des blocs de variables |
| `charte-commune.css`, `polices/` | Charte commune « Bien-être » (1.1) et police Inter (licence OFL) |
| `app.js` | Socle : `appli.esc`, `appli.api` (inutilisé), `appli.toast`, routeur par `#`, thème, première ouverture, service worker |
| `donnees.js` | Techniques, chronologie des séances, moments, programmes, jalons, IndexedDB, sauvegarde, statistiques |
| `son.js` | Sons de guidage, ambiances (Web Audio, aucun fichier audio), voix (synthèse vocale), vibration |
| `animations.js` | Animations cercle, vague, carré ; anneau d'objectif |
| `rappels.js` | Notifications locales, bandeau de rappel, fichier agenda `.ics` |
| `ecran-accueil.js` | Accueil (onglet) : objectif, programme en cours, moments |
| `ecran-exercices.js` | Séance sur mesure : `#/exercices` |
| `ecran-seance.js` | Séance plein écran : `#/seance/<technique>/<minutes>/<origine>` |
| `ecran-fin.js` | Fin de séance : `#/fin/<id>` |
| `ecran-programmes.js` | Programmes (onglet) et détail : `#/programme/<id>` |
| `ecran-historique.js` | Historique (onglet) |
| `ecran-reglages.js` | Réglages (onglet) |
| `ecran-comprendre.js` | Fiches : `#/comprendre`, `#/fiche/<id>` |
| `ecran-bienvenue.js` | Première ouverture : `#/bienvenue` |
| `sw.js`, `manifest.webmanifest`, `icone.svg`, `icone-180/192/512.png` | Installation, raccourcis, hors ligne |

## Écrans

| Écran | Onglet | Données affichées | Actions |
| --- | --- | --- | --- |
| Bienvenue | — | 4 étapes : présentation, objectif, rappels, essai | Choisir un objectif (propose un programme), activer les rappels, agenda, essayer 1 min, passer |
| Accueil | Accueil | Salutation, objectif du jour (anneau), série, programme en cours, 6 moments (S'endormir en tête le soir), bandeau de rappel | Lancer un moment, le jour du programme, ouvrir Sur mesure, Comprendre, Programmes |
| Séance sur mesure | — | 8 techniques et leur rythme, rythme perso, durée | Durée 1–10 min, animation, ambiance, voix, mode sommeil, Commencer |
| Séance | — (plein écran) | Ressenti avant (facultatif), animation, consigne, secondes, temps restant | Pause/Reprendre, Son oui/non (guidage, voix, ambiance), Arrêter |
| Fin de séance | — | Durée, ressenti après et écart, nouveaux jalons, avancement du programme, objectif du jour ; « Bonne nuit » sombre après une séance du soir | Noter le ressenti, Recommencer, Accueil, Historique |
| Programmes | Programmes | 3 programmes, avancement | Ouvrir |
| Programme | — | Jours (faits, prochain, à venir) et conseils | Faire le jour N (un par jour), suivre ou ne plus suivre, recommencer à zéro |
| Historique | Historique | Série, record, minutes totales, ressenti moyen, calendrier du mois, 7 jours, par technique, jalons, séances | Mois précédent/suivant, supprimer une séance, voir plus |
| Réglages | Réglages | Son, voix, ambiance, vibration, animation, durée, ressenti, objectif, rythme perso, rappels, thème | Écouter, agenda, sauvegarde, restauration, effacer, revoir la présentation |
| Comprendre, Fiche | — | 6 fiches (s'installer, expiration longue, cohérence, soupir, nez, quand s'arrêter) | Essayer 2 minutes, fiche suivante |

Une séance compte un nombre entier de cycles (durée arrondie au cycle le plus proche) et commence après 3 s de
préparation (5 s en mode sommeil). Arrêtée avant 30 s, elle n'est pas enregistrée. Un jour de programme n'est validé
que si la séance va jusqu'au bout.

## Données (IndexedDB `respiraly`, version 1)

Rien ne quitte le téléphone : pas de compte, pas de serveur, pas de mesure d'audience, aucun `localStorage`.

| Magasin | Clé | Contenu |
| --- | --- | --- |
| `seances` | `id` auto (index `date`) | `exercice`, `rythme` (premier cycle), `dureePrevue` (s), `duree` réelle (s), `cycles`, `date` (ISO), `terminee` ; facultatifs : `moment`, `programme`, `jour`, `sommeil`, `ressentiAvant`, `ressentiApres` (1 à 5) |
| `reglages` | `"reglages"` | `son`, `volume`, `voix`, `ambiance`, `volumeAmbiance`, `vibration`, `animation`, `duree`, `perso`, `dernier`, `ressenti`, `theme`, `objectif` { type, valeur }, `rappels`, `heures`, `bienvenue`, `but`, `programmeActif`, `programmes` { id: { debut, faits: { jour: date } } } |

Sauvegarde : fichier `respiraly-sauvegarde-AAAA-MM-JJ.json` (`app`, `format`, `seances`, `reglages`). La restauration
ajoute les séances absentes (même date et même technique = doublon ignoré), contrôle chaque champ et reprend les réglages.

## Variables

Aucune variable d'environnement : l'app est 100 % statique, sans secret ni service externe.

| Constante | Fichier | Défaut | Rôle |
| --- | --- | --- | --- |
| `VERSION` | `sw.js` | `respiraly-v1.2.0` | Nom du cache : **à changer à chaque livraison** |
| `R.VERSION` | `ecran-reglages.js` | `1.2.0` | Version affichée dans « À propos » |
| `PREPARATION` | `ecran-seance.js` | `3000` ms | Temps pour s'installer (5 s en mode sommeil) |
| `MINIMUM` | `ecran-seance.js` | `30` s | Durée minimale d'une séance arrêtée pour être enregistrée |
| `DEFAUTS` | `donnees.js` | voir le fichier | Réglages par défaut : objectif 10 min, rappels 8 h, 13 h, 20 h, durée 5 min… |
| `R.MOMENTS`, `R.PROGRAMMES`, `R.JALONS` | `donnees.js` | — | Contenu des moments, programmes et jalons |
| `R.FICHES` | `ecran-comprendre.js` | — | Texte des fiches |

## API du navigateur

| API | Usage | Si absente |
| --- | --- | --- |
| Web Audio | Sons de guidage et ambiances générés | Séance sans son |
| Synthèse vocale | Voix « Inspirez », « Expirez »… en français | Option grisée |
| Vibration | Motif par phase (désactivée en mode sommeil) | iPhone : non proposée aux sites web, l'app le dit |
| Wake Lock | Écran gardé allumé pendant la séance | L'écran peut se mettre en veille |
| Notifications | Rappel aux 3 heures choisies, app ouverte ou en arrière-plan | Bandeau dans l'app + agenda |
| IndexedDB | Séances et réglages | Message d'erreur |

**Rappels, limite connue** : sans serveur de notifications push, une PWA ne peut pas réveiller le téléphone à heure
fixe une fois fermée. D'où « Ajouter à mon agenda » : un fichier `.ics` avec trois événements quotidiens et une alarme.

## Recette

`node outils/verifier-pwa.js .` (outils du kit dans `outils/`) : **Conforme, 21/21**.

Tests à la main (KIT.md § 7), dans Chromium à 390 × 844 avec horloge simulée :

- [x] Première ouverture : redirection vers la présentation, choix « examens » → programme mis en avant, rappels, essai 1 min.
- [x] Séance avec ressenti avant (2) puis après (4) : écart « +2 » affiché, nouveau jalon « Première séance ».
- [x] Jour 1 du programme examens lancé depuis l'accueil, validé à la fin ; jour 2 verrouillé jusqu'au lendemain.
- [x] Séance sur mesure : apaisante, animation vague, ambiance océan, voix ; arrêt avant 30 s non enregistré.
- [x] Animation carré automatique pour la respiration carrée ; soupir : phase « Encore un peu » après l'inspiration.
- [x] Mode sommeil (S'endormir, 8 min) : écran sombre, fin automatique sur « Bonne nuit ».
- [x] Historique : calendrier (mois précédent), 7 jours, par technique, ressenti moyen, 7 jalons sur 11.
- [x] Réglages : objectif en séances, sauvegarde exportée puis restaurée (doublons ignorés), fichier invalide refusé,
      sauvegarde avec 2 nouvelles séances et une invalide (2 ajoutées), thème sombre.
- [x] Migration : réglages d'une 1.0 sans la clé `bienvenue` → pas de présentation imposée, historique conservé.
- [x] Hors ligne après une première visite : les 10 écrans s'ouvrent ; cache `respiraly-v1.2.0` seul.
- [x] Console sans erreur ; pas de défilement horizontal à 390 px.
- [ ] À faire sur vrais téléphones (iOS et Android) : installation, raccourcis, son, voix et ambiances réels,
      vibration, écran gardé allumé, notification, import du `.ics`, restauration d'une sauvegarde.
