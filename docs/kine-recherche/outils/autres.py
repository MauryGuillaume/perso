# -*- coding: utf-8 -*-
# urgence : "urgence-15" (appeler le 15 / 112), "urgences" (aller aux urgences le jour même),
#           "medecin-rapide" (consulter sous 24-48 h), "medecin" (consulter avant de poursuivre)
RF = []
def rf(id, nom, signes, urgence, conduite, zones):
    RF.append({"id": id, "nom": nom, "signes": signes, "niveau_urgence": urgence, "conduite_a_tenir": conduite, "zones": zones})

rf("rf-queue-cheval", "Syndrome de la queue de cheval", [
   "Difficulté à uriner ou rétention, fuites urinaires ou fécales nouvelles",
   "Engourdissement de la zone génitale, de l'anus ou de l'intérieur des cuisses (zone de la selle)",
   "Sciatique des deux côtés", "Troubles sexuels nouveaux"], "urgences",
   "Urgence chirurgicale : aller aux urgences immédiatement. Ne pas faire d'exercice.", ["rachis-lombaire"])
rf("rf-deficit-neuro-progressif", "Déficit neurologique qui s'aggrave", [
   "Faiblesse qui progresse (pied qui tombe, main qui lâche)", "Engourdissement qui s'étend",
   "Douleur de sciatique hyperalgique résistante aux antalgiques"], "medecin-rapide",
   "Consulter un médecin sous 24 h ; urgences si la faiblesse est importante ou brutale.", ["rachis-lombaire", "rachis-cervical"])
rf("rf-cancer", "Suspicion de cause tumorale", [
   "Antécédent de cancer", "Perte de poids inexpliquée", "Douleur constante, non soulagée par le repos, qui réveille la nuit",
   "Âge de début supérieur à 50 ans"], "medecin-rapide", "Consulter un médecin rapidement avant toute rééducation.", ["general"])
rf("rf-infection-fievre", "Suspicion d'infection (spondylodiscite, abcès)", [
   "Fièvre ou frissons avec douleur du dos ou du cou", "Immunodépression, drogue intraveineuse, infection récente, chirurgie récente"],
   "urgences", "Consultation médicale en urgence.", ["rachis-lombaire", "rachis-cervical"])
rf("rf-traumatisme-fracture", "Suspicion de fracture", [
   "Traumatisme violent (chute de hauteur, accident)", "Chute même banale chez une personne âgée ou ostéoporotique",
   "Impossible de faire 4 pas juste après le traumatisme et aux urgences (règles d'Ottawa)",
   "Douleur à la pression d'un os précis", "Déformation"], "urgences", "Radiographie : consulter aux urgences ou chez le médecin le jour même.", ["general"])
rf("rf-douleur-nocturne-non-mecanique", "Douleur non mécanique", [
   "Douleur présente au repos et la nuit, qui ne varie pas avec les positions"], "medecin",
   "Avis médical avant de commencer un programme.", ["general"])
rf("rf-perte-poids", "Altération de l'état général", ["Perte de poids inexpliquée", "Fatigue importante", "Sueurs nocturnes"],
   "medecin-rapide", "Avis médical rapide.", ["general"])
rf("rf-rhumatisme-inflammatoire", "Rhumatisme inflammatoire (spondyloarthrite, polyarthrite)", [
   "Raideur matinale de plus de 30 à 60 minutes", "Douleur nocturne de la deuxième moitié de nuit, améliorée par le mouvement",
   "Début avant 45 ans", "Douleur des fesses en bascule", "Plusieurs articulations gonflées", "Psoriasis, maladie inflammatoire de l'intestin, uvéite"],
   "medecin", "Avis médical (rhumatologue) : traitement spécifique ; l'exercice reste utile ensuite.", ["rachis-lombaire", "general"])
rf("rf-anevrisme-aorte", "Anévrisme de l'aorte abdominale", [
   "Douleur lombaire ou abdominale brutale et intense chez un homme de plus de 60 ans, fumeur", "Masse battante dans le ventre", "Malaise"],
   "urgence-15", "Appeler le 15 (ou 112).", ["rachis-lombaire"])
rf("rf-osteoporose-fracture", "Tassement vertébral ostéoporotique", [
   "Douleur dorsale ou lombaire brutale après un effort minime chez une personne âgée", "Corticoïdes au long cours", "Perte de taille"],
   "medecin-rapide", "Avis médical et imagerie. Éviter les flexions du tronc.", ["rachis-lombaire", "rachis-thoracique"])
rf("rf-myelopathie-cervicale", "Compression de la moelle cervicale (myélopathie)", [
   "Maladresse des deux mains (boutons, écriture)", "Troubles de la marche, jambes raides ou instables",
   "Décharge électrique dans le dos en penchant la tête en avant (signe de Lhermitte)", "Troubles urinaires"],
   "medecin-rapide", "Consulter rapidement (neurologue ou neurochirurgien). Pas de manipulation.", ["rachis-cervical"])
