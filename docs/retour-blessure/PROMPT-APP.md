# Prompt d'entrée — app PWA vanilla sur le socle : retour après blessure

> À coller au début de la conversation avec Claude, en joignant **tous les fichiers du kit « Socle PWA »**
> (`atelier-blocs/kits/socle-pwa/` : `KIT.md`, `modele/`, `outils/`), la **base kiné** (`kine-recherche/` en entier :
> les 6 fichiers `.md` et le dossier `data/`) et, une fois le nom et le logo choisis, le dossier `identite/`
> (`icone.svg`, icônes PNG, `univers.css`, `UNIVERS.md`). Remplace les éléments entre ⟦ ⟧.

---

Tu développes **⟦Nom de l'app⟧** (code technique `⟦code-technique⟧`), une app mobile (PWA) en HTML, CSS et JavaScript vanilla.
Elle aide une personne blessée à **revenir à ses activités** : elle déclare **une ou plusieurs blessures en même temps**
(par exemple une périostite tibiale et une tendinopathie du coude droit), et l'app lui propose **une seule séance du jour
qui combine** les exercices adaptés à toutes ses blessures, puis la fait progresser selon sa douleur et des critères simples.
Public : sportifs amateurs et toute personne qui a mal (dos, épaule, genou, cheville, tendons…). L'app **accompagne**
la rééducation, elle **ne remplace pas** un médecin ni un kinésithérapeute, et elle le dit clairement partout où c'est utile.

Tu pars du **socle PWA** joint (`modele/`) : routeur, écrans, service worker, manifeste et icônes sont prêts et testés.
App **100 % locale**, comme Apogée : aucun serveur à nous, aucun compte, aucun appel externe, données sur le téléphone
(IndexedDB). C'est voulu : les blessures et les douleurs sont des **données de santé**, elles ne quittent jamais l'appareil.

## Le contenu métier : la base kiné jointe

`kine-recherche/` contient tout le contenu, déjà sourcé et structuré. **Tu ne l'inventes pas, tu l'embarques.**

