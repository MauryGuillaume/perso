# -*- coding: utf-8 -*-
P = []

def ph(nom, duree, objectifs, exercices, criteres=None):
    return {"nom": nom, "duree_indicative": duree, "objectifs": objectifs,
            "exercices": exercices, "criteres_passage": criteres}

def p(id, nom, zone, description, signes, evolution, rf, auto, phases, conseils, eviter, preuve, sources, alias=(), orientation=None):
    P.append({"id": id, "nom": nom, "alias": list(alias), "zone": zone, "description": description,
              "signes_typiques": signes, "evolution_habituelle": evolution,
              "drapeaux_rouges": rf, "auto_gestion_possible": auto,
              "orientation_professionnel": orientation,
              "phases": phases, "conseils": conseils, "a_eviter": eviter,
              "niveau_preuve": preuve, "sources": sources})

# niveau_preuve : "fort" (guidelines + méta-analyses concordantes), "modere", "faible", "consensus" (avis d'experts)
# auto_gestion_possible : "oui" | "apres-avis" (diagnostic médical/kiné requis d'abord) | "non" (rééducation encadrée)

RF_RACHIS_L = ["rf-queue-cheval", "rf-deficit-neuro-progressif", "rf-cancer", "rf-infection-fievre", "rf-traumatisme-fracture",
               "rf-douleur-nocturne-non-mecanique", "rf-perte-poids", "rf-rhumatisme-inflammatoire", "rf-anevrisme-aorte", "rf-osteoporose-fracture"]
RF_RACHIS_C = ["rf-myelopathie-cervicale", "rf-arteres-cervicales", "rf-traumatisme-cervical", "rf-cancer", "rf-infection-fievre",
               "rf-deficit-neuro-progressif", "rf-thoracique-cardiaque"]
RF_MEMBRE = ["rf-traumatisme-fracture", "rf-rupture-tendon", "rf-arthrite-septique", "rf-phlebite", "rf-syndrome-loges", "rf-articulation-chaude"]

# ================================================================ RACHIS
p("lombalgie-aigue", "Lombalgie commune aiguë (« mal de dos », lumbago)", "rachis-lombaire",
  "Douleur du bas du dos sans cause grave identifiée, la plus fréquente des douleurs musculo-squelettiques.",
  ["Douleur lombaire mécanique (augmente avec certains mouvements, diminue au repos)", "Raideur", "Parfois irradiation dans la fesse ou la cuisse sans dépasser le genou"],
  "90 % d'amélioration en moins de 4 à 6 semaines (HAS 2019). Récidives fréquentes.",
  RF_RACHIS_L, "oui",
  [ph("Phase aiguë", "0 à 2 semaines", ["Rester actif", "Rassurer", "Soulager"],
      ["respiration-diaphragmatique", "bascule-bassin", "genoux-poitrine", "rotation-lombaire-allonge", "chat-vache", "extension-allonge-ventre", "marche-progressive"],
      "Douleur en baisse et activités quotidiennes possibles"),
   ph("Reprise", "2 à 6 semaines", ["Renforcer le tronc", "Reprendre toutes les activités"],
      ["bird-dog", "dead-bug", "pont-fessier", "mcgill-curl-up", "gainage-lateral-genoux", "charniere-hanche-baton", "marche-progressive"],
      "Douleur ≤ 3/10 dans les activités habituelles"),
   ph("Prévention des récidives", "Au long cours", ["Activité physique régulière", "Port de charges"],
      ["gainage-ventral", "gainage-lateral", "souleve-de-terre-roumain", "pont-fessier-unipodal", "velo-leger"], None)],
  ["Le repos au lit est déconseillé : continuer les activités autant que possible.", "Pas d'imagerie sans drapeau rouge (HAS).",
   "La douleur ne signifie pas une lésion grave : le dos est solide.", "La chaleur peut soulager à court terme."],
  ["Repos au lit prolongé", "Traitements passifs seuls (massages, appareils) sans exercice", "Ceinture lombaire prolongée"],
  "fort", ["has-lombalgie-2019", "nice-ng59"], ["Lumbago", "Tour de reins"])

p("lombalgie-chronique", "Lombalgie commune chronique (plus de 3 mois)", "rachis-lombaire",
  "Douleur lombaire persistante au-delà de 3 mois, souvent entretenue par le déconditionnement et les facteurs psychosociaux.",
  ["Douleur fluctuante", "Peur du mouvement", "Baisse d'activité", "Fatigue, sommeil perturbé"],
  "Amélioration lente, l'objectif principal est la fonction plus que la disparition totale de la douleur.",
  RF_RACHIS_L, "apres-avis",
  [ph("Reconditionnement", "0 à 6 semaines", ["Reprendre confiance", "Augmenter l'activité de façon graduée"],
      ["respiration-diaphragmatique", "chat-vache", "bird-dog", "dead-bug", "pont-fessier", "marche-progressive", "velo-leger"],
      "Programme réalisé 3 fois/semaine sans aggravation durable"),
   ph("Renforcement", "6 à 12 semaines", ["Force et endurance", "Gestes de la vie quotidienne et du travail"],
      ["gainage-ventral", "gainage-lateral", "charniere-hanche-baton", "souleve-de-terre-roumain", "squat", "fente-avant", "pont-fessier-unipodal"], None)],
  ["Le type d'exercice compte moins que la régularité : choisir ce qu'on aime (HAS, NICE).", "Augmenter par paliers fixés à l'avance (activité graduée), pas selon la douleur du jour.",
   "Les approches combinant exercice et éducation (comprendre la douleur) donnent les meilleurs résultats.", "Prise en charge pluridisciplinaire si échec."],
  ["Attendre de ne plus avoir mal pour bouger", "Multiplier les examens d'imagerie"],
  "fort", ["has-lombalgie-2019", "has-aps-lombalgie-2024", "nice-ng59"])

p("sciatique", "Sciatique / radiculopathie lombaire (souvent hernie discale)", "rachis-lombaire",
  "Douleur qui descend dans la jambe, souvent sous le genou, par irritation d'une racine nerveuse.",
  ["Douleur de jambe souvent plus forte que celle du dos", "Fourmillements, engourdissement", "Douleur augmentée par la toux ou l'éternuement"],
  "Évolution favorable en 6 à 12 semaines dans la majorité des cas, y compris pour les hernies.",
  RF_RACHIS_L, "apres-avis",
  [ph("Phase aiguë", "0 à 3 semaines", ["Trouver les positions qui soulagent", "Rester actif dans la tolérance"],
      ["extension-allonge-ventre", "glissement-nerf-sciatique", "respiration-diaphragmatique", "marche-progressive"],
      "Douleur de jambe qui diminue ou remonte vers le dos (centralisation)"),
   ph("Reprise", "3 à 12 semaines", ["Renforcement progressif"],
      ["bird-dog", "dead-bug", "pont-fessier", "gainage-lateral-genoux", "charniere-hanche-baton"], None)],
  ["Surveiller la force (marcher sur les talons, sur les pointes) : une faiblesse qui s'aggrave impose un avis rapide.",
   "La centralisation de la douleur est un signe de bon pronostic.", "Une chirurgie se discute surtout en cas de déficit ou d'échec après 6 à 12 semaines."],
  ["Étirements forcés en tension nerveuse", "Rester alité"],
  "modere", ["has-lombalgie-2019", "nice-ng59", "mckenzie-centralisation"], ["Lombosciatique", "Cruralgie (variante, face avant de la cuisse)"],
  "Consulter un médecin si douleur de jambe intense, faiblesse, engourdissement étendu ou troubles urinaires (urgence).")

