# -*- coding: utf-8 -*-
# Définitions des exercices (source unique). Les indications sont calculées
# à partir des phases des pathologies (voir pathologies.py).

def d(series=None, reps=None, duree_s=None, freq="1 fois/jour", repos_s=None, note=None):
    out = {"series": series, "repetitions": reps, "duree_s": duree_s,
           "frequence": freq, "repos_s": repos_s}
    if note:
        out["note"] = note
    return out

EX = []

def ex(id, nom, zones, cat, niveau, objectif, depart, etapes, dosage,
       materiel=(), ci=(), precautions=(), erreurs=(), prog=None, regr=None,
       sources=(), douleur_max=3, alias=()):
    EX.append({
        "id": id, "nom": nom, "alias": list(alias), "zones": list(zones),
        "categorie": cat, "niveau": niveau, "objectif": objectif,
        "position_depart": depart, "etapes": list(etapes), "dosage": dosage,
        "materiel": list(materiel), "contre_indications": list(ci),
        "precautions": list(precautions), "erreurs_frequentes": list(erreurs),
        "progression": prog, "regression": regr,
        "douleur_max_toleree": douleur_max, "sources": list(sources),
    })

# ---------------------------------------------------------------- GÉNÉRAL
ex("respiration-diaphragmatique", "Respiration abdominale (diaphragmatique)", ["general", "rachis-lombaire"], "respiration", 1,
   "Diminuer la tension, apprendre à respirer sans crisper le haut du corps, base du gainage.",
   "Allongé sur le dos, genoux fléchis, une main sur le ventre, une main sur la poitrine.",
   ["Inspirer par le nez en laissant le ventre se gonfler, la main de la poitrine bouge peu.",
    "Expirer lentement par la bouche (environ 2 fois plus long que l'inspiration).",
    "Rester relâché au niveau des épaules et de la mâchoire."],
   d(1, None, 300, "1 à 3 fois/jour"), [], [], ["Arrêter en cas de vertige (respiration trop rapide)."],
   ["Forcer l'inspiration", "Hausser les épaules"], "dead-bug", None, ["has-lombalgie-2019"], 0)

ex("marche-progressive", "Marche progressive", ["general"], "cardio", 1,
   "Maintenir l'activité, réduire la peur du mouvement, améliorer l'endurance.",
   "Debout, chaussures confortables.",
   ["Marcher à un rythme confortable sur terrain plat.", "Augmenter la durée de 10 % à 20 % par semaine si la douleur reste stable.",
    "Possible de fractionner (3 x 10 min)."],
   d(1, None, 1200, "Tous les jours", None, "Commencer par la durée tolérée, viser 30 min/jour."),
   ["Chaussures"], [], ["Signal d'alerte si douleur de mollet à l'effort qui oblige à s'arrêter et cède au repos (avis médical)."],
   [], "velo-leger", None, ["has-lombalgie-2019", "oms-activite-2020"], 3)

ex("velo-leger", "Vélo d'appartement à faible résistance", ["general", "genou", "hanche"], "cardio", 1,
   "Échauffement, mobilité du genou et de la hanche, récupération active.",
   "Assis sur le vélo, selle réglée pour que le genou reste légèrement fléchi en bas du coup de pédale.",
   ["Pédaler à résistance faible, cadence 60 à 90 tours/min.", "Rester capable de parler (intensité légère)."],
   d(1, None, 900, "1 fois/jour"), ["Vélo d'appartement"], [],
   ["Après chirurgie du genou : seulement quand la flexion atteint environ 100 à 110°, avec accord du chirurgien ou du kiné."],
   ["Selle trop basse (forte flexion du genou)"], None, "marche-progressive", ["has-lca-2008"], 2)

# ---------------------------------------------------------------- RACHIS LOMBAIRE
ex("bascule-bassin", "Bascule du bassin allongé", ["rachis-lombaire"], "mobilite", 1,
   "Mobiliser doucement le bas du dos, prendre conscience du bassin.",
   "Allongé sur le dos, genoux fléchis, pieds à plat.",
   ["Plaquer doucement le bas du dos au sol en basculant le bassin (rétroversion).", "Puis creuser légèrement (antéversion).",
    "Mouvement lent, dans l'amplitude sans douleur."],
   d(2, "10 à 15", None, "1 à 3 fois/jour"), ["Tapis"], [], [], ["Bloquer la respiration", "Décoller les fesses"],
   "chat-vache", None, ["has-lombalgie-2019"], 3)

ex("genoux-poitrine", "Genoux à la poitrine", ["rachis-lombaire", "hanche"], "mobilite", 1,
   "Détendre la région lombaire, mobilité en flexion.",
   "Allongé sur le dos.",
   ["Ramener un genou puis les deux vers la poitrine avec les mains.", "Tenir en respirant calmement, relâcher."],
   d(3, None, 20, "1 à 3 fois/jour"), ["Tapis"],
   ["Ostéoporose avérée ou tassement vertébral récent (flexion répétée déconseillée)."],
   ["Si la douleur descend dans la jambe en flexion, préférer l'extension (voir extension-allonge-ventre)."],
   ["Tirer brusquement"], "rotation-lombaire-allonge", None, ["has-lombalgie-2019"], 3)

ex("rotation-lombaire-allonge", "Essuie-glace (rotation lombaire allongé)", ["rachis-lombaire"], "mobilite", 1,
   "Mobilité en rotation du bas du dos.",
   "Allongé sur le dos, genoux fléchis et serrés, bras en croix.",
   ["Laisser tomber les genoux d'un côté sans décoller les épaules.", "Revenir au centre puis de l'autre côté."],
   d(2, "10 de chaque côté", None, "1 à 2 fois/jour"), ["Tapis"], [], [], ["Aller trop loin, épaule qui décolle"],
   "ouverture-livre", "bascule-bassin", ["has-lombalgie-2019"], 3)

ex("chat-vache", "Chat-vache (dos rond, dos creux)", ["rachis-lombaire", "rachis-thoracique"], "mobilite", 1,
   "Mobilité segmentaire de toute la colonne.",
   "À quatre pattes, mains sous les épaules, genoux sous les hanches.",
   ["Arrondir le dos en rentrant le menton (expiration).", "Creuser doucement le dos en regardant devant (inspiration)."],
   d(2, "10", None, "1 à 2 fois/jour"), ["Tapis"], [], ["Douleur aux poignets : faire sur les poings ou les avant-bras."],
   ["Aller vite", "Forcer le creux lombaire"], "bird-dog", "bascule-bassin", ["has-lombalgie-2019"], 3)

ex("posture-enfant", "Posture de l'enfant", ["rachis-lombaire", "rachis-thoracique", "epaule"], "etirement", 1,
   "Détente du dos et des épaules.",
   "À genoux, fesses vers les talons.",
   ["Allonger les bras devant, front vers le sol.", "Respirer profondément dans le dos."],
   d(3, None, 30, "1 à 2 fois/jour"), ["Tapis"], ["Prothèse de genou récente (flexion importante)."], [], [],
   None, "genoux-poitrine", [], 2)

ex("extension-allonge-ventre", "Extension sur les bras allongé sur le ventre (type McKenzie)", ["rachis-lombaire"], "mobilite", 1,
   "Mobilité en extension, parfois soulage la douleur irradiée (centralisation).",
   "Allongé sur le ventre, mains sous les épaules.",
   ["Pousser sur les bras pour relever le haut du corps, bassin et ventre restent au sol, fessiers relâchés.",
    "Redescendre lentement. Commencer par la position sur les coudes si c'est trop."],
   d(1, "10", None, "Plusieurs fois/jour si soulage"), ["Tapis"],
   ["Canal lombaire étroit symptomatique (extension souvent mal tolérée).", "Spondylolisthésis douloureux en extension."],
   ["Bon signe : la douleur de jambe remonte vers le dos (centralisation). Mauvais signe : elle descend plus bas dans la jambe, arrêter."],
   ["Contracter les fesses", "Décoller le bassin"], None, None, ["mckenzie-centralisation"], 3,
   ["Press-up"])

ex("pont-fessier", "Pont fessier", ["rachis-lombaire", "hanche", "genou"], "renforcement", 1,
   "Renforcer fessiers et chaîne postérieure.",
   "Allongé sur le dos, genoux fléchis, pieds à largeur de hanches.",
   ["Pousser dans les talons pour soulever le bassin jusqu'à l'alignement épaules-hanches-genoux.",
    "Tenir 2 secondes, redescendre lentement."],
   d(3, "10 à 15", None, "3 fois/semaine", 60), ["Tapis"], [], [],
   ["Creuser les lombaires en haut", "Pousser sur la pointe des pieds"], "pont-fessier-unipodal", "bascule-bassin",
   ["has-lombalgie-2019"], 3, ["Glute bridge"])

ex("pont-fessier-unipodal", "Pont fessier sur une jambe", ["hanche", "rachis-lombaire", "genou"], "renforcement", 2,
   "Renforcement fessier asymétrique, stabilité du bassin.",
   "Comme le pont, une jambe tendue en l'air.",
   ["Soulever le bassin sur une jambe sans qu'il ne bascule.", "Redescendre lentement."],
   d(3, "8 à 12 par côté", None, "3 fois/semaine", 60), ["Tapis"], [], [], ["Bassin qui tourne"],
   "pont-ischio-talon", "pont-fessier", [], 3, ["Single leg bridge"])

ex("bird-dog", "Bird-dog (quadrupédie bras-jambe opposés)", ["rachis-lombaire"], "renforcement", 1,
   "Contrôle du tronc et des extenseurs du dos sans compression excessive.",
   "À quatre pattes, dos neutre.",
   ["Tendre un bras devant et la jambe opposée derrière, sans bouger le bassin.", "Tenir 5 à 10 s, revenir, alterner."],
   d(3, "6 à 10 par côté", None, "3 à 5 fois/semaine", 45), ["Tapis"], [], [],
   ["Lever la jambe trop haut (creuse le dos)", "Bassin qui tourne"], "gainage-ventral", "chat-vache", ["mcgill-big3"], 3)

