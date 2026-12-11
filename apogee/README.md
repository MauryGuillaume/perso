# Apogée — Boire chaque vin à son meilleur moment

App mobile (PWA) en HTML, CSS et JavaScript vanilla, sur le socle du kit « Socle PWA » 2.0 de l’Atelier de Blocs.
Pour les amateurs qui ont quelques dizaines de bouteilles (et des cadeaux reçus) : **pas une boutique, un rappel
« à boire avant qu’il soit trop tard »**.

- **Inventaire** : photo de l’étiquette (réduite dans l’appareil), appellation en saisie assistée, millésime, quantité, prix, cadeau de…
- **Fenêtre de garde** estimée pour 216 appellations par couleur (`garde.js`), réglable par bouteille (moins / plus longtemps, ou fenêtre saisie).
- **À boire cette année** (12 prochains mois glissants, ou 3 ans) : passées, à boire vite, à leur apogée, fin de garde proche, prêtes.
- **Alertes d’apogée** : bandeau sur l’accueil avec **« Me conseiller des plats »** (3 plats, puis « Autres idées »), pastille sur l’onglet et sur l’icône de l’app, **rappels dans l’agenda du téléphone** (`.ics`, un lien vers les 3 plats dans chaque rappel).
- **Plan de la cave** : casiers en grille (une bouteille par case, colorée selon l’état) et zones libres (carton, étagère).
- **Accords mets-vins simples** (41 plats, `accords.js`) dans les deux sens, avec les bouteilles de votre cave qui vont bien.
- **Notes de dégustation** : « Boire » sort la bouteille, note sur 5, « trop tôt / parfait / trop tard » (propose d’ajuster la garde).
- **Hors ligne, sans compte** : tout reste dans l’appareil (IndexedDB) ; sauvegarde JSON (photos comprises), inventaire CSV, restauration.

## Lancer en local

```bash
node outils/servir.js . 8080      # puis http://localhost:8080
```

Le service worker ne marche pas en `file://` : passez toujours par un petit serveur. Sur un téléphone du même réseau :
`http://<adresse-de-l’ordinateur>:8080` (l’installation sur l’écran d’accueil demande ensuite le https de l’hébergeur).

## Déployer (gratuit)

Le dossier se publie **tel quel**, sans build. À mettre **à la racine** d’un domaine ou sous-domaine : la charte charge la
police par `/polices/inter.woff2` (chemin absolu, voulu par la charte commune).

| Hébergeur | Comment | Adresse |
| --- | --- | --- |
| **Cloudflare Pages** (conseillé) | Workers & Pages › Créer › Pages › « Importer des fichiers » : glisser le dossier. Ou relier un dépôt Git, commande de build vide, dossier de sortie `/`. | `apogee.pages.dev` |
| Netlify | « Add new site » › « Deploy manually » : glisser le dossier. | `apogee.netlify.app` |
| GitHub Pages | Dépôt `<compte>.github.io` (site utilisateur, à la racine) ; un site de projet (`/apogee/`) casserait le chemin de la police. | `<compte>.github.io` |

Nom de domaine plus tard (≈ 10 €/an) : il suffit de le relier à l’hébergeur, rien à changer dans le code.
Le https est fourni par l’hébergeur (obligatoire pour l’installation et le service worker).

## Mettre à jour

1. Modifier les fichiers.
2. **Changer `VERSION` dans `sw.js`** (`apogee-v1.0.1`…) et `VERSION` dans `config.js` : sinon les téléphones gardent l’ancienne app.
3. Si vous ajoutez un fichier, l’ajouter à la liste `FICHIERS` de `sw.js`.
4. `node outils/verifier-pwa.js .` doit afficher « Conforme ».
5. Republier le dossier. La nouvelle version s’affiche à la réouverture suivante de l’app.

Les données des utilisateurs (IndexedDB) ne sont pas touchées par une mise à jour. Si un jour la structure change,
monter `VERSION_BASE` dans `apogee-donnees.js` et compléter `onupgradeneeded`.

## Variables (tout est public : aucun secret, pas de serveur)

| Clé | Fichier | Rôle | Obligatoire | Défaut | Secrète |
| --- | --- | --- | --- | --- | --- |
| `VERSION` | `sw.js` | Nom du cache des fichiers ; **à changer à chaque livraison** | oui | `apogee-v1.0.0` | non |
| `VERSION` | `config.js` | Numéro affiché dans Réglages › À propos et dans les sauvegardes | oui | `1.0.0` | non |
| `PUB_ACTIVE` | `config.js` | Bandeau de pub discret (Accueil et Cave seulement, jamais sur l’ajout, la fiche ni le plan) | non | `true` | non |
| `PUBS` | `config.js` | Textes et liens des bandeaux (vos autres apps) : **mettre les vraies adresses** | non | Assiett’, Cairn | non |
| `REGLAGE_MOINS` / `REGLAGE_PLUS` | `config.js` | Coefficients « garder moins / plus longtemps » | non | `0.75` / `1.25` | non |
| `MOIS_A_BOIRE_VITE` | `config.js` | « À boire vite » quand la fin de garde tombe dans ces mois | non | `12` | non |
| `PHOTO_COTE_MAX`, `PHOTO_QUALITE`, `VIGNETTE_COTE` | `config.js` | Réduction des photos dans l’appareil | non | `800`, `0.8`, `160` | non |
| `RAPPEL_SAUVEGARDE_JOURS` / `_CHANGEMENTS` | `config.js` | Quand rappeler de faire une sauvegarde | non | `90` / `20` | non |
| `VERSION_BASE` | `apogee-donnees.js` | Version de la base IndexedDB | oui | `1` | non |

