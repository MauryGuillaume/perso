# Cairn

**Suivez la trace, gardez le cap.** Importe un GPX ou trace ton itinéraire point par point sur la carte IGN, lis son
profil de dénivelé et sa durée estimée (règle de Naismith), télécharge la carte de la zone pour le hors ligne, puis suis
ta position sur la trace avec une alerte si tu t'en écartes. Chaque sortie est enregistrée. Pour les randonneurs
occasionnels et réguliers, et les familles en vacances.

Version 1.0.0, construite sur le kit « Socle PWA » 2.0 de l'Atelier de Blocs (`KIT.md` du kit), avec la charte commune
(`charte.css`, non modifiée) et l'identité « Sport, Rando & Relief » de Cairn (`univers.css`, `UNIVERS.md`).
HTML, CSS et JavaScript vanilla : aucun framework, aucun build, aucune dépendance npm. Une seule bibliothèque, **Leaflet 1.9.4**,
copiée telle quelle dans `lib/leaflet/` (licence BSD, aucun CDN). Aucun serveur à nous : les données restent sur le téléphone.

> **Sécurité** : Cairn ne remplace pas une carte papier. Le rappel s'affiche avant la première sortie, en randonnée et dans les réglages.

## Lancer en local

Le service worker ne fonctionne pas en `file://` : il faut un petit serveur (Node 18+).

```bash
node outils/servir.js . 8080      # outil du kit Socle PWA, puis http://localhost:8080
# ou : npx serve .   /   python3 -m http.server 8080
```

La position demande **HTTPS** hors `localhost` : pour un vrai test sur téléphone, déployer ou passer par un tunnel HTTPS.

## Déployer (gratuit)

Copier **tout le dossier, à plat** (sauf `outils/`, inutile en ligne) sur un hébergement statique en HTTPS :
Cloudflare Pages (`cairn.pages.dev`), Netlify (glisser-déposer) ou GitHub Pages avec un domaine personnalisé.

- **À la racine d'un domaine ou d'un sous-domaine** (ex. `https://cairn.pages.dev/`) : `charte.css` charge la police par le
  chemin absolu `/polices/inter.woff2`. Dans un sous-dossier, l'app marche mais Inter est remplacée par la police du système.
- La CSP (dans `index.html`) n'ouvre que `https://data.geopf.fr` (tuiles et altitudes de l'IGN). Si l'hébergeur ajoute ses
  propres en-têtes CSP, y reporter la même règle.
- Plus tard, avec un nom de domaine (≈ 10 €/an) : le brancher sur le même hébergement, rien à changer dans le code.

Installer sur l'écran d'accueil : Android/Chrome, menu › « Installer l'application » ; iPhone/Safari, Partager › « Sur l'écran d'accueil ».

## Mettre à jour

1. Modifier les fichiers.
2. **Changer `VERSION` dans `sw.js`** (ex. `cairn-v1.0.1`) et `VERSION` dans `config.js` (« À propos ») ;
   ajouter tout nouveau fichier à la liste `FICHIERS` de `sw.js`.
3. `node outils/verifier-pwa.js .` → « Conforme ».
4. Redéployer. Les téléphones prennent la nouvelle version à la réouverture suivante. Les **cartes hors ligne sont gardées**
   (cache `cairn-tuiles`, jamais supprimé au changement de version).

## Écrans

4 onglets avec icône : Accueil, Itinéraires, Carte, Hors ligne.