ex("dead-bug", "Dead-bug (insecte mort)", ["rachis-lombaire", "general"], "renforcement", 1,
   "Gainage abdominal profond en gardant le dos neutre.",
   "Allongé sur le dos, hanches et genoux à 90°, bras tendus vers le plafond.",
   ["Descendre lentement un bras derrière la tête et la jambe opposée vers le sol, sans que le bas du dos ne se creuse.",
    "Revenir et alterner. Expirer pendant la descente."],
   d(3, "6 à 10 par côté", None, "3 à 5 fois/semaine", 45), ["Tapis"],
   [], ["Grossesse avancée et diastasis : avis d'un professionnel (sage-femme, kiné périnéal)."],
   ["Dos qui se creuse", "Bloquer la respiration"], "gainage-ventral", "respiration-diaphragmatique", [], 3)

ex("mcgill-curl-up", "Curl-up de McGill", ["rachis-lombaire"], "renforcement", 1,
   "Renforcer les abdominaux en limitant la flexion lombaire.",
   "Allongé sur le dos, une jambe fléchie, l'autre tendue, mains sous le creux lombaire.",
   ["Décoller légèrement tête et épaules d'un bloc (quelques cm), sans fléchir la nuque.", "Tenir 8 à 10 s, redescendre."],
   d(3, "6 (pyramide 6-4-2)", None, "3 à 5 fois/semaine", 30), ["Tapis"], [], [],
   ["Tirer sur la nuque", "Se relever trop haut"], "gainage-ventral", "dead-bug", ["mcgill-big3"], 3)

ex("gainage-ventral", "Gainage ventral (planche)", ["rachis-lombaire", "general"], "renforcement", 2,
   "Endurance des muscles du tronc.",
   "Sur les avant-bras et les genoux (débutant) ou les pointes de pieds.",
   ["Aligner tête, dos, bassin.", "Respirer normalement en tenant la position."],
   d(3, None, "20 à 45", "3 à 4 fois/semaine", 45), ["Tapis"],
   ["Hypertension non contrôlée (blocage respiratoire)."], ["Respirer : ne jamais bloquer."],
   ["Fesses trop hautes ou ventre qui tombe"], "gainage-lateral", "dead-bug", ["mcgill-big3"], 3, ["Plank"])

ex("gainage-lateral-genoux", "Gainage latéral sur les genoux", ["rachis-lombaire", "hanche"], "renforcement", 1,
   "Endurance des muscles latéraux du tronc, version facile.",
   "Allongé sur le côté, appui sur l'avant-bras et les genoux fléchis.",
   ["Soulever le bassin pour aligner épaule-hanche-genou.", "Tenir en respirant."],
   d(3, None, "15 à 30", "3 à 4 fois/semaine", 45), ["Tapis"], [], ["Douleur d'épaule : passer en version contre un mur."],
   ["Bassin qui recule"], "gainage-lateral", None, ["mcgill-big3"], 3)

ex("gainage-lateral", "Gainage latéral (side plank)", ["rachis-lombaire", "hanche"], "renforcement", 2,
   "Endurance des muscles latéraux du tronc et du moyen fessier.",
   "Allongé sur le côté, appui sur l'avant-bras et les pieds.",
   ["Soulever le bassin en ligne droite.", "Tenir en respirant, changer de côté."],
   d(3, None, "15 à 45", "3 à 4 fois/semaine", 45), ["Tapis"], [], ["Épaule douloureuse : rester sur les genoux."],
   ["Bassin qui tombe ou recule"], "adducteurs-copenhague", "gainage-lateral-genoux", ["mcgill-big3"], 3)

ex("charniere-hanche-baton", "Charnière de hanche avec bâton", ["rachis-lombaire", "hanche"], "controle-moteur", 1,
   "Apprendre à se pencher en pliant les hanches, dos neutre (préparation au port de charges).",
   "Debout, un bâton le long du dos touchant tête, haut du dos et sacrum.",
   ["Pousser les fesses en arrière en pliant légèrement les genoux.", "Garder les 3 points de contact avec le bâton.",
    "Revenir en poussant les hanches vers l'avant."],
   d(3, "10", None, "3 fois/semaine"), ["Bâton (manche à balai)"], [], [],
   ["Perdre le contact du bâton", "Plier surtout les genoux"], "souleve-de-terre-roumain", None, [], 3, ["Hip hinge"])

ex("souleve-de-terre-roumain", "Soulevé de terre jambes semi-tendues (kettlebell ou haltères)", ["rachis-lombaire", "hanche", "ischio-jambiers"], "renforcement", 2,
   "Renforcer la chaîne postérieure et regagner la confiance pour porter des charges.",
   "Debout, charge devant les cuisses.",
   ["Faire la charnière de hanche en descendant la charge le long des jambes.", "Remonter en contractant les fessiers."],
   d(3, "8 à 12", None, "2 à 3 fois/semaine", 90, "Charge progressive : la dernière répétition doit rester propre."),
   ["Kettlebell ou haltères"], ["Phase aiguë très douloureuse."], ["Progression de charge lente (environ 5 à 10 % par semaine)."],
   ["Dos qui s'arrondit", "Charge trop lourde d'emblée"], None, "charniere-hanche-baton", ["has-lombalgie-2019"], 3, ["RDL"])

ex("glissement-nerf-sciatique", "Glissement neural du nerf sciatique", ["rachis-lombaire", "ischio-jambiers"], "neurodynamique", 1,
   "Mobiliser le nerf sciatique sans le mettre en tension (sciatique, raideur postérieure).",
   "Assis au bord d'une chaise, dos droit.",
   ["Tendre le genou en levant la tête (regard vers le haut).", "Plier le genou en baissant la tête.",
    "Mouvement fluide, sans étirement ni décharge électrique."],
   d(2, "10 à 15", None, "2 fois/jour"), ["Chaise"],
   ["Déficit neurologique qui s'aggrave (faiblesse, pied qui tombe) : avis médical d'abord."],
   ["Accepter une légère sensation qui disparaît en quelques secondes. Arrêter si fourmillements persistants."],
   ["Tirer jusqu'à la douleur", "Aller vite"], None, None, ["neurodynamique-basson-2017"], 2, ["Slider sciatique"])

ex("etirement-piriforme", "Étirement du piriforme (fessier profond)", ["hanche", "rachis-lombaire"], "etirement", 1,
   "Détendre les fessiers profonds.",
   "Allongé sur le dos, cheville posée sur le genou opposé (figure 4).",
   ["Tirer doucement la cuisse d'appui vers la poitrine.", "Sentir l'étirement dans la fesse."],
   d(3, None, 30, "1 à 2 fois/jour"), ["Tapis"], ["Prothèse totale de hanche récente (voie postérieure) : flexion + rotation à éviter."],
   [], ["Forcer sur le genou"], None, None, [], 2)

ex("etirement-flechisseurs-hanche", "Étirement des fléchisseurs de hanche (fente à genou)", ["hanche", "rachis-lombaire"], "etirement", 1,
   "Gagner en extension de hanche (position assise prolongée).",
   "Un genou au sol (sur un coussin), l'autre pied devant.",
   ["Rentrer le bassin (rétroversion) et serrer la fesse du côté du genou au sol.", "Avancer légèrement le bassin."],
   d(3, None, 30, "1 fois/jour"), ["Coussin"], [], [], ["Creuser le dos au lieu d'étirer la hanche"], None, None, [], 2)

ex("etirement-ischio-allonge", "Étirement des ischio-jambiers allongé", ["ischio-jambiers", "genou"], "etirement", 1,
   "Souplesse de l'arrière de la cuisse.",
   "Allongé sur le dos, une sangle sous le pied.",
   ["Lever la jambe tendue avec la sangle jusqu'à une tension modérée.", "Tenir, relâcher."],
   d(3, None, 30, "1 fois/jour"), ["Sangle ou serviette"],
   ["Lésion aiguë des ischio-jambiers (première semaine) : pas d'étirement forcé."],
   ["Si fourmillements dans le pied : tension sur le nerf, réduire l'amplitude."], ["Rebonds"], None, None, [], 2)

# ---------------------------------------------------------------- RACHIS THORACIQUE / POSTURE
ex("ouverture-livre", "Ouverture du livre (rotation thoracique)", ["rachis-thoracique", "epaule"], "mobilite", 1,
   "Mobilité en rotation du haut du dos.",
   "Allongé sur le côté, genoux fléchis à 90°, bras tendus devant l'un sur l'autre.",
   ["Ouvrir le bras du dessus vers l'arrière en suivant la main des yeux.", "Genoux restent collés au sol."],
   d(2, "10 par côté", None, "1 fois/jour"), ["Tapis", "Coussin sous la tête"], [], [], ["Genoux qui décollent"],
   None, "rotation-lombaire-allonge", [], 2, ["Open book"])

ex("extension-thoracique-chaise", "Extension thoracique sur dossier de chaise", ["rachis-thoracique", "rachis-cervical"], "mobilite", 1,
   "Contrer la position voûtée (travail sur écran).",
   "Assis, haut du dos contre le haut du dossier, mains derrière la tête.",
   ["Se pencher doucement en arrière au-dessus du dossier.", "Revenir. Changer de hauteur en glissant sur la chaise."],
   d(2, "8 à 10", None, "Plusieurs fois/jour"), ["Chaise à dossier"], ["Ostéoporose sévère."], [],
   ["Tirer sur la nuque"], None, None, [], 2)

ex("rouleau-thoracique", "Extension thoracique sur rouleau", ["rachis-thoracique"], "auto-massage", 1,
   "Mobilité du haut du dos, récupération.",
   "Allongé sur le dos, rouleau en travers sous le haut du dos, mains derrière la tête.",
   ["Laisser le haut du dos s'enrouler sur le rouleau.", "Déplacer le rouleau de quelques cm, sans aller sur le bas du dos."],
   d(1, None, 60, "1 fois/jour"), ["Rouleau de massage"], ["Ostéoporose."], [], ["Rouler sur les lombaires"],
   None, "extension-thoracique-chaise", ["wiewelhove-2019"], 2)