| Fichier | Ce que l'app en fait |
| --- | --- |
| `data/exercices.json` (121) | Bibliothèque d'exercices : étapes, dosage, matériel, contre-indications, précautions, erreurs fréquentes, progression / régression, douleur tolérée |
| `data/pathologies.json` (41) | Blessures proposées : phases avec exercices et critères de passage, conseils, à éviter, drapeaux rouges, `auto_gestion_possible` (`oui` / `apres-avis` / `non`) |
| `data/drapeaux-rouges.json` (31) | Questionnaire de sécurité et conduite à tenir par niveau d'urgence |
| `data/tests-evaluation.json` (13) | Tests guidés (montées sur pointe, sauts, équilibre, lever de chaise…) et indice de symétrie |
| `data/programmes.json` (7) | Routines hors blessure : échauffement, retour au calme, auto-massage, prévention, coureur, bureau, seniors |
| `data/sources.json` (75) | Sources affichées sur chaque fiche (« D'où vient ce conseil ? ») |
| `01-securite.md`, `02-principes.md` | Règles de sécurité, feu tricolore de la douleur, dosage, progression : **à appliquer dans le code** |
| `05-reathletisation.md` | Retour au sport : continuum, critères, reprise de course |

Tu convertis ces JSON en fichiers JS en lecture seule (`base-exercices.js`, `base-pathologies.js`…), sans les réécrire à la main.
Les textes restent ceux de la base (tu peux raccourcir l'affichage, pas changer le sens médical).

### Ce que tu ajoutes à la base (et me montres avant)

La combinaison de blessures demande des champs que la base n'a qu'en texte libre. Ajoute-les dans un fichier séparé
`base-combinaison.js` (pas dans les JSON d'origine), pour chaque exercice et chaque pathologie :

- exercice → `sollicite` (zones réellement chargées, ex. une pompe au mur charge poignet, coude, épaule), `impact` (oui/non),
  `appui_mains` (oui/non), `prehension` (aucune / légère / forte), `cote` (`unilateral` / `bilateral`), `duree_min` estimée ;
- pathologie + phase → `restrictions` (ex. périostite en phase « réduire la charge » : pas d'impact ; épicondylalgie :
  pas de préhension forte ni d'appui sur les mains ; prothèse de hanche voie postérieure : pas de flexion au-delà de 90°)
  et `frequence` des blocs (tendon lourd 3 fois/semaine, mobilité tous les jours…).

Présente-moi ce tableau avant de coder : c'est lui qui décide ce que l'app propose.

## La combinaison de plusieurs blessures (cœur de l'app)

Pour chaque blessure déclarée : zone, pathologie, **côté** (droit / gauche / les deux), date de début, phase actuelle.
La séance du jour se construit ainsi, dans une seule fonction testable (`combiner.js`) :

1. **Réunir** les exercices de la phase actuelle de chaque blessure.
2. **Dédoublonner** : un exercice utile à deux blessures n'apparaît qu'une fois, avec les deux étiquettes (« pour : tibia, coude »).
3. **Filtrer** : un exercice qui viole la restriction d'une **autre** blessure est remplacé par sa **régression** compatible,
   sinon par un exercice de la même catégorie et de la même zone, sinon retiré (avec la raison affichée :
   « Pompe au mur retirée : appui sur les mains déconseillé pour votre coude »). Même règle pour les contre-indications du profil
   (ostéoporose, grossesse, prothèse…).
4. **Côté** : les exercices unilatéraux d'une blessure se font du côté atteint (« bras droit »), l'autre côté en entretien si utile.
5. **Durée** : respecter la durée choisie (15, 25 ou 40 min). Garder au moins un bloc par blessure, puis compléter par priorité
   (renforcement de la phase, puis mobilité, puis étirements). Répartir sur la semaine selon la `frequence` (pas de tendon
   lourd deux jours de suite) : l'app montre la **semaine** avec les jours de séance.
6. **Ordre** : échauffement court → exercices principaux → retour au calme.
7. **Suivi séparé** : chaque blessure garde sa propre phase, sa propre douleur et sa propre progression, même si la séance est commune.

Exemple à mettre dans les tests : **périostite tibiale (phase « réduire la charge ») + épicondylalgie latérale droite
(phase « renforcer »)** → pas de sauts ni de course, vélo et montées sur pointe gardés ; extension du poignet excentrique et
Tyler twist **bras droit** ; si une routine est ajoutée (échauffement, prévention), ses sauts sont retirés et ses
exercices en appui sur les mains (gainage, pompe au mur) remplacés par une version sans appui sur les mains. Ajoute 3 autres combinaisons testées
(lombalgie + entorse de cheville, tendinopathie d'Achille + syndrome fémoro-patellaire, coiffe des rotateurs + cervicalgie).

## Progression pilotée par la douleur

- Après chaque exercice : douleur 0 à 10 (curseur, une question par blessure concernée, pas plus).
- Le lendemain matin, à l'ouverture : « Comment va votre ⟦zone⟧ ce matin par rapport à hier ? » (mieux / pareil / pire).
- **Feu tricolore** (`02-principes.md` et `01-securite.md`) : vert 0 à 2 et pas pire le lendemain → proposer la **progression**
  après 2 séances vertes ; orange 3 à 5 et revenu le lendemain → garder ; rouge plus de 5 ou pire le lendemain → **régression**.
- **Passage de phase** : à la fin de la durée indicative, l'app pose les questions du `criteres_passage` (en oui/non simples)
  et propose de passer ; jamais automatique sans réponse.
- **Non-amélioration** : si la douleur ne baisse pas après le délai de `evolution_habituelle` (ou 3 semaines par défaut),
  carte « Votre ⟦blessure⟧ ne s'améliore pas comme prévu : un avis médical ou kiné est conseillé ».

## Sécurité médicale (non négociable)

- **Premier lancement** : écran d'avertissement à lire et accepter (case à cocher) : « ⟦Nom⟧ vous aide à suivre vos exercices.
  Elle ne pose pas de diagnostic et ne remplace pas un médecin ou un kinésithérapeute. Faites confirmer votre blessure par un
  professionnel, et suivez ses consignes si elles diffèrent de l'app. » Rappel court en bas de chaque séance et dans À propos.
- **Questionnaire de sécurité** (`drapeaux-rouges.json`, questions oui/non filtrées par zone) à l'ajout de chaque blessure,
  et de nouveau si la douleur passe au rouge deux fois. Une réponse « oui » **bloque le programme** pour cette blessure et
  affiche la conduite à tenir selon le niveau : `urgence-15` (bouton « Appeler le 15 », `tel:15`, et 112), `urgences`,
  `medecin-rapide`, `medecin`. Aucune formulation qui minimise.
- **`auto_gestion_possible`** : `oui` → programme proposé après le questionnaire ; `apres-avis` → « Avez-vous un diagnostic
  d'un médecin ou d'un kiné ? » obligatoire avant le programme ; `non` (post-opératoire, LCA, instabilité, prothèses) →
  programme débloqué seulement si « Mon chirurgien ou mon kiné m'a autorisé cette phase », et la phase est **choisie par
  l'utilisateur selon son protocole**, jamais déduite par l'app.
- **Règles d'arrêt** affichées dans le lecteur de séance (bouton « J'ai mal / je ne me sens pas bien » toujours visible) :
  douleur vive, fourmillements qui persistent, vertiges, douleur de poitrine, articulation qui lâche → arrêt et conseils.
- **Pas de diagnostic** : le choix de la blessure se fait dans une liste par zone, avec signes typiques pour aider
  (« ressemble à… »), jamais « vous avez… ». Pas d'enfant de moins de 15 ans sans adulte (question d'âge au départ).
- **Positionnement réglementaire** : l'app se présente comme un **carnet d'accompagnement et de suivi d'exercices**, pas comme
  un traitement. Pas de promesse de guérison ni de délai garanti. Mets ce point en ❓ dans ta page de cadrage
  (qualification possible en dispositif médical, voir `01-securite.md` § 5) avec les formulations que tu proposes.

## Écrans attendus (à compléter dans ton cadrage)

5 onglets au plus : **Aujourd'hui** (séance du jour combinée, semaine, rappel du lendemain), **Mes blessures** (liste, ajout :
zone → blessure → côté → date → questionnaire → phase ; fiche : phase, critères, conseils, à éviter, quand consulter, sources,
courbe de douleur), **Exercices** (bibliothèque filtrable par zone, catégorie, matériel, niveau ; fiche avec étapes, dosage,
erreurs, progression / régression), **Suivi** (douleur par blessure, séances faites, tests), **Réglages**.
Hors onglets : lecteur de séance (minuteur, séries, repos, étapes, consignes de côté, bouton « J'ai mal »), questionnaire de
sécurité, tests de retour au sport (indice de symétrie), routines (échauffement, récupération, prévention).

Pour le kiné : **« Montrer à mon kiné »** = une page imprimable (et PDF par l'impression du navigateur) avec les blessures,
phases, exercices et dosages, et la courbe de douleur ; et un réglage **« Adapter mon programme »** pour masquer un exercice,
changer un dosage ou ajouter une consigne de son kiné (ces choix priment sur l'app).

Illustrations : la base n'a pas d'images. En 1.0, un pictogramme par catégorie et les étapes en texte ; prévois un champ
`illustration` par exercice pour ajouter plus tard des dessins. Mets-le en ❓ si tu as mieux.

## Avant d'écrire la moindre ligne

1. Lis **intégralement** `KIT.md`, puis tout `modele/`, puis `kine-recherche/` (les 6 `.md` et les JSON).
2. Établis la liste des écrans (nom, onglet ou non, données affichées, actions), le modèle de données IndexedDB
   (profil, blessures, séances, douleurs, tests, adaptations du kiné), le tableau `base-combinaison.js` et l'algorithme de combinaison.
3. Liste les **points à trancher** (❓) avec ta proposition pour chacun, comme dans le cadrage d'Apogée.
4. Présente-les-moi en une page et attends ma validation.

## Règles non négociables

- Vanilla : pas de framework, pas de build, pas de dépendance npm côté navigateur.
- Tu gardes la structure de `modele/` : un fichier `ecran-<nom>.js` par écran déclaré dans `ECRANS`, `appli.esc` pour toute
  valeur affichée, jamais de script ni de style en ligne (CSP du socle).
- **Aucun appel réseau** hors fichiers de l'app ; `appli.api` reste inutilisé. Rien dans `localStorage` sauf des préférences
  non sensibles : blessures, douleurs et profil dans IndexedDB. `navigator.storage.persist()` demandé.
- Sauvegarde : export / import d'un fichier `⟦code-technique⟧-sauvegarde-AAAA-MM-JJ.json` ; « Tout effacer » avec double confirmation.
- Aucune couleur en dur : les variables de la charte (`univers.css` + `charte.css` comme Apogée, copiés tels quels ; sans
  `identite/` jointe, garde le modèle et dis-le-moi).
- Utilisable à 390 px, zones tactiles de 44 px (lecteur de séance utilisable en sueur, d'une main), focus visible, textes en français,
  ton encourageant et clair, **vouvoiement**, pas de jargon sans explication (« tendinopathie (tendon douloureux) »).
- `config.js` : `VERSION`, `PUB_ACTIVE` (**éteint** par défaut, et jamais de pub dans le lecteur de séance ni sur un écran
  d'alerte), `DUREES_SEANCE`, `SEUILS_DOULEUR` (2 et 5).
- `sw.js` : la version change à chaque livraison ; tout est en cache, l'app marche en mode avion.

## Livraison

- L'app complète à plat, prête à héberger, dans `/mnt/project-files/⟦code-technique⟧/`, archive `⟦code-technique⟧-v1.0.0.zip`.
- README (lancement, déploiement Cloudflare Pages / Netlify / GitHub Pages, mise à jour, tableau des variables), `CADRAGE.md`.
- Tests de `combiner.js` (les 4 combinaisons ci-dessus, plus « 3 blessures en même temps ») lancés avec `node`, résultats collés.
- `node outils/verifier-pwa.js .` → **« Conforme »**, le résultat des tests à la main du KIT.md § 7, et des captures à 390 px
  (avertissement, Aujourd'hui avec 2 blessures, lecteur de séance, questionnaire bloquant, fiche blessure, suivi).

Commence par la lecture de `KIT.md`, puis présente-moi les écrans, les données, le tableau de combinaison et les points à trancher.
