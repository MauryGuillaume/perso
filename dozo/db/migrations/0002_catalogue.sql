-- 0002_catalogue.sql — catalogue de départ de Dozo : 226 défis dans 8 univers et 5 cures.
-- Rédigés et relus à la main : micro-actions sans effort intense, sans privation, sans risque ; « pas aujourd'hui » toujours possible.
-- Ajout seul (on conflict do nothing) : une mise à jour du catalogue se fait dans une nouvelle migration, ou depuis l'Atelier (Données › defis).

/* lien : 30 défis */
insert into defis (code, univers, niveau, texte, astuce, moment) values
  ('lien-001', 'lien', 1, 'Envoie un message à quelqu’un que tu n’as pas vu depuis longtemps.', 'Pas besoin d’une raison : « J’ai pensé à toi aujourd’hui » suffit.', 'tous'),
  ('lien-002', 'lien', 1, 'Remercie quelqu’un par écrit pour une chose précise.', 'Plus c’est précis, plus ça touche : « merci d’avoir… »', 'tous'),
  ('lien-003', 'lien', 1, 'Fais un vrai compliment à une personne que tu croises aujourd’hui.', 'Complimente un choix plutôt qu’un physique : une idée, un goût, un geste.', 'tous'),
  ('lien-004', 'lien', 1, 'Appelle un proche au lieu de lui écrire.', 'Même 3 minutes. La voix fait plus que dix messages.', 'tous'),
  ('lien-005', 'lien', 1, 'Demande à quelqu’un comment il va, et écoute vraiment la réponse.', 'Pose une deuxième question avant de parler de toi.', 'tous'),
  ('lien-006', 'lien', 1, 'Envoie une vieille photo à la personne qui est dessus.', 'Ajoute un souvenir de ce jour-là.', 'tous'),
  ('lien-007', 'lien', 1, 'Dis bonjour en regardant dans les yeux chaque personne que tu croises au travail ou en magasin.', 'Un sourire en plus, c’est le niveau bonus.', 'tous'),
  ('lien-008', 'lien', 1, 'Retiens le prénom d’une personne que tu vois souvent sans le connaître.', 'La boulangère, le gardien, un voisin : demande-le simplement.', 'tous'),
  ('lien-009', 'lien', 1, 'Laisse un avis positif à un petit commerce que tu aimes.', 'Deux phrases sincères aident plus qu’on ne croit.', 'tous'),
  ('lien-010', 'lien', 1, 'Écris à un ancien collègue ou camarade pour prendre des nouvelles.', 'Rappelle un bon moment partagé, ça lance la conversation.', 'tous'),
  ('lien-011', 'lien', 1, 'Partage un article, une chanson ou une vidéo avec quelqu’un qui va l’aimer.', 'Dis-lui pourquoi tu as pensé à lui.', 'tous'),
  ('lien-012', 'lien', 1, 'Pose ton téléphone pendant tout un repas avec quelqu’un.', 'Retourne-le ou laisse-le dans une autre pièce.', 'tous'),
  ('lien-013', 'lien', 1, 'Souhaite une bonne journée par message à trois personnes.', 'Un emoji soleil compte comme un message.', 'tous'),
  ('lien-014', 'lien', 1, 'Raconte à un proche une bonne nouvelle de ta journée.', 'Les bonnes nouvelles se partagent moins que les soucis : rééquilibre.', 'tous'),
  ('lien-015', 'lien', 1, 'Demande un conseil à quelqu’un dont tu admires une qualité.', 'Les gens adorent qu’on leur demande conseil.', 'tous'),
  ('lien-016', 'lien', 1, 'Envoie un message vocal plutôt qu’un message écrit.', 'Trente secondes suffisent.', 'tous'),
  ('lien-017', 'lien', 1, 'Félicite quelqu’un pour une réussite, même petite.', 'Un examen, un projet, un gâteau réussi : tout compte.', 'tous'),
  ('lien-018', 'lien', 1, 'Propose ton aide à quelqu’un pour une petite chose.', 'Porter un sac, relire un texte, prêter un outil.', 'tous'),
  ('lien-019', 'lien', 2, 'Organise un café, un déjeuner ou un appel vidéo avec un ami cette semaine.', 'Propose deux dates précises : c’est plus facile de dire oui.', 'tous'),
  ('lien-020', 'lien', 2, 'Écris une vraie carte ou une lettre à la main et poste-la.', 'Quelques lignes suffisent. Le timbre, c’est la magie.', 'tous'),
  ('lien-021', 'lien', 2, 'Appelle un grand-parent ou une personne âgée de ton entourage.', 'Demande-lui un souvenir de quand elle avait ton âge.', 'tous'),
  ('lien-022', 'lien', 2, 'Fais une surprise à quelqu’un : un café, une fleur, un petit mot.', 'Le prix n’a aucune importance, l’intention si.', 'tous'),
  ('lien-023', 'lien', 2, 'Prends des nouvelles d’une personne qui traverse un moment difficile.', 'Pas besoin de solution : « je pense à toi » suffit.', 'tous'),
  ('lien-024', 'lien', 2, 'Fais un jeu de société ou de cartes avec quelqu’un.', 'Même une partie rapide.', 'weekend'),
  ('lien-025', 'lien', 2, 'Prépare ou partage un repas avec un voisin, un ami ou un collègue.', 'Un goûter compte aussi.', 'tous'),
  ('lien-026', 'lien', 2, 'Écris à un ancien professeur ou mentor ce qu’il t’a apporté.', 'Il n’en saura peut-être jamais rien autrement.', 'tous'),
  ('lien-027', 'lien', 3, 'Recontacte une personne avec qui tu t’es éloigné(e) sans vraie raison.', 'Commence simplement : « Ça fait longtemps, tu me manques. »', 'tous'),
  ('lien-028', 'lien', 3, 'Présente-toi à un voisin que tu ne connais pas encore.', 'Un prétexte : un colis, une plante, une question sur le quartier.', 'tous'),
  ('lien-029', 'lien', 3, 'Dis à quelqu’un de proche ce qu’il compte pour toi, avec des mots.', 'À l’oral ou par écrit, peu importe : dis-le.', 'tous'),
  ('lien-030', 'lien', 3, 'Excuse-toi pour une chose que tu traînes depuis un moment.', 'Sans te justifier : reconnais, puis demande comment réparer.', 'tous')
on conflict (code) do nothing;