# ---------------------------------------------------------------- RACHIS CERVICAL
ex("retraction-menton", "Rétraction du menton (double menton)", ["rachis-cervical"], "controle-moteur", 1,
   "Corriger la tête projetée en avant, soulager les cervicales.",
   "Assis ou debout, regard horizontal.",
   ["Reculer la tête comme pour faire un double menton, sans baisser le regard.", "Tenir 3 à 5 s, relâcher."],
   d(2, "10", None, "Plusieurs fois/jour"), [], [], [], ["Baisser la tête", "Serrer la mâchoire"],
   "flexion-cranio-cervicale", None, ["jospt-neck-2017"], 2, ["Chin tuck"])

ex("flexion-cranio-cervicale", "Renforcement des fléchisseurs profonds du cou (allongé)", ["rachis-cervical"], "renforcement", 1,
   "Endurance des muscles profonds du cou (cervicalgie chronique, céphalée cervicogénique).",
   "Allongé sur le dos, genoux fléchis, serviette roulée sous la nuque.",
   ["Faire un petit « oui » de la tête (menton vers la gorge) en écrasant doucement la serviette.",
    "Les muscles de l'avant du cou en surface restent relâchés.", "Tenir 10 s."],
   d(1, "10 x 10 s", None, "1 à 2 fois/jour"), ["Serviette"], [], [], ["Soulever la tête", "Contracter fort les muscles superficiels"],
   "isometrie-cervicale", "retraction-menton", ["jospt-neck-2017", "jull-2002"], 2, ["Deep neck flexor"])

ex("rotation-cervicale-active", "Rotation active de la tête", ["rachis-cervical"], "mobilite", 1,
   "Maintenir la mobilité du cou (torticolis, raideur).",
   "Assis, dos droit.",
   ["Tourner lentement la tête d'un côté dans l'amplitude confortable, revenir, puis l'autre côté."],
   d(2, "10 par côté", None, "Plusieurs fois/jour"), [],
   ["Vertiges, troubles de la vue ou de la parole pendant le mouvement : arrêter et consulter en urgence."], [], ["Forcer en fin d'amplitude"],
   None, None, ["jospt-neck-2017"], 3)

ex("inclinaison-cervicale-active", "Inclinaison latérale active de la tête", ["rachis-cervical"], "mobilite", 1,
   "Mobilité latérale du cou.",
   "Assis, épaules relâchées.",
   ["Pencher l'oreille vers l'épaule sans lever l'épaule.", "Revenir et alterner."],
   d(2, "10 par côté", None, "Plusieurs fois/jour"), [], [], [], ["Tourner la tête en même temps"],
   "etirement-trapeze-superieur", None, [], 3)

ex("isometrie-cervicale", "Isométrie cervicale contre la main", ["rachis-cervical"], "renforcement", 1,
   "Renforcer le cou sans mouvement.",
   "Assis, une main sur le front (puis sur la tempe, puis derrière la tête).",
   ["Pousser la tête contre la main à environ 30 % de la force, sans bouger.", "Tenir 5 à 10 s dans chaque direction."],
   d(1, "5 par direction", None, "1 fois/jour"), [], [], [], ["Pousser trop fort"],
   None, "flexion-cranio-cervicale", ["jospt-neck-2017"], 2)

ex("etirement-trapeze-superieur", "Étirement du trapèze supérieur", ["rachis-cervical", "epaule"], "etirement", 1,
   "Détendre le haut des épaules.",
   "Assis, une main sous la fesse (pour fixer l'épaule).",
   ["Pencher la tête du côté opposé, aider très légèrement avec l'autre main.", "Tenir en respirant."],
   d(3, None, 30, "1 à 2 fois/jour"), ["Chaise"], [], ["Fourmillements dans le bras : réduire l'amplitude."],
   ["Tirer fort sur la tête"], None, "inclinaison-cervicale-active", [], 2)

ex("etirement-elevateur-scapula", "Étirement de l'élévateur de la scapula", ["rachis-cervical", "epaule"], "etirement", 1,
   "Détendre l'arrière-côté du cou.",
   "Assis, une main sous la fesse.",
   ["Tourner la tête de 45° du côté opposé puis regarder vers l'aisselle.", "Aider légèrement avec la main sur l'arrière du crâne."],
   d(3, None, 30, "1 à 2 fois/jour"), ["Chaise"], [], [], ["Forcer"], None, None, [], 2)

ex("roulement-epaules", "Haussement et roulement des épaules", ["rachis-cervical", "epaule"], "mobilite", 1,
   "Détente, pause active au bureau.",
   "Assis ou debout.",
   ["Monter les épaules vers les oreilles, les rouler vers l'arrière puis relâcher vers le bas."],
   d(2, "10", None, "Toutes les heures au bureau"), [], [], [], [], None, None, [], 2)

# ---------------------------------------------------------------- ÉPAULE / SCAPULA
ex("retraction-scapulaire", "Serrage des omoplates", ["epaule", "rachis-thoracique"], "controle-moteur", 1,
   "Activer les muscles entre les omoplates, posture.",
   "Assis ou debout, bras le long du corps.",
   ["Rapprocher les omoplates vers l'arrière et légèrement vers le bas.", "Tenir 5 s, relâcher."],
   d(2, "10 à 15", None, "1 à 2 fois/jour"), [], [], [], ["Hausser les épaules", "Creuser le dos"],
   "rowing-elastique", None, [], 2)

ex("rowing-elastique", "Tirage horizontal à l'élastique (rowing)", ["epaule", "rachis-thoracique"], "renforcement", 1,
   "Renforcer le haut du dos et stabilisateurs de l'omoplate.",
   "Debout ou assis, élastique fixé devant à hauteur de poitrine.",
   ["Tirer les coudes vers l'arrière en serrant les omoplates.", "Revenir lentement (2 à 3 s)."],
   d(3, "12 à 15", None, "3 fois/semaine", 60), ["Élastique de résistance"], [], [],
   ["Hausser les épaules", "Tirer avec les poignets"], "face-pull", "retraction-scapulaire", ["jospt-neck-2017"], 3)

ex("face-pull", "Face pull (tirage visage à l'élastique)", ["epaule"], "renforcement", 2,
   "Renforcer rotateurs externes et arrière de l'épaule.",
   "Debout, élastique fixé à hauteur des yeux, prise en pronation.",
   ["Tirer vers le visage en écartant les mains, coudes hauts.", "Finir les mains à hauteur des oreilles, revenir lentement."],
   d(3, "12 à 15", None, "2 à 3 fois/semaine", 60), ["Élastique"], [], [], ["Se cambrer"], None, "rowing-elastique", [], 3)

ex("pendule-codman", "Pendule (Codman)", ["epaule"], "mobilite", 1,
   "Mobiliser l'épaule douloureuse sans effort musculaire.",
   "Penché en avant, main valide appuyée sur une table, bras douloureux pendant.",
   ["Laisser le bras pendre, faire de petits cercles avec le corps (le bras suit passivement).", "Changer de sens."],
   d(2, None, 60, "2 à 4 fois/jour"), ["Table"], [], ["Utilisé souvent en début de rééducation post-opératoire, selon protocole du chirurgien."],
   ["Faire le mouvement avec les muscles de l'épaule"], "flexion-baton-allonge", None, [], 2)

ex("flexion-baton-allonge", "Élévation assistée avec bâton (allongé)", ["epaule"], "mobilite", 1,
   "Gagner de l'amplitude en élévation avec l'aide de l'autre bras.",
   "Allongé sur le dos, bâton tenu à deux mains.",
   ["Monter le bâton au-dessus de la tête, le bras sain guide le mouvement.", "Redescendre lentement."],
   d(2, "10", None, "2 fois/jour"), ["Bâton"], [], ["Capsulite en phase très douloureuse : rester dans l'amplitude sans douleur forte."],
   ["Se cambrer"], "glissement-mur", "pendule-codman", [], 3)

ex("rotation-externe-baton", "Rotation externe assistée avec bâton", ["epaule"], "mobilite", 1,
   "Gagner de la rotation externe (capsulite, post-opératoire selon protocole).",
   "Allongé ou debout, coude collé au corps à 90°, bâton dans les deux mains.",
   ["Le bras sain pousse le bâton pour tourner l'avant-bras douloureux vers l'extérieur.", "Revenir."],
   d(2, "10", None, "2 fois/jour"), ["Bâton"], ["Post-opératoire de l'épaule : uniquement si autorisé par le chirurgien (souvent limité en rotation externe)."],
   [], ["Décoller le coude"], "rotation-externe-elastique", None, [], 3)

ex("glissement-mur", "Glissement des mains au mur (wall slide)", ["epaule"], "mobilite", 1,
   "Élévation active assistée de l'épaule.",
   "Face au mur, avant-bras ou mains sur le mur (ou serviette sous les mains).",
   ["Faire glisser les mains vers le haut le plus loin possible sans hausser l'épaule.", "Redescendre lentement."],
   d(2, "10", None, "1 à 2 fois/jour"), ["Mur", "Serviette"], [], [], ["Hausser les épaules"],
   "elevation-plan-scapula", "flexion-baton-allonge", [], 3, ["Wall slide"])

ex("isometrie-rotation-externe", "Isométrie en rotation externe contre un mur", ["epaule"], "renforcement", 1,
   "Charger la coiffe des rotateurs quand le mouvement est douloureux (effet antalgique possible).",
   "Debout, coude plié à 90° collé au corps, dos de la main contre un mur ou cadre de porte.",
   ["Pousser vers l'extérieur contre le mur, sans mouvement, à environ 30 à 50 % de la force.", "Tenir 30 à 45 s."],
   d(5, None, 30, "1 à 2 fois/jour", 60), ["Mur"], [], [], ["Pousser trop fort", "Décoller le coude"],
   "rotation-externe-elastique", None, ["littlewood-2016"], 3)