p("canal-lombaire-etroit", "Canal lombaire étroit", "rachis-lombaire",
  "Rétrécissement du canal lombaire lié à l'âge, gênant les nerfs à la marche.",
  ["Douleur ou lourdeur des jambes à la marche, soulagée en se penchant en avant ou en s'asseyant", "Après 60 ans le plus souvent"],
  "Chronique, fluctuante. Les exercices en flexion et le vélo sont souvent mieux tolérés.",
  RF_RACHIS_L, "apres-avis",
  [ph("Programme", "6 à 12 semaines puis entretien", ["Marcher plus longtemps", "Force des jambes et du tronc"],
      ["genoux-poitrine", "bascule-bassin", "velo-leger", "pont-fessier", "assis-debout", "dead-bug", "marche-progressive"], None)],
  ["Le vélo et la marche en légère flexion (déambulateur, caddie) sont souvent mieux tolérés.", "Distinguer de l'artérite des jambes (douleur du mollet à la marche soulagée à l'arrêt debout) : avis médical."],
  ["Extensions répétées du dos si elles déclenchent les symptômes de jambe"], "modere", ["nice-ng59"],
  orientation="Diagnostic médical nécessaire (diagnostic différentiel avec l'artériopathie).")

p("cervicalgie-commune", "Cervicalgie commune (douleur de nuque)", "rachis-cervical",
  "Douleur du cou sans cause grave, souvent liée à la posture prolongée, au stress, au sommeil.",
  ["Douleur et raideur de nuque", "Tension des trapèzes", "Parfois maux de tête"],
  "Amélioration en quelques semaines ; tendance aux récidives.",
  RF_RACHIS_C, "oui",
  [ph("Phase aiguë", "0 à 2 semaines", ["Garder le mouvement"],
      ["rotation-cervicale-active", "inclinaison-cervicale-active", "retraction-menton", "roulement-epaules", "respiration-diaphragmatique"], None),
   ph("Renforcement", "2 à 12 semaines", ["Endurance des muscles profonds", "Haut du dos et omoplates"],
      ["flexion-cranio-cervicale", "isometrie-cervicale", "rowing-elastique", "retraction-scapulaire", "extension-thoracique-chaise", "ouverture-livre", "ytw-ventre"], None)],
  ["Bouger le cou normalement, éviter la minerve.", "Le renforcement cervico-scapulaire est le traitement le mieux démontré (JOSPT 2017).",
   "Varier les positions au travail : la « bonne posture » est celle qu'on change souvent."],
  ["Minerve", "Manipulations par une personne non formée"],
  "fort", ["jospt-neck-2017"], ["Torticolis (forme aiguë bloquée)"])

p("cephalee-cervicogenique", "Céphalée d'origine cervicale", "rachis-cervical",
  "Mal de tête d'un seul côté, provenant de la nuque.",
  ["Douleur partant de la nuque vers le front d'un côté", "Déclenchée par les positions du cou"],
  "Bonne réponse à l'association renforcement + thérapie manuelle (Jull 2002).",
  RF_RACHIS_C + ["rf-cephalee-alarme"], "apres-avis",
  [ph("Programme", "6 semaines puis entretien", ["Endurance des fléchisseurs profonds", "Contrôle des omoplates"],
      ["flexion-cranio-cervicale", "retraction-menton", "rowing-elastique", "retraction-scapulaire", "etirement-trapeze-superieur", "etirement-elevateur-scapula"], None)],
  ["Diagnostic à confirmer par un médecin : un mal de tête inhabituel n'est pas à auto-traiter."], [], "modere", ["jull-2002", "jospt-neck-2017"],
  orientation="Tout mal de tête brutal, nouveau après 50 ans, ou avec signes neurologiques = urgence médicale.")

p("cervicalgie-radiculaire", "Névralgie cervico-brachiale (douleur cou + bras)", "rachis-cervical",
  "Irritation d'une racine nerveuse cervicale, douleur descendant dans le bras.",
  ["Douleur dans le bras, parfois jusqu'aux doigts", "Fourmillements", "Douleur augmentée en penchant la tête du côté douloureux"],
  "Amélioration en 4 à 12 semaines dans la majorité des cas.",
  RF_RACHIS_C, "apres-avis",
  [ph("Programme", "0 à 12 semaines", ["Soulager", "Mobiliser", "Renforcer"],
      ["retraction-menton", "glissement-nerf-median", "flexion-cranio-cervicale", "retraction-scapulaire", "rowing-elastique"], None)],
  ["Surveiller force et sensibilité de la main."], ["Étirements cervicaux forcés du côté douloureux"], "modere", ["jospt-neck-2017"],
  orientation="Avis médical initial recommandé.")

p("douleur-posturale-bureau", "Douleurs liées au travail sur écran (nuque, haut du dos)", "rachis-thoracique",
  "Inconfort lié aux positions assises prolongées.",
  ["Raideur du haut du dos et de la nuque en fin de journée"],
  "Bonne réponse aux pauses actives et au renforcement.",
  RF_RACHIS_C, "oui",
  [ph("Pauses actives", "Tous les jours", ["Varier les positions"],
      ["roulement-epaules", "retraction-menton", "extension-thoracique-chaise", "retraction-scapulaire", "etirement-trapeze-superieur", "etirement-flechisseurs-hanche"], None),
   ph("Renforcement", "2 à 3 fois/semaine", ["Endurance du haut du dos"],
      ["rowing-elastique", "face-pull", "ytw-ventre", "ouverture-livre", "rouleau-thoracique", "gainage-ventral"], None)],
  ["Une pause toutes les 30 à 60 minutes est plus utile qu'une posture « parfaite » tenue longtemps.", "Écran à hauteur des yeux, avant-bras soutenus."],
  [], "faible", ["jospt-neck-2017", "oms-activite-2020"])

