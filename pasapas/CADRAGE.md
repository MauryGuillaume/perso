# PasAPas — cadrage v1.0

> **Le chemin guidé vers votre retour au sport.** App mobile (PWA vanilla, socle PWA de l'Atelier) qui combine en **une seule séance du jour**
> les exercices de toutes les blessures déclarées, puis fait progresser chaque blessure selon sa douleur.
> Code technique `pasapas`. 100 % locale : aucun serveur, aucun compte, aucun appel réseau ; données de santé dans IndexedDB, sur le téléphone.

## 1. Écrans

| Écran | Onglet | Ce qu'il affiche | Actions |
| --- | --- | --- | --- |
| **Bienvenue** (1er lancement) | — | Avertissement médical, question d'âge (15 ans), profil facultatif (ostéoporose, grossesse, prothèse…) | Case « J'ai lu et j'accepte » obligatoire ; < 15 ans : « Un adulte m'accompagne » obligatoire |
| **Aujourd'hui** | ✓ | Question du lendemain (« Comment va votre tibia ce matin ? »), semaine (jours de séance), séance du jour combinée (blocs, « pour : tibia, coude »), retirés / remplacés avec la raison, cartes de progression, de passage de phase et de non-amélioration | Durée 15 / 25 / 40 min, ajouter une routine, **Démarrer** |
| **Mes blessures** | ✓ | Liste : zone, côté, phase, statut (active, en attente d'avis, bloquée) | Ajouter une blessure |
| Ajout d'une blessure | — | Zone → blessure (« ressemble à… », signes typiques) → côté → date → questionnaire de sécurité → diagnostic / autorisation → phase → douleur actuelle | Jamais « vous avez… » |
| Questionnaire de sécurité | — | Drapeaux rouges de la blessure et de sa zone, une question oui/non par signe | « Oui » bloque la blessure et affiche la conduite à tenir (`tel:15`, 112, urgences, médecin) |
| Fiche blessure | — | Phase et objectifs, critères de passage, conseils, à éviter, quand consulter, sources, courbe de douleur | Changer de phase (questions oui/non), refaire le questionnaire, terminer, supprimer |
| **Exercices** | ✓ | Bibliothèque filtrable (zone, catégorie, matériel, niveau, recherche) | Ouvrir une fiche |
| Fiche exercice | — | Pictogramme de catégorie, objectif, position, étapes, dosage, matériel, précautions, erreurs, progression / régression, sources | — |
| Lecteur de séance | — | Un bloc à la fois : étapes, côté, séries, minuteur, repos ; **« J'ai mal / je ne me sens pas bien »** toujours visible | Série faite, passer, douleur 0-10 après l'exercice (une question par blessure concernée), arrêt → règles d'arrêt |
| **Suivi** | ✓ | Douleur par blessure (courbe, feu tricolore), séances faites, tests | Tests de retour au sport, Montrer à mon kiné |
| Tests de retour au sport | — | 13 tests guidés, indice de symétrie (gauche / droite) | Enregistrer un résultat |
| Routines | — | 7 routines (échauffement, retour au calme, auto-massage, prévention, coureur, bureau, seniors) | Ajouter à la séance du jour |
| Montrer à mon kiné | — | Page imprimable : blessures, phases, exercices et dosages, courbes de douleur | Imprimer / PDF |
| **Réglages** | ✓ | Profil, durée par défaut, Adapter mon programme, sauvegarde, À propos | Exporter, importer, tout effacer (double confirmation) |
| Adapter mon programme | — | Choix du kiné : exercice masqué, dosage, consigne (priment sur l'app) | — |
| À propos | — | Avertissement complet, sources, version | — |

## 2. Données (IndexedDB `pasapas`, aucune dans `localStorage` sauf la durée de séance et l'affichage)

| Magasin | Contenu |
| --- | --- |
| `profil` | âge ≥ 15 ans, adulte accompagnant, conditions (ostéoporose, grossesse, prothèse hanche / genou, hypertension, troubles de l'équilibre, diabète avec pieds peu sensibles), date d'acceptation de l'avertissement |
| `blessures` | pathologie, zone, côté, date de début, phase et date de début de phase, statut (`active`, `attente-avis`, `bloquee`, `terminee`), drapeau et niveau en cas de blocage, diagnostic / autorisation déclarés, substitutions (progression / régression par exercice), douleur initiale, date du dernier questionnaire, nombre de séances rouges depuis |
| `seances` | date, durée choisie, blocs (exercice, pour quelles blessures, fait / passé), arrêt éventuel et sa raison |
| `douleurs` | date, blessure, exercice, douleur 0-10, séance ; et les réponses du lendemain (mieux / pareil / pire) |
| `tests` | test, date, gauche, droite (ou valeur), indice de symétrie |
| `adaptations` | choix du kiné : exercices masqués, dosages, consignes |

Sauvegarde `pasapas-sauvegarde-AAAA-MM-JJ.json` (export / import), « Tout effacer » avec double confirmation, `navigator.storage.persist()` demandé.

## 3. Combinaison (`combiner.js`, fonction pure testée avec node)

1. **Réunir** les exercices de la phase de chaque blessure active (avec ses substitutions de progression), plus les routines choisies.
2. **Dédoublonner** : un exercice utile à deux blessures apparaît une fois, avec les deux étiquettes (« pour : épaule droite, cou »).
3. **Filtrer** : un exercice qui viole une restriction d'une **autre** blessure (ou du profil, ou masqué par le kiné) est remplacé par sa **régression de la même famille** compatible, sinon par un exercice de la même catégorie et de la même zone (pas plus difficile), sinon retiré, avec la raison affichée (« Gainage ventral remplacé par Dead-bug : appui sur les mains déconseillé pour votre coude droit »).
4. **Côté** : un exercice unilatéral se fait du côté atteint (« Côté droit : bras droit ») ; l'autre côté est proposé en entretien facultatif pour le renforcement et l'équilibre ; « des deux côtés » si les deux sont touchés.
5. **Durée** (15, 25, 40 min) : au moins un bloc par blessure, puis remplissage par priorité (renforcement de la phase → mobilité → étirements), en alternant entre les blessures. Le cardio doux prescrit (vélo, marche) sert d'échauffement, raccourci en séance courte. Les blocs sont répartis sur la semaine selon leur fréquence : 3 fois/semaine = lundi, mercredi, vendredi (jamais deux jours de suite), 2 fois = mardi, vendredi ; l'écran montre la **semaine**.
6. **Ordre** : échauffement court → principal (mobilité → équilibre → renforcement → sauts) → retour au calme (étirements, respiration).
7. **Suivi séparé** : chaque blessure garde sa phase, ses douleurs et ses substitutions.

**Progression** (`progression.js`) : vert 0-2 et pas pire le lendemain sur 2 séances → progression **proposée** ; orange 3-5 → on garde ; rouge > 5 ou pire le lendemain → **régression appliquée** pour la prochaine séance (annulable) ; 2 séances rouges → questionnaire de sécurité à refaire. Passage de phase proposé à la fin de la durée indicative avec les critères en oui/non, jamais automatique. Non-amélioration : délai tiré d'`evolution_habituelle` (entre 2 et 6 semaines, 3 par défaut) → carte « un avis médical ou kiné est conseillé ».

## 4. Points à trancher (❓) et mes propositions

1. ❓ **Positionnement réglementaire (risque dispositif médical).** Une app qui *adapte un programme d'exercices à une pathologie* peut être qualifiée de dispositif médical (règlement UE 2017/745, guide ANSM), avec marquage CE. Proposition : se présenter comme un **carnet d'accompagnement et de suivi d'exercices**, pour des blessures **déjà confirmées par un professionnel**, sans diagnostic ni promesse. Formulations retenues : « PasAPas vous aide à suivre vos exercices », « carnet de suivi », « vos symptômes ressemblent à… ; un professionnel peut confirmer », « l'app vous propose », jamais « traitement », « guérir », « soigner », « en X semaines vous serez guéri ». Le choix de la pathologie reste celui de l'utilisateur, les phases `non` sont choisies selon le protocole du chirurgien. **Ce point reste à valider par un juriste / l'ANSM avant une publication sur les stores** ; tant qu'il ne l'est pas, je recommande une diffusion en test fermé.
2. ❓ **Relecture par un kinésithérapeute** du tableau de combinaison (annexe) et de la base : la base l'annonce elle-même comme non relue. Proposition : relecture avant toute diffusion publique ; une mention « contenu en cours de relecture » dans À propos.
3. ❓ **Restrictions sans tenir compte du côté** : une restriction d'une blessure à droite s'applique aussi aux exercices du côté gauche (ex. appui sur une jambe déconseillé pour une entorse droite, même pour la jambe gauche). C'est prudent mais parfois trop strict. Proposition : garder ainsi en 1.0.
4. ❓ **Régression « de la même famille »** : un saut de routine n'est pas remplacé par un renforcement (il est retiré), comme demandé dans l'exemple tibia + coude. Proposition : garder.
5. ❓ **Régression automatique en zone rouge** (annulable, avec message) plutôt que simplement proposée : plus prudent. La progression reste toujours une proposition.
6. ❓ **Illustrations** : en 1.0, un pictogramme par catégorie (12) et les étapes en texte, champ `illustration` vide dans chaque exercice. Pour la suite, je propose des dessins au trait en SVG (une silhouette, deux positions) qui reprennent la silhouette du logo.
7. ❓ **Ambiance « Sport » de l'Atelier** (titres en capitales italiques, boutons en pilule, mode sombre automatique proche du fond bleu nuit du logo) avec un ton **vouvoyé** (le prompt prime sur le tutoiement de l'ambiance Sport). Couleurs du logo : bleu nuit `#111C29`, turquoise `#14C8B4` (assombri en `#02776A` en mode clair pour le contraste), l'orange du ruban reste dans le logo.
8. ❓ **Moins de 15 ans** : l'app continue seulement si « Un adulte m'accompagne » est coché, avec un rappel d'avis médical (cartilages de croissance).
9. **Publicité** : `PUB_ACTIVE` éteint ; jamais dans le lecteur de séance ni sur un écran d'alerte.

## Annexe : tableau `base-combinaison.js`

Valeurs relues exercice par exercice à partir de la position de départ et des étapes de la base ; durée estimée = séries × (durée ou répétitions × 4 s) + repos, pour un côté. Fréquence = dosage de la base (« 3 fois/semaine » → 3, « 1 fois/jour » → 7) ; dans une phase, la fréquence de la catégorie prime.

### Exercices (121)

| Exercice | Sollicite | Impact | Appui mains | Préhension | Côté | Durée (1 côté) | Fréq./sem. | Autres traits | Contre-indic. profil |
|---|---|---|---|---|---|---|---|---|---|
| Respiration abdominale (diaphragmatique) | bas du dos |  |  |  |  | 6 min | 7 |  |  |
| Marche progressive |  |  |  |  |  | 21 min | 7 |  |  |
| Vélo d'appartement à faible résistance | genou, hanche |  |  |  |  | 16 min | 7 |  |  |
| Bascule du bassin allongé | bas du dos |  |  |  |  | 3 min | 7 |  |  |
| Genoux à la poitrine | bas du dos, hanche, main, poignet |  |  | légère |  | 2 min | 7 | flexion_rachis, flexion_hanche_profonde | osteoporose |
| Essuie-glace (rotation lombaire allongé) | bas du dos |  |  |  | unilatéral | 2 min | 7 | flexion_rachis |  |
| Chat-vache (dos rond, dos creux) | bas du dos, haut du dos, poignet, coude, épaule |  | oui |  |  | 2 min | 7 | flexion_rachis |  |
| Posture de l'enfant | bas du dos, haut du dos, épaule |  |  |  |  | 3 min | 7 | bras_haut, flexion_rachis, flexion_hanche_profonde, flexion_genou_profonde | prothese-genou |
| Extension sur les bras allongé sur le ventre (type McKenzie) | bas du dos, poignet, coude, épaule |  | oui |  |  | 1 min | 7 | extension_rachis, ventre |  |
| Pont fessier | bas du dos, hanche, genou |  |  |  |  | 5 min | 3 |  |  |
| Pont fessier sur une jambe | hanche, bas du dos, genou |  |  |  | unilatéral | 5 min | 3 |  |  |
| Bird-dog (quadrupédie bras-jambe opposés) | bas du dos, poignet, coude, épaule |  | oui |  | unilatéral | 4 min | 3 |  |  |
| Dead-bug (insecte mort) | bas du dos |  |  |  | unilatéral | 4 min | 3 |  |  |
| Curl-up de McGill | bas du dos |  |  |  |  | 3 min | 3 |  |  |
| Gainage ventral (planche) | bas du dos, poignet, coude, épaule |  | oui |  |  | 4 min | 3 |  | hypertension |
| Gainage latéral sur les genoux | bas du dos, hanche, poignet, coude, épaule |  | oui |  | unilatéral | 3 min | 3 |  |  |
| Gainage latéral (side plank) | bas du dos, hanche, poignet, coude, épaule |  | oui |  | unilatéral | 4 min | 3 |  |  |
| Charnière de hanche avec bâton | bas du dos, hanche |  |  |  |  | 3 min | 3 |  |  |
| Soulevé de terre jambes semi-tendues (kettlebell ou haltères) | bas du dos, hanche, arrière de cuisse, main, poignet, coude |  |  | forte |  | 6 min | 2 | charge_lourde, flexion_hanche_profonde |  |
| Glissement neural du nerf sciatique | bas du dos, arrière de cuisse |  |  |  | unilatéral | 3 min | 7 |  |  |
| Étirement du piriforme (fessier profond) | hanche, bas du dos |  |  |  | unilatéral | 3 min | 7 | flexion_hanche_profonde, adduction_hanche | prothese-hanche |
| Étirement des fléchisseurs de hanche (fente à genou) | hanche, bas du dos |  |  |  | unilatéral | 3 min | 7 |  |  |
| Étirement des ischio-jambiers allongé | arrière de cuisse, genou, main, poignet |  |  | légère | unilatéral | 3 min | 7 | flexion_hanche_profonde |  |
| Ouverture du livre (rotation thoracique) | haut du dos, épaule |  |  |  | unilatéral | 2 min | 7 |  |  |
| Extension thoracique sur dossier de chaise | haut du dos, cou |  |  |  |  | 2 min | 7 |  | osteoporose |
| Extension thoracique sur rouleau | haut du dos |  |  |  |  | 2 min | 7 |  | osteoporose |
| Rétraction du menton (double menton) | cou |  |  |  |  | 2 min | 7 |  |  |
| Renforcement des fléchisseurs profonds du cou (allongé) | cou |  |  |  |  | 2 min | 7 |  |  |
| Rotation active de la tête | cou |  |  |  | unilatéral | 2 min | 7 |  |  |
| Inclinaison latérale active de la tête | cou |  |  |  | unilatéral | 2 min | 7 |  |  |
| Isométrie cervicale contre la main | cou |  |  |  |  | 1 min | 7 |  |  |
| Étirement du trapèze supérieur | cou, épaule |  |  |  | unilatéral | 3 min | 7 |  |  |
| Étirement de l'élévateur de la scapula | cou, épaule |  |  |  | unilatéral | 3 min | 7 |  |  |
| Haussement et roulement des épaules | cou, épaule |  |  |  |  | 2 min | 7 |  |  |
| Serrage des omoplates | épaule, haut du dos |  |  |  |  | 3 min | 7 |  |  |
| Tirage horizontal à l'élastique (rowing) | épaule, haut du dos, main, poignet |  |  | légère |  | 5 min | 3 |  |  |
| Face pull (tirage visage à l'élastique) | épaule, main, poignet |  |  | légère |  | 5 min | 2 |  |  |
| Pendule (Codman) | épaule |  |  |  | unilatéral | 3 min | 7 |  |  |
| Élévation assistée avec bâton (allongé) | épaule, main, poignet |  |  | légère |  | 2 min | 7 | bras_haut |  |
| Rotation externe assistée avec bâton | épaule, main, poignet |  |  | légère | unilatéral | 2 min | 7 |  |  |
| Glissement des mains au mur (wall slide) | épaule, poignet, coude |  | oui |  | unilatéral | 2 min | 7 | bras_haut |  |
| Isométrie en rotation externe contre un mur | épaule |  |  |  | unilatéral | 7 min | 7 |  |  |
| Rotation externe à l'élastique | épaule, main, poignet |  |  | légère | unilatéral | 5 min | 7 |  |  |
| Rotation externe allongé sur le côté avec haltère | épaule, main, poignet |  |  | légère | unilatéral | 5 min | 3 |  |  |
| Rotation externe bras à 90° d'abduction (élastique) | épaule, main, poignet |  |  | légère | unilatéral | 5 min | 2 | bras_haut |  |
| Rotation interne à l'élastique | épaule, main, poignet |  |  | légère | unilatéral | 5 min | 3 |  |  |
| Élévation dans le plan de l'omoplate (scaption) | épaule, main, poignet |  |  | légère | unilatéral | 5 min | 3 |  |  |
| Développé au-dessus de la tête (haltères) | épaule, main, poignet |  |  | légère |  | 6 min | 2 | bras_haut |  |
| Pompe au mur avec protraction (push-up plus) | épaule, poignet, coude |  | oui |  |  | 5 min | 3 |  |  |
| Y-T-W allongé sur le ventre | épaule, haut du dos |  |  |  |  | 4 min | 3 | bras_haut, ventre |  |
| Étirement transversal de l'épaule (bras croisé) | épaule |  |  |  | unilatéral | 3 min | 7 |  |  |
| Isométrie des extenseurs du poignet | coude, poignet |  |  |  | unilatéral | 8 min | 7 |  |  |
| Extension du poignet lente (excentrique) avec haltère | coude, poignet, main |  |  | légère | unilatéral | 6 min | 1 |  |  |
| Torsion de barre flexible (Tyler twist) | coude, poignet, main |  |  | forte | unilatéral | 6 min | 7 |  |  |
| Flexion du poignet lente (excentrique) | coude, poignet, main |  |  | légère | unilatéral | 6 min | 7 |  |  |
| Prono-supination avec haltère ou marteau | coude, poignet, main |  |  | légère | unilatéral | 5 min | 3 |  |  |
| Serrage de balle (préhension) | poignet, main, coude |  |  | forte | unilatéral | 3 min | 7 |  |  |
| Glissement des tendons des doigts | poignet, main |  |  |  | unilatéral | 2 min | 7 |  |  |
| Glissement neural du nerf médian | poignet, main, coude |  |  |  | unilatéral | 2 min | 7 |  |  |
| Étirement des extenseurs du poignet | coude, poignet |  |  |  | unilatéral | 3 min | 7 |  |  |
| Mobilité et renforcement doux du pouce (De Quervain) | poignet, main |  |  | légère | unilatéral | 4 min | 7 |  |  |
| Coquillage (clamshell) | hanche |  |  |  | unilatéral | 5 min | 3 |  |  |
| Isométrie en abduction de hanche (allongé) | hanche |  |  |  |  | 8 min | 7 |  |  |
| Abduction de hanche allongé sur le côté | hanche |  |  |  | unilatéral | 5 min | 3 |  |  |
| Marche latérale avec élastique (monster walk) | hanche, genou |  |  |  | unilatéral | 5 min | 3 |  |  |
| Serrage de ballon entre les genoux (adducteurs) | hanche, aine |  |  |  |  | 7 min | 7 |  |  |
| Copenhagen adduction (gainage latéral adducteurs) | hanche, aine, poignet, coude, épaule |  | oui |  | unilatéral | 1 min | 2 |  |  |
| Étirement des adducteurs (papillon) | hanche, aine |  |  |  |  | 3 min | 7 |  |  |
| Assis-debout depuis une chaise | genou, hanche |  |  |  |  | 5 min | 3 |  |  |
| Montée sur marche (step-up) | genou, hanche, pied, cheville, tibia |  |  |  | unilatéral | 5 min | 3 | appui_unipodal |  |
| Fente avant | genou, hanche |  |  |  | unilatéral | 5 min | 2 |  |  |
| Squat bulgare (pied arrière surélevé) | genou, hanche, main, poignet, coude, pied, cheville, tibia |  |  | forte | unilatéral | 5 min | 2 | charge_lourde, appui_unipodal, flexion_hanche_profonde, flexion_genou_profonde |  |
| Contraction statique du quadriceps (genou tendu) | genou |  |  |  | unilatéral | 3 min | 7 |  |  |
| Élévation jambe tendue | genou, hanche |  |  |  | unilatéral | 4 min | 7 |  |  |
| Glissement du talon (flexion du genou) | genou, main, poignet |  |  | légère | unilatéral | 3 min | 7 |  |  |
| Extension passive du genou (talon surélevé) | genou |  |  |  | unilatéral | 16 min | 7 |  |  |
| Extension du genou assis (avec lest) | genou |  |  |  | unilatéral | 5 min | 3 |  |  |
| Extension terminale du genou avec élastique (TKE) | genou |  |  |  | unilatéral | 4 min | 7 |  |  |
| Mini-squat (0 à 45°) | genou, hanche |  |  |  |  | 5 min | 3 |  |  |
| Squat | genou, hanche, main, poignet |  |  | légère |  | 6 min | 2 | charge_lourde, flexion_hanche_profonde, flexion_genou_profonde |  |
| Chaise contre le mur (isométrie) | genou |  |  |  |  | 12 min | 7 |  |  |
| Isométrie du quadriceps sur machine ou élastique (60°) | genou |  |  |  |  | 12 min | 7 |  |  |
| Squat espagnol (sangle derrière les genoux) | genou |  |  |  |  | 12 min | 7 |  |  |
| Squat unipodal sur plan incliné (25°) | genou |  |  |  |  | 6 min | 1 |  |  |
| Descente de marche contrôlée (step-down) | genou, hanche, pied, cheville, tibia |  |  |  | unilatéral | 5 min | 3 | appui_unipodal |  |
| Presse à cuisses lourde et lente (HSR) | genou |  |  |  |  | 9 min | 3 | charge_lourde, flexion_hanche_profonde, flexion_genou_profonde |  |
| Étirement du quadriceps debout | genou, hanche |  |  |  | unilatéral | 3 min | 7 | flexion_genou_profonde | prothese-genou |
| Alphabet avec la cheville | cheville |  |  |  | unilatéral | 3 min | 7 |  |  |
| Mobilité en flexion dorsale genou au mur (knee to wall) | cheville |  |  |  | unilatéral | 3 min | 7 |  |  |
| Éversion de cheville à l'élastique | cheville |  |  |  | unilatéral | 5 min | 7 |  |  |
| Inversion de cheville à l'élastique | cheville, pied |  |  |  | unilatéral | 5 min | 7 |  |  |
| Flexion plantaire à l'élastique | cheville, mollet, main, poignet, tibia |  |  | légère | unilatéral | 5 min | 7 |  |  |
| Montée sur la pointe des pieds (deux pieds) | cheville, mollet, pied, tibia |  |  |  |  | 6 min | 7 |  |  |
| Montée sur la pointe d'un pied | cheville, mollet, pied, tibia |  |  |  | unilatéral | 6 min | 1 | appui_unipodal |  |
| Montée sur pointes genou fléchi (soléaire) | cheville, mollet, pied, tibia |  |  |  |  | 6 min | 3 |  |  |
| Excentrique du mollet sur marche (protocole Alfredson) | cheville, mollet, pied, tibia |  |  |  | unilatéral | 9 min | 2 | appui_unipodal |  |
| Équilibre sur un pied | cheville, genou, pied, tibia |  |  |  | unilatéral | 3 min | 7 | appui_unipodal |  |
| Équilibre sur un pied yeux fermés | cheville, pied, tibia |  |  |  | unilatéral | 3 min | 7 | appui_unipodal | troubles-equilibre |
| Équilibre sur surface instable (coussin, mousse) | cheville, genou, pied, tibia |  |  |  | unilatéral | 3 min | 3 | appui_unipodal |  |
| Étoile d'équilibre (Y-balance / star excursion) | cheville, genou, hanche, pied, tibia |  |  |  | unilatéral | 2 min | 3 | appui_unipodal |  |
| Pied court (renforcement de la voûte plantaire) | pied |  |  |  | unilatéral | 3 min | 7 |  |  |
| Ramasser une serviette avec les orteils | pied |  |  |  |  | 4 min | 7 |  |  |
| Étirement du fascia plantaire | pied |  |  |  | unilatéral | 3 min | 7 |  |  |
| Montée sur pointe avec orteils relevés (protocole Rathleff) | pied, mollet, cheville, tibia |  |  |  | unilatéral | 7 min | 3 | appui_unipodal |  |
| Massage de la plante du pied avec une balle | pied |  |  |  | unilatéral | 3 min | 7 |  | diabete-pied |
| Étirement du mollet (gastrocnémien) au mur | mollet, cheville, tibia |  |  |  | unilatéral | 3 min | 7 |  |  |
| Étirement du soléaire (genou fléchi) | mollet, cheville, tibia |  |  |  | unilatéral | 3 min | 7 |  |  |
| Pont ischio-jambiers talons sur chaise | arrière de cuisse |  |  |  |  | 5 min | 3 |  |  |
| Isométrie des ischio-jambiers (talon contre le sol) | arrière de cuisse |  |  |  |  | 4 min | 7 |  |  |
| Glissement des talons (slider curl) | arrière de cuisse |  |  |  |  | 5 min | 2 |  |  |
| Exercice « L-protocol » Extender (Askling) | arrière de cuisse, main, poignet |  |  | légère | unilatéral | 5 min | 3 |  |  |
| Nordic hamstring (ischio nordique) | arrière de cuisse, poignet, coude, épaule |  | oui |  |  | 4 min | 1 | charge_lourde |  |
| Sauts pogo (petits rebonds cheville) | cheville, mollet, pied, tibia, genou, hanche | oui |  |  |  | 5 min | 2 | appui_unipodal |  |
| Progression de sauts (bipodal → unipodal → réception) | genou, cheville, hanche, pied, tibia | oui |  |  |  | 6 min | 2 | appui_unipodal, pivot |  |
| Programme de reprise de course (marche-course) | genou, cheville, pied, tibia, hanche | oui |  |  |  | 21 min | 3 | appui_unipodal |  |
| Changements de direction et appuis (réathlétisation) | genou, cheville, hanche, pied, tibia | oui |  |  |  | 11 min | 2 | appui_unipodal, pivot |  |
| Rouleau de massage sur le mollet | mollet, poignet, coude, épaule, tibia |  | oui |  | unilatéral | 2 min | 3 |  |  |
| Rouleau de massage sur la cuisse (quadriceps) | genou, hanche, poignet, coude, épaule |  | oui |  | unilatéral | 2 min | 3 | ventre |  |
| Rouleau de massage arrière de cuisse | arrière de cuisse, poignet, coude, épaule |  | oui |  | unilatéral | 2 min | 3 |  |  |
| Rouleau ou balle sur les fessiers | hanche, poignet, coude, épaule |  | oui |  | unilatéral | 2 min | 3 |  |  |
| Rouleau sur l'extérieur de la cuisse (TFL) | hanche, genou, poignet, coude, épaule |  | oui |  | unilatéral | 2 min | 3 | adduction_hanche |  |

### Pathologies et phases (41)

Les restrictions s’appliquent aux exercices des **autres** blessures et des routines (jamais aux exercices de la blessure elle-même).

| Pathologie | Phase | Restrictions | Fréquence des blocs (séances/semaine) |
|---|---|---|---|
| Lombalgie commune aiguë (« mal de dos », lumbago) (oui) | Phase aiguë | sauts et course déconseillés ; charge lourde déconseillée | respiration 7, mobilite 7, cardio 5 |
|  | Reprise | — | renforcement 3, controle-moteur 7, cardio 5 |
|  | Prévention des récidives | — | renforcement 3, cardio 5 |
| Lombalgie commune chronique (plus de 3 mois) (apres-avis) | Reconditionnement | — | respiration 7, mobilite 7, renforcement 3, cardio 5 |
|  | Renforcement | — | renforcement 3, controle-moteur 7 |
| Sciatique / radiculopathie lombaire (souvent hernie discale) (apres-avis) | Phase aiguë | sauts et course déconseillés ; charge lourde déconseillée ; dos enroulé déconseillé ; pas d’étirement : arrière de cuisse | mobilite 7, neurodynamique 7, respiration 7, cardio 5 |
|  | Reprise | charge lourde déconseillée | renforcement 3, controle-moteur 7 |
| Canal lombaire étroit (apres-avis) | Programme | dos cambré déconseillé | mobilite 7, cardio 5, renforcement 3 |
| Cervicalgie commune (douleur de nuque) (oui) | Phase aiguë | sauts et course déconseillés ; charge lourde déconseillée | mobilite 7, controle-moteur 7, respiration 7 |
|  | Renforcement | — | renforcement 3, controle-moteur 7, mobilite 7 |
| Céphalée d'origine cervicale (apres-avis) | Programme | — | renforcement 3, controle-moteur 7, etirement 7 |
| Névralgie cervico-brachiale (douleur cou + bras) (apres-avis) | Programme | charge lourde déconseillée ; bras au-dessus de la tête déconseillé | controle-moteur 7, neurodynamique 7, renforcement 3 |
| Douleurs liées au travail sur écran (nuque, haut du dos) (oui) | Pauses actives | — | mobilite 7, controle-moteur 7, etirement 7 |
|  | Renforcement | — | renforcement 3, mobilite 7, auto-massage 3 |
| Tendinopathie de la coiffe des rotateurs (douleur d'épaule liée à la coiffe) (oui) | Calmer | appui sur les mains déconseillé ; bras au-dessus de la tête déconseillé ; charge lourde déconseillée | mobilite 7, renforcement 7, controle-moteur 7 |
|  | Renforcer | bras au-dessus de la tête déconseillé | renforcement 3 |
|  | Retour aux activités | — | renforcement 3 |
| Rupture dégénérative de la coiffe (après 60 ans) (apres-avis) | Renforcement | charge lourde déconseillée | mobilite 7, renforcement 3 |
| Capsulite rétractile (épaule gelée) (apres-avis) | Phase douloureuse | appui sur les mains déconseillé ; bras au-dessus de la tête déconseillé ; charge lourde déconseillée | mobilite 7, controle-moteur 7 |
|  | Phase raide puis récupération | charge lourde déconseillée | mobilite 7, etirement 7, renforcement 3 |
| Instabilité d'épaule / suites de luxation (non) | Contrôle | appui sur les mains déconseillé ; bras au-dessus de la tête déconseillé ; charge lourde déconseillée | controle-moteur 7, renforcement 3 |
|  | Renforcement | charge lourde déconseillée | renforcement 3 |
| Après chirurgie de l'épaule (coiffe, butée, prothèse) (non) | Protection | aucun effort : épaule ; appui sur les mains déconseillé ; prise en main forte déconseillée ; charge lourde déconseillée | mobilite 7 |
|  | Mobilité | appui sur les mains déconseillé ; prise en main forte déconseillée ; charge lourde déconseillée ; bras au-dessus de la tête déconseillé | mobilite 7 |
|  | Renforcement | appui sur les mains déconseillé ; charge lourde déconseillée | renforcement 3 |
| Épicondylalgie latérale (« tennis elbow ») (oui) | Calmer | prise en main forte déconseillée ; appui sur les mains déconseillé | renforcement 7, etirement 7 |
|  | Renforcer | prise en main forte déconseillée ; appui sur les mains déconseillé | renforcement 3 |
| Épicondylalgie médiale (« golfer's elbow ») (oui) | Programme | prise en main forte déconseillée ; appui sur les mains déconseillé | renforcement 3 |
| Syndrome du canal carpien (apres-avis) | Programme | appui sur les mains déconseillé ; prise en main forte déconseillée | mobilite 7, neurodynamique 7 |
| Ténosynovite de De Quervain (apres-avis) | Repos relatif | prise en main déconseillée ; appui sur les mains déconseillé | mobilite 7 |
|  | Reprise | prise en main forte déconseillée ; appui sur les mains déconseillé | renforcement 3 |
| Tendinopathie des moyen et petit fessiers (douleur du grand trochanter) (oui) | Calmer | jambe croisée ou compression de la hanche déconseillée ; sauts et course déconseillés | renforcement 7 |
|  | Renforcer | jambe croisée ou compression de la hanche déconseillée | renforcement 3 |
| Arthrose de la hanche (coxarthrose) (oui) | Programme | — | cardio 5, renforcement 3, etirement 7, proprioception 5 |
| Douleur d'aine du sportif (pubalgie, adducteurs) (apres-avis) | Calmer | sauts et course déconseillés ; pivots et changements de direction déconseillés ; pas de Copenhagen adduction (gainage latéral adducteurs) | renforcement 7 |
|  | Renforcer | pivots et changements de direction déconseillés | renforcement 3 |
|  | Réathlétisation | — | reathletisation 3 |
| Conflit fémoro-acétabulaire (douleur de hanche du jeune adulte) (apres-avis) | Programme | flexion de hanche au-delà de 90° déconseillée | renforcement 3, proprioception 5 |
| Après prothèse totale de hanche (non) | Précoce | flexion de hanche au-delà de 90° déconseillée ; jambe croisée ou compression de la hanche déconseillée ; sauts et course déconseillés ; pivots et changements de direction déconseillés ; charge lourde déconseillée | renforcement 7, cardio 5 |
|  | Renforcement | flexion de hanche au-delà de 90° déconseillée ; jambe croisée ou compression de la hanche déconseillée ; sauts et course déconseillés ; pivots et changements de direction déconseillés | renforcement 3, proprioception 5, cardio 5 |
| Syndrome douloureux fémoro-patellaire (douleur autour de la rotule) (oui) | Calmer | sauts et course déconseillés ; flexion profonde du genou déconseillée | renforcement 7 |
|  | Renforcer | sauts et course déconseillés | renforcement 3 |
|  | Retour au sport | — | reathletisation 3, pliometrie 2 |
| Tendinopathie rotulienne (« jumper's knee ») (oui) | Isométrie | sauts et course déconseillés ; flexion profonde du genou déconseillée | renforcement 7 |
|  | Renforcement isotonique | sauts et course déconseillés | renforcement 3 |
|  | Stockage d'énergie | — | pliometrie 2 |
|  | Retour au sport | — | reathletisation 3 |
| Arthrose du genou (gonarthrose) (oui) | Programme | sauts et course déconseillés | renforcement 3, cardio 5, proprioception 5 |
| Rupture du ligament croisé antérieur (avec ou sans chirurgie) (non) | Phase 1 : récupération précoce | sauts et course déconseillés ; pivots et changements de direction déconseillés ; flexion profonde du genou déconseillée ; charge lourde déconseillée | mobilite 7, renforcement 7 |
|  | Phase 2 : renforcement | sauts et course déconseillés ; pivots et changements de direction déconseillés | renforcement 3, proprioception 5, cardio 5 |
|  | Phase 3 : course et pliométrie | pivots et changements de direction déconseillés | renforcement 3, proprioception 5, reathletisation 3, pliometrie 2 |
|  | Phase 4 : retour au sport | — | reathletisation 3, renforcement 3 |
| Lésion méniscale (dégénérative ou traumatique) (apres-avis) | Programme | flexion profonde du genou déconseillée ; pivots et changements de direction déconseillés | renforcement 3, cardio 5, proprioception 5 |
| Syndrome de la bandelette ilio-tibiale (« genou du coureur ») (oui) | Réduire la charge | sauts et course déconseillés | renforcement 3, auto-massage 3 |
|  | Renforcer et reprendre | — | renforcement 3, reathletisation 3 |
| Après prothèse totale de genou (non) | Précoce | sauts et course déconseillés ; pivots et changements de direction déconseillés ; flexion profonde du genou déconseillée ; charge lourde déconseillée | mobilite 7, renforcement 7, cardio 5 |
|  | Renforcement | sauts et course déconseillés ; pivots et changements de direction déconseillés ; flexion profonde du genou déconseillée | cardio 5, renforcement 3, proprioception 5 |
| Maladie d'Osgood-Schlatter (adolescent) (apres-avis) | Gestion de charge | sauts et course déconseillés ; flexion profonde du genou déconseillée | renforcement 3, etirement 7 |
| Entorse latérale de cheville (oui) | Protection (PEACE) | sauts et course déconseillés ; pivots et changements de direction déconseillés ; appui sur une jambe déconseillé | mobilite 7, renforcement 7 |
|  | Mobilité et charge (LOVE) | sauts et course déconseillés ; pivots et changements de direction déconseillés | mobilite 7, renforcement 3, proprioception 5 |
|  | Proprioception et retour au sport | — | proprioception 5, renforcement 3, pliometrie 2, reathletisation 3 |
| Instabilité chronique de cheville (apres-avis) | Programme | — | renforcement 3, proprioception 5, pliometrie 2 |
| Tendinopathie d'Achille (corps du tendon) (oui) | Isométrie et réduction de charge | sauts et course déconseillés | renforcement 7 |
|  | Renforcement | sauts et course déconseillés | renforcement 3 |
|  | Stockage d'énergie et retour à la course | — | pliometrie 2, reathletisation 3 |
| Fasciopathie plantaire (douleur sous le talon) (oui) | Programme | sauts et course déconseillés | etirement 7, auto-massage 3, renforcement 3 |
| Syndrome de stress tibial médial (« périostite ») (apres-avis) | Réduire la charge | sauts et course déconseillés | cardio 5, renforcement 3 |
|  | Reprise | — | renforcement 3, pliometrie 2, reathletisation 3 |
| Lésion musculaire du mollet (« coup de fouet ») (apres-avis) | Protection | sauts et course déconseillés ; appui sur une jambe déconseillé ; pas d’étirement : mollet ; pas de Rouleau de massage sur le mollet | renforcement 7 |
|  | Renforcement | sauts et course déconseillés | renforcement 3, etirement 7 |
|  | Retour au sport | — | pliometrie 2, reathletisation 3 |
| Lésion des ischio-jambiers (claquage) (apres-avis) | Protection | sauts et course déconseillés ; charge lourde déconseillée ; pas d’étirement : arrière de cuisse ; pas de Rouleau de massage arrière de cuisse ; pas de Nordic hamstring (ischio nordique) | renforcement 7, cardio 5 |
|  | Renforcement | sauts et course déconseillés ; pas de Nordic hamstring (ischio nordique) | renforcement 3 |
|  | Réathlétisation | — | reathletisation 3, renforcement 3, pliometrie 2 |
| Courbatures (douleurs musculaires d'apparition retardée) (oui) | Récupération | — | cardio 5, auto-massage 3 |
| Prévention des chutes (personnes âgées) (apres-avis) | Programme | sauts et course déconseillés | renforcement 3, proprioception 5, cardio 5 |
| Ostéoporose (précautions d'exercice) (apres-avis) | Programme | dos enroulé déconseillé | renforcement 3, controle-moteur 7, proprioception 5, cardio 5 |
| Grossesse et post-partum (précautions) (apres-avis) | Grossesse sans complication | sauts et course déconseillés ; position allongée sur le ventre déconseillée ; charge lourde déconseillée | cardio 5, respiration 7, renforcement 3, mobilite 7 |
|  | Post-partum | sauts et course déconseillés ; charge lourde déconseillée | respiration 7, mobilite 7, renforcement 3 |