rf("rf-arteres-cervicales", "Atteinte des artères du cou (dissection) ou AVC", [
   "Vertiges, vision double, difficulté à parler ou à avaler, chute brutale, engourdissement du visage, mouvements oculaires anormaux, nausées",
   "Mal de tête ou de nuque brutal et inhabituel, surtout après un traumatisme ou une manipulation"],
   "urgence-15", "Appeler le 15 immédiatement. Ne pas faire d'exercices du cou.", ["rachis-cervical"])
rf("rf-traumatisme-cervical", "Traumatisme du cou (accident, chute)", [
   "Accident à haute vitesse, chute de plus d'un mètre", "Plus de 65 ans", "Fourmillements des membres", "Impossible de tourner la tête de 45° de chaque côté"],
   "urgences", "Radiographie ou scanner selon les règles canadiennes : urgences.", ["rachis-cervical"])
rf("rf-thoracique-cardiaque", "Douleur d'origine cardiaque ou pulmonaire", [
   "Douleur de poitrine, de bras gauche, de mâchoire ou d'épaule gauche à l'effort", "Essoufflement inhabituel", "Sueurs, malaise",
   "Douleur d'épaule non modifiée par les mouvements de l'épaule"], "urgence-15", "Appeler le 15.", ["epaule", "rachis-thoracique", "rachis-cervical"])
rf("rf-phlebite", "Phlébite (thrombose veineuse profonde)", [
   "Mollet gonflé, chaud, rouge ou douloureux, d'un seul côté", "Après chirurgie, plâtre, immobilisation, long voyage, grossesse, contraception hormonale"],
   "medecin-rapide", "Consulter le jour même. Ne pas masser. Urgence si essoufflement (embolie).", ["mollet", "general"])
rf("rf-embolie", "Embolie pulmonaire", ["Essoufflement brutal", "Douleur de poitrine en respirant", "Crachats de sang", "Malaise"],
   "urgence-15", "Appeler le 15.", ["general"])
rf("rf-syndrome-loges", "Syndrome des loges", [
   "Douleur très intense de la jambe ou de l'avant-bras après traumatisme ou plâtre, disproportionnée", "Douleur à l'étirement passif des orteils ou doigts",
   "Jambe tendue et dure, fourmillements"], "urgences", "Urgences immédiatement (forme aiguë). Forme d'effort chronique : avis médical.", ["jambe", "general"])
rf("rf-rupture-tendon", "Rupture de tendon", [
   "Claquement avec impression de coup de pied dans le mollet (Achille)", "Impossible de monter sur la pointe du pied",
   "Perte brutale de force (biceps, coiffe après chute)", "Creux palpable dans le tendon"], "medecin-rapide",
   "Consulter sous 24 à 48 h : traitement (orthèse ou chirurgie) à débuter vite.", ["general"])
rf("rf-arthrite-septique", "Arthrite septique (articulation infectée)", ["Articulation rouge, chaude, gonflée et très douloureuse", "Fièvre", "Impossible de bouger l'articulation"],
   "urgences", "Urgences : infection à traiter en urgence.", ["general"])
rf("rf-articulation-chaude", "Articulation inflammatoire (goutte, rhumatisme)", ["Gonflement chaud sans traumatisme", "Crise nocturne (gros orteil, genou)"],
   "medecin-rapide", "Avis médical rapide.", ["general"])
rf("rf-luxation-deformation", "Luxation", ["Déformation visible de l'articulation", "Impossible de bouger", "Après prothèse de hanche : jambe raccourcie et tournée"],
   "urgences", "Urgences. Ne pas tenter de remettre l'articulation.", ["epaule", "hanche", "general"])
rf("rf-genou-bloque", "Genou bloqué", ["Impossible de tendre complètement le genou après un traumatisme (anse de seau méniscale)", "Gonflement rapide dans les heures après un pivot"],
   "medecin-rapide", "Avis médical rapide (orthopédiste).", ["genou"])
rf("rf-enfant-boiterie", "Douleur ou boiterie chez l'enfant et l'adolescent", [
   "Boiterie avec fièvre", "Adolescent en surpoids avec douleur de genou ou de hanche (épiphysiolyse fémorale)", "Douleur nocturne osseuse",
   "Douleur après traumatisme sur un cartilage de croissance"], "medecin-rapide", "Consulter un médecin. L'app ne doit pas proposer d'auto-traitement chez l'enfant sans diagnostic.", ["general"])
rf("rf-post-op-infection", "Complication post-opératoire", ["Cicatrice rouge, chaude, qui coule", "Fièvre", "Douleur qui augmente au lieu de diminuer"],
   "medecin-rapide", "Contacter le chirurgien le jour même.", ["general"])
