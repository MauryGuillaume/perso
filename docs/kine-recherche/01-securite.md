# Sécurité médicale : à lire avant de concevoir l'app

> **Point essentiel.** Une app d'exercices pour des douleurs ou des blessures touche à la santé. Elle doit **orienter vers un professionnel** dès qu'un signe d'alerte apparaît, ne **jamais poser de diagnostic** de façon affirmative, et respecter les protocoles post-opératoires des équipes soignantes.

## 1. Signaux d'alerte (drapeaux rouges)

La liste complète, structurée par niveau d'urgence, est dans `data/drapeaux-rouges.json` (31 entrées). Les plus importants :

### Appeler le 15 (ou 112) immédiatement
- Douleur de poitrine, du bras gauche ou de la mâchoire, essoufflement, sueurs (origine cardiaque possible, y compris une « douleur d'épaule » qui ne change pas avec les mouvements).
- Vertiges, vision double, difficulté à parler ou à avaler, engourdissement du visage, surtout avec un mal de nuque brutal (atteinte des artères du cou, AVC).
- Mal de tête brutal « en coup de tonnerre ».
- Essoufflement brutal avec douleur de poitrine (embolie pulmonaire), surtout après chirurgie ou immobilisation.
- Douleur lombaire ou abdominale brutale et intense chez un homme de plus de 60 ans (anévrisme de l'aorte).

### Aller aux urgences le jour même
- **Syndrome de la queue de cheval** : difficulté à uriner, fuites urinaires ou fécales nouvelles, engourdissement entre les jambes (zone de la selle), sciatique des deux côtés. Urgence chirurgicale.
- Fièvre avec douleur du dos ou du cou, ou articulation rouge, chaude, gonflée avec fièvre (infection).
- Traumatisme avec impossibilité de faire 4 pas, douleur osseuse précise, déformation (fracture, luxation).
- Douleur extrême d'une jambe ou d'un avant-bras après traumatisme ou plâtre (syndrome des loges).
- Urines couleur coca après un effort intense (rhabdomyolyse).

### Consulter un médecin rapidement (24 à 48 h)
- Faiblesse qui s'aggrave (pied qui tombe, main qui lâche), engourdissement qui s'étend.
- Maladresse des deux mains, marche instable (compression de la moelle cervicale).
- Mollet gonflé, chaud, douloureux d'un seul côté (phlébite) : **ne pas masser**.
- Claquement au mollet avec impossibilité de monter sur la pointe du pied (rupture du tendon d'Achille).
- Genou bloqué ou gonflé rapidement après un pivot.
- Douleur de dos brutale après effort minime chez une personne âgée ou sous corticoïdes (tassement).
- Antécédent de cancer, perte de poids inexpliquée, douleur constante la nuit.
- Enfant ou adolescent qui boite ou a mal à la hanche ou au genou (épiphysiolyse, infection).
- Cicatrice rouge qui coule, fièvre après une opération.

### Consulter avant de commencer un programme
- Raideur matinale de plus de 30 à 60 minutes, douleur de fin de nuit améliorée par le mouvement, début avant 45 ans (rhumatisme inflammatoire).
- Douleur osseuse localisée qui augmente avec les impacts (fracture de fatigue), surtout avec règles absentes ou alimentation restreinte (RED-S).
- Grossesse, post-partum, maladie cardiaque, respiratoire ou métabolique non équilibrée.

## 2. Règles d'arrêt pendant un exercice (à intégrer dans l'app)

Arrêter l'exercice et ne pas reprendre avant avis si :
- douleur vive, en coup de poignard, ou qui augmente au fil des répétitions au-delà de 5/10 ;
- fourmillements, engourdissement ou décharge électrique qui persistent après l'exercice ;
- vertiges, malaise, douleur de poitrine, essoufflement anormal ;
- articulation qui lâche, se bloque ou se déboîte ;
- gonflement qui augmente nettement après la séance.

**Modèle de suivi de la douleur** (feu tricolore, inspiré de Silbernagel 2007), utilisable tel quel dans l'app :

| Zone | Douleur pendant l'exercice (0 à 10) | Le lendemain matin | Action |
|---|---|---|---|
| Verte | 0 à 2 | Pas pire qu'avant | Continuer, progresser si facile |
| Orange | 3 à 5 | Revenue au niveau habituel | Continuer sans progresser |
| Rouge | Plus de 5 | Plus douloureux qu'avant | Réduire la charge (retour au niveau précédent) |

Une douleur légère pendant l'exercice n'est **pas** un signe de lésion, surtout dans les douleurs persistantes et les tendinopathies. Ce message est central dans l'éducation du patient.

## 3. Publics à risque : avis professionnel obligatoire avant le programme

- Enfants et adolescents (cartilages de croissance, diagnostics spécifiques).
- Suites d'opération (protocole du chirurgien prioritaire sur tout contenu générique).
- Grossesse et post-partum (rééducation périnéale avant les sports à impact).
- Personnes âgées fragiles, chutes répétées, ostéoporose sévère.
- Maladies cardiaques, respiratoires, diabète déséquilibré, cancer en cours de traitement.
- Douleurs après un traumatisme important.

## 4. Conséquences pour la conception de l'app

1. **Questionnaire de tri au démarrage** (oui/non) reprenant les drapeaux rouges, avant tout programme, et rappel périodique (par exemple à chaque nouvelle zone douloureuse ou toutes les 2 semaines si pas d'amélioration).
2. **Pas de diagnostic affirmatif** : formuler « vos symptômes ressemblent à… ; un professionnel peut confirmer ».
3. **Règle de non-amélioration** : si pas d'amélioration après 2 à 6 semaines selon la pathologie (champ `evolution_habituelle`), proposer de consulter.
4. **Champ `auto_gestion_possible`** dans `pathologies.json` :
   - `oui` : programme proposable après le questionnaire de tri ;
   - `apres-avis` : diagnostic par un médecin ou un kiné d'abord ;
   - `non` : contenu à débloquer seulement avec un professionnel (post-opératoire, LCA, instabilité).
5. **Contre-indications et précautions par exercice** : champs `contre_indications` et `precautions` dans `exercices.json`, à croiser avec le profil (ostéoporose, prothèse de hanche, grossesse…).
6. **Mention claire** : « Cette app ne remplace pas une consultation. En cas de doute, consultez votre médecin ou votre kinésithérapeute. »

## 5. Cadre réglementaire (France / Union européenne), à faire valider

> Ces points sont des pistes de vigilance, pas un avis juridique.

- **Dispositif médical** : un logiciel qui propose un traitement ou un diagnostic pour une pathologie peut être qualifié de dispositif médical (règlement européen 2017/745, MDR), avec marquage CE obligatoire. Une app de « bien-être » ou d'exercices généraux n'est pas concernée ; une app qui adapte un traitement à une pathologie peut l'être. Le choix du positionnement (bien-être, accompagnement prescrit par un kiné, ou dispositif médical) est structurant. Référence : ANSM, guide de qualification des logiciels.
- **Données de santé** : douleurs, pathologies, opérations sont des données sensibles (RGPD, article 9). Consentement explicite, minimisation, et hébergement certifié HDS (hébergeur de données de santé) si les données sont stockées sur serveur pour le compte de professionnels ou patients en France. Stocker les données en local sur l'appareil simplifie beaucoup.
- **Exercice illégal de la kinésithérapie** : l'app ne doit pas se présenter comme un kinésithérapeute ni réaliser d'actes réservés. Un contenu validé par un kinésithérapeute diplômé est un vrai plus de crédibilité.
- **Remboursement** : depuis 2023, la France a ouvert une voie de prise en charge des dispositifs médicaux numériques (PECAN, prise en charge anticipée). À explorer seulement si positionnement dispositif médical.