# ================================================================ ÉPAULE
p("tendinopathie-coiffe", "Tendinopathie de la coiffe des rotateurs (douleur d'épaule liée à la coiffe)", "epaule",
  "Douleur d'épaule à l'élévation du bras, liée à la surcharge des tendons de la coiffe. Remplace la notion de « conflit sous-acromial ».",
  ["Douleur sur le côté du bras en levant le bras (arc douloureux)", "Douleur la nuit couché sur l'épaule", "Force conservée ou un peu diminuée"],
  "Les exercices donnent des résultats équivalents à la chirurgie de décompression (Beard 2018, CSAW).",
  RF_MEMBRE + ["rf-thoracique-cardiaque", "rf-cancer"], "oui",
  [ph("Calmer", "0 à 2 semaines", ["Réduire la charge irritante sans immobiliser"],
      ["pendule-codman", "isometrie-rotation-externe", "retraction-scapulaire", "glissement-mur"], "Douleur nocturne en baisse"),
   ph("Renforcer", "2 à 12 semaines", ["Charge progressive de la coiffe et des omoplates"],
      ["rotation-externe-elastique", "rotation-interne-elastique", "rotation-externe-allonge-cote", "elevation-plan-scapula", "rowing-elastique", "pompe-mur-plus", "ytw-ventre"],
      "Élévation complète peu douloureuse, force symétrique"),
   ph("Retour aux activités", "12 semaines et plus", ["Gestes au-dessus de la tête, sport"],
      ["developpe-epaules", "face-pull", "rotation-externe-90-abduction"], None)],
  ["Douleur pendant l'exercice acceptable jusqu'à 3 à 5/10 si elle ne dure pas au-delà du lendemain.", "Durée minimale : 12 semaines.",
   "Une infiltration peut soulager à court terme mais ne remplace pas l'exercice."],
  ["Immobilisation prolongée", "Répéter des gestes au-dessus de la tête très douloureux"],
  "fort", ["lewis-2016-rcrsp", "littlewood-2016", "beard-2018-csaw"], ["Conflit sous-acromial", "Bursite sous-acromiale", "Tendinite de l'épaule"])

p("rupture-coiffe-degenerative", "Rupture dégénérative de la coiffe (après 60 ans)", "epaule",
  "Rupture progressive d'un tendon de la coiffe liée à l'âge, souvent bien tolérée.",
  ["Faiblesse pour lever le bras", "Douleur variable"],
  "Beaucoup de ruptures dégénératives répondent bien au renforcement ; la chirurgie se discute surtout chez les actifs ou en cas de rupture traumatique.",
  RF_MEMBRE, "apres-avis",
  [ph("Renforcement", "12 semaines", ["Compenser par le deltoïde et les autres muscles de la coiffe"],
      ["flexion-baton-allonge", "glissement-mur", "rotation-externe-elastique", "elevation-plan-scapula", "pompe-mur-plus", "rowing-elastique"], None)],
  ["Une perte brutale de force après un traumatisme (chute) impose un avis rapide (réparation chirurgicale plus efficace tôt)."], [],
  "modere", ["lewis-2016-rcrsp"], orientation="Diagnostic par médecin (échographie ou IRM).")

p("capsulite-retractile", "Capsulite rétractile (épaule gelée)", "epaule",
  "Inflammation puis rétraction de la capsule de l'épaule, avec perte importante de mobilité, surtout en rotation externe.",
  ["Douleur intense surtout la nuit (phase 1)", "Raideur majeure (phase 2)", "Fréquente entre 40 et 60 ans, chez les diabétiques"],
  "Guérison spontanée lente, souvent 1 à 3 ans. Phases : douloureuse, raide, récupération.",
  RF_MEMBRE, "apres-avis",
  [ph("Phase douloureuse", "Variable (2 à 9 mois)", ["Soulager", "Mobiliser sans forcer"],
      ["pendule-codman", "flexion-baton-allonge", "rotation-externe-baton", "retraction-scapulaire"], None),
   ph("Phase raide puis récupération", "Plusieurs mois", ["Regagner l'amplitude", "Renforcer"],
      ["glissement-mur", "rotation-externe-baton", "etirement-transversal-epaule", "rotation-externe-elastique", "elevation-plan-scapula"], None)],
  ["En phase douloureuse, forcer aggrave : rester sous le seuil de douleur forte.", "Une infiltration par le médecin peut aider en phase douloureuse."],
  ["Étirements violents en phase inflammatoire"], "modere", ["kelley-2013-capsulite"], ["Épaule gelée", "Frozen shoulder"],
  "Diagnostic médical nécessaire.")

p("instabilite-epaule", "Instabilité d'épaule / suites de luxation", "epaule",
  "Épaule qui se déboîte ou donne l'impression de sortir, souvent après une luxation.",
  ["Appréhension bras levé et tourné en arrière", "Sensation d'épaule qui glisse"],
  "Risque de récidive élevé chez le jeune sportif ; chirurgie parfois proposée.",
  RF_MEMBRE + ["rf-luxation-deformation"], "non",
  [ph("Contrôle", "0 à 6 semaines", ["Stabilité active"], ["retraction-scapulaire", "isometrie-rotation-externe", "rotation-interne-elastique", "pompe-mur-plus"], None),
   ph("Renforcement", "6 à 12 semaines", ["Force dans des positions progressivement plus exposées"],
      ["rotation-externe-elastique", "rotation-externe-allonge-cote", "rowing-elastique", "elevation-plan-scapula", "rotation-externe-90-abduction"], None)],
  ["Une luxation se fait réduire aux urgences (ne pas la remettre soi-même)."], ["Position armée du lancer avant stabilisation"],
  "modere", ["lewis-2016-rcrsp"], orientation="Rééducation encadrée par un kinésithérapeute.")

p("post-op-epaule", "Après chirurgie de l'épaule (coiffe, butée, prothèse)", "epaule",
  "Rééducation qui dépend strictement du protocole du chirurgien (délais de cicatrisation du tendon).",
  ["Attelle souvent 3 à 6 semaines"], "Récupération sur 6 à 12 mois.",
  ["rf-post-op-infection", "rf-phlebite"], "non",
  [ph("Protection", "0 à 6 semaines", ["Respecter la cicatrisation"], ["pendule-codman"], "Selon chirurgien"),
   ph("Mobilité", "6 à 12 semaines", ["Amplitude"], ["flexion-baton-allonge", "glissement-mur", "rotation-externe-baton"], "Selon chirurgien"),
   ph("Renforcement", "12 semaines et plus", ["Force"], ["rotation-externe-elastique", "rotation-interne-elastique", "elevation-plan-scapula", "rowing-elastique"], None)],
  ["L'application ne doit proposer que le contenu validé pour la phase indiquée par l'équipe soignante."], ["Charger le bras opéré avant autorisation"],
  "consensus", [], orientation="Protocole du chirurgien obligatoire.")

