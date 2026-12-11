# Soleilis

**Heures, lunes : tout au même endroit.** Pour votre position ou un lieu choisi : lever et coucher du soleil, heure
dorée et heure bleue, direction du soleil et de la lune sur une boussole, phases et lever de la lune, calendrier du mois,
lieux favoris et rappel 30 minutes avant l'heure dorée. Pour les photographes amateurs, les randonneurs et les amateurs d'astronomie.

Version 1.0.0, construite sur le kit « Socle PWA » 2.0 de l'Atelier de Blocs (`KIT.md` du kit), avec la charte commune
(`charte.css`, non modifiée) et l'identité « Bien-être » de Soleilis (`univers.css`, `UNIVERS.md`).
HTML, CSS et JavaScript vanilla : aucun framework, aucun build, aucune dépendance côté navigateur, **aucun serveur ni
service externe**. Tous les calculs sont faits sur le téléphone (SunCalc 1.9.0 embarqué dans `lib/`).

## Lancer en local

Le service worker ne fonctionne pas en `file://` : il faut un petit serveur (Node 18+).

```bash
node outils/servir.js . 8080      # outil du kit Socle PWA, puis http://localhost:8080
# ou : npx serve .   /   python3 -m http.server 8080
```

La position, la boussole et les notifications demandent **HTTPS** hors `localhost` : pour un vrai test sur téléphone,
déployer ou passer par un tunnel HTTPS.

## Déployer

Copier **tout le dossier, à plat** (sauf `outils/`, inutile en ligne) sur un hébergement statique en HTTPS : Netlify
(glisser-déposer), Vercel, GitHub Pages avec domaine personnalisé, Cloudflare Pages, OVH…

**À la racine d'un domaine ou sous-domaine** (ex. `https://soleilis.exemple.fr/`) : `charte.css`, commune à toutes les
apps et à ne pas modifier, charge la police par le chemin absolu `/polices/inter.woff2`. Dans un sous-dossier, l'app marche
mais la police Inter est remplacée par celle du système.

Installer sur l'écran d'accueil : Android/Chrome, menu › « Installer l'application » ; iPhone/Safari, Partager › « Sur
l'écran d'accueil » (nécessaire sur iPhone pour les notifications).

## Mettre à jour

1. Modifier les fichiers.
2. **Changer `VERSION` dans `sw.js`** (ex. `soleilis-v1.0.1`) et `S.VERSION` dans `ecran-reglages.js` (« À propos ») ;
   ajouter tout nouveau fichier à la liste `FICHIERS` de `sw.js`.
3. `node outils/verifier-pwa.js .` → « Conforme ».
4. Redéployer. Les téléphones prennent la nouvelle version à la réouverture suivante de l'app.

Mettre à jour la liste des communes : `node outils/construire-villes.js <communes.json etalab> <communes.geojson> <france.json La Poste> villes.js`
(sources dans `LICENCES.md`).

## Écrans

| Écran | Onglet | Adresse | Contenu | Actions |
| --- | --- | --- | --- | --- |
| Aujourd'hui | Aujourd'hui | `#/aujourdhui`, `#/aujourdhui/AAAA-MM-JJ` | « Bonjour Prénom », « Qu'avez-vous prévu ? » (Photo, Randonnée, Ciel de nuit), bulle du prochain moment avec compte à rebours, lever, coucher (et direction), durée du jour (écart avec la veille), midi solaire, frise de la lumière sur 24 h, heures bleues et dorées du matin et du soir, lune (dessin, phase, %, lever, coucher), pleine et nouvelle lune suivantes | Changer de lieu, jour précédent / suivant, revenir à aujourd'hui, ouvrir la boussole |
| Boussole | Boussole | `#/boussole` | Cadran orienté par le capteur : soleil et lune (azimut, hauteur), directions du lever et du coucher du soleil et de la lune ; message d'étalonnage | Activer la boussole (accord sur iPhone), curseur d'heure, revenir à maintenant |
| Calendrier | Calendrier | `#/calendrier`, `#/calendrier/AAAA-MM` | Grille du mois (phase, lever, coucher), phases principales, jour le plus long et le plus court | Mois précédent / suivant, toucher un jour → Aujourd'hui à cette date |
| Lieux | Lieux | `#/lieux` | Ma position (jamais enregistrée) puis les favoris, avec lever et coucher du jour | Choisir le lieu actif, modifier, supprimer (avec « Annuler »), ajouter |
| Ajouter / modifier un lieu | — | `#/lieu`, `#/lieu/<id>` | Recherche parmi les 34 890 communes de France (nom ou code postal) et ~110 grandes villes du monde, position actuelle, coordonnées collées, fuseau | Enregistrer |
| Réglages | Réglages | `#/reglages` | Prénom, rappel de l'heure dorée (aucun, soir, matin, les deux), agenda, à propos | Autoriser les notifications, télécharger l'agenda `.ics` (30 jours), tout effacer |

## Données (localStorage, clé `soleilis`)