rf("rf-osteonecrose", "Ostéonécrose de hanche", ["Douleur de hanche intense chez un jeune adulte sous corticoïdes, alcool, drépanocytose"], "medecin", "Avis médical et imagerie.", ["hanche"])
rf("rf-hernie-inguinale", "Hernie inguinale", ["Grosseur à l'aine qui augmente à la toux", "Hernie douloureuse qui ne rentre plus, vomissements (étranglement)"],
   "medecin", "Avis médical ; urgences si hernie douloureuse irréductible.", ["aine"])
rf("rf-fracture-fatigue", "Fracture de fatigue", ["Douleur osseuse localisée qui augmente avec l'impact", "Augmentation récente de la charge d'entraînement",
   "Règles absentes, alimentation insuffisante (déficit énergétique relatif, RED-S)"], "medecin", "Avis médical et imagerie, arrêt des impacts.", ["jambe", "pied", "hanche"])
rf("rf-cephalee-alarme", "Mal de tête d'alarme", ["Mal de tête brutal (en coup de tonnerre)", "Nouveau après 50 ans", "Avec fièvre et raideur de nuque",
   "Avec troubles neurologiques", "Qui s'aggrave de jour en jour"], "urgence-15", "Appeler le 15 si brutal ou avec signes neurologiques ; sinon avis médical rapide.", ["rachis-cervical"])
rf("rf-rhabdomyolyse", "Rhabdomyolyse (destruction musculaire)", ["Douleurs musculaires extrêmes après un effort intense", "Urines foncées (couleur coca)", "Faiblesse importante"],
   "urgences", "Urgences (risque pour les reins). Boire.", ["general"])
rf("rf-chute-malaise", "Chute avec malaise", ["Chute avec perte de connaissance", "Vertiges au lever", "Palpitations"], "medecin-rapide", "Avis médical.", ["general"])
rf("rf-grossesse", "Signes d'alerte pendant la grossesse", ["Saignements", "Perte de liquide", "Contractions régulières", "Douleur de poitrine, essoufflement avant l'effort",
   "Mal de tête, vertiges, mollet gonflé"], "urgences", "Arrêter l'exercice et contacter la maternité.", ["general"])

# ---------------------------------------------------------------- TESTS DE RETOUR AU SPORT / ÉVALUATION
TESTS = [
 {"id": "test-douleur-echelle", "nom": "Échelle numérique de douleur (0 à 10)", "but": "Suivi quotidien", "protocole": "0 = aucune douleur, 10 = pire douleur imaginable.",
  "interpretation": "0-2 zone verte ; 3-5 zone orange (acceptable si revenu le lendemain) ; > 5 zone rouge (réduire la charge).", "materiel": [], "source": "silbernagel-2007"},
 {"id": "test-hop-unipodal", "nom": "Saut unipodal en distance (single hop)", "but": "Symétrie de puissance du membre inférieur",
  "protocole": "Sauter le plus loin possible sur une jambe et se réceptionner stable 2 s. 3 essais par jambe.",
  "interpretation": "Indice de symétrie (côté opéré / côté sain x 100) ≥ 90 %.", "materiel": ["Mètre ruban"], "source": "kotsifaki-2023-lca"},
 {"id": "test-triple-hop", "nom": "Triple saut unipodal", "but": "Puissance et contrôle répétés", "protocole": "3 sauts enchaînés sur la même jambe.",
  "interpretation": "Symétrie ≥ 90 %.", "materiel": ["Mètre ruban"], "source": "kotsifaki-2023-lca"},
 {"id": "test-crossover-hop", "nom": "Triple saut croisé", "but": "Contrôle en rotation", "protocole": "3 sauts en croisant une ligne de 15 cm.",
  "interpretation": "Symétrie ≥ 90 %.", "materiel": ["Ruban adhésif", "Mètre"], "source": "kotsifaki-2023-lca"},
 {"id": "test-6m-hop", "nom": "Saut chronométré sur 6 m", "but": "Vitesse sur une jambe", "protocole": "Parcourir 6 m à cloche-pied le plus vite possible.",
  "interpretation": "Symétrie ≥ 90 %.", "materiel": ["Chronomètre"], "source": "kotsifaki-2023-lca"},
 {"id": "test-y-balance", "nom": "Y-balance test", "but": "Contrôle dynamique unipodal",
  "protocole": "Distance atteinte en avant, arrière-interne, arrière-externe, normalisée par la longueur de jambe.",
  "interpretation": "Différence > 4 cm vers l'avant entre les jambes : risque de blessure augmenté.", "materiel": ["Ruban adhésif", "Mètre"], "source": "plisky-2006"},
 {"id": "test-calf-raise", "nom": "Montées sur pointe unipodales jusqu'à épuisement", "but": "Endurance du mollet / tendon d'Achille",
  "protocole": "Montées complètes à 1 par seconde (métronome), jusqu'à épuisement.",
  "interpretation": "Repère : 25 répétitions ou plus ; symétrie ≥ 90 %.", "materiel": ["Marche", "Métronome"], "source": "silbernagel-2007"},
 {"id": "test-squat-unipodal", "nom": "Squat unipodal qualitatif", "but": "Contrôle du genou et du bassin",
  "protocole": "5 squats sur une jambe, observer genou, bassin, tronc.", "interpretation": "Genou qui rentre, bassin qui tombe = contrôle insuffisant.",
  "materiel": ["Miroir ou vidéo"], "source": "crossley-2016-sfp"},
 {"id": "test-assis-debout-30s", "nom": "Lever de chaise en 30 s", "but": "Force fonctionnelle (seniors, arthrose)",
  "protocole": "Nombre de levers complets en 30 s, bras croisés.", "interpretation": "Moins de 8 à 12 selon l'âge : risque de chute accru.", "materiel": ["Chaise", "Chronomètre"], "source": "oms-activite-2020"},
 {"id": "test-tug", "nom": "Timed Up and Go", "but": "Mobilité et risque de chute",
  "protocole": "Se lever, marcher 3 m, faire demi-tour, revenir s'asseoir.", "interpretation": "Plus de 12 à 13,5 s : risque de chute.", "materiel": ["Chaise", "Chronomètre"], "source": "sherrington-2019"},
 {"id": "test-knee-to-wall", "nom": "Fente au mur (flexion dorsale)", "but": "Mobilité de cheville",
  "protocole": "Distance maximale orteil-mur en touchant le mur avec le genou, talon au sol.", "interpretation": "Environ 10 cm ou plus ; asymétrie > 2 cm significative.", "materiel": ["Mètre"], "source": "vuurberg-2018"},
 {"id": "test-acl-rsi", "nom": "Questionnaire ACL-RSI (préparation psychologique)", "but": "Confiance et peur de se blesser à nouveau",
  "protocole": "12 questions, score 0 à 100.", "interpretation": "Score bas associé à un non-retour ou à une nouvelle blessure ; seuil souvent cité autour de 60 à 65.",
  "materiel": [], "source": "ardern-2016"},
 {"id": "test-force-symetrie", "nom": "Indice de symétrie de force (dynamomètre)", "but": "Critère de retour au sport",
  "protocole": "Force maximale quadriceps et ischio-jambiers des deux côtés (dynamomètre isocinétique ou manuel).", "interpretation": "≥ 90 % du côté sain.",
  "materiel": ["Dynamomètre"], "source": "kotsifaki-2023-lca"},
]