ex("rotation-externe-elastique", "Rotation externe à l'élastique", ["epaule"], "renforcement", 1,
   "Renforcer les rotateurs externes (sous-épineux, petit rond).",
   "Debout, coude plié à 90° collé au corps (serviette roulée sous le bras), élastique dans la main.",
   ["Tourner l'avant-bras vers l'extérieur.", "Revenir lentement en 3 s."],
   d(3, "10 à 15", None, "3 fois/semaine (ou tous les jours en charge légère)", 60), ["Élastique", "Serviette"], [],
   [], ["Décoller le coude", "Tourner le tronc"], "rotation-externe-allonge-cote", "isometrie-rotation-externe",
   ["littlewood-2016", "lewis-2016-rcrsp"], 3)

ex("rotation-externe-allonge-cote", "Rotation externe allongé sur le côté avec haltère", ["epaule"], "renforcement", 2,
   "Renforcement des rotateurs externes en charge progressive.",
   "Allongé sur le côté sain, coude à 90° posé sur la hanche, petit haltère.",
   ["Lever l'haltère en tournant l'avant-bras vers le plafond.", "Redescendre lentement."],
   d(3, "8 à 15", None, "3 fois/semaine", 60), ["Haltère léger (0,5 à 3 kg)"], [], [], ["Rouler le tronc en arrière"],
   "rotation-externe-90-abduction", "rotation-externe-elastique", ["lewis-2016-rcrsp"], 3)

ex("rotation-externe-90-abduction", "Rotation externe bras à 90° d'abduction (élastique)", ["epaule"], "renforcement", 3,
   "Renforcement dans la position des sports de lancer (réathlétisation).",
   "Debout, bras écarté à 90°, coude à 90°, élastique fixé devant.",
   ["Tourner l'avant-bras vers le haut (position d'armé).", "Revenir lentement."],
   d(3, "10 à 15", None, "2 à 3 fois/semaine", 60), ["Élastique"],
   ["Instabilité antérieure non stabilisée (position d'appréhension)."], [], ["Coude qui descend"], None, "rotation-externe-allonge-cote", [], 3)

ex("rotation-interne-elastique", "Rotation interne à l'élastique", ["epaule"], "renforcement", 1,
   "Renforcer les rotateurs internes (sous-scapulaire).",
   "Debout, coude à 90° collé au corps, élastique fixé sur le côté du bras.",
   ["Ramener l'avant-bras vers le ventre.", "Revenir lentement."],
   d(3, "10 à 15", None, "3 fois/semaine", 60), ["Élastique"], [], [], ["Décoller le coude"], None, None, [], 3)

ex("elevation-plan-scapula", "Élévation dans le plan de l'omoplate (scaption)", ["epaule"], "renforcement", 2,
   "Renforcer deltoïde et sus-épineux dans un plan bien toléré.",
   "Debout, bras à 30° vers l'avant (entre devant et côté), pouces vers le haut.",
   ["Lever les bras jusqu'à hauteur d'épaules (puis plus haut si non douloureux).", "Redescendre en 3 s."],
   d(3, "8 à 15", None, "3 fois/semaine", 60), ["Haltères légers ou bouteilles d'eau"], [], [],
   ["Hausser les épaules", "Aller trop haut trop tôt"], "developpe-epaules", "glissement-mur", ["lewis-2016-rcrsp"], 3, ["Scaption"])

ex("developpe-epaules", "Développé au-dessus de la tête (haltères)", ["epaule"], "renforcement", 3,
   "Renforcement fonctionnel en élévation complète (fin de rééducation).",
   "Assis ou debout, haltères à hauteur d'épaules.",
   ["Pousser au-dessus de la tête, redescendre lentement."],
   d(3, "8 à 12", None, "2 à 3 fois/semaine", 90), ["Haltères"], [], [], ["Cambrer le dos"], None, "elevation-plan-scapula", [], 3)

ex("pompe-mur-plus", "Pompe au mur avec protraction (push-up plus)", ["epaule"], "renforcement", 1,
   "Renforcer le dentelé antérieur (stabilité de l'omoplate).",
   "Debout face au mur, mains à hauteur d'épaules.",
   ["Faire une pompe au mur.", "En fin de poussée, pousser encore pour écarter les omoplates (dos s'arrondit légèrement)."],
   d(3, "10 à 15", None, "3 fois/semaine", 60), ["Mur"], [], [], ["Hausser les épaules"], None, None, [], 3)

ex("ytw-ventre", "Y-T-W allongé sur le ventre", ["epaule", "rachis-thoracique"], "renforcement", 2,
   "Renforcer trapèzes moyens/inférieurs et arrière d'épaule.",
   "Allongé sur le ventre, front sur une serviette.",
   ["Lever les bras en forme de Y (pouces vers le haut), tenir 2 s.", "Puis en T, puis en W (coudes pliés).",
    "Garder les épaules loin des oreilles."],
   d(2, "8 par lettre", None, "3 fois/semaine", 60), ["Tapis"], [], [], ["Lever la tête", "Hausser les épaules"],
   None, "retraction-scapulaire", [], 3)

ex("etirement-transversal-epaule", "Étirement transversal de l'épaule (bras croisé)", ["epaule"], "etirement", 1,
   "Étirer l'arrière de l'épaule (capsule postérieure).",
   "Debout ou allongé.",
   ["Amener le bras devant la poitrine avec l'autre main au-dessus du coude.", "Tenir 30 s."],
   d(3, None, 30, "1 fois/jour"), [], [], [], ["Tourner le tronc"], None, None, [], 2, ["Cross-body stretch"])

# ---------------------------------------------------------------- COUDE / POIGNET / MAIN
ex("isometrie-extenseurs-poignet", "Isométrie des extenseurs du poignet", ["coude", "poignet"], "renforcement", 1,
   "Charger le tendon de l'épicondyle quand le mouvement est douloureux.",
   "Assis, avant-bras posé sur une table, paume vers le bas, poignet dans le vide.",
   ["Garder le poignet droit pendant que l'autre main appuie vers le bas (ou tenir un poids).", "Tenir 30 à 45 s."],
   d(5, None, 45, "1 à 2 fois/jour", 60), ["Table"], [], [], ["Plier le coude"], "extension-poignet-excentrique", None,
   ["coombes-2015"], 3)

ex("extension-poignet-excentrique", "Extension du poignet lente (excentrique) avec haltère", ["coude", "poignet"], "renforcement", 2,
   "Renforcement progressif des extenseurs (épicondylalgie latérale, « tennis elbow »).",
   "Assis, avant-bras sur la cuisse ou une table, paume vers le bas, haltère léger.",
   ["Monter le poignet en s'aidant de l'autre main.", "Redescendre lentement seul en 3 à 4 s."],
   d(3, "15", None, "1 fois/jour, 6 à 12 semaines", 60, "Augmenter le poids quand 3 x 15 deviennent faciles."),
   ["Haltère 0,5 à 3 kg ou bouteille"], [], [], ["Coude tendu en l'air", "Descente rapide"],
   "torsion-barre-flexible", "isometrie-extenseurs-poignet", ["coombes-2015", "cullinane-2014"], 4)

ex("torsion-barre-flexible", "Torsion de barre flexible (Tyler twist)", ["coude", "poignet"], "renforcement", 2,
   "Excentrique des extenseurs du poignet avec barre flexible.",
   "Debout, barre flexible tenue verticalement devant soi.",
   ["Tordre la barre avec la main saine, poignet douloureux en extension.", "Amener la barre à l'horizontale et laisser le poignet douloureux se dérouler lentement."],
   d(3, "15", None, "1 fois/jour", 60), ["Barre flexible (FlexBar)"], [], [], [], None, "extension-poignet-excentrique",
   ["tyler-2010"], 4)

ex("flexion-poignet-excentrique", "Flexion du poignet lente (excentrique)", ["coude", "poignet"], "renforcement", 2,
   "Renforcer les fléchisseurs (épitrochléite, « golfer's elbow »).",
   "Assis, avant-bras sur la cuisse, paume vers le haut, haltère léger.",
   ["Monter le poignet avec l'aide de l'autre main, redescendre lentement seul."],
   d(3, "15", None, "1 fois/jour", 60), ["Haltère léger"], [], [], [], None, None, [], 4)

ex("prono-supination", "Prono-supination avec haltère ou marteau", ["coude", "poignet"], "renforcement", 1,
   "Renforcer la rotation de l'avant-bras.",
   "Assis, avant-bras sur la cuisse, poignet dans le vide, marteau tenu par le manche.",
   ["Tourner lentement la paume vers le haut puis vers le bas.", "Plus la main est loin de la tête du marteau, plus c'est dur."],
   d(3, "10 à 15", None, "3 à 5 fois/semaine", 60), ["Marteau ou haltère"], [], [], [], None, None, [], 3)

ex("serrage-balle", "Serrage de balle (préhension)", ["poignet", "main"], "renforcement", 1,
   "Force de préhension.",
   "Assis, balle souple dans la main.",
   ["Serrer 3 à 5 s, relâcher."],
   d(3, "10", None, "1 fois/jour"), ["Balle souple"], [],
   ["Épicondylalgie : serrage fort souvent douloureux, adapter."], [], None, None, [], 3)

ex("glissement-tendons-doigts", "Glissement des tendons des doigts", ["poignet", "main"], "mobilite", 1,
   "Mobiliser les tendons fléchisseurs (canal carpien, post-immobilisation).",
   "Assis, coude posé, main ouverte doigts tendus.",
   ["Enchaîner 5 positions : main ouverte, crochet, poing, table (doigts tendus à 90°), poing droit.", "Tenir chaque position 3 s."],
   d(1, "5 à 10 cycles", None, "3 à 5 fois/jour"), [], [], [], [], None, None, ["has-canal-carpien"], 2,
   ["Tendon gliding"])

