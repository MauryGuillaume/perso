# Apogée — écrans, données et API (à valider)

> « Boire chaque vin à son meilleur moment ». Socle : **kit « Socle PWA » 2.0** (`modele/`), lu en entier avec son `KIT.md`.
> App **100 % locale** : aucun serveur à nous, aucun compte, aucun appel externe. 0 €/mois (hébergement statique gratuit).
> **Réponses du 11/12/2026** : ❓2 ❓3 ❓4 ❓5 validés. ❓6 : **pub allumée** (`PUB_ACTIVE: true`, bandeau maison sur le web ; vraie régie à l'étape native). **Ajout demandé** : sur chaque alerte « il est temps de le boire », un bouton **« Me conseiller des plats »** qui propose **3 plats** pour ce vin (bandeau d'accueil, À boire, fiche, et lien dans l'événement d'agenda `.ics` → `#/vin/<id>/plats`). ❓1 : question « app native directement ? » en cours de décision (la PWA en est la première étape, même code).
> **Livré le 11/12/2026** : `apogee-v1.0.0.zip` (216 appellations, 41 plats), `captures/`, `identite/`, `README.md`, `RECETTE.txt` (verifier-pwa « Conforme »).

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Photo d'étiquette** | « Ajout par photo » sans API ni service externe : rien ne peut *lire* l'étiquette pour toi. La lecture sur l'appareil (Tesseract, ~10 Mo, lente, peu fiable sur des étiquettes calligraphiées) ou l'API de détection de texte (Chrome Android seulement, expérimentale) ne valent pas le coût. | La photo **ouvre l'ajout** (appareil photo arrière, réduite à 800 px ≈ 80 Ko) et sert de **vignette** pour reconnaître la bouteille dans la liste et sur le plan ; tu tapes ensuite l'appellation avec une **saisie assistée** (2–3 lettres → liste des appellations connues, couleur proposée). Lecture automatique possible plus tard dans l'app native (ML Kit, gratuit, sur l'appareil) à l'étape Apps mobiles. |
| ❓2 | **Fenêtre de garde** | Pas d'API : il faut une base embarquée. Les durées de garde sont des estimations d'usage, pas une vérité. | Base **`garde.js`** d'environ **150 appellations** (toutes les grandes françaises + une vingtaine d'étrangères courantes), par couleur : début, apogée, fin en années après le millésime (ex. Pauillac rouge 8 · 15 · 30). Fenêtre = millésime + ces durées. **Pas de correction par qualité du millésime** en 1.0 (donnée non fiable sans source) ; à la place, chaque bouteille a un réglage « garder moins / normal / plus longtemps » (−25 % / +25 %) et une **fenêtre libre** si tu connais mieux (conseil du caviste). Sans millésime (champagne brut sans année) : fenêtre comptée depuis la date d'entrée en cave. Mention « estimation indicative » à l'écran. |
| ❓3 | **Alertes d'apogée sans serveur** | Une vraie notification « push » demande un serveur ; une PWA locale ne peut pas réveiller le téléphone toute seule. | 1) À chaque ouverture : bandeau sur l'Accueil « 3 bouteilles entrent dans leur dernière année » + pastille sur l'onglet **À boire** ; 2) **pastille sur l'icône** de l'app (Badging API, Android/ordinateur et iPhone installé) ; 3) **« Ajouter les rappels à mon agenda »** : un fichier `.ics` avec un événement par bouteille (date d'apogée et 6 mois avant la fin) → de vraies notifications par l'agenda du téléphone, sans serveur. Réglages : mois du rappel annuel, délai avant la fin (6 mois par défaut). |
| ❓4 | **Plan de la cave** | Un amateur range rarement en grille parfaite (casier, armoire à vin, cartons). | Des **rangements** que tu crées : *casier* ou *cave à vin* en **grille** (lignes × colonnes, une bouteille par case, numérotées A1, A2…) ou *zone libre* (carton, étagère : pas de cases, juste un nombre). Le plan affiche chaque case **colorée selon l'état** (à boire vite, prête, trop jeune, passée) ; toucher une case ouvre la bouteille, toucher une case vide y range une bouteille. Filtre « montrer où sont les bouteilles à boire ». |
| ❓5 | **Périmètre de la 1.0** | 1.0 annoncée : inventaire, garde, liste à boire. Mais la différence à montrer tout de suite inclut alertes et plan ; les écrans demandés incluent Accords. | **Tout en 1.0** : inventaire + photo, garde, à boire, alertes (❓3), plan (❓4), **accords simples**, **notes de dégustation** (quand tu sors une bouteille : « Bue » → note sur 5, commentaire, occasion), export/import. C'est une app locale : le surcoût est surtout la base d'accords. Sinon : accords et notes en 1.1. |
| ❓6 | **Modèle économique** | Le prompt ne dit rien ; les coûts prévoient de passer au payant « dès que l'app rapporte ». | **Gratuite, sans compte, sans pub au lancement** ; `config.js` prévoit `PUB_ACTIVE` (éteint) comme Cairn, bandeau discret seulement sur Accueil et Cave, jamais sur l'ajout ni le plan. Un achat « Soutenir » ou un Premium se branchera à l'étape Apps mobiles. |
| 7 | Écran d'accueil « Gestion » | Chiffre clé + segments + montants à droite. | **Chiffre clé** = bouteilles **à boire dans la période** (« 14 bouteilles à boire »), segments **12 mois · 3 ans · Toute la cave** ; sous lui, tuiles `chiffres` : bouteilles en cave, valeur estimée (si prix saisis), passées ; liste des plus urgentes avec l'**année limite alignée à droite** (`montant`). « Cette année » = **12 prochains mois glissants** (sinon la liste serait vide fin décembre). |
| 8 | Couleurs | Logo `#3B1225` / `#A97339` ; `univers.css` fixe l'accent à `#935E22` (contraste 4,5:1). | `univers.css` recopié tel quel (accent `#935E22`) ; icônes du logo imposé sur fond plein `#3B1225` ; `theme-color` `#3B1225`. États de garde lus dans les variables : à boire vite `--danger`, prête `--succes`, trop jeune `--doux`, apogée `--accent`. |
| 9 | Charte et police | `charte.css` vient du kit « App complète ». | Comme Cairn : `univers.css`, `charte.css` (non modifié), `style.css` (ajouts en variables seulement), `polices/inter.woff2` local. CSP du socle inchangée (`default-src 'self'`, images `data:`/`blob:` pour les photos). |
| 10 | Sauvegarde | Données seulement sur l'appareil. | **Exporter** un fichier `apogee-sauvegarde-AAAA-MM-JJ.json` (tout, photos comprises) et **CSV** de l'inventaire (tableur) ; **Importer** une sauvegarde (remplacer ou fusionner). Rappel discret si aucune sauvegarde depuis 3 mois ou 20 changements. `navigator.storage.persist()` demandé pour que le navigateur ne vide pas la cave. |
| 11 | Visibilité store | Mettre la différence dans le titre et les captures. | Nom de store proposé : **« Apogée – Quand boire mes vins »** ; captures Accueil (chiffre clé), À boire, Plan coloré, fiche avec fenêtre de garde. Fiche store et visuels : en option après la 1.0 (comme Assiett'), dis-moi si tu les veux tout de suite. |

## 1. Écrans

5 onglets avec icône du socle (traits 1,75 px, `currentColor`) : **Accueil** (`accueil`), **Cave** (`liste`), **À boire** (`agenda`), **Accords** (`coeur`), **Réglages** (`reglages`). Bouton flottant **＋ Ajouter** sur Accueil et Cave. Ton : professionnel, direct, vouvoiement, chiffres en avant.

| Écran | Onglet | Adresse | Données affichées | Actions |
| --- | --- | --- | --- | --- |
| **Accueil** | oui (défaut) | `#/accueil` | Grand titre « Votre cave », chiffre clé à boire + segments (❓7), tuiles (en cave, valeur, passées), bandeau d'alerte (❓3), 5 bouteilles les plus urgentes (vignette, nom, millésime, **année limite** à droite), rappel de sauvegarde. Écran vide illustré au premier lancement : « Ajoutez votre première bouteille ». | Ajouter ; ouvrir une bouteille ; « Tout voir » → À boire. |
| **Cave (inventaire)** | oui | `#/cave` | `segments` **Liste · Plan**. Liste : recherche, filtres couleur / état / rangement, tri (urgence, millésime, nom, entrée) ; vignette, domaine – cuvée, appellation, millésime, pastille d'état, **quantité** à droite. Plan : voir ❓4. | Ajouter ; ouvrir ; filtrer ; basculer sur le plan ; gérer les rangements. |
| **Ajouter / modifier un vin** | non | `#/ajouter` · `#/vin/<id>/modifier` | Photo (prendre / choisir), appellation (saisie assistée), couleur, millésime, domaine, cuvée, quantité, prix unitaire, provenance (achat / **cadeau de…**), date d'entrée, emplacement (rangement + cases), réglage de garde ou fenêtre libre. **Aperçu en direct** : « À boire de 2028 à 2036 · apogée 2031 ». | Enregistrer ; annuler ; supprimer (avec confirmation). |
| **Fiche du vin** | non | `#/vin/<id>` | Photo, identité, **frise de garde** (début, apogée, fin, « vous êtes ici »), état, emplacements, quantité restante, prix, provenance, accords suggérés, historique des dégustations. | **Boire une bouteille** (→ note), offrir / retirer, déplacer, modifier, voir le guide de l'appellation. |
| **Noter une dégustation** | non | `#/vin/<id>/deguster` | Date, note /5, commentaire, occasion, plat servi, « trop tôt / parfait / trop tard » (sert à affiner le réglage de garde de ce vin). | Enregistrer (la bouteille sort de la cave et libère sa case). |
| **Fenêtres de garde par appellation** | non (depuis Fiche, Ajouter, Réglages) | `#/garde` · `#/garde/<appellation>` | Recherche dans la base, par région ; pour une appellation : couleurs, début · apogée · fin en années, exemple de calcul avec un millésime, vos bouteilles de cette appellation. | Rechercher ; ouvrir ; voir mes bouteilles. |
| **À boire cette année** | oui (pastille = nombre) | `#/a-boire` | `segments` **12 mois · 3 ans** ; groupes **Passées · À boire vite · À leur apogée · Prêtes** ; pour chaque vin : vignette, nom, emplacement (« Casier A · B3 »), quantité, **année limite** à droite. | Ouvrir ; Boire ; « Ajouter les rappels à mon agenda » (.ics). |
| **Accords mets-vins** | oui | `#/accords` | `segments` **Un plat · Un vin**. Un plat : choix parmi ~40 plats (catégories : viandes rouges, volailles, poissons, fromages, desserts, cuisine épicée…) → styles conseillés **et les bouteilles de votre cave qui vont bien**, celles à boire d'abord. Un vin : choisir une bouteille de la cave → plats conseillés. | Choisir ; ouvrir une bouteille. |
| **Réglages** | oui | `#/reglages` | Rappels (mois, délai avant la fin), devise, rangements (créer, renommer, dimensions), sauvegarde (dernière date), stockage utilisé, à propos, mention « estimations indicatives ». | Exporter JSON / CSV ; importer ; gérer les rangements ; **tout effacer** (double confirmation). |
| Rangement | non | `#/rangement/<id>` | Nom, type (grille / zone libre), lignes × colonnes, bouteilles rangées. | Créer ; modifier ; supprimer (si vide, sinon déplacer d'abord). |

## 2. API

**Aucune.** Tout fonctionne sur l'appareil, même hors ligne. `appli.api` reste dans le socle sans être utilisé ; `sw.js` garde l'exclusion `/api/` (prêt si un serveur arrive un jour). Pas d'appel réseau en dehors des fichiers de l'app. Tout est mis en cache par le service worker : l'app s'ouvre en mode avion.

## 3. Données

### IndexedDB — base `cave-a-vin-apogee`

**`vins`** (clé `id`, index `appellation`, `couleur`, `fin_garde`) — une référence (même vin, même millésime) :
`id`, `domaine` (≤ 80), `cuvee` (≤ 80), `appellation_id` (clé de `garde.js`, ou `null` si « autre »), `appellation` (texte affiché), `region`, `couleur` (`rouge` · `blanc` · `rose` · `effervescent` · `liquoreux` · `muté`), `millesime` (1900–année courante, ou `null`), `prix` (€, facultatif), `provenance` (`achat` · `cadeau`), `offert_par` (≤ 60), `entree_le` (date), `garde_reglage` (`moins` · `normal` · `plus`), `garde_libre` `{debut, apogee, fin}` (années, facultatif), `debut_garde` · `apogee` · `fin_garde` (années **calculées et stockées** pour trier et filtrer vite), `photo_id`, `notes` (≤ 1 000), `cree_le`, `modifie_le`.

**`bouteilles`** (clé `id`, index `vin_id`, `rangement_id`, `etat`) — une bouteille physique :
`id`, `vin_id`, `format` (`75cl` par défaut · `37,5cl` · `150cl`), `rangement_id` (ou `null` = non rangée), `case` (`B3`, ou `null` en zone libre), `etat` (`en_cave` · `bue` · `offerte` · `perdue`), `sortie_le`, `cree_le`.
La quantité d'un vin = nombre de ses bouteilles `en_cave`.

**`rangements`** (clé `id`) : `id`, `nom` (≤ 40, « Casier du cellier »), `type` (`grille` · `zone`), `lignes` (1–26), `colonnes` (1–30), `ordre`, `cree_le`.

**`degustations`** (clé `id`, index `vin_id`, `date`) : `id`, `vin_id`, `bouteille_id`, `date`, `note` (1–5), `ressenti` (`trop_tot` · `parfait` · `trop_tard`), `commentaire` (≤ 1 000), `occasion` (≤ 80), `plat` (≤ 80).

**`photos`** (clé `id`) : `id`, `blob` (JPEG ≤ 800 px, ~80 Ko), `vignette` (JPEG 160 px pour les listes). Séparées des vins pour que les listes restent rapides.

**`meta`** (clé `cle`) : `version_schema`, `derniere_sauvegarde`, `changements_depuis_sauvegarde`.

### localStorage — `reglages`

`{ rappel_mois: 1, delai_fin_mois: 6, devise: "EUR", periode_accueil: "12m", tri_cave: "urgence", vue_cave: "liste", pub_vue: … }` — préférences et rappels seulement, aucune donnée personnelle (le « offert par » reste dans IndexedDB).

### Bases embarquées (fichiers JS, en lecture seule)

- `garde.js` : `{ id, nom, region, pays, couleurs: { rouge: [debut, apogee, fin], blanc: […] } }` (~150 appellations).
- `accords.js` : ~40 plats → couleurs, styles, appellations ou régions conseillées ; et l'inverse calculé.

### Calcul de l'état (une seule fonction, `apogee-garde.js`)

Année courante `A`, fenêtre `[d, p, f]` : **trop jeune** si `A < d` · **prête** si `d ≤ A < p` · **à son apogée** si `p ≤ A < f` · **à boire vite** si la fin tombe dans les 12 prochains mois (ou le délai réglé) · **passée** si `A > f`. Réglage « moins » / « plus » : durées × 0,75 / × 1,25.

## 4. Fichiers livrés (`/mnt/project-files/apogee/`)

`index.html`, `config.js` (`PUB_ACTIVE`), `univers.css`, `charte.css`, `style.css`, `polices/inter.woff2`, `app.js` (socle + routeur), `apogee-donnees.js` (IndexedDB), `apogee-garde.js` (calculs), `apogee-photo.js` (réduction), `apogee-sauvegarde.js` (export / import / .ics), `garde.js`, `accords.js`, un `ecran-<nom>.js` par écran, `icones/`, `sw.js` (`apogee-v1.0.0`), `manifest.webmanifest`, icônes du logo (`icone.svg`, `icone-512/192/180.png`, + maskable), `UNIVERS.md`, `README.md` (lancement, déploiement Cloudflare Pages / Netlify / GitHub Pages, mise à jour, tableau des variables), `outils/`. Recette : `node outils/verifier-pwa.js .` « Conforme » + KIT § 7.2 (390 px, hors ligne, nouvelle version, console) et captures. Archive `apogee-v1.0.0.zip`.
