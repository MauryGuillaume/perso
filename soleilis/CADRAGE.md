# Soleilis — écrans, données et API (à valider)

> « Heures, lunes : tout au même endroit ». Socle : **kit « Socle PWA » 2.0** (`modele/`), lu en entier avec son `KIT.md`.
> App 100 % locale : aucun serveur, aucun service externe, rien ne sort du téléphone.
> **Validé le 27/11/2026.** Décisions : tout en 1.0 ; lieux par position, coordonnées et **toutes les communes de France** (≈ 35 000, + ~100 grandes villes du monde) ; fuseau par lieu ; accueil « Qu'avez-vous prévu ? » ; rappel par notification + agenda `.ics`.

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Périmètre de la 1.0** | « Première version : heures du jour + lune », mais 5 écrans et 6 fonctions « prévues » sont listés. | **Tout livrer en 1.0** (5 écrans, toutes les fonctions prévues), comme pour les autres apps. Sinon : 1.0 = Aujourd'hui + Lieux + Réglages, le reste en 1.1. |
| ❓2 | **Ajouter un lieu sans service externe** | Pas de recherche d'adresse possible (aucun service externe autorisé). | 3 façons : **ma position actuelle** (avec accord) ; **liste embarquée** de toutes les communes de France (≈ 35 000, centre de la commune) + ~100 grandes villes du monde, cherchable hors ligne ; **coordonnées** saisies ou collées (« 45.832, 6.865 », ou degrés-minutes « 45°49′N 6°51′E »). |
| ❓3 | **Fuseau horaire** | Un lieu lointain (ex. Reykjavik vu depuis Paris) afficherait les heures à l'heure du téléphone. | Champ *fuseau* par lieu (rempli tout seul pour les villes de la liste, sinon celui du téléphone, modifiable). Heures affichées **à l'heure du lieu**, avec la mention « heure locale de ce lieu » si elle diffère. |
| ❓4 | **Accueil « Bien-être »** | La question « Comment vous sentez-vous ? » n'a pas de sens ici. | Même forme, question adaptée : « Qu'avez-vous prévu ? » avec pastilles **Photo · Randonnée · Ciel de nuit**. La `bulle` qui respire montre le prochain moment utile au choix : heure dorée ou bleue (Photo), lumière du jour restante et coucher (Rando), nuit noire et lune (Ciel). |
| ❓5 | **Rappel 30 min avant l'heure dorée** | Sans serveur, une PWA fermée ne peut pas réveiller le téléphone. | Comme Respiraly : **notification** tant que l'app est ouverte ou en arrière-plan, **et** bouton « Ajouter à mon agenda » (fichier `.ics` des 30 prochains jours, alarme 30 min avant, fiable app fermée). Choix : soir (défaut), matin, les deux. |
| 6 | Données en `localStorage` | Le KIT évite les données personnelles en `localStorage` ; ton prompt y met les lieux. | Lieux et réglages en `localStorage` comme demandé. La **position GPS n'est jamais enregistrée** (recalculée à chaque ouverture) sauf si on l'ajoute soi-même en lieu. Bouton « Tout effacer » dans Réglages. |
| 7 | Charte et fichiers | `charte.css` vient du kit « App complète » ; le socle PWA est à plat. | App à plat : `univers.css` (ton annexe, tel quel), `charte.css` (copié sans modification), puis `style.css` (mise en page du socle, variables seulement). `charte.css` charge la police par `/polices/…` : **héberger l'app à la racine d'un domaine** (pas dans un sous-dossier). |
| 8 | Accent | Le commentaire d'`univers.css` dit `#3E8E9E`, les variables `#1D7383`. | Je suis les **variables** (`--accent: #1D7383`), fichier recopié tel quel. |
| 9 | Logo | Aucun fourni. | **Icône provisoire** : soleil levant et croissant de lune, dégradé `--primaire`, aux 4 tailles (remplaçable, mêmes noms). |

## 1. Écrans

5 onglets avec icône (traits fins arrondis, `currentColor`) : icônes du socle `agenda`, `carte`, `reglages` + 2 nouvelles dans la même famille, `soleil` et `boussole`. En haut de chaque écran : le **lieu actif** (« Ma position » ou un favori), touchable pour en changer.