# ================================================================ COUDE / POIGNET / MAIN
p("epicondylalgie-laterale", "Épicondylalgie latérale (« tennis elbow »)", "coude",
  "Tendinopathie des extenseurs du poignet à leur insertion sur le coude (côté extérieur).",
  ["Douleur à l'extérieur du coude en saisissant, portant un sac, serrant la main", "Fréquente entre 35 et 55 ans, pas seulement chez les joueurs de tennis"],
  "Souvent 6 à 12 mois sans traitement ; l'exercice accélère la récupération. Les infiltrations de corticoïdes aggravent le résultat à long terme.",
  RF_MEMBRE, "oui",
  [ph("Calmer", "0 à 2 semaines", ["Adapter les gestes (prise paume vers le haut)"], ["isometrie-extenseurs-poignet", "etirement-extenseurs-poignet"], None),
   ph("Renforcer", "2 à 12 semaines", ["Charge progressive"],
      ["extension-poignet-excentrique", "torsion-barre-flexible", "prono-supination", "serrage-balle", "rowing-elastique"], None)],
  ["Douleur jusqu'à 4/10 acceptée pendant l'exercice.", "Un bracelet (orthèse) peut aider à court terme.", "Durée minimale : 3 mois."],
  ["Infiltrations de corticoïdes répétées", "Repos complet prolongé"], "modere", ["coombes-2015", "cullinane-2014", "tyler-2010"],
  ["Tennis elbow", "Épicondylite"])

p("epicondylalgie-mediale", "Épicondylalgie médiale (« golfer's elbow »)", "coude",
  "Tendinopathie des fléchisseurs à l'intérieur du coude.",
  ["Douleur à l'intérieur du coude en serrant, en fléchissant le poignet"], "Comparable à l'épicondylalgie latérale.",
  RF_MEMBRE, "oui",
  [ph("Programme", "12 semaines", ["Charge progressive"], ["flexion-poignet-excentrique", "prono-supination", "serrage-balle"], None)],
  ["Fourmillements des 4e et 5e doigts : penser au nerf ulnaire, avis médical."], [], "faible", ["coombes-2015"], ["Épitrochléite"])

p("canal-carpien", "Syndrome du canal carpien", "poignet",
  "Compression du nerf médian au poignet.",
  ["Fourmillements du pouce, de l'index et du majeur, souvent la nuit", "Maladresse", "Soulagement en secouant la main"],
  "Formes légères : attelle de nuit + exercices. Formes avec perte de force ou atrophie : chirurgie.",
  ["rf-deficit-neuro-progressif"], "apres-avis",
  [ph("Programme", "6 à 12 semaines", ["Mobiliser tendons et nerf"], ["glissement-tendons-doigts", "glissement-nerf-median"], None)],
  ["Attelle de poignet en position neutre la nuit.", "Diagnostic confirmé par électromyogramme si besoin."], ["Positions prolongées poignet très fléchi"],
  "faible", ["has-canal-carpien"], orientation="Avis médical si faiblesse du pouce ou fourmillements permanents.")

p("de-quervain", "Ténosynovite de De Quervain", "poignet",
  "Inflammation des tendons du pouce au bord du poignet.",
  ["Douleur au bord du poignet côté pouce", "Fréquente chez les jeunes parents (porter le bébé)"], "Attelle + adaptation des gestes ; infiltration efficace si échec.",
  RF_MEMBRE, "apres-avis",
  [ph("Repos relatif", "0 à 3 semaines", ["Attelle"], ["glissement-tendons-doigts"], None),
   ph("Reprise", "3 à 8 semaines", ["Renforcement doux"], ["deviation-ulnaire-pouce", "serrage-balle"], None)],
  ["Porter le bébé avec les avant-bras plutôt qu'avec les pouces écartés."], [], "faible", [])

# ================================================================ HANCHE / AINE
p("tendinopathie-fessiers", "Tendinopathie des moyen et petit fessiers (douleur du grand trochanter)", "hanche",
  "Douleur sur le côté de la hanche, fréquente chez les femmes après 40 ans.",
  ["Douleur couché sur le côté", "Douleur en montant les escaliers, debout sur une jambe", "Douleur au toucher du côté de la hanche"],
  "L'éducation + exercice fait mieux que l'infiltration à 1 an (essai LEAP, Mellor 2018).",
  RF_MEMBRE, "oui",
  [ph("Calmer", "0 à 2 semaines", ["Réduire la compression du tendon"], ["isometrie-abduction-hanche", "pont-fessier"], None),
   ph("Renforcer", "2 à 12 semaines", ["Force des fessiers en charge"],
      ["coquillage", "abduction-hanche-allonge", "assis-debout", "montee-marche", "marche-laterale-elastique", "pont-fessier-unipodal"], None)],
  ["Éviter de croiser les jambes et de se tenir « hanché » sur une jambe.", "Couché sur le côté : coussin entre les genoux.",
   "Pas d'étirement de la face externe de la hanche (comprime le tendon)."],
  ["Étirements de la bandelette ilio-tibiale", "Assis jambes croisées"], "fort", ["mellor-2018-leap"], ["Bursite trochantérienne", "Syndrome douloureux du grand trochanter"])

p("coxarthrose", "Arthrose de la hanche (coxarthrose)", "hanche",
  "Usure du cartilage de la hanche.",
  ["Douleur de l'aine ou de la cuisse à la marche", "Raideur (mettre ses chaussettes)", "Après 50 ans le plus souvent"],
  "Évolution lente ; l'exercice améliore douleur et fonction. Prothèse si handicap important.",
  RF_MEMBRE + ["rf-osteonecrose"], "oui",
  [ph("Programme", "12 semaines puis à vie", ["Force", "Mobilité", "Endurance"],
      ["velo-leger", "marche-progressive", "pont-fessier", "abduction-hanche-allonge", "assis-debout", "montee-marche", "etirement-flechisseurs-hanche", "equilibre-unipodal"], None)],
  ["L'exercice est le traitement de première intention (HAS fiche APS arthrose).", "Perte de poids si surpoids.", "Une canne du côté opposé soulage."],
  ["Inactivité"], "fort", ["has-arthrose-aps-2022", "glad-2017"])

p("douleur-aine-sportif", "Douleur d'aine du sportif (pubalgie, adducteurs)", "aine",
  "Douleurs liées aux adducteurs, au pubis ou au canal inguinal (classification de Doha).",
  ["Douleur à l'intérieur de l'aine en frappant, en changeant de direction", "Sports : football, hockey, rugby"],
  "Bonne réponse au renforcement progressif des adducteurs ; prévention efficace (Copenhagen).",
  RF_MEMBRE + ["rf-hernie-inguinale"], "apres-avis",
  [ph("Calmer", "0 à 2 semaines", ["Charge isométrique"], ["isometrie-adducteurs-ballon", "pont-fessier", "dead-bug"], None),
   ph("Renforcer", "2 à 8 semaines", ["Force des adducteurs et du tronc"], ["adducteurs-copenhague", "gainage-lateral", "fente-avant", "marche-laterale-elastique"], None),
   ph("Réathlétisation", "6 semaines et plus", ["Gestes du sport"], ["course-reprise", "changements-direction"], None)],
  ["Prévention : Copenhagen 2 à 3 fois/semaine en présaison, 1 fois en saison."], [], "modere", ["doha-2015", "haroy-2019"], ["Pubalgie"],
  "Avis médical pour éliminer hernie, fracture de fatigue, pathologie de hanche (conflit).")

