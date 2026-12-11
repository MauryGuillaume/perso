# Principes de la rééducation par l'exercice

Ces principes sont communs à presque toutes les pathologies. Ils servent de « moteur » à une app : comment doser, faire progresser, réagir à la douleur.

## 1. Ce que disent les recommandations (consensus actuel)

1. **L'exercice actif est le traitement central** de la plupart des douleurs musculo-squelettiques : lombalgie (HAS 2019, NICE NG59), cervicalgie (JOSPT 2017), arthrose (HAS 2022, Cochrane), tendinopathies, entorses.
2. **Les traitements passifs seuls** (massages, appareils, repos) sont inefficaces à long terme. Ils peuvent aider à court terme pour permettre l'exercice.
3. **Le repos complet est rarement indiqué.** On parle de « repos relatif » : réduire ce qui aggrave, continuer le reste.
4. **L'éducation** (comprendre sa douleur, être rassuré, savoir s'autogérer) fait partie du traitement.
5. **Le type d'exercice compte souvent moins que la régularité** : choisir des exercices que la personne fera vraiment.
6. **L'imagerie est souvent inutile** et peut inquiéter : beaucoup d'anomalies (hernies, arthrose, ruptures partielles) existent chez des personnes sans douleur.

## 2. Comprendre la douleur (éducation à la douleur)

- La douleur est un **signal de protection**, pas une mesure directe des dégâts. Elle est modulée par le stress, le sommeil, la peur, les croyances.
- Dans les douleurs persistantes (plus de 3 mois), le système nerveux devient plus sensible : avoir mal ne veut pas dire s'abîmer.
- **Facteurs de chronicité (drapeaux jaunes)** : peur du mouvement, catastrophisme, humeur dépressive, stress au travail, croyance qu'il faut attendre de ne plus avoir mal pour bouger. Les repérer tôt (questionnaire STarT Back pour le dos).
- **Activité graduée** : fixer des paliers à l'avance (par exemple +2 minutes de marche tous les 2 jours) et s'y tenir, que la journée soit bonne ou mauvaise. Évite le cycle « en faire trop les bons jours, payer ensuite ».

## 3. Dosage (paramètres FITT)

| Objectif | Intensité | Séries x répétitions | Repos | Fréquence |
|---|---|---|---|---|
| Mobilité | Sans douleur ou douleur légère | 1 à 2 x 10 à 15 | Court | 1 à 3 fois/jour |
| Endurance musculaire | Légère (élastique, poids du corps) | 2 à 3 x 15 à 25 | 30 à 60 s | 3 à 5 fois/semaine |
| Force / hypertrophie | 60 à 85 % du max (dernières répétitions difficiles) | 3 à 4 x 6 à 12 | 1 à 3 min | 2 à 3 fois/semaine |
| Isométrie antalgique (tendon) | 30 à 70 % de l'effort max | 4 à 5 x 30 à 45 s | 1 à 2 min | 1 à 2 fois/jour |
| Tendon lourd et lent (HSR) | 15 RM vers 6 RM sur 12 semaines | 3 à 4 séries, 3 s montée + 3 s descente | 2 à 3 min | 3 fois/semaine |
| Puissance / pliométrie | Vitesse maximale, faible volume | 3 à 5 x 5 à 10 | 2 à 3 min | 2 fois/semaine |
| Étirement statique | Tension modérée | 2 à 4 x 30 s (gain durable après plusieurs semaines) | Court | 3 à 7 fois/semaine |
| Proprioception / équilibre | Juste assez difficile | 3 à 5 x 30 s | Court | Tous les jours à 3 fois/semaine |

**RIR / RPE** : pour une app, demander « combien de répétitions auriez-vous encore pu faire ? » (RIR). Viser 1 à 3 en force, 3 à 5 en début de rééducation.

**Activité physique générale (OMS 2020)** : 150 à 300 min/semaine d'activité modérée (ou 75 à 150 min intense) + renforcement musculaire au moins 2 jours/semaine. Plus de 65 ans : ajouter l'équilibre 3 jours/semaine.

## 4. Progression et régression