| Écran | Onglet | Adresse | Contenu | Actions |
| --- | --- | --- | --- | --- |
| Accueil | Accueil | `#/accueil` | « Salut Prénom », série (semaines d'affilée avec une sortie), semaine (jours faits, aujourd'hui), prochaine rando (distance, D+, durée), progression km de la semaine / objectif, dernières sorties | Démarrer, changer de rando, sortie libre, prénom, réglages, reprendre une sortie en cours |
| Mes itinéraires | Itinéraires | `#/itineraires`, `#/itineraires/sorties` | Itinéraires (distance, D+, durée, pastilles hors ligne / tracé main / altitudes à compléter) ou sorties | Importer un ou plusieurs GPX (ou glisser-déposer), tracer |
| Carte | Carte | `#/carte`, `#/carte/<id>` | Plan IGN ou photos aériennes, itinéraires, ma position, « © IGN » | Changer de fond, me localiser, télécharger la zone, choisir un itinéraire, démarrer |
| Tracer | Carte | `#/carte/trace`, `#/carte/trace/<id>` | Points posés, distance | Toucher pour ajouter, glisser pour déplacer, annuler, boucler, effacer, enregistrer (altitudes demandées à l'IGN) |
| Profil et détails | — | `#/itineraire/<id>` | Distance, durée estimée, D+ / D−, altitudes min. / max., profil interactif, mini-carte | Démarrer, voir sur la carte, télécharger la zone, prochaine rando, exporter le GPX, renommer, modifier le tracé, compléter les altitudes, supprimer (avec « Annuler ») |
| En randonnée | — | `#/rando/<id>`, `#/rando/libre` | Carte suivie, temps, fait / reste, altitude, D+, heure d'arrivée estimée, position sur le profil, état du GPS | Démarrer, pause, terminer, mode économie, recentrer ; **alerte hors trace** (son, vibration, bandeau avec la direction de la trace) |
| Sortie | — | `#/sortie/<id>` | Trace, distance, temps de marche, D+, vitesse moyenne, profil | Exporter le GPX, en faire un itinéraire, renommer, supprimer |
| Zones hors ligne | Hors ligne | `#/zones` | Téléchargement en cours, zones (fonds, tuiles, taille, date), place utilisée | Télécharger une zone, mettre à jour, supprimer |
| Réglages | — | `#/reglages` | Prénom, objectif, rythme, seuil d'alerte, sons, vibration, économie, sécurité, à propos | Enregistrer, tester l'alerte, tout effacer |

## Calculs

- **Distance** : haversine entre les points. **Dénivelés** lissés (une montée compte au-delà de 4 m) pour ne pas gonfler le D+ avec le bruit.
- **Durée (Naismith)** : 5 km/h + 1 h par 600 m de montée, × 1,5 (famille), × 1 (normal) ou × 0,8 (sportif) ; pauses non comprises.
- **Position sur la trace** : segment le plus proche, cherché d'abord près du dernier connu (boucles, allers-retours).
- **Hors trace** : plus loin que le seuil (30, 50 ou 100 m) pendant 20 s avec un GPS assez précis → alerte ; retour sous 80 % du seuil → « Te revoilà sur la trace ».
- **Sortie** : un point gardé tous les 8 m (20 m en économie) si la précision est meilleure que 50 m ; à la fin, les altitudes de l'IGN remplacent celles du GPS (plus justes) si le réseau le permet.
- **Mode économie** : carte masquée, écran sombre, une position toutes les 10 s. L'écran reste allumé (sinon le navigateur coupe le GPS).

## Services externes (IGN Géoplateforme, gratuits, sans clé, Licence Ouverte)

| Besoin | Appel |
| --- | --- |
| Plan IGN | `GET https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}` |
| Photos aériennes | même appel, `LAYER=ORTHOIMAGERY.ORTHOPHOTOS`, `FORMAT=image/jpeg` |
| Altitudes | `GET https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json?lon=…&lat=…&resource=ign_rge_alti_wld&delimiter=\|&zonly=true` (120 points par appel, ≤ 5 appels/s : limite de l'IGN), seulement si le GPX n'a pas d'altitude, pour un tracé à la main et à la fin d'une sortie |

« © IGN · Licence Ouverte » est affiché sur chaque carte. `appli.api` (chemins `/api/…`) reste dans le socle sans être utilisé.

## Données (IndexedDB, base `cairn`)

| Magasin | Champs |
| --- | --- |
| `itineraires` (clé `id`) | `nom`, `description`, `points[]` `{lat, lon, ele}`, `reperes[]` (tracé main), `distance` (m), `denivele` `{plus, moins}`, `alt_min`, `alt_max`, `altitudes` (part des points avec altitude), `duree_estimee` (min), `source` (`gpx` · `trace`), `cree_le`, `modifie_le` |
| `sorties` (clé `id`) | `itineraire_id` ou `null`, `nom`, `points[]` `{lat, lon, ele, t, precision}`, `debut`, `fin`, `duree` (s, pauses exclues), `duree_acc`, `reprise`, `en_cours`, `distance`, `denivele` |
| `zones` (clé `id`) | `nom`, `itineraire_id`, `bbox` `[ouest, sud, est, nord]`, `fonds`, `zooms` `[12, 16]`, `nb_tuiles`, `octets`, `complete`, `erreurs`, `telecharge_le` |
| `reglages` (une fiche) | `prenom`, `objectif_km`, `rythme`, `seuil_hors_trace`, `sons`, `vibration`, `economie`, `fond`, `avertissement_lu`, `prochaine` |

Les **tuiles** des zones sont dans Cache Storage (`cairn-tuiles`), servies par le service worker quand le réseau manque.
Aucune donnée dans `localStorage`. Une sortie en cours est enregistrée toutes les 30 s et quand l'app passe en arrière-plan.

## Tableau des variables

Aucune variable d'environnement, aucune clé, aucun secret. Tout se règle dans des constantes :

| Variable | Fichier | Valeur | Rôle |
| --- | --- | --- | --- |
| `VERSION` | `sw.js` | `cairn-v1.0.0` | Nom du cache des fichiers : **à changer à chaque livraison** |
| `FICHIERS` | `sw.js` | liste | Fichiers mis en cache à l'installation (hors ligne) |
| `CACHE_TUILES` | `sw.js`, `config.js` | `cairn-tuiles` | Cache des cartes hors ligne (gardé d'une version à l'autre) |
| `VERSION` | `config.js` | `1.0.0` | Version affichée dans « À propos » |
| `IGN_WMTS`, `IGN_ALTI`, `IGN_ALTI_RESSOURCE` | `config.js` | `data.geopf.fr` | Services IGN (à reporter dans la CSP d'`index.html` si l'adresse change) |
| `FONDS` | `config.js` | Plan IGN, Photos aériennes | Couches WMTS, format, poids moyen d'une tuile (estimation) |
| `ALTI_PAR_REQUETE`, `ALTI_PAUSE_MS` | `config.js` | 120, 260 ms | Lots d'altitudes et pause (≤ 5 requêtes/s) |
| `ZONE_MARGE_M` | `config.js` | 500 | Marge autour d'un itinéraire pour la zone hors ligne |
| `ZONE_ZOOM_MIN`, `ZONE_ZOOM_MAX` | `config.js` | 12, 16 | Zooms téléchargés |
| `ZONE_TUILES_MAX` | `config.js` | 3000 | Plafond par zone (le zoom max baisse au-delà) |
| `TUILES_PAR_SECONDE` | `config.js` | 4 | Rythme de téléchargement, poli envers l'IGN |
| `SEUILS_HORS_TRACE`, `DELAI_HORS_TRACE_S` | `config.js` | 30 / 50 / 100 m, 20 s | Alerte hors trace |
| `PUB_ACTIVE` | `config.js` | `false` | Bandeau de pub discret (Accueil et Mes itinéraires seulement, jamais sur la carte ni en randonnée) |
| `PUBS` | `config.js` | 1 bandeau maison | Texte et lien des bandeaux (mettre l'adresse réelle de tes apps avant d'allumer) |
| `RYTHMES` | `cairn-geo.js` | 1,5 / 1 / 0,8 | Facteurs de la durée de Naismith |
| Couleurs | `univers.css` | `--primaire #2D6A4F`, `--accent #B64326`… | Identité (tout le reste en est calculé) |
| `theme_color` | `manifest.webmanifest`, `index.html` | `#2D6A4F` | Couleur de la barre du téléphone |

## Modèle économique et coûts

App **gratuite, sans freemium**, avec au plus un bandeau discret (éteint au lancement). 0 €/mois : hébergement statique gratuit,
données sur le téléphone, fonds et altitudes IGN gratuits. Plus tard, sans réécriture :

- **Google Play** (25 $ une fois) : l'écran Apps mobiles de l'Atelier emballe l'app avec Capacitor. `cairn-gps.js` utilise
  déjà le plugin `@capacitor-community/background-geolocation` s'il est présent : **suivi écran éteint** sans toucher aux écrans.
  Une régie (AdMob) pourra remplacer le bandeau maison dans l'app.
- **App Store** (99 $/an) quand l'app rapporte ≈ 10 €/mois ; d'ici là, installation depuis Safari.
- Sur le web, une régie type AdSense demanderait un bandeau de consentement et d'ouvrir la CSP : à éviter.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html` | Coquille du socle (ligne du haut, `#vue`, onglets, toast), CSP, liste des scripts |
| `config.js` | Réglages de déploiement (IGN, zones, alerte, pub) |
| `univers.css` / `UNIVERS.md` | Identité de Cairn (annexe du prompt, telle quelle) |
| `charte.css` | Charte commune des apps (non modifiée) |
| `style.css` | Mise en page du socle et styles de l'app, variables seulement |
| `app.js` | Socle : `appli.esc`, `appli.api`, `appli.toast`, feuille du bas, confirmations, icônes, routeur |
| `cairn-donnees.js` | IndexedDB (itinéraires, sorties, zones, réglages), fichiers à partager |
| `cairn-geo.js` | Distances, dénivelés, Naismith, écart à la trace, densification, simplification, mise en forme |
| `cairn-gpx.js` | Lecture (trk, rte, wpt) et écriture (GPX 1.1) |
| `cairn-ign.js` | Tuiles WMTS, altitudes, téléchargement et suppression des zones |
| `cairn-gps.js` | Position en continu (navigateur ou plugin Capacitor), écran gardé allumé, son et vibration |
| `cairn-carte.js` | Cartes Leaflet sur les fonds IGN, tracés, repères, position |
| `ecran-*.js` | Un fichier par écran (`window.ECRANS_APP`) ; `ecran-commun.js` : profil, cartes, import, zones, sécurité, pub |
| `lib/leaflet/` | Leaflet 1.9.4 (BSD-2), copié tel quel |
| `polices/` | Inter (OFL) |
| `icones/` | Icônes de l'app en SVG (`currentColor`, traits de 2,25 px), mêmes tracés que dans `app.js` |
| `icone.svg`, `icone-180/192/512.png`, `icone-maskable-512.png` | Logo imposé (WebP de l'annexe, décodé), sur fond plein `#EF7425` |
| `outils/` | `verifier-pwa.js`, `servir.js` (kit) |

## Limites connues

- **Écran éteint** : dans le navigateur, le GPS s'arrête quand l'écran s'éteint ou qu'on change d'app. Cairn garde l'écran
  allumé (Wake Lock, Chrome Android et Safari iOS 16.4+) ; sans Wake Lock, un message le dit au départ. Le suivi écran
  éteint viendra avec l'app Google Play (plugin Capacitor).
- **Cartes hors ligne** : le navigateur peut les effacer s'il manque de place (Cairn demande un stockage « persistant »).
  Vérifier la zone avant de partir. Seules les zones téléchargées s'affichent sans réseau.
- **Tracé à la main** : en lignes droites entre les points (pas de calage sur les sentiers).
- **Altitude en direct** : celle du GPS, imprécise ; le D+ final est recalculé avec l'IGN si le réseau le permet.
- **Alerte** : le son ne part qu'après un premier geste dans l'app (règle des navigateurs) ; la vibration n'existe pas sur iPhone.