/* calme : 30 défis */
insert into defis (code, univers, niveau, texte, astuce, moment) values
  ('calme-001', 'calme', 1, 'Fais 3 respirations lentes avant de déverrouiller ton téléphone le matin.', 'Inspire par le nez sur 4 temps, expire sur 6.', 'tous'),
  ('calme-002', 'calme', 1, 'Bois ton café ou ton thé sans écran, juste en le savourant.', 'Remarque la chaleur, l’odeur, le goût.', 'tous'),
  ('calme-003', 'calme', 1, 'Pose ton téléphone dans une autre pièce pendant 30 minutes.', 'Mets un minuteur si ça te rassure.', 'tous'),
  ('calme-004', 'calme', 1, 'Regarde le ciel pendant une minute, sans rien faire d’autre.', 'Cherche une forme dans les nuages.', 'tous'),
  ('calme-005', 'calme', 1, 'Fais une pause de 2 minutes, yeux fermés, en écoutant les sons autour de toi.', 'Compte combien de sons différents tu entends.', 'tous'),
  ('calme-006', 'calme', 1, 'Coupe les notifications d’une application qui te dérange souvent.', 'Celle à laquelle tu penses en lisant ceci.', 'tous'),
  ('calme-007', 'calme', 1, 'Marche 5 minutes sans téléphone ni écouteurs.', 'Laisse ton esprit vagabonder.', 'tous'),
  ('calme-008', 'calme', 1, 'Écris en vrac tout ce qui t’encombre la tête, pendant 3 minutes.', 'Pas besoin de relire : vider suffit.', 'tous'),
  ('calme-009', 'calme', 1, 'Mange les premières bouchées de ton repas en silence et lentement.', 'Pose ta fourchette entre deux bouchées.', 'tous'),
  ('calme-010', 'calme', 1, 'Fais une chose à la fois pendant une heure.', 'Pas de musique, pas d’onglets en plus : une seule tâche.', 'tous'),
  ('calme-011', 'calme', 1, 'Range ton téléphone 30 minutes avant de dormir.', 'Un livre ou de la musique douce à la place.', 'tous'),
  ('calme-012', 'calme', 1, 'Étire tes épaules et ta nuque en respirant lentement pendant une minute.', 'Fais rouler les épaules vers l’arrière, doucement.', 'tous'),
  ('calme-013', 'calme', 1, 'Fais une respiration carrée : 4 temps inspire, 4 bloque, 4 expire, 4 bloque, trois fois.', 'Idéal avant un moment stressant.', 'tous'),
  ('calme-014', 'calme', 1, 'Passe une minute à observer un objet comme si tu le voyais pour la première fois.', 'Couleurs, texture, poids, détails.', 'tous'),
  ('calme-015', 'calme', 1, 'Ne regarde pas tes mails ni tes messages pendant la première demi-heure de la journée.', 'Commence par toi, pas par les autres.', 'semaine'),
  ('calme-016', 'calme', 1, 'Écoute un morceau de musique en entier, sans rien faire d’autre.', 'Ferme les yeux si tu peux.', 'tous'),
  ('calme-017', 'calme', 1, 'Allume une bougie ou baisse la lumière ce soir pendant un moment calme.', 'Le cerveau comprend le signal : on ralentit.', 'tous'),
  ('calme-018', 'calme', 1, 'Souris-toi dans le miroir pendant 10 secondes.', 'Ça paraît idiot, et pourtant.', 'tous'),
  ('calme-019', 'calme', 2, 'Fais 10 minutes de méditation guidée ou de silence assis.', 'Quand ton esprit part, ramène-le doucement à ta respiration.', 'tous'),
  ('calme-020', 'calme', 2, 'Passe une soirée sans réseaux sociaux.', 'Supprime l’app de l’écran d’accueil juste pour ce soir.', 'tous'),
  ('calme-021', 'calme', 2, 'Prends un bain ou une longue douche chaude, sans te presser.', 'Pas de podcast : juste l’eau.', 'tous'),
  ('calme-022', 'calme', 2, 'Fais une sieste de 15 minutes ou un repos allongé.', 'Mets une alarme pour ne pas dépasser 20 minutes.', 'weekend'),
  ('calme-023', 'calme', 2, 'Va passer 15 minutes dans un parc, un jardin ou près de l’eau.', 'Assieds-toi et regarde autour de toi.', 'tous'),
  ('calme-024', 'calme', 2, 'Dessine ou gribouille librement pendant 10 minutes.', 'Aucun talent requis, aucun résultat attendu.', 'tous'),
  ('calme-025', 'calme', 2, 'Prépare ta journée de demain ce soir en 3 lignes, puis ferme le carnet.', 'Ta tête dormira mieux avec un plan posé ailleurs.', 'tous'),
  ('calme-026', 'calme', 2, 'Fais une promenade de 15 minutes en remarquant 5 choses belles.', 'Une couleur, un son, une odeur, une lumière, un visage.', 'tous'),
  ('calme-027', 'calme', 3, 'Passe une demi-journée sans téléphone.', 'Préviens tes proches, puis range-le dans un tiroir.', 'weekend'),
  ('calme-028', 'calme', 3, 'Dis non à une sollicitation qui ne te convient pas, calmement.', '« Pas cette fois, merci » est une phrase complète.', 'tous'),
  ('calme-029', 'calme', 3, 'Désinstalle une application qui te fait perdre du temps, pour une semaine.', 'Tu pourras la réinstaller si elle te manque vraiment.', 'tous'),
  ('calme-030', 'calme', 3, 'Fais 20 minutes de yoga doux ou d’étirements guidés.', 'Écoute ton corps : aucune posture ne doit faire mal.', 'tous')
on conflict (code) do nothing;