p("conflit-femoro-acetabulaire", "Conflit fémoro-acétabulaire (douleur de hanche du jeune adulte)", "hanche",
  "Contact anormal entre la tête du fémur et le cotyle, douleur à la flexion-rotation.",
  ["Douleur au pli de l'aine en position assise prolongée, en flexion profonde", "15 à 45 ans, sportifs"],
  "Kinésithérapie en première intention ; chirurgie arthroscopique dans certains cas.",
  RF_MEMBRE, "apres-avis",
  [ph("Programme", "12 semaines", ["Contrôle et force de hanche et du tronc"],
      ["pont-fessier", "coquillage", "abduction-hanche-allonge", "dead-bug", "gainage-lateral", "mini-squat", "equilibre-unipodal"], None)],
  ["Éviter les flexions profondes douloureuses (squat très bas) pendant la rééducation."], ["Étirements forcés en flexion-rotation interne"],
  "modere", ["warwick-2016-fai"], orientation="Diagnostic médical (radiographie).")

p("prothese-hanche", "Après prothèse totale de hanche", "hanche",
  "Rééducation après remplacement articulaire de hanche.",
  ["Lever le jour même ou le lendemain le plus souvent"], "Marche sans aide en 4 à 8 semaines, récupération complète en 3 à 6 mois.",
  ["rf-post-op-infection", "rf-phlebite", "rf-embolie", "rf-luxation-deformation"], "non",
  [ph("Précoce", "0 à 6 semaines", ["Marcher", "Activer les muscles"], ["contraction-quadriceps", "pont-fessier", "assis-debout", "marche-progressive"], "Selon équipe"),
   ph("Renforcement", "6 à 12 semaines", ["Force et équilibre"], ["abduction-hanche-allonge", "montee-marche", "mini-squat", "equilibre-unipodal", "velo-leger"], None)],
  ["Précautions anti-luxation selon la voie d'abord (postérieure : éviter flexion > 90°, croiser les jambes, rotation interne).", "Bas de contention et anticoagulant selon prescription."],
  ["Flexion + adduction + rotation interne (voie postérieure)"], "consensus", ["has-rehab-pth-ptg-2008"], ["PTH"], "Protocole de l'équipe chirurgicale.")

# ================================================================ GENOU
p("syndrome-femoro-patellaire", "Syndrome douloureux fémoro-patellaire (douleur autour de la rotule)", "genou",
  "Douleur à l'avant du genou, très fréquente chez les adolescents et coureurs.",
  ["Douleur à l'avant du genou en descendant les escaliers, accroupi, assis longtemps (signe du cinéma)"],
  "Amélioration avec renforcement hanche + genou ; parfois persistante sur des années si non traitée.",
  RF_MEMBRE + ["rf-enfant-boiterie"], "oui",
  [ph("Calmer", "0 à 2 semaines", ["Réduire les activités déclenchantes"], ["chaise-murale", "pont-fessier", "coquillage", "contraction-quadriceps"], None),
   ph("Renforcer", "2 à 12 semaines", ["Hanche et genou combinés"],
      ["abduction-hanche-allonge", "marche-laterale-elastique", "extension-genou-assis", "mini-squat", "montee-marche", "descente-marche", "fente-avant"], None),
   ph("Retour au sport", "8 semaines et plus", ["Course, sauts"], ["course-reprise", "sauts-progressifs"], None)],
  ["Le renforcement combiné hanche + genou est recommandé (consensus 2018).", "Les semelles orthopédiques préfabriquées peuvent soulager à court terme.", "Taping rotulien possible à court terme."],
  ["Arrêter totalement le sport si une adaptation suffit"], "fort", ["crossley-2018-sfp", "crossley-2016-sfp"], ["Syndrome rotulien", "Genou du coureur"])

p("tendinopathie-rotulienne", "Tendinopathie rotulienne (« jumper's knee »)", "genou",
  "Tendinopathie du tendon sous la rotule chez les sportifs de saut.",
  ["Douleur localisée juste sous la rotule", "Douleur au début de l'effort, qui peut s'estomper à chaud puis revenir"],
  "Guérison lente (3 à 6 mois ou plus).",
  RF_MEMBRE, "oui",
  [ph("Isométrie", "0 à 4 semaines", ["Soulager, maintenir la charge"], ["leg-extension-isometrie", "chaise-murale", "squat-espagnol"], "Douleur ≤ 3/10 au squat unipodal"),
   ph("Renforcement isotonique", "4 à 12 semaines", ["Force lourde et lente"], ["presse-heavy-slow", "squat-decline", "fente-bulgare", "extension-genou-assis"], None),
   ph("Stockage d'énergie", "8 semaines et plus", ["Sauts progressifs"], ["sauts-pogo", "sauts-progressifs"], None),
   ph("Retour au sport", "12 semaines et plus", ["Sport spécifique"], ["changements-direction"], None)],
  ["Suivre la douleur du lendemain (test du squat unipodal chaque matin).", "Le HSR (lourd et lent) a de meilleurs résultats à 6 mois que l'excentrique seul (Kongsgaard 2009)."],
  ["Repos complet", "Infiltrations de corticoïdes"], "modere", ["malliaras-2015", "kongsgaard-2009", "rio-2015"], ["Jumper's knee", "Tendinite rotulienne"])

p("gonarthrose", "Arthrose du genou (gonarthrose)", "genou",
  "Usure du cartilage du genou.",
  ["Douleur à la marche, aux escaliers", "Raideur matinale courte (moins de 30 min)", "Après 50 ans le plus souvent"],
  "L'exercice réduit la douleur autant que les anti-inflammatoires, sans effets secondaires (Cochrane).",
  RF_MEMBRE, "oui",
  [ph("Programme", "12 semaines puis à vie", ["Force du quadriceps", "Endurance", "Équilibre"],
      ["contraction-quadriceps", "elevation-jambe-tendue", "extension-genou-assis", "assis-debout", "mini-squat", "montee-marche", "velo-leger", "marche-progressive", "equilibre-unipodal"], None)],
  ["Toute activité est bénéfique ; douleur jusqu'à 5/10 acceptable si elle revient au niveau habituel en 24 h.", "Perdre 5 à 10 % du poids réduit nettement la douleur en cas de surpoids.",
   "Le programme GLA:D (éducation + exercice) réduit la douleur d'environ un quart."],
  ["Arthroscopie de « nettoyage » (non recommandée)", "Inactivité"], "fort", ["has-arthrose-aps-2022", "cochrane-gonarthrose-2015", "glad-2017"])

