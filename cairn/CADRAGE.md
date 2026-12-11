# Cairn — écrans, données et API (à valider)

> « Suivez la trace, gardez le cap ». Socle : **kit « Socle PWA » 2.0** (`modele/`), lu en entier avec son `KIT.md`.
> Validé le 08/12/2026 : ❓1 tout en 1.0 · ❓2 gratuite, un peu de pub (éteinte au lancement), sans freemium · ❓3 accueil validé · ❓4 Leaflet 1.9.4 · ❓5 lignes droites. Livré : `cairn-v1.0.0.zip`.
> App locale, sans serveur à nous : les seuls appels sortent vers l'**IGN Géoplateforme** (gratuit, sans clé, « © IGN » affiché sur la carte). 0 €/mois.

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Périmètre de la 1.0** | 1.0 annoncée : import GPX, carte en ligne, profil, position. 6 fonctions « prévues ». | **Tout livrer en 1.0** (import/export GPX, tracé point par point, profil + durée, carte hors ligne, suivi + alerte hors trace, enregistrement des sorties). Sinon : 1.0 = les 4 annoncées, le reste en 1.1. |
| ❓2 | **Modèle économique** | Rien n'est à vendre dans l'app. | **Gratuite, un peu de pub, sans freemium**, comme Tournette : un bandeau discret en bas de l'Accueil et de Mes itinéraires, **jamais** sur la carte ni en randonnée ; `PUB_ACTIVE` éteint par défaut ; bandeau maison (tes autres apps) sur le web. |
| ❓3 | **Accueil « Sport »** | La charte veut série, semaine, « séance du jour » + Démarrer. | « Salut Prénom » (prénom facultatif, demandé une fois) ; `serie` = **semaines d'affilée avec au moins une sortie** ; `semaine` = jours avec sortie ; carte **« Prochaine rando »** = l'itinéraire épinglé (distance, D+, durée) avec `progres` = **km marchés cette semaine / objectif** (10 km, réglable) ; « Démarrer » ouvre En randonnée sur cet itinéraire. |
| ❓4 | **Bibliothèque de carte** | Pas de dépendance npm : il faut un fichier vendu localement. | **Leaflet 1.9.4** (dernière stable, ~42 Ko gzip, licence BSD-2) recopié dans `vendor/leaflet/` : tuiles raster IGN, simple, léger, fait pour ça. MapLibre (~250 Ko, WebGL) n'apporte rien sur des tuiles raster. Leaflet 2.0 est encore en bêta : écarté. |
| ❓5 | **Tracé à la main** | « Point par point » : en ligne droite ou sur les chemins ? | **Lignes droites** entre les points touchés (hors ligne possible, aucune dépendance). Option « suivre les chemins » via l'API itinéraire IGN (piéton) possible plus tard. |
| 6 | **Arrière-plan** | Une PWA ne suit pas la position écran éteint (iPhone surtout). | 1.0 web : suivi **écran allumé** (Wake Lock), luminosité laissée au téléphone, mode économie. Le suivi écran éteint viendra avec le plugin Capacitor à l'étape Apps mobiles (le code isole la géolocalisation dans `cairn-gps.js` pour ça). |
| 7 | Couleurs | Logo `#EF7425` ; `univers.css` dit `--primaire #2D6A4F`, `--accent #B64326`. | Variables de l'annexe recopiées telles quelles ; trace en `--accent`, sortie en `--primaire`, position en `--primaire` (lues dans les variables, rien en dur). Icônes du logo sur fond plein `#EF7425`. |
| 8 | Charte et police | `charte.css` vient du kit « App complète ». | Comme Tournette : `univers.css`, `charte.css` (non modifié), `style.css`, `polices/inter.woff2`. CSP ouverte **seulement** à `https://data.geopf.fr` (img-src, connect-src). |

## 1. Écrans

4 onglets avec icône (traits 2,25 px, `currentColor`) : `accueil`, `liste`, `carte` + une nouvelle `zone` (téléchargement). Ton : motivant, bref, tutoiement.

| Écran | Onglet | Adresse | Données affichées | Actions |
| --- | --- | --- | --- | --- |
| **Accueil** | oui (défaut) | `#/accueil` | « Salut Prénom », série, semaine, Prochaine rando + progrès, 3 dernières sorties. | Démarrer ; choisir la prochaine rando ; ouvrir une sortie ; Réglages. |
| **Mes itinéraires** | oui | `#/itineraires` | `segments` Itinéraires · Sorties ; nom, distance, D+, durée estimée, pastille « hors ligne » si zone téléchargée. | Importer GPX (plusieurs) ; tracer un nouvel itinéraire ; ouvrir ; épingler ; exporter GPX ; supprimer (avec annulation). |
| **Carte** | oui | `#/carte` · `#/carte/<id>` · `#/carte/trace` | Carte Plan IGN (bascule photos aériennes), itinéraire, ma position, « © IGN ». | Se localiser ; changer de fond ; **mode tracé** : toucher pour ajouter un point, déplacer, annuler, fermer la boucle, enregistrer ; télécharger la zone. |
| **Profil et détails** | non | `#/itineraire/<id>` | Profil de dénivelé (SVG), distance, D+ / D−, altitude min / max, **durée estimée** (Naismith), mini-carte. | Renommer ; voir sur la carte ; Démarrer ; télécharger la zone ; exporter GPX. |
| **En randonnée** | non (Démarrer) | `#/rando/<id>` | Carte suivie, distance faite / restante, temps écoulé, altitude, position sur le profil, état GPS. **Rappel sécurité** (carte papier, 112). | Démarrer / pause / terminer (sortie enregistrée) ; mode économie ; recentrer. **Alerte hors trace** : > 50 m (réglable) pendant 20 s → vibration, son, bandeau ; « Retour sur la trace » ensuite. |
| **Zones téléchargées** | oui | `#/zones` | Zones : nom, fonds, nombre de tuiles, taille, date ; espace utilisé / disponible. | Télécharger (estimation avant, barre de progression, annulable) ; mettre à jour ; supprimer. |
| Sortie | non | `#/sortie/<id>` | Trace, durée, distance, D+, vitesse moyenne, profil. | Exporter GPX ; enregistrer comme itinéraire ; supprimer. |
| Réglages | non | `#/reglages` | Prénom, objectif hebdo, rythme (Famille ×1,5 · Normal · Sportif ×0,8), seuil hors trace, sons, à propos. | Modifier ; tout effacer. |