ex("glissement-nerf-median", "Glissement neural du nerf médian", ["poignet", "main", "coude"], "neurodynamique", 1,
   "Mobiliser le nerf médian (canal carpien) sans le mettre en tension.",
   "Debout, bras le long du corps.",
   ["Écarter le bras sur le côté, poignet en extension, en inclinant la tête du même côté.",
    "Puis plier le poignet en inclinant la tête de l'autre côté. Mouvement fluide."],
   d(2, "10", None, "2 fois/jour"), [], [], ["Arrêter si fourmillements persistants après l'exercice."], ["Tenir en tension"],
   None, None, ["neurodynamique-basson-2017"], 2)

ex("etirement-extenseurs-poignet", "Étirement des extenseurs du poignet", ["coude", "poignet"], "etirement", 1,
   "Détendre les muscles de l'avant-bras.",
   "Bras tendu devant, paume vers le bas.",
   ["Plier le poignet vers le bas avec l'autre main.", "Tenir 30 s."],
   d(3, None, 30, "1 à 2 fois/jour"), [], [], [], ["Forcer"], None, None, [], 2)

ex("deviation-ulnaire-pouce", "Mobilité et renforcement doux du pouce (De Quervain)", ["poignet", "main"], "renforcement", 1,
   "Charger progressivement les tendons du pouce après la phase douloureuse.",
   "Avant-bras posé sur le côté, élastique fin autour du pouce et de l'index.",
   ["Écarter le pouce contre l'élastique, revenir lentement."],
   d(3, "10 à 15", None, "1 fois/jour"), ["Élastique fin"], [], ["Pendant la phase aiguë, l'orthèse de repos est prioritaire."],
   [], None, None, [], 3)

# ---------------------------------------------------------------- HANCHE / FESSIERS / AINE
ex("coquillage", "Coquillage (clamshell)", ["hanche"], "renforcement", 1,
   "Renforcer le moyen fessier et les rotateurs externes.",
   "Allongé sur le côté, hanches et genoux fléchis, pieds joints.",
   ["Ouvrir le genou du dessus sans faire basculer le bassin.", "Redescendre lentement."],
   d(3, "12 à 20", None, "3 à 5 fois/semaine", 45), ["Tapis", "Élastique (option)"], [],
   ["Tendinopathie des fessiers : si douloureux, rester en isométrie."], ["Bassin qui roule en arrière"],
   "abduction-hanche-allonge", None, ["crossley-2018-sfp"], 3, ["Clamshell"])

ex("isometrie-abduction-hanche", "Isométrie en abduction de hanche (allongé)", ["hanche"], "renforcement", 1,
   "Charger les fessiers sans compression du tendon (tendinopathie du moyen fessier).",
   "Allongé sur le dos, jambes tendues, élastique ou ceinture autour des genoux.",
   ["Pousser les genoux vers l'extérieur contre la ceinture, sans mouvement.", "Tenir 30 à 45 s."],
   d(5, None, 45, "1 fois/jour", 60), ["Ceinture ou élastique"], [], [], [], "coquillage", None, ["mellor-2018-leap"], 3)

ex("abduction-hanche-allonge", "Abduction de hanche allongé sur le côté", ["hanche"], "renforcement", 2,
   "Renforcer le moyen fessier.",
   "Allongé sur le côté, jambe du dessous fléchie, jambe du dessus tendue dans l'axe du corps.",
   ["Lever la jambe légèrement en arrière, pointe du pied vers l'avant.", "Redescendre lentement."],
   d(3, "10 à 15", None, "3 fois/semaine", 60), ["Tapis", "Lest (option)"], [],
   ["Tendinopathie des fessiers : éviter de croiser la jambe ; peut être douloureux au début."], ["Jambe qui part vers l'avant"],
   "marche-laterale-elastique", "coquillage", ["crossley-2018-sfp"], 3)

ex("marche-laterale-elastique", "Marche latérale avec élastique (monster walk)", ["hanche", "genou"], "renforcement", 2,
   "Renforcer les abducteurs en charge, contrôle du genou.",
   "Debout, élastique autour des genoux ou des chevilles, demi-flexion.",
   ["Faire des pas latéraux en gardant l'élastique tendu et les genoux au-dessus des pieds."],
   d(3, "10 à 15 pas dans chaque sens", None, "3 fois/semaine", 60), ["Élastique en boucle"], [], [],
   ["Genoux qui rentrent", "Tronc qui se balance"], None, "abduction-hanche-allonge", ["crossley-2018-sfp"], 3)

ex("isometrie-adducteurs-ballon", "Serrage de ballon entre les genoux (adducteurs)", ["hanche", "aine"], "renforcement", 1,
   "Charger les adducteurs sans douleur (pubalgie, douleur d'aine).",
   "Allongé sur le dos, genoux fléchis, ballon entre les genoux.",
   ["Serrer le ballon progressivement, tenir 10 à 30 s."],
   d(3, "5 x 10 à 30 s", None, "1 fois/jour", 30), ["Ballon ou coussin"], [], [], [], "adducteurs-copenhague", None,
   ["doha-2015"], 3)

ex("adducteurs-copenhague", "Copenhagen adduction (gainage latéral adducteurs)", ["hanche", "aine"], "renforcement", 2,
   "Renforcer fortement les adducteurs (prévention des douleurs d'aine).",
   "Gainage latéral, jambe du dessus posée sur un banc (genou pour niveau 1, cheville pour niveau 2).",
   ["Soulever le bassin, la jambe du dessous rejoint le banc.", "Redescendre lentement."],
   d(1, "3 à 15 par côté selon semaine", None, "2 à 3 fois/semaine (1 fois en entretien)", 60,
     "Protocole Harøy : 3 séances/semaine au début, progression de 3 à 15 répétitions."),
   ["Banc ou chaise", "Partenaire (option)"], ["Douleur d'aine aiguë."], [], ["Bassin qui tombe"], None, "isometrie-adducteurs-ballon",
   ["haroy-2019"], 3)

ex("etirement-adducteurs", "Étirement des adducteurs (papillon)", ["hanche", "aine"], "etirement", 1,
   "Souplesse de l'intérieur des cuisses.",
   "Assis, plantes de pieds collées.",
   ["Laisser les genoux descendre, dos droit, appuyer légèrement avec les coudes."],
   d(3, None, 30, "1 fois/jour"), ["Tapis"], [], [], ["Dos rond"], None, None, [], 2)

ex("assis-debout", "Assis-debout depuis une chaise", ["genou", "hanche", "general"], "renforcement", 1,
   "Force fonctionnelle des jambes (arthrose, seniors, post-opératoire).",
   "Assis au bord d'une chaise stable, pieds à plat, bras croisés (ou aide des mains au début).",
   ["Se lever en poussant dans les talons, genoux dans l'axe des pieds.", "Se rasseoir lentement en 3 s."],
   d(3, "8 à 15", None, "3 à 5 fois/semaine", 60, "Test fonctionnel : nombre de levers en 30 s (personnes âgées)."),
   ["Chaise stable"], [], ["Prothèse de hanche récente : chaise haute et pas de flexion de hanche au-delà de 90° selon consignes."],
   ["Genoux qui rentrent", "Se laisser tomber"], "squat", None, ["has-arthrose-aps-2022", "oms-activite-2020"], 3,
   ["Sit to stand"])

ex("montee-marche", "Montée sur marche (step-up)", ["genou", "hanche"], "renforcement", 2,
   "Renforcement fonctionnel quadriceps et fessiers.",
   "Face à une marche (10 à 20 cm).",
   ["Monter avec la jambe travaillée, pousser dans le talon, genou dans l'axe.", "Redescendre lentement avec l'autre jambe."],
   d(3, "8 à 12 par côté", None, "3 fois/semaine", 60), ["Marche ou step"], [], ["Tenir une rampe si équilibre précaire."],
   ["Pousser avec la jambe du bas", "Genou qui rentre"], "descente-marche", "assis-debout", ["crossley-2018-sfp"], 3, ["Step-up"])

ex("fente-avant", "Fente avant", ["genou", "hanche"], "renforcement", 2,
   "Force et contrôle unipodal.",
   "Debout, grand pas en avant.",
   ["Descendre le genou arrière vers le sol, genou avant au-dessus du pied.", "Remonter en poussant dans le talon avant."],
   d(3, "8 à 12 par côté", None, "2 à 3 fois/semaine", 60), ["Haltères (option)"], [], [],
   ["Genou qui rentre", "Tronc qui penche"], "fente-bulgare", "montee-marche", [], 3, ["Lunge"])

ex("fente-bulgare", "Squat bulgare (pied arrière surélevé)", ["genou", "hanche"], "renforcement", 3,
   "Force unipodale avancée (réathlétisation).",
   "Pied arrière posé sur un banc.",
   ["Descendre sur la jambe avant, remonter.", "Charge progressive."],
   d(3, "6 à 12 par côté", None, "2 fois/semaine", 90), ["Banc", "Haltères"], [], [], ["Genou qui rentre"], None, "fente-avant", [], 3)

# ---------------------------------------------------------------- GENOU
ex("contraction-quadriceps", "Contraction statique du quadriceps (genou tendu)", ["genou"], "renforcement", 1,
   "Réveiller le quadriceps (post-opératoire, épanchement, début de rééducation).",
   "Assis ou allongé, jambe tendue, serviette roulée sous le genou.",
   ["Écraser la serviette avec l'arrière du genou en contractant la cuisse, pointe du pied vers soi.", "Tenir 5 à 10 s."],
   d(3, "10", None, "3 à 5 fois/jour"), ["Serviette"], [], [], ["Contracter les fessiers à la place"],
   "elevation-jambe-tendue", None, ["has-lca-2008"], 3, ["Quad set"])

ex("elevation-jambe-tendue", "Élévation jambe tendue", ["genou", "hanche"], "renforcement", 1,
   "Renforcer le quadriceps sans flexion du genou.",
   "Allongé sur le dos, une jambe fléchie, l'autre tendue.",
   ["Verrouiller le genou (contraction du quadriceps) puis lever la jambe à hauteur de l'autre genou.", "Redescendre lentement."],
   d(3, "10 à 15", None, "1 à 2 fois/jour"), ["Tapis", "Lest (option)"], [],
   ["Si le genou se plie en levant (« lag »), revenir à la contraction statique."], ["Genou qui plie"],
   "extension-genou-assis", "contraction-quadriceps", ["has-lca-2008"], 3, ["SLR"])