# ---------------------------------------------------------------- SOURCES
S = {}
def s(id, titre, auteur, annee, type_, url, note=""):
    S[id] = {"id": id, "titre": titre, "auteurs": auteur, "annee": annee, "type": type_, "url": url, "note": note}

s("has-lombalgie-2019", "Prise en charge du patient présentant une lombalgie commune", "HAS", 2019, "recommandation", "https://www.has-sante.fr/jcms/c_2961499/fr/lombalgie-commune")
s("has-aps-lombalgie-2024", "Fiche de prescription d'activité physique : lombalgie commune chronique", "HAS", 2024, "recommandation", "https://www.has-sante.fr/upload/docs/application/pdf/2024-04/fiche_aps_lombalgie_commune_chronique.pdf")
s("has-arthrose-aps-2022", "Fiche de prescription d'activité physique : arthroses", "HAS", 2022, "recommandation", "https://has-sante.fr/upload/docs/application/pdf/2022-08/fiche_aps_arthroses_vf.pdf")
s("has-lca-2008", "Critères de suivi en rééducation et d'orientation après ligamentoplastie du LCA", "HAS", 2008, "recommandation", "https://www.has-sante.fr/jcms/c_640664/fr/criteres-de-suivi-en-reeducation-et-d-orientation-en-ambulatoire-ou-en-ssr-apres-ligamentoplastie-du-croise-anterieur-du-genou-recommandations", "Ancienne : compléter par Kotsifaki 2023.")
s("has-rehab-pth-ptg-2008", "Critères de suivi en rééducation après arthroplastie totale de hanche / de genou", "HAS", 2008, "recommandation", "https://www.has-sante.fr", "Référence à vérifier dans le catalogue HAS.")
s("has-canal-carpien", "Syndrome du canal carpien : pertinence du parcours", "HAS", 2013, "recommandation", "https://www.has-sante.fr", "Référence à vérifier dans le catalogue HAS.")
s("nice-ng59", "Low back pain and sciatica in over 16s: assessment and management (NG59)", "NICE", 2016, "recommandation", "https://www.nice.org.uk/guidance/ng59", "Mise à jour 2020.")
s("oms-activite-2020", "Lignes directrices de l'OMS sur l'activité physique et la sédentarité", "OMS", 2020, "recommandation", "https://www.who.int/publications/i/item/9789240015128")
s("jospt-neck-2017", "Neck Pain: Clinical Practice Guidelines Revision 2017", "Blanpied et al., JOSPT", 2017, "recommandation", "https://www.apta.org/patient-care/evidence-based-practice-resources/cpgs/neck-pain-revision-2017")
s("jospt-ankle-2021", "Ankle Stability and Movement Coordination Impairments: Lateral Ankle Ligament Sprains Revision 2021", "Martin et al., JOSPT", 2021, "recommandation", "https://www.orthopt.org/uploads/content_files/files/jospt.2021.0302.pdf")
s("jospt-heel-2023", "Heel Pain – Plantar Fasciitis: Revision 2023", "Koc et al., JOSPT", 2023, "recommandation", "https://pubmed.ncbi.nlm.nih.gov/38037331/")
s("jospt-achilles-2018", "Achilles Pain, Stiffness, and Muscle Power Deficits: Midportion Achilles Tendinopathy Revision 2018", "Martin et al., JOSPT", 2018, "recommandation", "https://pubmed.ncbi.nlm.nih.gov/29712543/")
s("vuurberg-2018", "Diagnosis, treatment and prevention of ankle sprains: update of an evidence-based clinical guideline", "Vuurberg et al., BJSM", 2018, "recommandation", "https://pubmed.ncbi.nlm.nih.gov/29514819/")
s("peace-love-2020", "Soft-tissue injuries simply need PEACE and LOVE", "Dubois & Esculier, BJSM", 2020, "editorial", "https://bjsm.bmj.com/content/54/2/72")
s("ottawa-cheville", "Règles d'Ottawa pour la cheville", "Stiell et al.", 1992, "regle-clinique", "https://www.mdcalc.com/calc/1670/ottawa-ankle-rule")
s("crossley-2016-sfp", "2016 Patellofemoral pain consensus statement (Manchester)", "Crossley et al., BJSM", 2016, "consensus", "https://pmc.ncbi.nlm.nih.gov/articles/PMC4975825")
s("crossley-2018-sfp", "2018 Consensus statement on exercise therapy and physical interventions for patellofemoral pain", "Collins et al., BJSM", 2018, "consensus", "https://bjsm.bmj.com/content/52/18/1170.abstract")
s("lewis-2016-rcrsp", "Rotator cuff related shoulder pain: Assessment, management and uncertainties", "Lewis, Manual Therapy", 2016, "revue", "https://pubmed.ncbi.nlm.nih.gov/27083390/")
s("littlewood-2016", "Self-managed loaded exercise versus usual physiotherapy for rotator cuff tendinopathy (SELF)", "Littlewood et al., Clin Rehabil", 2016, "essai", "https://pubmed.ncbi.nlm.nih.gov/26160149")
s("beard-2018-csaw", "Arthroscopic subacromial decompression for subacromial shoulder pain (CSAW)", "Beard et al., Lancet", 2018, "essai", "https://pubmed.ncbi.nlm.nih.gov/29169668/")
s("kelley-2013-capsulite", "Shoulder pain and mobility deficits: adhesive capsulitis (CPG)", "Kelley et al., JOSPT", 2013, "recommandation", "https://www.orthopt.org/uploads/content_files/ICF/Updated_Guidelines/Shoulder_Guidelines_AdhesiveCapsulitis_JOSPT_May_2013.pdf")
s("coombes-2015", "Management of lateral elbow tendinopathy: one size does not fit all", "Coombes et al., JOSPT", 2015, "revue", "https://wikiMSK.org/w/img_auth.php/3/30/Coombes2015_Management_of_Lateral_Elbow_Tendinopathy.pdf")
s("cullinane-2014", "Is eccentric exercise an effective treatment for lateral epicondylitis? A systematic review", "Cullinane et al., Clin Rehabil", 2014, "revue-systematique", "https://www.nationalelfservice.net/publication-types/systematic-review/eccentric-exercise-effective-treatment-lateral-epicondylitis-systematic-review/")
s("tyler-2010", "Addition of isolated wrist extensor eccentric exercise (Tyler twist)", "Tyler et al., J Shoulder Elbow Surg", 2010, "essai", "https://pubmed.ncbi.nlm.nih.gov", "Lien exact à compléter.")
s("mellor-2018-leap", "Education plus exercise versus corticosteroid injection versus wait and see for gluteal tendinopathy (LEAP)", "Mellor et al., BMJ", 2018, "essai", "https://www.bmj.com/content/361/bmj.k1662")
s("doha-2015", "Doha agreement meeting on terminology and definitions in groin pain in athletes", "Weir et al., BJSM", 2015, "consensus", "https://bjsm.bmj.com/content/49/12/768")
s("haroy-2019", "The Adductor Strengthening Programme prevents groin problems among male football players", "Harøy et al., BJSM", 2019, "essai", "https://pubmed.ncbi.nlm.nih.gov/30478021/", "41 % de problèmes d'aine en moins.")
s("warwick-2016-fai", "The Warwick Agreement on femoroacetabular impingement syndrome", "Griffin et al., BJSM", 2016, "consensus", "https://bjsm.bmj.com/content/50/19/1169")
s("glad-2017", "Good Life with osteoArthritis in Denmark (GLA:D): evidence-based education and supervised neuromuscular exercise", "Skou & Roos, BMC Musculoskelet Disord", 2017, "programme", "https://www.glaid.dk")
s("cochrane-gonarthrose-2015", "Exercise for osteoarthritis of the knee", "Fransen et al., Cochrane", 2015, "revue-systematique", "https://www.cochrane.org/fr/CD004376/MUSKEL_exercice-physique-pour-larthrose-du-genou")
s("kise-2016", "Exercise therapy versus arthroscopic partial meniscectomy for degenerative meniscal tear", "Kise et al., BMJ", 2016, "essai", "https://www.bmj.com/content/354/bmj.i3740")
s("kotsifaki-2023-lca", "Aspetar clinical practice guideline on rehabilitation after anterior cruciate ligament reconstruction", "Kotsifaki et al., BJSM", 2023, "recommandation", "https://bjsm.bmj.com/content/57/9/500", "Traduction française publiée par BJSM.")
s("grindem-2016", "Simple decision rules can reduce reinjury risk by 84% after ACL reconstruction (Delaware-Oslo)", "Grindem et al., BJSM", 2016, "cohorte", "https://bjsm.bmj.com/content/50/13/804")
s("ardern-2016", "2016 Consensus statement on return to sport from the First World Congress in Sports Physical Therapy, Bern", "Ardern et al., BJSM", 2016, "consensus", "https://pubmed.ncbi.nlm.nih.gov/27226389/")
s("malliaras-2015", "Patellar tendinopathy: clinical diagnosis, load management, and advice for challenging case presentations", "Malliaras et al., JOSPT", 2015, "revue", "https://pubmed.ncbi.nlm.nih.gov/26390269/")
s("kongsgaard-2009", "Corticosteroid injections, eccentric decline squat training and heavy slow resistance training in patellar tendinopathy", "Kongsgaard et al., Scand J Med Sci Sports", 2009, "essai", "https://pubmed.ncbi.nlm.nih.gov/19207215/")
s("rio-2015", "Isometric exercise induces analgesia and reduces inhibition in patellar tendinopathy", "Rio et al., BJSM", 2015, "essai", "https://bjsm.bmj.com/content/49/19/1277", "Effet antalgique non retrouvé dans toutes les études ultérieures.")
s("silbernagel-2007", "Continued sports activity, using a pain-monitoring model, during rehabilitation in Achilles tendinopathy", "Silbernagel et al., AJSM", 2007, "essai", "https://pubmed.ncbi.nlm.nih.gov/17307888/")
s("alfredson-1998", "Heavy-loaded eccentric calf muscle training for chronic Achilles tendinosis", "Alfredson et al., AJSM", 1998, "essai", "https://pubmed.ncbi.nlm.nih.gov/9617396/")
s("beyer-2015", "Heavy slow resistance versus eccentric training as treatment for Achilles tendinopathy", "Beyer et al., AJSM", 2015, "essai", "https://pubmed.ncbi.nlm.nih.gov/25888617/")
s("rathleff-2015", "High-load strength training improves outcome in patients with plantar fasciitis", "Rathleff et al., Scand J Med Sci Sports", 2015, "essai", "https://pubmed.ncbi.nlm.nih.gov/25145882/")
s("digiovanni-2006", "Plantar fascia-specific stretching exercise improves outcomes in chronic plantar fasciitis", "DiGiovanni et al., JBJS", 2006, "essai", "https://pubmed.ncbi.nlm.nih.gov/16882890/")
s("plisky-2006", "Star Excursion Balance Test as a predictor of lower extremity injury", "Plisky et al., JOSPT", 2006, "cohorte", "https://pubmed.ncbi.nlm.nih.gov/17193868/")
s("askling-2013", "Acute hamstring injuries in Swedish elite football: L-protocol vs C-protocol", "Askling et al., BJSM", 2013, "essai", "https://bjsm.bmj.com/content/47/15/953")
s("van-der-horst-2015", "The preventive effect of the Nordic hamstring exercise on hamstring injuries in amateur soccer players", "van der Horst et al., AJSM", 2015, "essai", "https://pubmed.ncbi.nlm.nih.gov/25858268/")
s("vandyk-2019", "Including the Nordic hamstring exercise in injury prevention programmes halves the rate of hamstring injuries", "van Dyk et al., BJSM", 2019, "meta-analyse", "https://bjsm.bmj.com/content/53/21/1362")
s("mckenzie-centralisation", "The centralization phenomenon in low back pain: systematic review", "May & Aina, Physiotherapy", 2012, "revue-systematique", "https://pubmed.ncbi.nlm.nih.gov/22507362/")
s("mcgill-big3", "Low Back Disorders (« McGill Big 3 » : curl-up, side plank, bird-dog)", "McGill, Human Kinetics", 2015, "ouvrage", "https://www.backfitpro.com")
s("neurodynamique-basson-2017", "The effectiveness of neural mobilization for neuromusculoskeletal conditions: a systematic review and meta-analysis", "Basson et al., JOSPT", 2017, "meta-analyse", "https://pubmed.ncbi.nlm.nih.gov/28704626/")
s("jull-2002", "A randomized controlled trial of exercise and manipulative therapy for cervicogenic headache", "Jull et al., Spine", 2002, "essai", "https://pubmed.ncbi.nlm.nih.gov/12221344/")
s("wiewelhove-2019", "A Meta-Analysis of the Effects of Foam Rolling on Performance and Recovery", "Wiewelhove et al., Front Physiol", 2019, "meta-analyse", "https://pubmed.ncbi.nlm.nih.gov/31024339/")
s("dupuy-2018", "An evidence-based approach for choosing post-exercise recovery techniques to reduce markers of muscle damage, soreness, fatigue and inflammation", "Dupuy et al., Front Physiol", 2018, "meta-analyse", "https://pubmed.ncbi.nlm.nih.gov/29755363/")
s("herbert-2011-cochrane", "Stretching to prevent or reduce muscle soreness after exercise", "Herbert et al., Cochrane", 2011, "revue-systematique", "https://pubmed.ncbi.nlm.nih.gov/21735398/")
s("sherrington-2019", "Exercise for preventing falls in older people living in the community", "Sherrington et al., Cochrane", 2019, "revue-systematique", "https://pubmed.ncbi.nlm.nih.gov/30703272/")
s("giangregorio-2014", "Too Fit To Fracture: exercise recommendations for individuals with osteoporosis", "Giangregorio et al., Osteoporos Int", 2014, "consensus", "https://pubmed.ncbi.nlm.nih.gov/24515221/")
s("acog-2020", "Physical Activity and Exercise During Pregnancy and the Postpartum Period", "ACOG Committee Opinion 804", 2020, "recommandation", "https://www.acog.org")
s("roberts-2015", "Post-exercise cold water immersion attenuates acute anabolic signalling and long-term adaptations in muscle to strength training", "Roberts et al., J Physiol", 2015, "essai", "https://pubmed.ncbi.nlm.nih.gov/26174323/")
s("moore-2022", "Impact of cold-water immersion compared with passive recovery following a single bout of strenuous exercise", "Moore et al., Sports Med", 2022, "meta-analyse", "https://pubmed.ncbi.nlm.nih.gov/35157264/")
s("behm-2016", "Acute effects of muscle stretching on physical performance, range of motion, and injury incidence", "Behm et al., Appl Physiol Nutr Metab", 2016, "revue", "https://pubmed.ncbi.nlm.nih.gov/26642915/")
s("morton-2018", "A systematic review, meta-analysis and meta-regression of the effect of protein supplementation on resistance training-induced gains", "Morton et al., BJSM", 2018, "meta-analyse", "https://bjsm.bmj.com/content/52/6/376")
s("mah-2011", "The effects of sleep extension on the athletic performance of collegiate basketball players", "Mah et al., Sleep", 2011, "essai", "https://pubmed.ncbi.nlm.nih.gov/21731144/")
s("milewski-2014", "Chronic lack of sleep is associated with increased sports injuries in adolescent athletes", "Milewski et al., J Pediatr Orthop", 2014, "cohorte", "https://pubmed.ncbi.nlm.nih.gov/25028798/")
s("brown-2017", "Compression garments and recovery from exercise: a meta-analysis", "Brown et al., Sports Med", 2017, "meta-analyse", "https://pubmed.ncbi.nlm.nih.gov/28229416/")
s("soligard-2016", "How much is too much? IOC consensus statement on load in sport and risk of injury", "Soligard et al., BJSM", 2016, "consensus", "https://bjsm.bmj.com/content/50/17/1030")
s("impellizzeri-2020", "Acute:chronic workload ratio: conceptual issues and fundamental pitfalls", "Impellizzeri et al., IJSPP", 2020, "revue", "https://pubmed.ncbi.nlm.nih.gov/32502973/")
s("fifa-11plus", "FIFA 11+ : programme d'échauffement de prévention des blessures", "FIFA Medical / Soligard et al., BMJ 2008", 2008, "programme", "https://pubmed.ncbi.nlm.nih.gov/19066253/")
s("lauersen-2014", "The effectiveness of exercise interventions to prevent sports injuries: a systematic review and meta-analysis", "Lauersen et al., BJSM", 2014, "meta-analyse", "https://bjsm.bmj.com/content/48/11/871")
s("mountjoy-2023-reds", "2023 IOC consensus statement on Relative Energy Deficiency in Sport (REDs)", "Mountjoy et al., BJSM", 2023, "consensus", "https://bjsm.bmj.com/content/57/17/1073")
s("bleakley-2012", "PRICE needs updating, should we call the POLICE?", "Bleakley et al., BJSM", 2012, "editorial", "https://bjsm.bmj.com/content/46/4/220")
s("malanga-2015", "Mechanisms and efficacy of heat and cold therapies for musculoskeletal injury", "Malanga et al., Postgrad Med", 2015, "revue", "https://pubmed.ncbi.nlm.nih.gov/25526231/")
s("patterson-2019-bfr", "Effects of heavy load/ blood flow restriction training (Patterson et al. position stand)", "Patterson et al., Front Physiol", 2019, "consensus", "https://pubmed.ncbi.nlm.nih.gov/31156448/", "Restriction du flux sanguin (BFR) : encadrement professionnel.")