p("rupture-lca", "Rupture du ligament croisé antérieur (avec ou sans chirurgie)", "genou",
  "Rupture du LCA, souvent lors d'un pivot ou d'une réception de saut.",
  ["Craquement, gonflement rapide, genou qui « lâche »"],
  "Retour au sport pivot rarement avant 9 mois ; le risque de récidive baisse de 51 % par mois de délai jusqu'à 9 mois (Grindem 2016).",
  ["rf-traumatisme-fracture", "rf-genou-bloque", "rf-phlebite", "rf-post-op-infection"], "non",
  [ph("Phase 1 : récupération précoce", "0 à 2 semaines (après chirurgie)", ["Extension complète", "Contrôler le gonflement", "Activer le quadriceps"],
      ["extension-genou-passive", "contraction-quadriceps", "elevation-jambe-tendue", "glissement-talon"],
      "Extension complète, quadriceps actif sans déficit, marche sans boiterie"),
   ph("Phase 2 : renforcement", "2 à 12 semaines", ["Force", "Proprioception"],
      ["mini-squat", "extension-terminale-elastique", "pont-fessier", "montee-marche", "equilibre-unipodal", "velo-leger", "extension-genou-assis"],
      "Force du quadriceps ≥ 70 % du côté sain, pas d'épanchement"),
   ph("Phase 3 : course et pliométrie", "3 à 6 mois", ["Course", "Sauts"],
      ["squat", "fente-avant", "descente-marche", "equilibre-surface-instable", "star-excursion", "course-reprise", "sauts-progressifs"],
      "Force ≥ 80 %, sauts symétriques"),
   ph("Phase 4 : retour au sport", "9 mois minimum pour les sports pivots", ["Sport spécifique, prévention"],
      ["changements-direction", "fente-bulgare", "nordic-ischio"],
      "Force du quadriceps et ischio-jambiers ≥ 90 % (souvent visé 100 %), hop tests ≥ 90 %, confiance psychologique (ACL-RSI), au moins 9 mois")],
  ["Le contenu de chaque phase doit suivre le protocole du chirurgien et du kiné.", "Certaines personnes peu sportives vivent bien sans chirurgie après une rééducation bien menée (KANON).",
   "Les critères de reprise sont multiples (force, sauts, psychologie, temps) ; aucun test seul ne suffit."],
  ["Reprise des sports pivots avant 9 mois", "Reprise basée seulement sur le temps"], "fort",
  ["has-lca-2008", "kotsifaki-2023-lca", "grindem-2016", "ardern-2016"], ["LCA", "Ligamentoplastie"], "Rééducation encadrée obligatoire.")

p("lesion-meniscale", "Lésion méniscale (dégénérative ou traumatique)", "genou",
  "Lésion du ménisque. Les lésions dégénératives (après 40 ans) se traitent d'abord par la rééducation.",
  ["Douleur sur l'interligne du genou", "Gêne accroupi", "Parfois blocage (urgence relative si genou bloqué)"],
  "Pour les lésions dégénératives, l'exercice fait aussi bien que l'arthroscopie (Kise 2016).",
  RF_MEMBRE + ["rf-genou-bloque"], "apres-avis",
  [ph("Programme", "12 semaines", ["Force et contrôle"],
      ["contraction-quadriceps", "extension-genou-assis", "mini-squat", "pont-fessier", "montee-marche", "velo-leger", "equilibre-unipodal"], None)],
  ["Un genou bloqué (impossible de tendre) nécessite un avis rapide."], ["Accroupissements profonds en charge au début"],
  "fort", ["kise-2016"], orientation="Avis médical pour les lésions traumatiques du sujet jeune.")

p("syndrome-bandelette", "Syndrome de la bandelette ilio-tibiale (« genou du coureur »)", "genou",
  "Douleur sur le côté extérieur du genou chez le coureur ou le cycliste.",
  ["Douleur extérieur du genou apparaissant toujours après la même distance", "Aggravée en descente"],
  "Bonne réponse à la réduction de charge et au renforcement de hanche.",
  RF_MEMBRE, "oui",
  [ph("Réduire la charge", "0 à 2 semaines", ["Diminuer distance et descentes"], ["coquillage", "pont-fessier", "rouleau-bandelette"], None),
   ph("Renforcer et reprendre", "2 à 8 semaines", ["Force de hanche, reprise progressive"],
      ["abduction-hanche-allonge", "marche-laterale-elastique", "pont-fessier-unipodal", "descente-marche", "course-reprise"], None)],
  ["Augmenter la cadence de course de 5 à 10 % peut réduire la charge."], [], "faible", [], ["Syndrome de l'essuie-glace"])

p("prothese-genou", "Après prothèse totale de genou", "genou",
  "Rééducation après remplacement articulaire du genou.",
  ["Gonflement et raideur importants les premières semaines"], "Récupération 6 à 12 mois. Objectif flexion ≥ 110°, extension complète.",
  ["rf-post-op-infection", "rf-phlebite", "rf-embolie"], "non",
  [ph("Précoce", "0 à 6 semaines", ["Extension complète", "Flexion progressive", "Marche"],
      ["extension-genou-passive", "contraction-quadriceps", "elevation-jambe-tendue", "glissement-talon", "assis-debout", "marche-progressive"], "Flexion ≥ 90°"),
   ph("Renforcement", "6 à 12 semaines", ["Force, escaliers"], ["velo-leger", "mini-squat", "montee-marche", "extension-genou-assis", "equilibre-unipodal"], None)],
  ["Glaçage et surélévation contre le gonflement.", "L'extension complète précoce est prioritaire."], ["Coussin sous le genou au repos"],
  "consensus", ["has-rehab-pth-ptg-2008"], ["PTG"], "Protocole de l'équipe chirurgicale.")

p("osgood-schlatter", "Maladie d'Osgood-Schlatter (adolescent)", "genou",
  "Irritation de l'insertion du tendon rotulien sur le tibia en croissance.",
  ["Bosse douloureuse sous le genou chez l'enfant de 10 à 15 ans sportif"], "Disparaît en fin de croissance ; gestion de la charge.",
  ["rf-enfant-boiterie", "rf-traumatisme-fracture"], "apres-avis",
  [ph("Gestion de charge", "Selon douleur", ["Adapter le sport, garder une activité"], ["chaise-murale", "pont-fessier", "etirement-quadriceps", "coquillage"], None)],
  ["Enfant : diagnostic médical d'abord.", "Douleur de genou chez un enfant ou adolescent : penser à la hanche (épiphysiolyse)."], [],
  "faible", [], orientation="Avis médical chez l'enfant.")