/* corps : 30 défis */
insert into defis (code, univers, niveau, texte, astuce, moment) values
  ('corps-001', 'corps', 1, 'Bois un grand verre d’eau dès ton réveil.', 'Prépare-le la veille sur ta table de nuit.', 'tous'),
  ('corps-002', 'corps', 1, 'Prends les escaliers au lieu de l’ascenseur aujourd’hui.', 'Même juste un ou deux étages.', 'tous'),
  ('corps-003', 'corps', 1, 'Lève-toi et marche 2 minutes toutes les heures pendant la matinée.', 'Un minuteur sur ton téléphone aide beaucoup.', 'semaine'),
  ('corps-004', 'corps', 1, 'Étire-toi 2 minutes en te levant.', 'Bras vers le ciel, puis penche-toi doucement d’un côté et de l’autre.', 'tous'),
  ('corps-005', 'corps', 1, 'Mange un fruit ou un légume de plus aujourd’hui.', 'Une pomme dans le sac, des tomates cerises au déjeuner.', 'tous'),
  ('corps-006', 'corps', 1, 'Fais un appel téléphonique en marchant.', 'Marcher aide aussi à mieux réfléchir.', 'tous'),
  ('corps-007', 'corps', 1, 'Va te coucher 15 minutes plus tôt que d’habitude.', 'Mets une alarme « au lit » ce soir.', 'tous'),
  ('corps-008', 'corps', 1, 'Descends un arrêt plus tôt ou gare-toi un peu plus loin.', 'Quelques centaines de pas en plus, sans y penser.', 'tous'),
  ('corps-009', 'corps', 1, 'Tiens-toi bien droit(e) pendant 5 minutes, épaules relâchées.', 'Imagine un fil qui tire le haut de ta tête vers le plafond.', 'tous'),
  ('corps-010', 'corps', 1, 'Danse sur une chanson que tu aimes.', 'Seul(e) dans ta cuisine, c’est parfait.', 'tous'),
  ('corps-011', 'corps', 1, 'Prends l’air dehors 10 minutes à la lumière du jour.', 'Le matin, c’est encore mieux pour le sommeil.', 'tous'),
  ('corps-012', 'corps', 1, 'Remplace une boisson sucrée par de l’eau ou une tisane aujourd’hui.', 'Ajoute du citron ou de la menthe à ton eau.', 'tous'),
  ('corps-013', 'corps', 1, 'Fais 10 montées sur la pointe des pieds en te brossant les dents.', 'Tiens-toi au lavabo si besoin.', 'tous'),
  ('corps-014', 'corps', 1, 'Pose ton regard au loin 20 secondes toutes les 20 minutes devant un écran.', 'Tes yeux te diront merci.', 'tous'),
  ('corps-015', 'corps', 1, 'Masse-toi les mains ou les pieds pendant 2 minutes.', 'Une crème hydratante rend ça encore plus agréable.', 'tous'),
  ('corps-016', 'corps', 1, 'Mange assis(e), sans écran, au moins un repas aujourd’hui.', 'Le corps sent mieux quand il a assez mangé.', 'tous'),
  ('corps-017', 'corps', 1, 'Fais une pause « épaules » : monte-les vers les oreilles, puis relâche, 5 fois.', 'Expire en relâchant.', 'tous'),
  ('corps-018', 'corps', 1, 'Marche 5 minutes après un repas.', 'Une petite boucle autour du pâté de maisons suffit.', 'tous'),
  ('corps-019', 'corps', 2, 'Marche 20 minutes d’un bon pas.', 'Assez vite pour sentir ton souffle, pas pour être essoufflé(e).', 'tous'),
  ('corps-020', 'corps', 2, 'Cuisine un repas maison avec des produits simples.', 'Une soupe, une omelette aux légumes, une salade composée.', 'tous'),
  ('corps-021', 'corps', 2, 'Fais 10 minutes d’étirements doux le soir.', 'Ne force jamais : tu dois pouvoir respirer calmement.', 'tous'),
  ('corps-022', 'corps', 2, 'Va au travail ou fais une course à pied ou à vélo.', 'Si c’est trop loin, une partie du trajet seulement.', 'tous'),
  ('corps-023', 'corps', 2, 'Prépare ton déjeuner de demain ce soir.', 'Moins de stress demain midi, plus de légumes.', 'tous'),
  ('corps-024', 'corps', 2, 'Fais une balade de 30 minutes dans la nature.', 'Forêt, parc, bord de rivière : ce que tu as près de chez toi.', 'weekend'),
  ('corps-025', 'corps', 2, 'Passe une journée sans grignoter entre les repas.', 'Un verre d’eau quand l’envie arrive, puis attends 10 minutes.', 'tous'),
  ('corps-026', 'corps', 2, 'Joue à un jeu qui fait bouger : badminton, frisbee, ballon, trampoline.', 'Avec des enfants, c’est encore plus drôle.', 'weekend'),
  ('corps-027', 'corps', 3, 'Essaie une activité sportive que tu n’as jamais faite.', 'Un cours d’essai, une vidéo pour débutant, à ton rythme.', 'tous'),
  ('corps-028', 'corps', 3, 'Fais 45 minutes de marche ou de vélo tranquille.', 'Choisis un but : une boulangerie, un point de vue.', 'weekend'),
  ('corps-029', 'corps', 3, 'Éteins tous les écrans une heure avant de dormir.', 'Prépare un livre ou une activité calme à l’avance.', 'tous'),
  ('corps-030', 'corps', 3, 'Prépare un plat avec un légume que tu n’achètes jamais.', 'Panais, blettes, fenouil, patate douce : choisis au marché.', 'tous')
on conflict (code) do nothing;

/* curiosite : 30 défis */
insert into defis (code, univers, niveau, texte, astuce, moment) values
  ('curio-001', 'curiosite', 1, 'Apprends un mot dans une langue que tu ne parles pas.', 'Essaie de l’utiliser une fois aujourd’hui, même pour rire.', 'tous'),
  ('curio-002', 'curiosite', 1, 'Écoute un morceau d’un genre musical que tu ne connais pas.', 'Jazz éthiopien, fado, k-pop, musique baroque : au hasard.', 'tous'),
  ('curio-003', 'curiosite', 1, 'Cherche l’origine d’une expression que tu utilises souvent.', '« Poser un lapin », « avoir le cafard »… les histoires sont souvent folles.', 'tous'),
  ('curio-004', 'curiosite', 1, 'Lis un article sur un sujet dont tu ne sais rien.', 'Ouvre une encyclopédie en ligne sur une page au hasard.', 'tous'),
  ('curio-005', 'curiosite', 1, 'Observe un arbre de ta rue et trouve son nom.', 'Une appli de reconnaissance de plantes ou un voisin jardinier.', 'tous'),
  ('curio-006', 'curiosite', 1, 'Pose une question « pourquoi ? » sur un objet du quotidien et trouve la réponse.', 'Pourquoi les crayons sont-ils jaunes ? Pourquoi le ciel est bleu ?', 'tous'),
  ('curio-007', 'curiosite', 1, 'Regarde une carte et trouve une ville dont tu n’as jamais entendu parler.', 'Lis trois choses sur elle.', 'tous'),
  ('curio-008', 'curiosite', 1, 'Apprends une nouvelle astuce sur un outil que tu utilises tous les jours.', 'Un raccourci clavier, une fonction cachée de ton téléphone.', 'tous'),
  ('curio-009', 'curiosite', 1, 'Demande à quelqu’un de t’expliquer son métier en une minute.', 'Pose-lui ensuite la question « Qu’est-ce que tu préfères dedans ? »', 'tous'),
  ('curio-010', 'curiosite', 1, 'Lis 10 pages d’un livre.', 'Le livre qui traîne sur ta table de nuit est parfait.', 'tous'),
  ('curio-011', 'curiosite', 1, 'Apprends le nom d’une étoile ou d’une constellation visible ce soir.', 'Une appli d’astronomie te montre le ciel en direct.', 'tous'),
  ('curio-012', 'curiosite', 1, 'Goûte un fruit ou un aliment que tu n’as jamais mangé.', 'Rayon exotique ou épicerie du monde.', 'tous'),
  ('curio-013', 'curiosite', 1, 'Prends un autre chemin que d’habitude pour un trajet.', 'Lève les yeux : façades, toits, détails.', 'tous'),
  ('curio-014', 'curiosite', 1, 'Écoute un podcast court sur un sujet inconnu.', 'Histoire, science, cuisine : 10 minutes suffisent.', 'tous'),
  ('curio-015', 'curiosite', 1, 'Cherche ce qui s’est passé le jour de ta naissance, il y a 100 ans.', 'Les éphémérides en ligne sont pleines de surprises.', 'tous'),
  ('curio-016', 'curiosite', 1, 'Apprends à dire « merci » dans trois nouvelles langues.', 'Prononce-les à voix haute.', 'tous'),
  ('curio-017', 'curiosite', 1, 'Regarde un court documentaire sur un animal que tu ne connais pas.', 'Le tardigrade, l’axolotl, le pangolin…', 'tous'),
  ('curio-018', 'curiosite', 1, 'Note une idée, même farfelue, qui te passe par la tête.', 'Un carnet d’idées devient vite un trésor.', 'tous'),
  ('curio-019', 'curiosite', 2, 'Apprends trois accords de guitare, de piano ou de ukulélé en vidéo.', 'Pas d’instrument ? Une application de piano suffit.', 'tous'),
  ('curio-020', 'curiosite', 2, 'Visite un musée, une expo ou un lieu de ta ville où tu n’es jamais allé(e).', 'Beaucoup de musées sont gratuits certains jours.', 'weekend'),
  ('curio-021', 'curiosite', 2, 'Cuisine une recette d’un pays que tu ne connais pas.', 'Un plat simple : un dal, une shakshuka, un ceviche.', 'tous'),
  ('curio-022', 'curiosite', 2, 'Apprends à faire un nœud utile (chaise, cabestan, nœud plat).', 'Une ficelle et une vidéo suffisent.', 'tous'),
  ('curio-023', 'curiosite', 2, 'Regarde un film d’un pays dont tu n’as jamais vu de film.', 'Iran, Corée, Sénégal, Islande : il y a des pépites.', 'weekend'),
  ('curio-024', 'curiosite', 2, 'Fais un plan de ton quartier de mémoire, puis vérifie.', 'Tu vas découvrir des rues oubliées.', 'tous'),
  ('curio-025', 'curiosite', 2, 'Apprends 10 mots utiles dans une langue que tu aimerais parler.', 'Bonjour, merci, s’il vous plaît, pardon, combien…', 'tous'),
  ('curio-026', 'curiosite', 2, 'Découvre comment fonctionne un objet que tu utilises sans comprendre.', 'Le réfrigérateur, le Wi-Fi, la chasse d’eau…', 'tous'),
  ('curio-027', 'curiosite', 3, 'Inscris-toi à un atelier ou un cours d’essai sur un sujet nouveau.', 'Poterie, langue, théâtre, codage : ce qui t’intrigue.', 'tous'),
  ('curio-028', 'curiosite', 3, 'Apprends par cœur un court poème.', 'Quatre vers par jour, et récite-le à quelqu’un.', 'tous'),
  ('curio-029', 'curiosite', 3, 'Écris une page sur un souvenir d’enfance que tu n’as jamais raconté.', 'Les détails sensoriels font revenir le reste.', 'tous'),
  ('curio-030', 'curiosite', 3, 'Pars explorer un village ou un quartier où tu n’as jamais mis les pieds.', 'À moins d’une heure de chez toi.', 'weekend')
