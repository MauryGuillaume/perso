# Base de connaissances : kinésithérapie, récupération et réathlétisation

Recherche préparatoire pour une future app. Contenu en français, structuré pour être réutilisé directement comme données d'app.
Version 1.0.0, 11 décembre 2026.

> ⚠️ **Sécurité médicale** : lire d'abord [`01-securite.md`](01-securite.md). Ce contenu est informatif, synthétisé à partir de recommandations officielles et d'études, mais il n'a pas été relu par un kinésithérapeute. Une relecture par un professionnel diplômé est fortement conseillée avant publication.

## Contenu

| Fichier | Contenu |
|---|---|
| [`01-securite.md`](01-securite.md) | Drapeaux rouges par niveau d'urgence, règles d'arrêt, feu tricolore de la douleur, publics à risque, conséquences pour l'app, cadre réglementaire (dispositif médical, données de santé) |
| [`02-principes.md`](02-principes.md) | Principes de rééducation : éducation à la douleur, dosage, progression, phases de cicatrisation, PEACE & LOVE, tendinopathies, idées reçues |
| [`03-pathologies.md`](03-pathologies.md) | 41 fiches par zone (dos, cou, épaule, coude, poignet, hanche, aine, genou, cheville, pied, muscles, publics spécifiques) avec phases, exercices, critères (généré depuis les JSON) |
| [`04-recuperation.md`](04-recuperation.md) | Récupération sportive classée par niveau de preuve : sommeil, nutrition, froid, chaleur, massage, rouleau, compression, étirements, gestion de la fatigue |
| [`05-reathletisation.md`](05-reathletisation.md) | Retour au sport : continuum, phases, critères et tests (LCA, ischio-jambiers, cheville, tendons, épaule), reprise de course, gestion de la charge, prévention, domaines proches |
| [`06-sources.md`](06-sources.md) | 75 références (HAS, NICE, OMS, JOSPT, consensus, méta-analyses, essais) |

### Données (dossier `data/`)

| Fichier | Entrées | Description |
|---|---|---|
| `exercices.json` | 121 | Exercices avec zones, catégorie, niveau 1 à 3, étapes, dosage, matériel, contre-indications, précautions, erreurs fréquentes, progression/régression, douleur tolérée, sources, et `utilise_dans` (pathologies et programmes qui l'utilisent) |
| `pathologies.json` | 41 | Pathologies avec signes, évolution, drapeaux rouges, niveau d'autogestion, phases (exercices + critères de passage), conseils, à éviter, niveau de preuve |
| `drapeaux-rouges.json` | 31 | Signes d'alerte avec niveau d'urgence (`urgence-15`, `urgences`, `medecin-rapide`, `medecin`) et conduite à tenir |
| `tests-evaluation.json` | 13 | Tests de suivi et de retour au sport (sauts, Y-balance, montées sur pointe, lever de chaise, ACL-RSI…) |
| `programmes.json` | 7 | Routines transversales : échauffement, retour au calme, auto-massage, prévention (type FIFA 11+), coureur, bureau, seniors |
| `sources.json` | 75 | Références citées par identifiant |

Tous les identifiants croisés (exercices ↔ pathologies ↔ drapeaux ↔ sources) sont vérifiés automatiquement.

### Outils (dossier `outils/`)

Les données sont écrites en Python (une seule source de vérité), puis exportées :
```
python3 outils/build.py data      # régénère les JSON et vérifie les références croisées
python3 outils/md.py .            # régénère 03-pathologies.md et 06-sources.md
```

## Schéma d'un exercice (extrait)

```json
{
  "id": "pont-fessier",
  "nom": "Pont fessier",
  "zones": ["rachis-lombaire", "hanche", "genou"],
  "categorie": "renforcement",
  "niveau": 1,
  "etapes": ["Pousser dans les talons…", "Tenir 2 secondes…"],
  "dosage": {"series": 3, "repetitions": "10 à 15", "duree_s": null, "frequence": "3 fois/semaine", "repos_s": 60},
  "contre_indications": [],
  "progression": "pont-fessier-unipodal",
  "regression": "bascule-bassin",
  "douleur_max_toleree": 3,
  "utilise_dans": ["lombalgie-aigue", "tendinopathie-fessiers", "..."]
}
```

Catégories : renforcement (66), mobilité (19), étirement (13), auto-massage (7), proprioception (4), contrôle moteur (3), cardio, neurodynamique, pliométrie, réathlétisation, respiration.

## Messages clés à retenir

1. **L'exercice actif est le traitement de base** de la plupart des douleurs de l'appareil locomoteur ; le repos complet et les soins passifs seuls sont déconseillés.
2. **La douleur modérée pendant l'exercice est acceptable** (jusqu'à 3 à 5/10) si elle revient à l'état habituel le lendemain : c'est la règle de pilotage la plus utile pour une app.
3. **Progresser sur critères**, pas seulement sur le temps.
4. **Tri des drapeaux rouges obligatoire** avant tout programme et en cas de non-amélioration.
5. **Post-opératoire et ruptures ligamentaires** : uniquement avec le protocole de l'équipe soignante.
6. **Récupération** : sommeil et nutrition d'abord ; le reste (froid, massage, compression, rouleau) a des effets modestes.
7. **Prévention** : le renforcement (Nordic, Copenhagen, FIFA 11+, proprioception) réduit nettement les blessures, bien plus que les étirements.

## Idées de fonctionnalités que ces données permettent

- Questionnaire de tri (drapeaux rouges) → orientation, puis choix de la zone et de la pathologie.
- Programme par phases avec passage sur critères (questions à l'utilisateur : douleur, tests simples).
- Feu tricolore de la douleur après chaque séance et le lendemain matin → progression ou régression automatique.
- Journal (douleur, sommeil, effort perçu) et rappels.
- Mode « prévention » et « récupération » pour sportifs, mode « bureau », mode « seniors ».
- Tests de retour au sport guidés (sauts, équilibre) avec calcul de l'indice de symétrie.

## Ce qui reste à faire avant une app

- **Relecture par un kinésithérapeute** du contenu et des dosages.
- **Visuels** (photos, vidéos ou illustrations) pour chaque exercice : non inclus.
- **Positionnement réglementaire** (bien-être ou dispositif médical) à décider tôt : il change le contenu autorisé.
- Quelques références sont à compléter (marquées « à vérifier » ou « lien à compléter » dans `06-sources.md`).