# ================================================================ CHEVILLE / PIED / JAMBE
p("entorse-cheville", "Entorse latérale de cheville", "cheville",
  "Étirement ou rupture des ligaments externes de la cheville.",
  ["Torsion du pied vers l'intérieur", "Gonflement et hématome sur le côté extérieur"],
  "Reprise des activités en 1 à 6 semaines selon gravité ; jusqu'à 40 % de douleurs ou instabilité résiduelles sans rééducation.",
  ["rf-traumatisme-fracture", "rf-rupture-tendon", "rf-syndrome-loges"], "oui",
  [ph("Protection (PEACE)", "0 à 3 jours", ["Protéger, surélever, comprimer"], ["alphabet-cheville", "contraction-quadriceps"], "Appui possible"),
   ph("Mobilité et charge (LOVE)", "3 jours à 3 semaines", ["Marche, mobilité, force"],
      ["flexion-dorsale-genou-mur", "eversion-elastique", "inversion-elastique", "flexion-plantaire-elastique", "montee-pointes-bipodal", "equilibre-unipodal"], "Marche normale"),
   ph("Proprioception et retour au sport", "3 à 12 semaines", ["Prévenir la récidive"],
      ["equilibre-yeux-fermes", "equilibre-surface-instable", "star-excursion", "montee-pointes-unipodal", "sauts-pogo", "sauts-progressifs", "course-reprise", "changements-direction"], None)],
  ["Règles d'Ottawa : radio si impossible de faire 4 pas ou douleur osseuse sur les malléoles ou la base du 5e métatarsien.",
   "Le travail proprioceptif réduit le risque de récidive d'environ 35 % ; continuer 3 mois.", "Strapping ou chevillère conseillés au retour au sport pendant 6 à 12 mois.",
   "L'immobilisation stricte est réservée aux entorses graves et de courte durée."],
  ["Immobilisation prolongée", "Reprise du sport sans travail d'équilibre"], "fort", ["vuurberg-2018", "jospt-ankle-2021", "peace-love-2020", "ottawa-cheville"])

p("instabilite-chronique-cheville", "Instabilité chronique de cheville", "cheville",
  "Entorses à répétition ou sensation de cheville qui lâche plus d'un an après une entorse.",
  ["Entorses répétées", "Appréhension sur terrain irrégulier"], "La rééducation améliore la stabilité ; chirurgie si échec.",
  ["rf-traumatisme-fracture"], "apres-avis",
  [ph("Programme", "6 à 12 semaines", ["Force et proprioception"],
      ["eversion-elastique", "montee-pointes-unipodal", "equilibre-yeux-fermes", "equilibre-surface-instable", "star-excursion", "sauts-pogo", "sauts-progressifs"], None)],
  [], [], "modere", ["jospt-ankle-2021"])

p("tendinopathie-achille", "Tendinopathie d'Achille (corps du tendon)", "cheville",
  "Douleur et épaississement du tendon d'Achille 2 à 6 cm au-dessus du talon.",
  ["Raideur matinale du tendon", "Douleur au début de la course", "Fréquent chez les coureurs de plus de 35 ans"],
  "Amélioration en 3 à 6 mois avec un programme de charge ; 1 an parfois.",
  ["rf-rupture-tendon", "rf-phlebite", "rf-rhumatisme-inflammatoire"], "oui",
  [ph("Isométrie et réduction de charge", "0 à 2 semaines", ["Soulager"], ["montee-pointes-bipodal", "flexion-plantaire-elastique"], None),
   ph("Renforcement", "2 à 12 semaines", ["Charge lourde progressive"],
      ["montee-pointes-unipodal", "montee-pointes-genou-flechi", "excentrique-achille-marche"], "25 montées unipodales peu douloureuses"),
   ph("Stockage d'énergie et retour à la course", "6 à 12 semaines et plus", ["Pliométrie, course"], ["sauts-pogo", "course-reprise", "sauts-progressifs"], None)],
  ["Modèle de suivi de la douleur (Silbernagel) : douleur ≤ 5/10 pendant, revenue le lendemain matin.", "Alfredson, HSR et Silbernagel donnent des résultats comparables : choisir celui qui sera suivi.",
   "Tendinopathie d'insertion (au talon) : exercices sur sol plat, sans descendre le talon sous l'horizontale.", "Certains antibiotiques (fluoroquinolones) fragilisent le tendon : en parler au médecin."],
  ["Étirements intensifs du mollet en phase douloureuse (insertion)", "Infiltrations de corticoïdes"], "fort",
  ["silbernagel-2007", "alfredson-1998", "beyer-2015", "jospt-achilles-2018"], ["Tendinite d'Achille"])

p("fasciopathie-plantaire", "Fasciopathie plantaire (douleur sous le talon)", "pied",
  "Douleur sous le talon, très fréquente entre 40 et 60 ans et chez les coureurs.",
  ["Douleur vive aux premiers pas du matin ou après être resté assis", "Douleur sous l'avant du talon"],
  "80 à 90 % d'amélioration en 12 mois avec traitement conservateur.",
  ["rf-traumatisme-fracture", "rf-rhumatisme-inflammatoire"], "oui",
  [ph("Programme", "12 semaines", ["Soulager", "Renforcer"],
      ["etirement-fascia-plantaire", "etirement-mollet-gastrocnemien", "etirement-soleaire", "roulement-balle-plante", "montee-pointes-serviette", "short-foot"], None)],
  ["Chaussures amortissantes, éviter de marcher pieds nus sur sol dur au début.", "Orthèses ou talonnettes possibles à court terme.", "Ondes de choc si échec après 3 mois.",
   "Perte de poids si surpoids."],
  ["Infiltrations répétées (risque de rupture du fascia)"], "modere", ["jospt-heel-2023", "rathleff-2015", "digiovanni-2006"], ["Aponévrosite plantaire", "Épine calcanéenne"])

p("periostite-tibiale", "Syndrome de stress tibial médial (« périostite »)", "jambe",
  "Douleur le long du bord interne du tibia chez le coureur.",
  ["Douleur diffuse sur plusieurs cm du bord interne du tibia, à l'effort"],
  "Réduction de charge 2 à 6 semaines puis reprise progressive.",
  ["rf-fracture-fatigue", "rf-syndrome-loges"], "apres-avis",
  [ph("Réduire la charge", "2 à 6 semaines", ["Activités sans impact"], ["velo-leger", "montee-pointes-bipodal", "montee-pointes-genou-flechi", "short-foot"], None),
   ph("Reprise", "6 semaines et plus", ["Course progressive"], ["montee-pointes-unipodal", "sauts-pogo", "course-reprise"], "Pas de douleur osseuse ponctuelle au saut")],
  ["Douleur localisée sur un point précis de l'os et au saut : penser fracture de fatigue (avis médical, imagerie)."], [], "faible", [],
  ["MTSS", "Shin splints"])