on conflict (code) do nothing;

/* maison : 30 défis */
insert into defis (code, univers, niveau, texte, astuce, moment) values
  ('maison-001', 'maison', 1, 'Vide un seul tiroir et garde seulement ce qui sert.', 'Commence par celui qui coince.', 'tous'),
  ('maison-002', 'maison', 1, 'Range ton bureau ou ta table pendant 2 minutes chrono.', 'Mets un minuteur, et arrête-toi quand il sonne.', 'tous'),
  ('maison-003', 'maison', 1, 'Jette 5 choses qui ne servent plus à rien.', 'Stylos qui ne marchent plus, prospectus, emballages…', 'tous'),
  ('maison-004', 'maison', 1, 'Fais ton lit dès que tu te lèves.', 'La chambre paraît rangée en 30 secondes.', 'tous'),
  ('maison-005', 'maison', 1, 'Lave la seule chose qui traîne dans l’évier.', 'Juste celle-là. C’est souvent le début d’un élan.', 'tous'),
  ('maison-006', 'maison', 1, 'Trie 5 photos de ton téléphone : supprime les floues et les doublons.', 'Ton espace de stockage te remerciera.', 'tous'),
  ('maison-007', 'maison', 1, 'Ouvre grand les fenêtres 5 minutes pour aérer.', 'Même en hiver : l’air se renouvelle vite.', 'tous'),
  ('maison-008', 'maison', 1, 'Range les chaussures de l’entrée.', 'Une entrée dégagée change l’humeur en rentrant.', 'tous'),
  ('maison-009', 'maison', 1, 'Arrose ou dépoussière une plante.', 'Pas de plante ? Cueille une branche ou achète un petit pot.', 'tous'),
  ('maison-010', 'maison', 1, 'Désabonne-toi de 3 newsletters que tu ne lis jamais.', 'Le lien est tout en bas du mail.', 'tous'),
  ('maison-011', 'maison', 1, 'Range un seul étage de ton réfrigérateur.', 'Vérifie les dates en passant.', 'tous'),
  ('maison-012', 'maison', 1, 'Plie le linge qui attend, juste une pile.', 'Mets de la musique, ça va plus vite.', 'tous'),
  ('maison-013', 'maison', 1, 'Nettoie l’écran de ton téléphone et de ton ordinateur.', 'Un chiffon doux, à peine humide.', 'tous'),
  ('maison-014', 'maison', 1, 'Mets un objet qui n’est pas à sa place à sa place, puis un autre, puis un troisième.', 'Trois, pas plus.', 'tous'),
  ('maison-015', 'maison', 1, 'Vide ton sac et ne remets que l’essentiel.', 'Tickets, miettes, papiers : dehors.', 'tous'),
  ('maison-016', 'maison', 1, 'Range ton bureau d’ordinateur : 5 fichiers rangés ou supprimés.', 'Un dossier « à trier » vaut mieux que rien.', 'tous'),
  ('maison-017', 'maison', 1, 'Change une ampoule grillée ou répare un petit truc qui traîne.', 'Le bouton décousu, la vis qui bouge…', 'tous'),
  ('maison-018', 'maison', 1, 'Prépare tes affaires de demain ce soir.', 'Vêtements, sac, clés : demain matin sera plus doux.', 'tous'),
  ('maison-019', 'maison', 2, 'Trie une étagère de ton placard et mets de côté ce que tu ne portes plus.', 'Un vêtement pas porté depuis un an peut partir.', 'tous'),
  ('maison-020', 'maison', 2, 'Fais un grand ménage d’une seule pièce, 15 minutes.', 'La salle de bain est rapide et très gratifiante.', 'tous'),
  ('maison-021', 'maison', 2, 'Prépare un carton de dons pour une association.', 'Vêtements, livres, jouets en bon état.', 'tous'),
  ('maison-022', 'maison', 2, 'Range tes papiers importants dans une seule chemise.', 'Factures, contrats, garanties : un seul endroit.', 'tous'),
  ('maison-023', 'maison', 2, 'Fais l’inventaire de tes placards de cuisine et note ce qu’il faut finir.', 'Puis cuisine avec l’un de ces produits cette semaine.', 'tous'),
  ('maison-024', 'maison', 2, 'Trie tes câbles et chargeurs et jette ceux qui ne servent plus.', 'Étiquette ceux que tu gardes.', 'tous'),
  ('maison-025', 'maison', 2, 'Lave les vitres d’une fenêtre.', 'Eau chaude, un peu de vinaigre, papier journal.', 'weekend'),
  ('maison-026', 'maison', 2, 'Fais le tri dans tes applications : supprime celles que tu n’ouvres jamais.', 'Si tu ne l’as pas ouverte en 3 mois, elle peut partir.', 'tous'),
  ('maison-027', 'maison', 3, 'Vide et réorganise entièrement un placard.', 'Tout sortir, nettoyer, ne remettre que l’utile.', 'weekend'),
  ('maison-028', 'maison', 3, 'Vends ou donne un objet encombrant que tu n’utilises plus.', 'Une photo, une annonce, c’est lancé.', 'tous'),
  ('maison-029', 'maison', 3, 'Trie toute une boîte de souvenirs ou de papiers en attente.', 'Garde le meilleur, photographie le reste.', 'weekend'),
  ('maison-030', 'maison', 3, 'Change la disposition d’un meuble pour donner un coup de neuf à une pièce.', 'Demande un coup de main si c’est lourd.', 'weekend')