Chaque exercice de `exercices.json` a un champ `progression` et `regression` (chaîne d'exercices). Variables à faire évoluer, une à la fois :
1. **Volume** (répétitions, séries) ;
2. **Charge** (élastique plus dur, poids) : environ 5 à 10 % de plus par semaine quand la série est facile ;
3. **Amplitude** (plus de flexion) ;
4. **Base d'appui** (deux pieds → un pied → surface instable) ;
5. **Vitesse** (lent → rapide → pliométrique) ;
6. **Complexité** (plan unique → multidirectionnel → réaction à un signal).

**Règle de progression simple pour l'app** : si l'utilisateur termine toutes les séries en zone verte (douleur 0 à 2) avec RIR ≥ 2 sur 2 séances de suite, proposer la progression. Si zone rouge, proposer la régression.

## 5. Phases de guérison des tissus (repères)

| Tissu | Inflammation | Réparation | Remodelage | Remarque |
|---|---|---|---|---|
| Muscle | 0 à 5 jours | 5 jours à 3 semaines | Jusqu'à 3 à 6 mois | Charger tôt (dès 2 à 5 jours) mais sous la douleur |
| Ligament | 0 à 5 jours | 1 à 6 semaines | Jusqu'à 1 an | Mobilité et appui précoces protégés |
| Tendon | Souvent pas d'inflammation dans les tendinopathies | — | Adaptation lente (3 à 12 mois) | La charge progressive est le traitement |
| Os | 0 à 1 semaine | 2 à 8 semaines | Plusieurs mois | Selon consigne médicale (appui autorisé ou non) |
| Greffe de LCA | — | — | Maturation 9 à 12 mois ou plus | D'où les 9 mois minimum avant pivot |

## 6. Blessure aiguë des tissus mous : PEACE & LOVE (2020)

Remplace l'ancien « RICE/GREC » (glace, repos, compression, élévation).

**PEACE (premiers jours)**
- **P**rotection : décharger 1 à 3 jours, limiter le repos.
- **E**lévation : membre au-dessus du cœur.
- **A**voiding anti-inflammatoires : éviter les anti-inflammatoires (et le glaçage prolongé) qui peuvent gêner la réparation. *Le glaçage reste acceptable pour soulager la douleur à court terme ; ses effets sur la guérison sont discutés.*
- **C**ompression : bande, chaussette de contention.
- **E**ducation : expliquer, éviter les traitements passifs inutiles.

**LOVE (après les premiers jours)**
- **L**oad : remettre en charge dès que la douleur le permet.
- **O**ptimism : l'état d'esprit influence la guérison.
- **V**ascularisation : activité cardio sans douleur (vélo, marche).
- **E**xercise : mobilité, force, proprioception.

## 7. Tendinopathies : règles spécifiques

- Le tendon a besoin de **charge**, pas de repos. Le repos complet le fragilise.
- Séquence classique : **isométrie** (soulage) → **renforcement lourd et lent** → **stockage d'énergie** (sauts, pliométrie) → **retour au sport**.
- Éviter la **compression** du tendon sur l'os (étirements de la face externe de hanche dans la tendinopathie des fessiers, descente du talon sous la marche dans la tendinopathie d'Achille d'insertion).
- Durée : **au minimum 12 semaines**, souvent 3 à 6 mois.
- Éviter les infiltrations de corticoïdes répétées (fragilisent le tendon, résultats moins bons à long terme dans l'épicondylalgie).

## 8. Neurodynamique (douleurs avec nerf irrité)

- Préférer les **glissements** (« sliders », un bout du nerf est mis en tension pendant que l'autre est relâché) aux **mises en tension** (« tensioners ») au début.
- Aucune sensation de décharge ou de fourmillement ne doit persister après l'exercice.

## 9. Ce qui marche moins qu'on le croit

| Idée reçue | Ce que disent les données |
|---|---|
| S'étirer évite les courbatures | Non (Cochrane, Herbert 2011) |
| S'étirer avant le sport évite les blessures | Peu ou pas d'effet ; le renforcement est bien plus efficace (Lauersen 2014) |
| Il faut une posture « parfaite » | Aucune posture n'est prouvée comme cause de douleur ; varier les positions compte plus |
| Le « gainage » protège toujours le dos | Utile mais pas supérieur aux autres exercices dans la lombalgie |
| Une hernie à l'IRM explique la douleur | Fréquente chez les personnes sans douleur ; régresse souvent seule |
| Glacer accélère la guérison | Soulage, mais n'accélère pas la guérison (effet incertain) |
| Le rouleau « casse les adhérences » | Effet surtout neurologique et de sensation, modeste et temporaire |

## Sources
HAS 2019 et 2022, NICE NG59, JOSPT, OMS 2020, Dubois & Esculier 2020 (PEACE & LOVE), Silbernagel 2007, Kongsgaard 2009, Basson 2017, Herbert 2011, Lauersen 2014. Liens dans `06-sources.md`.