ex("glissement-talon", "Glissement du talon (flexion du genou)", ["genou"], "mobilite", 1,
   "Récupérer la flexion du genou.",
   "Allongé sur le dos ou assis, talon sur une serviette.",
   ["Faire glisser le talon vers les fesses, tenir 5 s, revenir.", "Aider avec une sangle si besoin."],
   d(2, "10 à 15", None, "3 fois/jour"), ["Serviette", "Sangle"], [], ["Post-opératoire : respecter les limites d'amplitude données par le chirurgien."],
   [], "velo-leger", None, ["has-lca-2008"], 4, ["Heel slide"])

ex("extension-genou-passive", "Extension passive du genou (talon surélevé)", ["genou"], "mobilite", 1,
   "Récupérer l'extension complète (priorité après chirurgie du genou).",
   "Assis ou allongé, talon posé sur un coussin, rien sous le genou.",
   ["Laisser le genou descendre par gravité, contracter le quadriceps de temps en temps."],
   d(3, None, 300, "3 à 4 fois/jour"), ["Coussin"], [], ["Ne jamais mettre de coussin sous le genou au repos après chirurgie (risque de flessum)."],
   ["Coussin sous le genou"], None, None, ["has-lca-2008"], 4)

ex("extension-genou-assis", "Extension du genou assis (avec lest)", ["genou"], "renforcement", 1,
   "Renforcer le quadriceps en chaîne ouverte.",
   "Assis sur une chaise, lest à la cheville.",
   ["Tendre le genou, tenir 2 s, redescendre lentement."],
   d(3, "10 à 15", None, "3 fois/semaine", 60), ["Chaise", "Lest"],
   ["Après ligamentoplastie du LCA : amplitude limitée (souvent 90° à 45°) les premières semaines selon protocole."],
   ["Syndrome fémoro-patellaire : souvent mieux toléré entre 90° et 45°."], [], "leg-extension-isometrie", "elevation-jambe-tendue",
   ["has-lca-2008", "crossley-2018-sfp"], 3)

ex("extension-terminale-elastique", "Extension terminale du genou avec élastique (TKE)", ["genou"], "renforcement", 1,
   "Contrôle du verrouillage du genou en charge.",
   "Debout, élastique derrière le genou, fixé devant.",
   ["Partir genou légèrement plié, tendre complètement contre l'élastique.", "Tenir 2 s."],
   d(3, "15", None, "1 fois/jour"), ["Élastique"], [], [], [], "mini-squat", None, [], 3, ["TKE"])

ex("mini-squat", "Mini-squat (0 à 45°)", ["genou", "hanche"], "renforcement", 1,
   "Renforcement en charge à faible flexion.",
   "Debout, pieds largeur de hanches, mains sur un appui si besoin.",
   ["Plier légèrement les genoux en poussant les fesses en arrière, genoux dans l'axe des pieds.", "Remonter."],
   d(3, "10 à 15", None, "3 à 5 fois/semaine", 60), ["Appui (option)"], [], [], ["Genoux qui rentrent", "Talons qui décollent"],
   "squat", "assis-debout", ["has-lca-2008", "has-arthrose-aps-2022"], 3)

ex("squat", "Squat", ["genou", "hanche"], "renforcement", 2,
   "Force globale des membres inférieurs.",
   "Debout, pieds largeur d'épaules.",
   ["Descendre en pliant hanches et genoux, dos neutre, poids sur tout le pied.", "Remonter en poussant le sol."],
   d(3, "8 à 15", None, "2 à 3 fois/semaine", 90, "Ajouter une charge progressivement."), ["Haltères ou kettlebell (option)"], [],
   [], ["Genoux qui rentrent", "Dos rond"], "fente-bulgare", "mini-squat", [], 3)

ex("chaise-murale", "Chaise contre le mur (isométrie)", ["genou"], "renforcement", 1,
   "Isométrie du quadriceps, souvent antalgique dans les tendinopathies rotuliennes.",
   "Dos au mur, glisser jusqu'à un angle de genou de 60° à 90° (selon tolérance).",
   ["Tenir la position en respirant."],
   d(5, None, 45, "1 à 2 fois/jour", 120), ["Mur"], [], [], ["Genoux qui dépassent largement les pieds"],
   "squat-espagnol", "mini-squat", ["rio-2015"], 3, ["Wall sit"])

ex("leg-extension-isometrie", "Isométrie du quadriceps sur machine ou élastique (60°)", ["genou"], "renforcement", 2,
   "Effet antalgique et charge du tendon rotulien.",
   "Assis, genou à 60° de flexion, résistance à la cheville (machine, élastique ou partenaire).",
   ["Pousser contre la résistance sans bouger, environ 70 % de l'effort maximal.", "Tenir 45 s."],
   d(5, None, 45, "1 à 2 fois/jour (dont avant l'entraînement)", 120), ["Machine leg extension ou élastique"], [], [],
   [], "squat-decline", "chaise-murale", ["rio-2015"], 4)

ex("squat-espagnol", "Squat espagnol (sangle derrière les genoux)", ["genou"], "renforcement", 2,
   "Charger fortement le quadriceps et le tendon rotulien avec le tibia vertical.",
   "Sangle solide fixée devant, passée derrière les genoux.",
   ["Se pencher en arrière contre la sangle et descendre en squat, tibias verticaux.", "Tenir en isométrie ou faire des répétitions lentes."],
   d(5, None, 45, "1 fois/jour", 120), ["Sangle solide"], [], [], [], "squat-decline", "chaise-murale", [], 4)

ex("squat-decline", "Squat unipodal sur plan incliné (25°)", ["genou"], "renforcement", 3,
   "Charge progressive du tendon rotulien (tendinopathie rotulienne).",
   "Debout sur une planche inclinée à 25°, talons en haut.",
   ["Descendre sur une jambe jusqu'à 60° de flexion en 3 s.", "Remonter avec les deux jambes."],
   d(3, "15", None, "1 fois/jour, 12 semaines", 60, "Douleur jusqu'à 4-5/10 acceptable si elle disparaît le lendemain."),
   ["Planche inclinée"], [], [], ["Genou qui rentre"], "sauts-progressifs", "squat-espagnol", ["kongsgaard-2009", "malliaras-2015"], 5,
   ["Decline squat"])

ex("descente-marche", "Descente de marche contrôlée (step-down)", ["genou", "hanche"], "renforcement", 2,
   "Contrôle excentrique du quadriceps et du genou dans l'axe.",
   "Debout sur une marche, une jambe dans le vide.",
   ["Descendre lentement le talon libre vers le sol en pliant la jambe d'appui, genou dans l'axe.", "Remonter."],
   d(3, "8 à 12", None, "3 fois/semaine", 60), ["Marche"], [], [], ["Genou qui rentre", "Bassin qui tombe"],
   "fente-bulgare", "montee-marche", ["crossley-2018-sfp"], 3, ["Step-down"])

ex("presse-heavy-slow", "Presse à cuisses lourde et lente (HSR)", ["genou"], "renforcement", 3,
   "Protocole « heavy slow resistance » pour tendinopathie rotulienne.",
   "Sur presse à cuisses.",
   ["3 s de descente, 3 s de montée, charge lourde.", "Progression : 15 répétitions max (semaine 1) vers 6 répétitions max (semaine 12)."],
   d(4, "15 à 6 (lourd)", None, "3 fois/semaine, 12 semaines", 120), ["Presse à cuisses (salle)"], [], [], [], None, "squat-decline",
   ["kongsgaard-2009"], 4, ["HSR"])

ex("etirement-quadriceps", "Étirement du quadriceps debout", ["genou", "hanche"], "etirement", 1,
   "Souplesse de l'avant de la cuisse.",
   "Debout, une main sur un appui.",
   ["Attraper la cheville derrière, genoux serrés, bassin rentré.", "Tenir 30 s."],
   d(3, None, 30, "1 fois/jour"), ["Appui"], ["Post-opératoire genou : seulement quand la flexion le permet."], [],
   ["Cambrer le dos"], None, None, [], 2)

# ---------------------------------------------------------------- CHEVILLE / PIED / MOLLET
ex("alphabet-cheville", "Alphabet avec la cheville", ["cheville"], "mobilite", 1,
   "Mobilité précoce après entorse.",
   "Assis ou allongé, jambe surélevée.",
   ["Écrire les lettres de l'alphabet avec le gros orteil, mouvement de la cheville seulement."],
   d(2, "1 alphabet", None, "3 fois/jour"), [], [], [], [], "flexion-dorsale-genou-mur", None, ["vuurberg-2018"], 3)

ex("flexion-dorsale-genou-mur", "Mobilité en flexion dorsale genou au mur (knee to wall)", ["cheville"], "mobilite", 1,
   "Récupérer la flexion dorsale de cheville (squat, course, escaliers).",
   "Face au mur, pied à quelques cm du mur.",
   ["Avancer le genou pour toucher le mur sans décoller le talon.", "Reculer le pied progressivement. Mesure : distance orteil-mur (normal environ 10 cm ou plus)."],
   d(2, "10 à 15", None, "1 à 2 fois/jour"), ["Mur"], [], [], ["Talon qui décolle", "Genou qui rentre"], None, "alphabet-cheville",
   ["vuurberg-2018"], 3, ["Knee to wall"])

ex("eversion-elastique", "Éversion de cheville à l'élastique", ["cheville"], "renforcement", 1,
   "Renforcer les fibulaires (stabilité après entorse latérale).",
   "Assis, jambe tendue, élastique autour de l'avant-pied, fixé du côté intérieur.",
   ["Tourner le pied vers l'extérieur contre l'élastique.", "Revenir lentement."],
   d(3, "15", None, "1 fois/jour", 30), ["Élastique"], [], [], ["Tourner la jambe au lieu du pied"], "equilibre-unipodal", None,
   ["vuurberg-2018", "jospt-ankle-2021"], 3)