on conflict (code) do nothing;

/* planete : 26 défis */
insert into defis (code, univers, niveau, texte, astuce, moment) values
  ('planete-001', 'planete', 1, 'Débranche un appareil qui reste en veille pour rien.', 'Box, télévision, chargeurs : une multiprise à interrupteur aide.', 'tous'),
  ('planete-002', 'planete', 1, 'Finis un reste au lieu de cuisiner quelque chose de neuf.', 'Une omelette ou une soupe sauvent presque tous les restes.', 'tous'),
  ('planete-003', 'planete', 1, 'Prends une douche de 2 minutes de moins que d’habitude.', 'Une chanson courte comme minuteur.', 'tous'),
  ('planete-004', 'planete', 1, 'Emporte ta gourde ou ta tasse aujourd’hui.', 'Mets-la près de tes clés dès ce soir.', 'tous'),
  ('planete-005', 'planete', 1, 'Éteins la lumière de chaque pièce que tu quittes aujourd’hui.', 'Sois le gardien des interrupteurs pour la journée.', 'tous'),
  ('planete-006', 'planete', 1, 'Fais un trajet court à pied au lieu de prendre la voiture.', 'Moins d’un kilomètre, c’est 10 minutes de marche.', 'tous'),
  ('planete-007', 'planete', 1, 'Supprime 20 mails inutiles de ta boîte.', 'Les vieux mails stockés consomment aussi de l’énergie.', 'tous'),
  ('planete-008', 'planete', 1, 'Baisse le chauffage d’un degré ou ferme les volets le soir.', 'Un pull de plus, et c’est réglé.', 'tous'),
  ('planete-009', 'planete', 1, 'Mets un autocollant « Stop pub » sur ta boîte aux lettres.', 'Il se fabrique avec un papier et du scotch.', 'tous'),
  ('planete-010', 'planete', 1, 'Achète un produit en vrac ou sans emballage.', 'Pâtes, riz, fruits secs, savon solide.', 'tous'),
  ('planete-011', 'planete', 1, 'Remplis le lave-vaisselle ou le lave-linge à fond avant de le lancer.', 'Le mode éco prend plus de temps mais consomme moins.', 'tous'),
  ('planete-012', 'planete', 1, 'Choisis un repas sans viande aujourd’hui.', 'Lentilles, pois chiches, œufs : délicieux et rassasiants.', 'tous'),
  ('planete-013', 'planete', 1, 'Ramasse un déchet dans la rue et jette-le.', 'Un seul, mais chaque jour, ça compte.', 'tous'),
  ('planete-014', 'planete', 1, 'Fais sécher ton linge à l’air plutôt qu’au sèche-linge.', 'Il sentira meilleur en plus.', 'tous'),
  ('planete-015', 'planete', 1, 'Regarde d’où viennent les fruits et légumes que tu achètes.', 'Préfère ceux de saison et de pas trop loin.', 'tous'),
  ('planete-016', 'planete', 1, 'Coupe l’eau pendant que tu te brosses les dents ou te savonnes.', 'Des dizaines de litres économisés par semaine.', 'tous'),
  ('planete-017', 'planete', 2, 'Répare un objet au lieu de le remplacer.', 'Une vidéo, de la colle, un repair café près de chez toi.', 'tous'),
  ('planete-018', 'planete', 2, 'Fais tes courses au marché ou chez un producteur local.', 'Prends tes sacs et tes boîtes.', 'weekend'),
  ('planete-019', 'planete', 2, 'Prépare un produit ménager maison (vinaigre blanc, citron, bicarbonate).', 'Un spray au vinaigre blanc nettoie presque tout.', 'tous'),
  ('planete-020', 'planete', 2, 'Cuisine les épluchures : chips, bouillon ou pesto de fanes.', 'Les fanes de radis et de carottes font un pesto excellent.', 'tous'),
  ('planete-021', 'planete', 2, 'Trie tes déchets avec soin aujourd’hui, en vérifiant les consignes de ta commune.', 'Les consignes changent : un coup d’œil sur le site de ta ville.', 'tous'),
  ('planete-022', 'planete', 2, 'Achète un vêtement ou un objet d’occasion plutôt que neuf.', 'Friperies, ressourceries, sites de seconde main.', 'tous'),
  ('planete-023', 'planete', 3, 'Passe une journée sans plastique jetable.', 'Gourde, sac en tissu, couverts dans le sac.', 'tous'),
  ('planete-024', 'planete', 3, 'Organise un échange d’objets ou de vêtements avec des amis.', 'Chacun apporte trois choses, chacun repart avec du neuf.', 'weekend'),
  ('planete-025', 'planete', 3, 'Commence un petit compost ou renseigne-toi sur celui de ton quartier.', 'Beaucoup de villes donnent des composteurs.', 'tous'),
  ('planete-026', 'planete', 3, 'Calcule ton empreinte carbone avec un simulateur et choisis un geste à garder.', 'Le simulateur public « Nos Gestes Climat » prend 10 minutes.', 'tous')
on conflict (code) do nothing;