p("lesion-mollet", "Lésion musculaire du mollet (« coup de fouet »)", "mollet",
  "Déchirure de fibres musculaires du mollet, souvent le jumeau interne.",
  ["Douleur brutale à l'arrière de la jambe lors d'une accélération", "Hématome"],
  "Retour au sport en 2 à 8 semaines selon gravité.",
  ["rf-rupture-tendon", "rf-phlebite"], "apres-avis",
  [ph("Protection", "0 à 5 jours", ["PEACE"], ["flexion-plantaire-elastique"], "Marche sans boiterie"),
   ph("Renforcement", "1 à 4 semaines", ["Charge progressive"], ["montee-pointes-bipodal", "montee-pointes-unipodal", "montee-pointes-genou-flechi", "etirement-soleaire"], "Montée unipodale complète sans douleur"),
   ph("Retour au sport", "3 à 8 semaines", ["Course, sauts"], ["sauts-pogo", "course-reprise", "sauts-progressifs"], None)],
  ["Différencier d'une phlébite (douleur sans traumatisme, mollet chaud et gonflé) et d'une rupture du tendon d'Achille (test de Thompson)."],
  ["Massage profond et chaleur les premiers jours"], "faible", ["peace-love-2020"], ["Tennis leg"])

# ================================================================ MUSCLE
p("lesion-ischio-jambiers", "Lésion des ischio-jambiers (claquage)", "ischio-jambiers",
  "Déchirure musculaire à l'arrière de la cuisse, fréquente en sprint.",
  ["Douleur brutale à l'arrière de la cuisse en sprint ou en grand écart", "Parfois hématome"],
  "Retour au sport de 2 à 12 semaines selon la gravité ; récidive fréquente (12 à 30 %).",
  ["rf-rupture-tendon", "rf-phlebite"], "apres-avis",
  [ph("Protection", "0 à 5 jours", ["Charge sans douleur"], ["isometrie-ischio", "marche-progressive", "pont-fessier"], "Marche normale, lever de jambe tendue peu douloureux"),
   ph("Renforcement", "1 à 4 semaines", ["Force excentrique en allongement"], ["extender-askling", "pont-ischio-talon", "glissement-ischio", "souleve-de-terre-roumain"], "Force ≥ 80 %"),
   ph("Réathlétisation", "2 à 8 semaines", ["Course jusqu'au sprint"], ["course-reprise", "nordic-ischio", "sauts-progressifs", "changements-direction"],
      "Sprint à vitesse maximale sans appréhension, force ≥ 90 %")],
  ["Le protocole L d'Askling (exercices en allongement) réduit le délai de retour par rapport au protocole classique.", "Prévention : Nordic hamstring en programme régulier."],
  ["Étirements forcés et massages profonds les premiers jours"], "modere", ["askling-2013", "van-der-horst-2015", "vandyk-2019"], ["Claquage", "Déchirure"],
  "Avis médical si douleur près de la fesse avec gros hématome (arrachement du tendon : chirurgie parfois urgente).")

p("courbatures", "Courbatures (douleurs musculaires d'apparition retardée)", "general",
  "Douleurs musculaires 24 à 72 h après un effort inhabituel, surtout excentrique.",
  ["Muscles raides et sensibles au toucher, pic à 24-48 h"], "Disparaissent en 3 à 7 jours.",
  ["rf-rhabdomyolyse"], "oui",
  [ph("Récupération", "2 à 5 jours", ["Récupération active"], ["marche-progressive", "velo-leger", "rouleau-quadriceps", "rouleau-mollet", "rouleau-ischio"], None)],
  ["Le massage est la méthode la mieux démontrée contre les courbatures (Dupuy 2018) ; les étirements n'ont pas d'effet notable (Cochrane).", "Prévention : augmenter progressivement les nouveaux exercices (effet de répétition)."],
  [], "modere", ["dupuy-2018", "herbert-2011-cochrane"], ["DOMS"])

# ================================================================ PUBLICS SPÉCIFIQUES
p("prevention-chutes-senior", "Prévention des chutes (personnes âgées)", "general",
  "Programmes d'équilibre et de force pour réduire les chutes.",
  ["Peur de tomber", "Chute dans l'année", "Lenteur au lever"], "L'exercice réduit les chutes d'environ 23 % (Cochrane 2019).",
  ["rf-chute-malaise"], "apres-avis",
  [ph("Programme", "Au moins 3 heures/semaine cumulées, durablement", ["Équilibre", "Force des jambes"],
      ["assis-debout", "equilibre-unipodal", "montee-marche", "mini-squat", "montee-pointes-bipodal", "marche-progressive"], None)],
  ["Toujours près d'un appui stable.", "Programmes reconnus : Otago, tai-chi.", "Bilan médical si chutes répétées (médicaments, vue, tension)."],
  [], "fort", ["sherrington-2019", "oms-activite-2020"], orientation="Bilan médical recommandé en cas de chutes répétées.")

p("osteoporose", "Ostéoporose (précautions d'exercice)", "general",
  "Fragilité osseuse ; l'exercice en charge et le renforcement sont recommandés, avec précautions.",
  ["Souvent silencieuse jusqu'à la fracture"], "Le renforcement et l'équilibre réduisent les chutes et peuvent ralentir la perte osseuse.",
  ["rf-osteoporose-fracture"], "apres-avis",
  [ph("Programme", "2 à 3 fois/semaine", ["Force", "Équilibre", "Posture"],
      ["assis-debout", "pont-fessier", "rowing-elastique", "retraction-scapulaire", "equilibre-unipodal", "montee-marche", "marche-progressive"], None)],
  ["Éviter les flexions du tronc chargées et répétées (abdominaux crunch, toucher les orteils) et les torsions forcées."],
  ["Flexion du tronc chargée", "Rouleau sur le dos", "Torsions forcées"], "modere", ["giangregorio-2014"], orientation="Programme validé par un professionnel.")

p("grossesse-post-partum", "Grossesse et post-partum (précautions)", "general",
  "L'activité physique est recommandée pendant la grossesse sans complication ; la reprise post-partum se fait après bilan.",
  [], "", ["rf-grossesse"], "apres-avis",
  [ph("Grossesse sans complication", "150 min/semaine d'activité modérée", ["Rester actif"], ["marche-progressive", "velo-leger", "respiration-diaphragmatique", "pont-fessier", "chat-vache"], None),
   ph("Post-partum", "Après la visite post-natale", ["Rééducation périnéale puis abdominale"], ["respiration-diaphragmatique", "bascule-bassin", "dead-bug"], None)],
  ["Rééducation du périnée avant la reprise des sports à impact (sage-femme ou kiné).", "Diastasis : exercices adaptés avec un professionnel."],
  ["Sports de contact ou à risque de chute", "Course avant rééducation périnéale"], "fort", ["oms-activite-2020", "acog-2020"],
  orientation="Avis de la sage-femme ou du médecin.")