| Écran | Onglet | Adresse | Données affichées | Actions |
| --- | --- | --- | --- | --- |
| **Aujourd'hui** | oui (défaut) | `#/aujourdhui` · `#/aujourdhui/2026-12-05` | « Bonjour Prénom », « Qu'avez-vous prévu ? » (pastilles), `bulle` du prochain moment avec compte à rebours. Tuiles : lever, coucher, durée du jour (et écart avec la veille), midi solaire. Frise du jour : nuit, heure bleue, heure dorée, jour. Carte lune : phase (dessin), illumination %, lever et coucher, prochaine pleine lune. | Changer de lieu ; jour précédent / suivant ; revenir à aujourd'hui ; ouvrir la Boussole. |
| **Boussole** | oui | `#/boussole` | Cadran orienté par le capteur : soleil et lune à leur azimut actuel (avec hauteur au-dessus de l'horizon), directions du lever et du coucher du soleil et de la lune. Sans capteur (ordinateur) : cadran fixe, nord en haut. | Activer la boussole (accord demandé sur iPhone) ; curseur d'heure pour voir où sera le soleil à 19 h ; message d'étalonnage. |
| **Calendrier** | oui | `#/calendrier/2026-12` | Grille du mois : pour chaque jour, phase de lune (petit dessin), lever et coucher du soleil ; pleine et nouvelle lune signalées ; aujourd'hui en évidence. | Mois précédent / suivant ; toucher un jour → Aujourd'hui à cette date. |
| **Lieux** | oui | `#/lieux` | « Ma position » puis les favoris : nom, coordonnées, lever et coucher du jour. | Choisir le lieu actif ; ajouter (position, liste de villes, coordonnées) ; renommer ; supprimer (avec annulation). |
| Ajouter un lieu | non | `#/lieu` · `#/lieu/<id>` | Formulaire : nom, latitude, longitude, fuseau ; recherche dans la liste de villes. | Enregistrer ; utiliser ma position. |
| **Réglages** | oui | `#/reglages` | Prénom (facultatif), format 24 h, rappel heure dorée (soir / matin / les deux), à propos (version, licence SunCalc). | Autoriser les notifications ; ajouter à l'agenda (`.ics`) ; tout effacer. |

**Boussole imprécise près du métal** : carte d'étalonnage douce (« Éloignez-vous des objets métalliques, puis dessinez un 8 avec le téléphone ») affichée à l'ouverture de la boussole, puis dès que la précision annoncée par iPhone dépasse 15° ou que l'aiguille s'agite fortement (Android). Rappel : le nord affiché est le nord magnétique (environ 1 à 2° d'écart en France).

## 2. « API » (tout en local)

`appli.api` reste dans le socle sans être utilisé ; `sw.js` garde l'exclusion `/api/`.

| Besoin | Moyen |
| --- | --- |
| Soleil et lune | **SunCalc 1.9.0** (BSD-2, V. Agafonkin) copié dans `lib/suncalc.js`, pas de CDN : `getTimes`, `getPosition`, `getMoonTimes`, `getMoonPosition`, `getMoonIllumination` |
| Définitions | Heure dorée : soleil entre −4° et +6° ; heure bleue : entre −6° et −4° (ajoutées par `SunCalc.addTime`) ; nuit noire : −18°. Jour polaire et nuit polaire gérés (« Le soleil ne se couche pas aujourd'hui »). Pleine lune suivante cherchée heure par heure sur 30 jours. |
| Position | `navigator.geolocation.getCurrentPosition` (avec accord, https) ; refus → message posé et invitation à choisir un lieu. |
| Boussole | `deviceorientationabsolute` (Android) ou `deviceorientation` + `webkitCompassHeading` / `webkitCompassAccuracy` (iPhone, après `DeviceOrientationEvent.requestPermission()` dans un geste), corrigé selon l'orientation de l'écran. |
| Rappel | `Notification` via le service worker + fichier `.ics` généré dans le navigateur. |

## 3. Données (`localStorage`, clé `soleilis`)

| Champ | Type | Exemple |
| --- | --- | --- |
| `lieux[]` | liste | |
| `lieux[].id` *(ajout)* | texte unique | `l-k3f9` |
| `lieux[].nom` | texte (1–60) | `Lac d'Annecy` |
| `lieux[].latitude` | nombre −90…90 | `45.8566` |
| `lieux[].longitude` | nombre −180…180 | `6.1717` |
| `lieux[].fuseau` *(ajout, ❓3)* | fuseau IANA | `Europe/Paris` |
| `lieuActif` *(ajout)* | `position` ou un `id` | `position` |
| `reglages` *(ajout)* | objet | `{ prenom: "Guillaume", activite: "photo", h24: true, rappel: "soir" }` |
| `version` | entier | `1` |

## 4. Fichiers livrés

`index.html`, `univers.css`, `charte.css`, `style.css`, `polices/inter.woff2`, `app.js` (socle + routeur + icônes d'onglets), `soleilis-calculs.js` (SunCalc enrobé, définitions, mise en forme des heures), `soleilis-donnees.js` (lieux, réglages), `villes.js` (communes de France, chargé seulement à la recherche, ≈ 500 Ko compressé ; sources INSEE COG via `@etalab/decoupage-administratif` et centres IGN Admin Express, Licence ouverte), `ecran-aujourdhui.js`, `ecran-boussole.js`, `ecran-calendrier.js`, `ecran-lieux.js`, `ecran-reglages.js`, `rappels.js`, `lib/suncalc.js`, `sw.js` (`soleilis-v1.0.0`), `manifest.webmanifest`, icônes, `UNIVERS.md`, `README.md` (lancement, déploiement, mise à jour, tableau des variables), `LICENCES.md`, `outils/` (servir, verifier-pwa). Recette : `verifier-pwa.js` « Conforme » + § 7.2 et captures à 390 px.