| Champ | Type | Exemple |
| --- | --- | --- |
| `version` | entier | `1` |
| `lieux[]` | liste | |
| `lieux[].id` | texte | `l-mwyza1t9vdue` |
| `lieux[].nom` | texte (1–60) | `Lac d'Annecy` |
| `lieux[].latitude` / `longitude` | nombres (−90…90 / −180…180) | `45.8566` / `6.1717` |
| `lieux[].fuseau` | fuseau IANA | `Europe/Paris` |
| `lieuActif` | `position` ou un `id` | `position` |
| `reglages` | objet | `{ "prenom": "Guillaume", "activite": "photo", "rappel": "soir" }` |

La position du téléphone reste en mémoire le temps de l'ouverture : elle n'est jamais enregistrée.

## Tableau des variables

Aucune variable d'environnement, aucune clé, aucun serveur. Les réglages modifiables sont des constantes dans le code :

| Variable | Fichier | Valeur | Rôle |
| --- | --- | --- | --- |
| `VERSION` | `sw.js` | `soleilis-v1.0.0` | Nom du cache : à changer à chaque livraison |
| `FICHIERS` | `sw.js` | liste | Fichiers mis en cache à l'installation (hors ligne) |
| `A_LA_DEMANDE` | `sw.js` | `['villes.js']` | Mis en cache à la première recherche de commune (≈ 1,3 Mo, 0,5 Mo compressé) |
| `S.VERSION` | `ecran-reglages.js` | `1.0.0` | Version affichée dans « À propos » |
| `CLE` | `soleilis-donnees.js` | `soleilis` | Clé localStorage |
| `DEFAUT` | `soleilis-donnees.js` | position, activité photo, pas de rappel | Réglages de première ouverture |
| `MONDE` | `soleilis-donnees.js` | 110 villes | Grandes villes du monde proposées à la recherche |
| `AVANCE` | `rappels.js` | 30 min | Délai du rappel avant l'heure dorée (notification et alarme agenda) |
| Seuils | `soleilis-calculs.js` | −0,833° / −4° / −6° / +6° / −18° | Lever-coucher, heure bleue (−6 à −4°), heure dorée (−4 à +6°), nuit noire |
| `ACTIVITES` | `ecran-aujourdhui.js` | Photo, Randonnée, Ciel de nuit | Choix de « Qu'avez-vous prévu ? » |
| Couleurs | `univers.css` | `--primaire #2F7A78`, `--accent #1D7383`… | Identité (tout le reste en est calculé) ; couleurs de la lumière dérivées dans `style.css` |
| `theme_color` | `manifest.webmanifest`, `index.html` | `#2F7A78` | Couleur de la barre du téléphone |

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html` | Coquille du socle (ligne du haut, `#vue`, onglets, toast), CSP, liste des scripts |
| `univers.css` | Identité de Soleilis (annexe du prompt, telle quelle) |
| `charte.css` | Charte commune des apps (non modifiée) |
| `style.css` | Mise en page du socle et styles de l'app, variables seulement |
| `app.js` | Socle : `appli.esc`, `appli.api`, `appli.toast`, feuille du bas, icônes, routeur |
| `soleilis-calculs.js` | Soleil, lune, fuseaux, heures dorées et bleues, phases (Meeus), dessin de la lune |
| `soleilis-donnees.js` | Lieux, réglages, position, recherche de communes, lecture de coordonnées |
| `rappels.js` | Notification 30 min avant l'heure dorée, fichier agenda `.ics` |
| `ecran-*.js` | Un fichier par écran (`window.ECRANS_APP`) ; `ecran-commun.js` : choix du lieu, attente de la position |
| `villes.js` | 34 890 communes de France (chargé à la demande) |
| `lib/suncalc.js` | SunCalc 1.9.0 (BSD), copié tel quel |
| `polices/` | Inter (OFL) |
| `icones/` | Icônes de l'app en SVG (`currentColor`), mêmes tracés que dans `app.js` |
| `icone.svg`, `icone-180/192/512.png`, `icone-maskable-512.png` | Icône **provisoire** (soleil levant et croissant de lune) : remplaçable en gardant les noms |
| `outils/` | `verifier-pwa.js`, `servir.js` (kit), `construire-villes.js` |

## Limites connues

- **Rappel** : une app web fermée ne peut pas sonner. La notification part si l'app est ouverte ou en arrière-plan ;
  le fichier agenda (30 jours, alarme 30 min avant) est la solution fiable. Sur iPhone, les notifications demandent
  l'app installée sur l'écran d'accueil (iOS 16.4 et plus).
- **Boussole** : précision du capteur du téléphone (quelques degrés), faussée près du métal : un message d'étalonnage
  s'affiche à l'ouverture et quand l'aiguille s'agite ou que l'iPhone annonce une précision au-delà de 15°. Nord magnétique.
- **Précision** : lever et coucher à la minute près (hors relief : une montagne à l'horizon retarde le lever) ; phases de
  la lune à la minute (Meeus) ; communes placées en leur centre.
- **Fuseau des lieux** : rempli tout seul pour les communes et les villes de la liste ; pour des coordonnées saisies, c'est
  celui du téléphone, à changer dans le formulaire si le lieu est ailleurs.