**Durée (Naismith)** : 5 km/h + 1 h par 600 m de D+, multipliée par le rythme, pauses non comprises (dit à l'écran).
**Batterie** : précision haute en randonnée ; mode économie = position toutes les ~10 s, point gardé tous les 20 m, pas de Wake Lock.

## 2. Appels externes (pas d'API à nous)

`appli.api` reste dans le socle sans être utilisé ; `sw.js` garde l'exclusion `/api/`. Les adresses IGN sont dans `config.js`.

| Besoin | Appel |
| --- | --- |
| Fond Plan IGN | WMTS `GET https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&FORMAT=image/png&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}` |
| Photos aériennes | même appel, `LAYER=ORTHOIMAGERY.ORTHOPHOTOS`, `FORMAT=image/jpeg` |
| Altitudes | `GET https://data.geopf.fr/altimetrie/1.0/calcul/alti/rest/elevation.json?lon=…&lat=…&resource=ign_rge_alti_wld&zonly=true` par lots ; seulement si le GPX n'a pas d'altitude ou pour un tracé à la main. Limite IGN : **5 requêtes/s par IP**, respectée. |
| Hors ligne | Tuiles de la zone (cadre de l'itinéraire + 500 m), zooms 12 à 16, **estimées avant** (≈ 20 Ko/tuile), plafond 3 000 tuiles par zone, 4 tuiles/s ; `Cache Storage` **`cairn-tuiles`** (jamais vidé par le changement de `VERSION`) ; le service worker sert ces tuiles depuis le cache d'abord. `navigator.storage.persist()` demandé. |
| Position | `navigator.geolocation.watchPosition` (+ Wake Lock) ; plugin Capacitor plus tard, même interface. |
| Import / export | GPX lu avec `DOMParser` (trk, rte, wpt), écrit en GPX 1.1 ; partage par `navigator.share` sinon téléchargement. |

## 3. Données — IndexedDB, base `cairn`

**`itineraires`** (clé `id`, index `modifie_le`) : `id`, `nom` (1–80), `points[]` `{lat, lon, ele}`, `distance` (m), `denivele` `{plus, moins}` (lissé, seuil 5 m), `alt_min`, `alt_max`, `duree_estimee` (min), `source` (`gpx` · `trace`), `epingle` (booléen), `cree_le`, `modifie_le`.

**`sorties`** (clé `id`, index `debut`) : `id`, `itineraire_id` ou `null`, `nom`, `points[]` `{lat, lon, ele, t, precision}`, `debut`, `fin`, `duree` (s, pauses exclues), `distance`, `denivele`.

**`zones`** (clé `id`) : `id`, `nom`, `itineraire_id`, `bbox` `[ouest, sud, est, nord]`, `zooms` `[12, 16]`, `fonds` (`plan`, `photo`), `nb_tuiles`, `octets`, `telecharge_le`. Les tuiles elles-mêmes sont dans `Cache Storage`.

**`reglages`** (une fiche) : `prenom`, `objectif_km`, `rythme`, `seuil_hors_trace`, `sons`, `economie`, `avertissement_lu`. (Le prénom est une donnée personnelle : pas dans `localStorage`.)

## 4. Fichiers livrés (`/mnt/project-files/cairn/`)

`index.html`, `config.js` (adresses IGN, `PUB_ACTIVE`), `univers.css`, `charte.css`, `style.css`, `polices/inter.woff2`, `vendor/leaflet/` (1.9.4 + licence), `app.js` (socle + routeur), `cairn-donnees.js` (IndexedDB), `cairn-geo.js` (distances, D+, Naismith, écart à la trace), `cairn-gpx.js`, `cairn-gps.js`, `cairn-tuiles.js` (zones hors ligne), un `ecran-<nom>.js` par écran, `icones/`, `sw.js` (`cairn-v1.0.0`), `manifest.webmanifest`, icônes du logo, `UNIVERS.md`, `README.md` (lancement, déploiement, mise à jour, tableau des variables), `outils/`. Recette : `verifier-pwa.js` « Conforme » + KIT § 7.2 et captures à 390 px. Archive `cairn-v1.0.0.zip`.