ex("inversion-elastique", "Inversion de cheville à l'élastique", ["cheville", "pied"], "renforcement", 1,
   "Renforcer le tibial postérieur.",
   "Assis, élastique fixé du côté extérieur.",
   ["Tourner le pied vers l'intérieur contre l'élastique, revenir lentement."],
   d(3, "15", None, "1 fois/jour", 30), ["Élastique"], [], [], [], None, None, [], 3)

ex("flexion-plantaire-elastique", "Flexion plantaire à l'élastique", ["cheville", "mollet"], "renforcement", 1,
   "Renforcer le mollet sans mise en charge.",
   "Assis, jambe tendue, élastique sous l'avant-pied tenu dans les mains.",
   ["Pousser comme sur une pédale d'accélérateur, revenir lentement."],
   d(3, "15 à 20", None, "1 fois/jour", 30), ["Élastique"], [], [], [], "montee-pointes-bipodal", None, [], 3)

ex("montee-pointes-bipodal", "Montée sur la pointe des pieds (deux pieds)", ["cheville", "mollet"], "renforcement", 1,
   "Renforcer les mollets en charge.",
   "Debout, mains sur un appui.",
   ["Monter sur la pointe des pieds en 2 s, redescendre en 3 s."],
   d(3, "15 à 20", None, "1 fois/jour", 60), ["Appui"], [], [], ["Cheville qui part vers l'extérieur"],
   "montee-pointes-unipodal", "flexion-plantaire-elastique", ["silbernagel-2007"], 4, ["Calf raise"])

ex("montee-pointes-unipodal", "Montée sur la pointe d'un pied", ["cheville", "mollet"], "renforcement", 2,
   "Renforcement du mollet et du tendon d'Achille.",
   "Debout sur un pied, main sur un appui.",
   ["Monter le plus haut possible, redescendre lentement.", "Repère : un adulte sain fait environ 25 répétitions ou plus."],
   d(3, "15", None, "1 fois/jour ou 3 fois/semaine en charge", 60, "Ajouter un sac lesté quand 3 x 15 sont faciles."),
   ["Appui", "Sac à dos lesté (option)"], [], [], ["Amplitude incomplète"], "excentrique-achille-marche", "montee-pointes-bipodal",
   ["silbernagel-2007"], 5)

ex("montee-pointes-genou-flechi", "Montée sur pointes genou fléchi (soléaire)", ["cheville", "mollet"], "renforcement", 2,
   "Cibler le muscle soléaire.",
   "Debout, genoux fléchis environ 30° à 45°, ou assis avec charge sur les genoux.",
   ["Monter sur les pointes en gardant les genoux fléchis, redescendre lentement."],
   d(3, "15", None, "3 fois/semaine", 60), ["Appui", "Charge (option)"], [], [], [], None, "montee-pointes-bipodal", ["alfredson-1998"], 5)

ex("excentrique-achille-marche", "Excentrique du mollet sur marche (protocole Alfredson)", ["cheville", "mollet"], "renforcement", 2,
   "Protocole historique de la tendinopathie d'Achille (corps du tendon).",
   "Debout sur une marche, talons dans le vide.",
   ["Monter sur la pointe des deux pieds.", "Passer sur la jambe douloureuse et descendre lentement le talon sous le niveau de la marche.",
    "Faire la moitié des répétitions genou tendu, l'autre moitié genou fléchi."],
   d(3, "15 genou tendu + 15 genou fléchi", None, "2 fois/jour, 7 jours/7, 12 semaines", 60,
     "Douleur pendant l'exercice acceptée par le protocole d'origine ; d'autres protocoles (HSR, Silbernagel) sont aussi efficaces."),
   ["Marche"], ["Tendinopathie d'insertion (au niveau du talon) : ne pas descendre sous le niveau de la marche (faire sur sol plat)."],
   [], ["Descendre vite"], "sauts-pogo", "montee-pointes-unipodal", ["alfredson-1998", "silbernagel-2007", "beyer-2015"], 5, ["Alfredson"])

ex("equilibre-unipodal", "Équilibre sur un pied", ["cheville", "genou", "general"], "proprioception", 1,
   "Proprioception et prévention des récidives d'entorse et des chutes.",
   "Debout sur un pied, près d'un appui.",
   ["Tenir l'équilibre 30 s.", "Progression : yeux fermés, tête qui tourne, lancer de balle, surface instable."],
   d(3, None, 30, "1 fois/jour", 30), ["Appui"], [], ["Personnes âgées : toujours près d'un appui stable."], ["Bloquer le genou en hyperextension"],
   "equilibre-yeux-fermes", None, ["vuurberg-2018", "jospt-ankle-2021"], 2)

ex("equilibre-yeux-fermes", "Équilibre sur un pied yeux fermés", ["cheville", "general"], "proprioception", 2,
   "Proprioception sans contrôle visuel.",
   "Debout sur un pied, appui à portée de main.",
   ["Fermer les yeux et tenir 20 à 30 s."],
   d(3, None, 30, "1 fois/jour", 30), ["Appui"], ["Troubles de l'équilibre connus sans supervision."], [], [],
   "equilibre-surface-instable", "equilibre-unipodal", ["vuurberg-2018"], 2)

ex("equilibre-surface-instable", "Équilibre sur surface instable (coussin, mousse)", ["cheville", "genou"], "proprioception", 2,
   "Proprioception avancée.",
   "Debout sur un pied sur un coussin ou un plateau.",
   ["Tenir l'équilibre, puis ajouter des mouvements de bras ou des passes de balle."],
   d(3, None, 30, "3 à 5 fois/semaine", 30), ["Coussin d'équilibre ou oreiller"], [], [], [], "star-excursion", "equilibre-yeux-fermes",
   ["vuurberg-2018"], 2)

ex("star-excursion", "Étoile d'équilibre (Y-balance / star excursion)", ["cheville", "genou", "hanche"], "proprioception", 3,
   "Contrôle dynamique unipodal (rééducation et test de reprise).",
   "Debout sur un pied au centre d'une étoile ou d'un Y tracé au sol.",
   ["Aller toucher le plus loin possible avec l'autre pied dans 3 directions (avant, arrière-intérieur, arrière-extérieur).", "Revenir au centre sans poser le pied."],
   d(2, "3 par direction", None, "3 fois/semaine", 30, "Test : asymétrie de plus de 4 cm en direction avant associée à un risque de blessure."),
   ["Ruban adhésif au sol"], [], [], ["Poser le pied en appui"], "sauts-progressifs", "equilibre-surface-instable", ["plisky-2006"], 3,
   ["Y-balance"])

ex("short-foot", "Pied court (renforcement de la voûte plantaire)", ["pied"], "renforcement", 1,
   "Renforcer les muscles intrinsèques du pied.",
   "Assis puis debout, pied nu.",
   ["Rapprocher la tête du gros orteil du talon en creusant la voûte, sans recroqueviller les orteils.", "Tenir 5 à 10 s."],
   d(3, "10", None, "1 fois/jour"), [], [], [], ["Recroqueviller les orteils"], None, None, [], 2, ["Short foot"])

ex("serviette-orteils", "Ramasser une serviette avec les orteils", ["pied"], "renforcement", 1,
   "Renforcer les fléchisseurs des orteils.",
   "Assis, pied nu sur une serviette.",
   ["Froisser la serviette vers soi avec les orteils."],
   d(3, "1 serviette", None, "1 fois/jour"), ["Serviette"], [], [], [], None, None, [], 2)

ex("etirement-fascia-plantaire", "Étirement du fascia plantaire", ["pied"], "etirement", 1,
   "Diminuer la douleur du talon le matin (fasciopathie plantaire).",
   "Assis, cheville posée sur le genou opposé.",
   ["Tirer les orteils vers le tibia jusqu'à sentir la tension sous le pied.", "Faire avant les premiers pas du matin."],
   d(3, None, 30, "3 fois/jour (dont au réveil)"), [], [], [], [], "montee-pointes-serviette", None, ["digiovanni-2006", "jospt-heel-2023"], 3)

ex("montee-pointes-serviette", "Montée sur pointe avec orteils relevés (protocole Rathleff)", ["pied", "mollet"], "renforcement", 2,
   "Renforcement à forte charge pour la fasciopathie plantaire.",
   "Debout sur une marche, serviette roulée sous les orteils (orteils relevés), sur un pied.",
   ["Monter en 3 s, tenir 2 s en haut, redescendre en 3 s."],
   d(3, "12 (puis 10, puis 8 avec sac lesté)", None, "1 jour sur 2", 120), ["Marche", "Serviette", "Sac à dos lesté"], [], [], [],
   None, "etirement-fascia-plantaire", ["rathleff-2015"], 5)

ex("roulement-balle-plante", "Massage de la plante du pied avec une balle", ["pied"], "auto-massage", 1,
   "Soulagement de la plante du pied.",
   "Assis ou debout, balle (ou bouteille d'eau congelée) sous le pied.",
   ["Rouler la balle du talon aux orteils avec une pression confortable."],
   d(1, None, 120, "1 à 2 fois/jour"), ["Balle"], ["Diabète avec perte de sensibilité du pied (risque de plaie)."], [], [], None, None, [], 3)

ex("etirement-mollet-gastrocnemien", "Étirement du mollet (gastrocnémien) au mur", ["mollet", "cheville"], "etirement", 1,
   "Souplesse du mollet, genou tendu.",
   "Face au mur, une jambe en arrière tendue, talon au sol.",
   ["Avancer le bassin vers le mur jusqu'à la tension dans le mollet arrière.", "Tenir 30 s."],
   d(3, None, 30, "1 à 2 fois/jour"), ["Mur"], ["Lésion aiguë du mollet (première semaine)."], [], ["Talon qui décolle"], None, None, [], 2)

ex("etirement-soleaire", "Étirement du soléaire (genou fléchi)", ["mollet", "cheville"], "etirement", 1,
   "Souplesse du soléaire.",
   "Comme l'étirement du mollet, mais genou arrière fléchi.",
   ["Plier le genou arrière en gardant le talon au sol."],
   d(3, None, 30, "1 à 2 fois/jour"), ["Mur"], [], [], [], None, None, [], 2)