/* audace : 26 défis */
insert into defis (code, univers, niveau, texte, astuce, moment) values
  ('audace-001', 'audace', 1, 'Engage la conversation avec un commerçant au-delà du « bonjour, merci ».', 'Demande-lui ce qu’il te conseille aujourd’hui.', 'tous'),
  ('audace-002', 'audace', 1, 'Goûte un plat que tu n’as jamais osé commander.', 'Demande au serveur son préféré.', 'tous'),
  ('audace-003', 'audace', 1, 'Porte une couleur ou un vêtement que tu ne mets jamais.', 'Un accessoire coloré compte aussi.', 'tous'),
  ('audace-004', 'audace', 1, 'Prends la parole une fois de plus que d’habitude en réunion ou en groupe.', 'Une question est déjà une prise de parole.', 'tous'),
  ('audace-005', 'audace', 1, 'Dis non à une petite chose qui ne te plaît pas, gentiment.', '« Non merci » suffit, sans te justifier.', 'tous'),
  ('audace-006', 'audace', 1, 'Demande quelque chose que tu n’oses pas demander d’habitude.', 'Le pire qui puisse arriver : un non.', 'tous'),
  ('audace-007', 'audace', 1, 'Chante à voix haute une chanson entière.', 'Sous la douche, ça compte.', 'tous'),
  ('audace-008', 'audace', 1, 'Pose une question à quelqu’un que tu trouves intimidant.', 'Les gens intimidants sont souvent ravis qu’on leur parle.', 'tous'),
  ('audace-009', 'audace', 1, 'Partage ton avis sincère sur un sujet où tu te tais d’habitude.', 'Avec douceur et en parlant de toi : « moi, je pense que… »', 'tous'),
  ('audace-010', 'audace', 1, 'Va dans un endroit où tu n’es jamais entré(e) près de chez toi.', 'Un café, une librairie, une boutique bizarre.', 'tous'),
  ('audace-011', 'audace', 1, 'Fais un compliment à un inconnu.', 'Sur un livre, un chien, une écharpe : ça fait souvent sa journée.', 'tous'),
  ('audace-012', 'audace', 1, 'Montre à quelqu’un une chose que tu as faite toi-même.', 'Un dessin, une photo, un gâteau, un texte.', 'tous'),
  ('audace-013', 'audace', 1, 'Demande un retour sincère sur ton travail ou un projet.', 'Demande « qu’est-ce que je pourrais améliorer ? »', 'tous'),
  ('audace-014', 'audace', 1, 'Laisse quelqu’un d’autre choisir pour toi : un film, un plat, une balade.', 'Lâcher prise, c’est aussi de l’audace.', 'tous'),
  ('audace-015', 'audace', 2, 'Propose une idée nouvelle au travail ou dans ton association.', 'Une idée en trois phrases : le problème, l’idée, le premier pas.', 'semaine'),
  ('audace-016', 'audace', 2, 'Va seul(e) au cinéma, au restaurant ou dans un café pour profiter.', 'Prends un carnet si tu te sens gêné(e) au début.', 'tous'),
  ('audace-017', 'audace', 2, 'Inscris-toi à quelque chose qui te fait un peu peur : un cours, un club, un événement.', 'La peur baisse dès que c’est noté dans l’agenda.', 'tous'),
  ('audace-018', 'audace', 2, 'Raconte une anecdote drôle sur toi à un groupe.', 'Rire de soi est un super pouvoir.', 'tous'),
  ('audace-019', 'audace', 2, 'Négocie poliment un prix, un délai ou une condition.', '« Est-ce que c’est possible de… ? » ouvre beaucoup de portes.', 'tous'),
  ('audace-020', 'audace', 2, 'Contacte une personne dont le travail t’inspire pour la remercier ou lui poser une question.', 'Court, sincère, précis : c’est souvent lu.', 'tous'),
  ('audace-021', 'audace', 2, 'Fais une chose que tu remets depuis longtemps parce qu’elle t’intimide.', 'Le premier pas seulement : un appel, un mail, un rendez-vous.', 'tous'),
  ('audace-022', 'audace', 2, 'Danse dans un lieu où d’autres peuvent te voir.', 'Un concert, une fête, ta fenêtre ouverte.', 'weekend'),
  ('audace-023', 'audace', 3, 'Parle cinq minutes avec un inconnu dans un lieu public.', 'Un banc, une file d’attente, un parc à chiens.', 'tous'),
  ('audace-024', 'audace', 3, 'Publie ou montre une création personnelle à plus de personnes que d’habitude.', 'Un groupe d’amis, un réseau, un concours.', 'tous'),
  ('audace-025', 'audace', 3, 'Dis à quelqu’un une chose que tu n’as jamais osé lui dire, avec bienveillance.', 'Commence par « J’ai envie de te dire quelque chose d’important pour moi. »', 'tous'),
  ('audace-026', 'audace', 3, 'Inscris-toi à une activité où tu ne connais personne.', 'Bénévolat, atelier, randonnée de groupe.', 'tous')
on conflict (code) do nothing;