Préférences de l’utilisateur (localStorage `reglages`, aucune donnée personnelle) : `rappel_mois`, `delai_fin_mois`,
`devise`, `periode_accueil`, `periode_a_boire`, `tri_cave`, `vue_cave`, `pub_index`.

## Données (IndexedDB `cave-a-vin-apogee`)

| Magasin | Contenu |
| --- | --- |
| `vins` | Une référence (même vin, même millésime) : domaine, cuvée, appellation (`appellation_id` de `garde.js`), couleur (`r` `b` `o` `e` `l` `m`), millésime ou `null`, prix, provenance, offert par, entrée en cave, réglage de garde, fenêtre libre, `debut_garde` · `apogee` · `fin_garde` (calculés et stockés), vignette (data:), `photo_id`, notes |
| `bouteilles` | Une bouteille physique : `vin_id`, `rangement_id`, `case` (`B3`), `etat` (`en_cave` · `bue` · `offerte` · `perdue`), `sortie_le` |
| `rangements` | `nom`, `type` (`grille` · `zone`), `lignes`, `colonnes` |
| `degustations` | `vin_id`, `bouteille_id`, `date`, `note` (1–5), `ressenti`, `plat`, `occasion`, `commentaire` |
| `photos` | La photo de l’étiquette (Blob JPEG ≤ 800 px) |
| `meta` | `derniere_sauvegarde`, `changements` (pour le rappel de sauvegarde) |

État d’une bouteille (année courante A, fenêtre début · apogée · fin) : **passée** si la fin est dépassée · **à boire vite**
si la fin tombe dans les 12 prochains mois · **à son apogée** si A ≥ apogée · **prête** si A ≥ début · sinon **trop jeune**.
Les fenêtres et les accords sont des **estimations indicatives**, dites comme telles dans l’app.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html`, `manifest.webmanifest`, `sw.js` | Coquille, installation, hors ligne (socle) |
| `univers.css` (identité, recopié tel quel), `charte.css` (charte commune, non modifiée), `style.css`, `polices/` | Apparence |
| `config.js` | Réglages de déploiement (tableau ci-dessus) |
| `app.js` | Socle : `appli.esc`, `appli.api` (gardé, inutilisé), toast, feuille du bas, icônes, routeur |
| `apogee-donnees.js` | IndexedDB et réglages |
| `apogee-garde.js` | Fenêtre de garde, état, accords (3 plats) |
| `apogee-photo.js` | Réduction des photos dans l’appareil |
| `apogee-sauvegarde.js` | Sauvegarde JSON, CSV, restauration, rappels `.ics`, pastille de l’icône |
| `garde.js`, `accords.js` | Bases embarquées (lecture seule) |
| `ecran-*.js` | Un fichier par écran (`window.ECRANS_APP`) ; `ecran-commun.js` : morceaux partagés |
| `icones/` | Les icônes de l’app en SVG (traits 1,75 px, `currentColor`) |
| `UNIVERS.md` | Charte de l’app (ambiance Gestion) |
| `outils/` | `verifier-pwa.js` (recette), `servir.js` (serveur local) : outils de développement |

## Écrans

| Écran | Adresse | Onglet |
| --- | --- | --- |
| Accueil | `#/accueil` | Accueil |
| Cave (liste et plan) | `#/cave`, `#/cave/plan/<rangement>`, `#/cave/placer/<bouteille>` | Cave |
| Ajouter / modifier un vin | `#/ajouter`, `#/vin/<id>/modifier` | |
| Fiche du vin | `#/vin/<id>` | |
| Noter une dégustation | `#/vin/<id>/deguster[/<bouteille>]` | |
| Me conseiller des plats | `#/vin/<id>/plats` | |
| À boire cette année | `#/a-boire` | À boire |
| Accords mets-vins | `#/accords`, `#/accords/plat/<plat>`, `#/accords/vin` | Accords |
| Fenêtres de garde par appellation | `#/garde`, `#/garde/<appellation>` | |
| Réglages, rangement | `#/reglages`, `#/rangement/<id ou nouveau>` | Réglages |

## Passer à l’app native ensuite

Rien à réécrire : l’écran **Apps mobiles** de l’Atelier transforme ce dossier en projet Capacitor (Android d’abord,
compte Google Play 25 $ une fois ; iPhone avec le compte Apple quand l’app rapporte). Points prévus pour cette étape :
notifications locales avec bouton « Me conseiller des plats » (plugin de notifications locales), lecture de l’étiquette
sur l’appareil (ML Kit), vraie régie de pub à la place des bandeaux maison.

## Recette

Voir `RECETTE.txt`.
