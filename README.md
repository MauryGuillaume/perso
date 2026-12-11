# PasAPas 1.0.1 — Le chemin guidé vers votre retour au sport

App mobile (PWA) en HTML, CSS et JavaScript vanilla, sur le socle PWA de l'Atelier de Blocs (kit 2.0).
Une personne blessée déclare **une ou plusieurs blessures** ; l'app propose **une seule séance du jour qui les combine**, puis fait progresser
chaque blessure selon sa douleur (feu tricolore). Carnet d'accompagnement et de suivi d'exercices : pas de diagnostic, ne remplace pas un professionnel.

**100 % locale** : aucun serveur, aucun compte, aucun appel réseau. Blessures, douleurs, séances et profil sont dans IndexedDB, sur le téléphone.
`localStorage` ne garde que la durée de séance, les routines du jour et la date de la dernière sauvegarde.

## Lancer en local

```bash
node outils/servir.js . 8080      # puis http://localhost:8080 (le service worker ne marche pas en file://)
node tests/combiner.test.js       # tests de la combinaison (27 tests, dont les 3 028 paires de blessures)
node outils/verifier-pwa.js .     # recette du socle : « Conforme »
```

## Déployer (hébergement statique, à la racine d'un domaine)

Copiez le dossier tel quel (sauf `tests/`, `outils/` et `outils-dev/`, facultatifs).

- **Cloudflare Pages** : nouveau projet → « Direct Upload » → glisser le dossier. Aucune commande de build.
- **Netlify** : app.netlify.com/drop → glisser le dossier.
- **GitHub Pages** : pousser le dossier dans un dépôt → Settings › Pages › branche `main`, dossier `/`. Préférez un domaine personnalisé
  ou un dépôt `<compte>.github.io` : la police est chargée en `/polices/inter.woff2` (charte commune, chemin absolu) ; dans un sous-dossier,
  l'app marche mais avec la police du système.

HTTPS obligatoire (installation et service worker). La CSP est dans `index.html`.

## Mettre à jour