/* gratitude : 24 défis */
insert into defis (code, univers, niveau, texte, astuce, moment) values
  ('gratitude-001', 'gratitude', 1, 'Écris 3 choses qui se sont bien passées aujourd’hui.', 'Même minuscules : un café chaud, un rayon de soleil.', 'tous'),
  ('gratitude-002', 'gratitude', 1, 'Pense à une personne qui t’a aidé(e) cette année et remercie-la en pensée, puis par message.', 'Dis-lui ce que ça a changé pour toi.', 'tous'),
  ('gratitude-003', 'gratitude', 1, 'Prends en photo une petite chose qui te rend heureux(se).', 'Ta tasse préférée, ton chat, la lumière du soir.', 'tous'),
  ('gratitude-004', 'gratitude', 1, 'Savoure un moment agréable 20 secondes de plus que d’habitude.', 'Arrête-toi et dis-toi : « c’est bien, là ».', 'tous'),
  ('gratitude-005', 'gratitude', 1, 'Note une qualité que tu apprécies chez toi.', 'Et un moment récent où tu l’as montrée.', 'tous'),
  ('gratitude-006', 'gratitude', 1, 'Remercie quelqu’un dont on oublie souvent le travail.', 'Agent d’entretien, livreur, chauffeur de bus, secrétaire.', 'tous'),
  ('gratitude-007', 'gratitude', 1, 'Écris le meilleur moment de ta semaine.', 'Relis-le dimanche soir.', 'tous'),
  ('gratitude-008', 'gratitude', 1, 'Repense à un souvenir heureux et raconte-le à quelqu’un.', 'Les souvenirs racontés deviennent plus forts.', 'tous'),
  ('gratitude-009', 'gratitude', 1, 'Trouve une chose positive dans une situation agaçante d’aujourd’hui.', 'Même « j’ai appris à être patient(e) » compte.', 'tous'),
  ('gratitude-010', 'gratitude', 1, 'Remercie ton corps pour une chose qu’il te permet de faire.', 'Marcher, rire, goûter, serrer quelqu’un dans tes bras.', 'tous'),
  ('gratitude-011', 'gratitude', 1, 'Écris le prénom de 3 personnes qui comptent pour toi et pourquoi.', 'Une ligne par personne.', 'tous'),
  ('gratitude-012', 'gratitude', 1, 'Avant de dormir, repense à 3 bons moments de la journée.', 'Ça aide à s’endormir l’esprit plus léger.', 'tous'),
  ('gratitude-013', 'gratitude', 1, 'Mets une note de remerciement sur un post-it pour quelqu’un de ta maison.', 'Sur le frigo ou le miroir.', 'tous'),
  ('gratitude-014', 'gratitude', 1, 'Regarde une photo d’un bon souvenir et envoie-la à ceux qui y étaient.', 'Avec un « merci pour ce moment ».', 'tous'),
  ('gratitude-015', 'gratitude', 2, 'Écris une lettre de gratitude à quelqu’un (tu peux ne pas l’envoyer).', 'Raconte précisément ce que cette personne t’a apporté.', 'tous'),
  ('gratitude-016', 'gratitude', 2, 'Commence un carnet de gratitude et remplis la première page.', 'Un carnet joli donne envie d’y revenir.', 'tous'),
  ('gratitude-017', 'gratitude', 2, 'Fais la liste de 10 choses simples que tu as la chance d’avoir.', 'L’eau chaude, un lit, un ami fidèle…', 'tous'),
  ('gratitude-018', 'gratitude', 2, 'Rends visite à quelqu’un pour le remercier en personne.', 'Avec un petit quelque chose fait maison, si tu veux.', 'tous'),
  ('gratitude-019', 'gratitude', 2, 'Écris à quelqu’un qui t’a appris quelque chose d’important.', 'Un parent, un coach, un ami, un auteur.', 'tous'),
  ('gratitude-020', 'gratitude', 2, 'Fais un petit cadeau fait main pour remercier quelqu’un.', 'Un dessin, des biscuits, une playlist.', 'tous'),
  ('gratitude-021', 'gratitude', 3, 'Lis à voix haute une lettre de gratitude à la personne concernée.', 'C’est intimidant et c’est l’un des gestes les plus forts qui soient.', 'tous'),
  ('gratitude-022', 'gratitude', 3, 'Remercie quelqu’un avec qui les relations sont compliquées pour une chose sincère.', 'Une seule chose vraie suffit.', 'tous'),
  ('gratitude-023', 'gratitude', 3, 'Fais une liste de 30 choses pour lesquelles tu es reconnaissant(e) cette année.', 'Prends ton temps : tu peux la finir en plusieurs fois.', 'tous'),
  ('gratitude-024', 'gratitude', 3, 'Offre un peu de ton temps à une association pour rendre ce que tu as reçu.', 'Une heure de bénévolat, une collecte, une maraude.', 'tous')
on conflict (code) do nothing;

/* cure anti-ecrans : 7 jours */
insert into cures (code, titre, description, emoji, jours, ordre) values ('anti-ecrans', 'Cure anti-écrans', 'Sept jours pour reprendre la main sur ton téléphone, sans tout supprimer : un petit geste chaque jour.', '📵', 7, 1) on conflict (code) do nothing;
insert into defis (code, univers, niveau, texte, astuce, cure_id, cure_jour)
select v.code, v.univers, 1, v.texte, v.astuce, c.id, v.jour from cures c, (values
  ('cure-anti-ecrans-01', 'calme', 'Note combien de temps tu passes sur ton téléphone aujourd’hui (réglages › temps d’écran).', 'Pas de jugement : juste observer.', 1),
  ('cure-anti-ecrans-02', 'calme', 'Coupe les notifications de toutes les applications sauf messages et appels.', 'Tu verras vite lesquelles te manquent vraiment.', 2),
  ('cure-anti-ecrans-03', 'calme', 'Range ton téléphone hors de la chambre cette nuit.', 'Un vrai réveil coûte quelques euros.', 3),
  ('cure-anti-ecrans-04', 'calme', 'Pas de téléphone pendant les repas aujourd’hui.', 'Pose-le à l’envers, loin de la table.', 4),
  ('cure-anti-ecrans-05', 'calme', 'Déplace les applications de réseaux sociaux hors de ton écran d’accueil.', 'Un dossier en deuxième page suffit.', 5),
  ('cure-anti-ecrans-06', 'calme', 'Passe ta pause déjeuner ou une heure du soir sans aucun écran.', 'Marche, lis, discute, rêvasse.', 6),
  ('cure-anti-ecrans-07', 'calme', 'Compare ton temps d’écran avec le jour 1 et garde le geste qui t’a le plus aidé.', 'Note-le quelque part : il devient ta règle.', 7)
) as v(code, univers, texte, astuce, jour) where c.code = 'anti-ecrans'
on conflict (code) do nothing;

/* cure gratitude : 7 jours */
insert into cures (code, titre, description, emoji, jours, ordre) values ('gratitude', 'Cure gratitude', 'Sept jours pour entraîner ton regard à voir ce qui va bien. Les études montrent que ça change l’humeur durablement.', '🙏', 7, 2) on conflict (code) do nothing;
insert into defis (code, univers, niveau, texte, astuce, cure_id, cure_jour)
select v.code, v.univers, 1, v.texte, v.astuce, c.id, v.jour from cures c, (values
  ('cure-gratitude-01', 'gratitude', 'Écris 3 choses qui se sont bien passées aujourd’hui.', 'Même minuscules.', 1),
  ('cure-gratitude-02', 'gratitude', 'Remercie quelqu’un par message pour une chose précise.', '« Merci d’avoir… »', 2),
  ('cure-gratitude-03', 'gratitude', 'Prends en photo une chose qui te rend heureux(se).', 'Garde ces photos dans un album à part.', 3),
  ('cure-gratitude-04', 'gratitude', 'Écris ce que tu apprécies chez une personne proche, et dis-le-lui.', 'À l’oral ou par écrit.', 4),
  ('cure-gratitude-05', 'gratitude', 'Remercie ton corps pour trois choses qu’il te permet de faire.', 'Marcher, rire, goûter…', 5),
  ('cure-gratitude-06', 'gratitude', 'Écris une lettre de gratitude à quelqu’un qui a compté.', 'Tu choisis de l’envoyer ou non.', 6),
  ('cure-gratitude-07', 'gratitude', 'Relis tout ce que tu as noté cette semaine et choisis ton moment préféré.', 'Garde l’habitude du jour 1 si tu peux.', 7)
) as v(code, univers, texte, astuce, jour) where c.code = 'gratitude'
on conflict (code) do nothing;