# ---------------------------------------------------------------- PROGRAMMES TRANSVERSAUX (récupération, prévention)
PROG = [
 {"id": "routine-echauffement-dynamique", "nom": "Échauffement dynamique avant le sport (10 min)", "public": "Sportifs",
  "principe": "Mobilité active et activation, pas d'étirement statique long (> 60 s) juste avant un effort de vitesse ou de force.",
  "exercices": ["velo-leger", "chat-vache", "ouverture-livre", "pont-fessier", "marche-laterale-elastique", "fente-avant", "sauts-pogo"], "sources": ["behm-2016", "fifa-11plus"]},
 {"id": "routine-retour-au-calme", "nom": "Retour au calme et récupération (10 à 15 min)", "public": "Tous",
  "principe": "Récupération active légère, respiration, étirements doux pour le confort (pas d'effet prouvé sur les courbatures).",
  "exercices": ["marche-progressive", "respiration-diaphragmatique", "posture-enfant", "etirement-piriforme", "etirement-ischio-allonge", "etirement-adducteurs", "etirement-mollet-gastrocnemien"],
  "sources": ["dupuy-2018", "herbert-2011-cochrane"]},
 {"id": "routine-auto-massage", "nom": "Auto-massage au rouleau après l'effort", "public": "Sportifs",
  "principe": "60 à 120 s par zone ; effets modestes mais positifs sur la sensation de courbatures et la souplesse à court terme.",
  "exercices": ["rouleau-mollet", "rouleau-quadriceps", "rouleau-ischio", "rouleau-fessier", "rouleau-thoracique", "roulement-balle-plante"], "sources": ["wiewelhove-2019"]},
 {"id": "prevention-membres-inferieurs", "nom": "Prévention des blessures des membres inférieurs (type FIFA 11+)", "public": "Sports collectifs, course",
  "principe": "2 à 3 fois/semaine, 15 à 20 min : renforcement + équilibre + pliométrie. Réduit les blessures d'environ 30 à 50 %.",
  "exercices": ["nordic-ischio", "adducteurs-copenhague", "gainage-ventral", "gainage-lateral", "equilibre-unipodal", "squat", "fente-avant", "sauts-progressifs"],
  "sources": ["fifa-11plus", "lauersen-2014", "vandyk-2019", "haroy-2019"]},
 {"id": "prevention-coureur", "nom": "Renforcement du coureur", "public": "Coureurs",
  "principe": "2 fois/semaine. Mollets, fessiers, quadriceps, pied. Progresser le volume de course d'environ 10 % par semaine.",
  "exercices": ["montee-pointes-unipodal", "montee-pointes-genou-flechi", "pont-fessier-unipodal", "descente-marche", "fente-bulgare", "short-foot", "serviette-orteils", "sauts-pogo"],
  "sources": ["soligard-2016"]},
 {"id": "pauses-bureau", "nom": "Pauses actives au bureau (3 à 5 min, toutes les heures)", "public": "Travail sédentaire",
  "principe": "Changer de position souvent, bouger nuque, épaules, dos, hanches.",
  "exercices": ["roulement-epaules", "retraction-menton", "extension-thoracique-chaise", "retraction-scapulaire", "etirement-flechisseurs-hanche", "assis-debout"],
  "sources": ["oms-activite-2020"]},
 {"id": "equilibre-senior", "nom": "Équilibre et force (type Otago)", "public": "Plus de 65 ans",
  "principe": "3 fois/semaine, au moins 3 heures cumulées/semaine sur la durée, toujours près d'un appui.",
  "exercices": ["assis-debout", "montee-pointes-bipodal", "equilibre-unipodal", "mini-squat", "montee-marche", "marche-progressive"], "sources": ["sherrington-2019"]},
]
s("shrier-2015", "Strategic Assessment of Risk and Risk Tolerance (StARRT) framework for return-to-play decision-making", "Shrier, BJSM", 2015, "cadre", "https://bjsm.bmj.com/content/49/20/1311")
s("patricios-2023", "Consensus statement on concussion in sport: the 6th International Conference (Amsterdam 2022)", "Patricios et al., BJSM", 2023, "consensus", "https://bjsm.bmj.com/content/57/11/695")
s("foster-2001", "A new approach to monitoring exercise training (session RPE)", "Foster et al., J Strength Cond Res", 2001, "methode", "https://pubmed.ncbi.nlm.nih.gov/11708692/")
s("hill-2011-startback", "Comparison of stratified primary care management for low back pain (STarT Back)", "Hill et al., Lancet", 2011, "essai", "https://pubmed.ncbi.nlm.nih.gov/21963002/")