# ---------------------------------------------------------------- ISCHIO-JAMBIERS
ex("pont-ischio-talon", "Pont ischio-jambiers talons sur chaise", ["ischio-jambiers"], "renforcement", 2,
   "Renforcer les ischio-jambiers (rééducation de lésion).",
   "Allongé, talons posés sur une chaise, genoux légèrement fléchis.",
   ["Soulever le bassin en appuyant les talons, redescendre lentement.", "Progression : jambes plus tendues, puis sur une jambe."],
   d(3, "8 à 12", None, "3 fois/semaine", 60), ["Chaise ou banc"], [], [], ["Crampes : réduire l'amplitude"],
   "glissement-ischio", "pont-fessier", ["askling-2013"], 3)

ex("isometrie-ischio", "Isométrie des ischio-jambiers (talon contre le sol)", ["ischio-jambiers"], "renforcement", 1,
   "Charger sans douleur un ischio-jambier blessé (premiers jours).",
   "Allongé sur le dos, genou fléchi environ 30°, talon au sol.",
   ["Pousser le talon dans le sol (comme pour le tirer vers les fesses) sans bouger.", "Tenir 10 s, intensité sans douleur."],
   d(3, "5 x 10 s", None, "1 à 2 fois/jour"), ["Tapis"], [], [], [], "pont-ischio-talon", None, ["askling-2013"], 2)

ex("glissement-ischio", "Glissement des talons (slider curl)", ["ischio-jambiers"], "renforcement", 2,
   "Renforcement excentrique des ischio-jambiers.",
   "En pont, talons sur une serviette (sol lisse) ou des patins.",
   ["Laisser glisser les talons vers l'avant en gardant le bassin haut, puis les ramener."],
   d(3, "6 à 10", None, "2 fois/semaine", 90), ["Serviette ou patins"], [], [], ["Bassin qui tombe"], "nordic-ischio", "pont-ischio-talon",
   [], 3)

ex("extender-askling", "Exercice « L-protocol » Extender (Askling)", ["ischio-jambiers"], "renforcement", 2,
   "Renforcement en position allongée (étirement actif) du protocole L d'Askling.",
   "Allongé, hanche fléchie à 90°, cuisse tenue avec les mains.",
   ["Tendre rapidement le genou jusqu'à une légère tension, sans douleur, revenir."],
   d(3, "12", None, "1 jour sur 2", 60), ["Tapis"], [], ["Doit rester indolore (protocole Askling)."], [], None, None, ["askling-2013"], 0)

ex("nordic-ischio", "Nordic hamstring (ischio nordique)", ["ischio-jambiers"], "renforcement", 3,
   "Prévention des lésions des ischio-jambiers (environ 50 % de blessures en moins).",
   "À genoux, chevilles tenues par un partenaire ou sous un meuble lourd.",
   ["Se pencher lentement en avant, corps droit, en freinant le plus longtemps possible.", "Se rattraper avec les mains, remonter en poussant."],
   d(2, "5 à 12", None, "1 à 3 fois/semaine", 120, "Progression FIFA 11+/van der Horst : 2 x 5 en semaine 1 jusqu'à 3 x 12 ; entretien 1 séance/semaine."),
   ["Partenaire ou point d'ancrage", "Coussin pour les genoux"], ["Lésion récente des ischio-jambiers non rééduquée."],
   ["Courbatures importantes les premières semaines : commencer bas en volume."], ["Plier les hanches"], None, "glissement-ischio",
   ["van-der-horst-2015", "vandyk-2019"], 3, ["Nordic curl"])

# ---------------------------------------------------------------- PLIOMÉTRIE / RÉATHLÉTISATION
ex("sauts-pogo", "Sauts pogo (petits rebonds cheville)", ["cheville", "mollet"], "pliometrie", 2,
   "Réintroduire la raideur élastique du tendon d'Achille et de la cheville.",
   "Debout, deux pieds.",
   ["Faire de petits rebonds rapides sur l'avant-pied, genoux presque tendus.", "Progression : sur un pied, puis vers l'avant/arrière/côté."],
   d(3, "20 à 30 contacts", None, "2 à 3 fois/semaine", 90), [], ["Tendinopathie encore réactive (douleur forte le lendemain)."],
   ["Prérequis : 25 montées sur pointe d'un pied sans douleur forte."], ["Talons qui touchent le sol"], "sauts-progressifs",
   "montee-pointes-unipodal", ["silbernagel-2007"], 3, ["Pogo jumps"])

ex("sauts-progressifs", "Progression de sauts (bipodal → unipodal → réception)", ["genou", "cheville", "hanche"], "pliometrie", 3,
   "Préparer le retour au sport (réceptions, changements de direction).",
   "Debout, surface souple.",
   ["Sauts sur place deux pieds, réception amortie genoux dans l'axe.", "Sauts avant/arrière/côté.",
    "Sauts sur un pied avec réception stabilisée 2 s.", "Puis enchaînements (hop tests)."],
   d(3, "5 à 10 par variante", None, "2 fois/semaine", 120, "Volume par séance : 60 à 120 contacts au début."),
   ["Surface souple"], ["Post-LCA : pas avant l'autorisation de l'équipe (souvent 3 à 4 mois), avec force suffisante."],
   ["Critère avant les sauts unipodaux : squat unipodal propre et force du quadriceps à au moins 70 % de l'autre côté (repère usuel)."],
   ["Genou qui rentre à la réception", "Réception jambe tendue"], "changements-direction", "star-excursion", ["ardern-2016", "kotsifaki-2023-lca"], 3)

ex("course-reprise", "Programme de reprise de course (marche-course)", ["general", "genou", "cheville"], "reathletisation", 2,
   "Retour progressif à la course après blessure.",
   "Terrain plat et régulier.",
   ["Alterner 1 min course / 1 min marche x 10, puis augmenter la part de course à chaque séance réussie.",
    "Séance réussie = douleur ≤ 3/10 pendant et revenue à l'état initial le lendemain matin.", "1 jour de repos entre les séances au début."],
   d(1, None, 1200, "3 fois/semaine", None, "Prérequis courants : marche rapide 30 min sans douleur, 10 sauts sur un pied, équilibre 30 s."),
   ["Chaussures de course"], [], [], ["Augmenter vitesse et volume en même temps"], "changements-direction", "marche-progressive",
   ["ardern-2016"], 3, ["Walk-run"])

ex("changements-direction", "Changements de direction et appuis (réathlétisation)", ["genou", "cheville", "hanche"], "reathletisation", 3,
   "Retrouver les appuis spécifiques au sport (pivots, freinages).",
   "Terrain de sport, plots.",
   ["Courses en slalom à vitesse modérée.", "Puis changements de direction à 45°, puis 90°, puis 180°.",
    "Puis réactions à un signal (décision non anticipée)."],
   d(4, "4 à 6 passages", None, "2 fois/semaine", 120), ["Plots"], ["Instabilité du genou ressentie."], [],
   ["Genou qui rentre lors de l'appui"], None, "course-reprise", ["ardern-2016", "kotsifaki-2023-lca"], 3)

# ---------------------------------------------------------------- AUTO-MASSAGE / RÉCUPÉRATION
ex("rouleau-mollet", "Rouleau de massage sur le mollet", ["mollet"], "auto-massage", 1,
   "Sensation de récupération, gain temporaire de souplesse.",
   "Assis, mollet sur le rouleau, mains au sol.",
   ["Rouler lentement de la cheville au genou, s'arrêter 10 à 20 s sur les zones sensibles."],
   d(1, None, 90, "Après l'effort"), ["Rouleau de massage"], ["Suspicion de phlébite (mollet chaud, gonflé, douloureux) : ne pas masser, consulter."],
   [], ["Rouler sur l'arrière du genou"], None, None, ["wiewelhove-2019"], 4, ["Foam roller"])

ex("rouleau-quadriceps", "Rouleau de massage sur la cuisse (quadriceps)", ["genou", "hanche"], "auto-massage", 1,
   "Récupération et sensation de souplesse.",
   "Allongé sur le ventre, avant de la cuisse sur le rouleau, appui sur les avant-bras.",
   ["Rouler de la hanche au-dessus du genou."], d(1, None, 90, "Après l'effort"), ["Rouleau"], [], [], [], None, None, ["wiewelhove-2019"], 4)

ex("rouleau-ischio", "Rouleau de massage arrière de cuisse", ["ischio-jambiers"], "auto-massage", 1,
   "Récupération.",
   "Assis, arrière des cuisses sur le rouleau.",
   ["Rouler du pli de la fesse au-dessus du genou."], d(1, None, 90, "Après l'effort"), ["Rouleau"],
   ["Lésion récente des ischio-jambiers."], [], [], None, None, ["wiewelhove-2019"], 4)

ex("rouleau-fessier", "Rouleau ou balle sur les fessiers", ["hanche"], "auto-massage", 1,
   "Détente des fessiers.",
   "Assis sur le rouleau, cheville sur le genou opposé.",
   ["Pencher sur la fesse étirée et rouler doucement."], d(1, None, 90, "Après l'effort"), ["Rouleau ou balle"],
   [], ["Douleur sciatique : ne pas appuyer sur un point qui déclenche des décharges."], [], None, None, ["wiewelhove-2019"], 4)

ex("rouleau-bandelette", "Rouleau sur l'extérieur de la cuisse (TFL)", ["hanche", "genou"], "auto-massage", 1,
   "Détendre le tenseur du fascia lata (la bandelette elle-même s'étire peu).",
   "Allongé sur le côté, rouleau sous la hanche.",
   ["Rouler sur la partie haute (sous l'os de la hanche), pas sur le genou."],
   d(1, None, 60, "Après l'effort"), ["Rouleau"], [], ["Très douloureux chez beaucoup : bénéfice modeste, optionnel."], [], None, None, ["wiewelhove-2019"], 4)