1. Modifier les fichiers. 2. Changer `VERSION` dans `sw.js` (**obligatoire**, sinon les téléphones gardent l'ancienne app) et dans `config.js`.
3. Si un fichier est ajouté, l'ajouter à `FICHIERS` dans `sw.js` et à `index.html`. 4. `node outils/verifier-pwa.js .` puis redéployer.

Base kiné modifiée (`kine-recherche/data/*.json`) : `node outils-dev/generer-bases.js <kine-recherche> .` régénère les `base-*.js`
(jamais à la main) ; les restrictions de combinaison sont dans ce même outil, puis `node tests/combiner.test.js`.

## Variables (`config.js`)

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `VERSION` | `1.0.1` | Version affichée (À propos). Changer aussi `sw.js`. |
| `DUREES_SEANCE` | `[15, 25, 40]` | Durées proposées (minutes) |
| `DUREE_DEFAUT` | `25` | Durée au premier lancement |
| `SEUILS_DOULEUR` | `[2, 5]` | Feu tricolore : vert ≤ 2, orange ≤ 5, rouge au-delà |
| `SEANCES_VERTES_PROGRESSION` | `2` | Séances vertes avant de proposer la progression |
| `ROUGES_AVANT_QUESTIONNAIRE` | `2` | Séances rouges avant de refaire le questionnaire de sécurité |
| `DELAI_AMELIORATION_SEMAINES` | `3` | Délai par défaut de l'alerte de non-amélioration |
| `AGE_MINIMUM_SEUL` | `15` | En dessous : avec un adulte seulement |
| `RAPPEL_SAUVEGARDE_JOURS` | `30` | Rappel d'export de sauvegarde |
| `PUB_ACTIVE` | `false` | Publicité **éteinte** ; jamais dans le lecteur de séance ni sur un écran d'alerte |

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `base-exercices.js`, `base-pathologies.js`, `base-drapeaux.js`, `base-tests.js`, `base-programmes.js`, `base-sources.js` | Base kiné en lecture seule, générée depuis les JSON |
| `base-combinaison.js` | Champs ajoutés pour combiner (sollicite, impact, appui_mains, préhension, côté, durée, fréquence ; restrictions et fréquence par phase). Tableau de relecture : `CADRAGE.md` |
| `combiner.js` | Séance du jour combinée (fonction pure, testée) |
| `progression.js` | Feu tricolore, progression / régression, fin de phase, non-amélioration |
| `pap-donnees.js` | IndexedDB, sauvegarde, règles de suivi |
| `ecran-*.js` | Un fichier par écran déclaré dans `ECRANS` |
| `univers.css` (identité PasAPas, ambiance Sport, mode sombre auto), `charte.css` (commune, non modifiée), `style.css` | Styles, sans couleur en dur |

Sauvegarde : Réglages › Exporter (`pasapas-sauvegarde-AAAA-MM-JJ.json`, contient des données de santé), Importer, Tout effacer (double confirmation).

## Historique

- **1.4.0** (11/12/2026) : matériel disponible. Dans Mon profil, cochez tout ce que vous avez (élastique, haltères, vélo d’appartement, rouleau, appareil de salle). La séance du jour remplace les exercices qui demandent un autre matériel (ex. vélo → marche, élastique → montées sur pointes) et l’explique. Un article « A ou B » ou « (option) » ne bloque pas ; bouteille, sac à dos et haltère léger se remplacent à la maison. La bibliothèque filtre sur plusieurs matériels à la fois, préremplie avec le profil. Rappel du matériel sur l’écran Aujourd’hui.
- **1.3.0** (11/12/2026) : questionnaire de sécurité réécrit blessure par blessure. Les questions sont formulées simplement pour la zone (« dans l’avant-bras », « au mollet ») et ne sont posées que si elles concernent le type de blessure : pas de fracture ni de syndrome des loges sans chute ou choc, pas de cicatrice sans opération. Les signes généraux (fièvre, perte de poids, douleur nocturne) sont regroupés en une seule question. Au plus 4 questions (2,7 en moyenne). Liste complète : QUESTIONS-SECURITE.md.
- **1.2.0** (11/12/2026) : cumul des blessures. Un même muscle n’est travaillé qu’une fois quand deux blessures le sollicitent, avec les exercices de la blessure la plus fragile, et compte pour les deux (des deux côtés si besoin). Un seul cardio par séance. Quand une blessure fragile interdit la course ou les sauts, ceux de l’autre blessure sont remplacés par du repos actif (vélo ou marche). Ce qui a été fusionné est expliqué dans « Ce qui a été adapté pour vous ». Une blessure « corps entier » est nommée (ex. « votre commotion cérébrale »). 4 tests ajoutés, dont toutes les paires de blessures.
- **1.1.0** (11/12/2026) : 35 blessures ajoutées (76 au total) : élongations du triceps, du biceps, du quadriceps et des adducteurs, contusion de cuisse, entorses (genou LLI, poignet, doigt, pouce, acromio-claviculaire, cervicale, haute de cheville), suites de fractures (poignet, cheville, clavicule, fatigue), luxation de rotule, rupture d’Achille, tendinopathies (long biceps, ischio-jambiers, quadricipitale, tibial postérieur, fibulaires, Achille d’insertion), patte d’oie, ménisque opéré, torticolis, spondylolyse, piriforme, loges d’effort, Sever, Morton, hallux rigidus, métatarsalgie, commotion. 17 exercices, 5 signes d’alerte et 21 sources en plus. Nouvelles zones « bras » et « avant de cuisse » ; recherche d’une blessure par son nom à l’ajout.
- **1.0.2** (11/12/2026) : police chargée correctement sous le sous-chemin /perso/ de GitHub Pages ; nouvelle version du cache pour forcer la mise à jour.
- **1.0.1** (11/12/2026) : le questionnaire de sécurité ne pose plus que les signes d'alerte de la région de la blessure (plus de « mollet gonflé » pour un coude) et les signes généraux ; test `tests/drapeaux.test.js`.
- **1.0.0** (11/12/2026) : première version.