/* cure maison-zen : 7 jours */
insert into cures (code, titre, description, emoji, jours, ordre) values ('maison-zen', 'Cure maison zen', 'Sept jours, une zone par jour, 10 minutes maximum : à la fin de la semaine, ta maison respire.', '🪴', 7, 3) on conflict (code) do nothing;
insert into defis (code, univers, niveau, texte, astuce, cure_id, cure_jour)
select v.code, v.univers, 1, v.texte, v.astuce, c.id, v.jour from cures c, (values
  ('cure-maison-zen-01', 'maison', 'Entrée : range les chaussures, vide le vide-poche, jette les prospectus.', 'Une entrée dégagée change l’humeur en rentrant.', 1),
  ('cure-maison-zen-02', 'maison', 'Cuisine : vide un tiroir et un placard, garde l’utile.', 'Vérifie les dates en passant.', 2),
  ('cure-maison-zen-03', 'maison', 'Salle de bain : trie les produits entamés et périmés.', 'Les crèmes ouvertes depuis plus d’un an peuvent partir.', 3),
  ('cure-maison-zen-04', 'maison', 'Chambre : trie une étagère de vêtements.', 'Un vêtement pas porté depuis un an peut partir.', 4),
  ('cure-maison-zen-05', 'maison', 'Papiers : regroupe tous les papiers importants dans une seule chemise.', 'Factures, contrats, garanties.', 5),
  ('cure-maison-zen-06', 'maison', 'Numérique : supprime 50 photos inutiles et 5 applications.', 'Doublons, captures d’écran, flous.', 6),
  ('cure-maison-zen-07', 'maison', 'Dépose ce que tu donnes dans une association et profite de ton espace.', 'Une fleur ou une bougie pour fêter ça.', 7)
) as v(code, univers, texte, astuce, jour) where c.code = 'maison-zen'
on conflict (code) do nothing;

/* cure duo : 7 jours */
insert into cures (code, titre, description, emoji, jours, ordre) values ('duo', 'Cure à deux', 'Sept jours de petites attentions pour un couple, des amis ou un duo : à faire chacun pour l’autre.', '💞', 7, 4) on conflict (code) do nothing;
insert into defis (code, univers, niveau, texte, astuce, cure_id, cure_jour)
select v.code, v.univers, 1, v.texte, v.astuce, c.id, v.jour from cures c, (values
  ('cure-duo-01', 'lien', 'Dis à l’autre une chose que tu as aimée chez lui cette semaine.', 'Précis et sincère.', 1),
  ('cure-duo-02', 'lien', 'Partagez un repas ou un café sans téléphone.', 'Pose une question que tu ne lui as jamais posée.', 2),
  ('cure-duo-03', 'lien', 'Fais une chose qui facilite la journée de l’autre sans le dire.', 'Une corvée en moins, un café préparé.', 3),
  ('cure-duo-04', 'lien', 'Envoie-lui un message au milieu de la journée, juste pour lui faire plaisir.', 'Une photo, un souvenir, un mot doux.', 4),
  ('cure-duo-05', 'lien', 'Faites une balade de 20 minutes ensemble.', 'Main dans la main, si ça vous va.', 5),
  ('cure-duo-06', 'lien', 'Repensez ensemble à un très bon souvenir commun.', 'Ressortez les photos de ce jour-là.', 6),
  ('cure-duo-07', 'lien', 'Planifiez ensemble un moment à deux pour le mois prochain.', 'Notez-le tout de suite dans l’agenda.', 7)
) as v(code, univers, texte, astuce, jour) where c.code = 'duo'
on conflict (code) do nothing;

/* cure confiance : 21 jours */
insert into cures (code, titre, description, emoji, jours, ordre) values ('confiance', 'Cure confiance', 'Vingt et un jours de petits pas pour oser un peu plus chaque jour : on commence très doux, on finit fier(e) de soi.', '🦁', 21, 5) on conflict (code) do nothing;
insert into defis (code, univers, niveau, texte, astuce, cure_id, cure_jour)
select v.code, v.univers, 1, v.texte, v.astuce, c.id, v.jour from cures c, (values
  ('cure-confiance-01', 'audace', 'Écris trois réussites dont tu es fier(e), même anciennes.', 'Relis-les quand le doute arrive.', 1),
  ('cure-confiance-02', 'audace', 'Dis bonjour en souriant à chaque personne que tu croises au travail ou en magasin.', 'Regarde dans les yeux.', 2),
  ('cure-confiance-03', 'audace', 'Porte une couleur ou un accessoire que tu ne mets jamais.', 'Observe : personne n’en fait un drame.', 3),
  ('cure-confiance-04', 'audace', 'Pose une question en réunion ou en groupe.', 'Une question, c’est déjà prendre la parole.', 4),
  ('cure-confiance-05', 'audace', 'Dis non à une petite demande qui ne te convient pas.', '« Non merci », sans te justifier.', 5),
  ('cure-confiance-06', 'audace', 'Fais un compliment sincère à un inconnu.', 'Sur un livre, un chien, une écharpe.', 6),
  ('cure-confiance-07', 'gratitude', 'Note trois qualités que tes proches te reconnaissent.', 'Demande-leur si tu ne sais pas.', 7),
  ('cure-confiance-08', 'audace', 'Demande un service que tu n’oserais pas demander d’habitude.', 'Le pire qui puisse arriver : un non.', 8),
  ('cure-confiance-09', 'audace', 'Engage une conversation de 2 minutes avec un commerçant.', 'Demande-lui un conseil.', 9),
  ('cure-confiance-10', 'audace', 'Partage ton avis sur un sujet où tu te tais d’habitude.', 'Commence par « moi, je pense que… ».', 10),
  ('cure-confiance-11', 'audace', 'Va seul(e) prendre un café ou un verre en terrasse.', 'Un livre ou un carnet t’accompagne.', 11),
  ('cure-confiance-12', 'audace', 'Demande un retour sincère sur ton travail.', '« Qu’est-ce que je pourrais améliorer ? »', 12),
  ('cure-confiance-13', 'audace', 'Montre à quelqu’un une chose que tu as faite toi-même.', 'Une photo, un dessin, un gâteau.', 13),
  ('cure-confiance-14', 'gratitude', 'Écris une lettre à toi-même dans un an.', 'Dis-toi ce que tu espères avoir osé.', 14),
  ('cure-confiance-15', 'audace', 'Négocie poliment un prix, un délai ou une condition.', '« Est-ce que c’est possible de… ? »', 15),
  ('cure-confiance-16', 'audace', 'Raconte une anecdote drôle sur toi à un groupe.', 'Rire de soi est un super pouvoir.', 16),
  ('cure-confiance-17', 'audace', 'Propose une idée nouvelle au travail ou à tes proches.', 'Le problème, l’idée, le premier pas.', 17),
  ('cure-confiance-18', 'audace', 'Inscris-toi à une activité où tu ne connais personne.', 'Cours d’essai, bénévolat, atelier.', 18),
  ('cure-confiance-19', 'audace', 'Fais une chose que tu remets depuis longtemps parce qu’elle t’intimide.', 'Juste le premier pas.', 19),
  ('cure-confiance-20', 'audace', 'Parle cinq minutes avec un inconnu dans un lieu public.', 'File d’attente, banc, parc.', 20),
  ('cure-confiance-21', 'gratitude', 'Relis tes réussites du jour 1 et ajoute celles de ces 3 semaines.', 'Tu as osé 20 fois. Bravo.', 21)
) as v(code, univers, texte, astuce, jour) where c.code = 'confiance'
on conflict (code) do nothing;

