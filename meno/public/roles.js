/* roles.js — catalogue des rôles de Meno, partagé par le serveur (require) et les écrans (window.menoRoles).
   Textes écrits pour Meno : aucun texte ni nom distinctif d'un jeu du commerce. Le moteur (app/moteur.js) lit `id`,
   `camp`, `meute`, `vu` et `unique` ; les écrans lisent tout le reste. Vouvoiement (UNIVERS.md).
   camp : village | loups | solitaire.  niveau : 1 Découverte, 2 Confirmé, 3 Expert.  base : jouable en Gratuit. */
'use strict';
(function (racine, fabrique) {
  const m = fabrique();
  if (typeof module === 'object' && module.exports) module.exports = m; else racine.menoRoles = m;
})(typeof self !== 'undefined' ? self : this, function () {
  const CAMPS = {
    village: { nom: 'Village', icone: '🏠', but: 'Éliminer tous les loups (et les solitaires dangereux).' },
    loups: { nom: 'Loups', icone: '🐺', but: 'Être les seuls survivants.' },
    solitaire: { nom: 'Solitaire', icone: '⭐', but: 'Remplir votre propre objectif, seul contre tous.' }
  };
  const FAMILLES = {
    base: 'Jeu de base',
    lune: 'Nuits de pleine lune',
    personnages: 'Personnages',
    pacte: 'Le Pacte',
    anniversaire: 'Nouveaux venus 2026',
    ailleurs: 'D’autres jeux du même style',
    maison: 'Mes rôles maison'
  };

  // [id, nom, camp, niveau, famille, emoji, résumé, quand, conseil, options]
  const L = [
    ['villageois', 'Villageois', 'village', 1, 'base', '🧑‍🌾', 'Aucun pouvoir, mais une voix qui compte : vous débattez et vous votez.', 'Vous dormez toute la nuit.', 'Écoutez qui accuse qui : les loups se protègent souvent entre eux.', { max: 30 }],
    ['loup', 'Loup-garou', 'loups', 1, 'base', '🐺', 'Chaque nuit, les loups choisissent ensemble une victime. Le jour, ils se font passer pour des villageois.', 'Chaque nuit, au réveil des loups.', 'Votez parfois contre un autre loup pour brouiller les pistes.', { meute: true, max: 10 }],
    ['voyante', 'Voyante', 'village', 1, 'base', '🔮', 'Chaque nuit, vous découvrez le rôle d’un joueur.', 'Chaque nuit.', 'Ne vous dévoilez pas trop tôt : les loups vous chercheront.'],
    ['sorciere', 'Sorcière', 'village', 1, 'base', '🧪', 'Vous avez une potion pour sauver la victime de la nuit et une potion pour éliminer un joueur. Chacune ne sert qu’une fois.', 'Chaque nuit, après les loups.', 'Garder la potion de vie pour un joueur qui s’est révélé utile est souvent payant.'],
    ['chasseur', 'Chasseur', 'village', 1, 'base', '🏹', 'Quand vous mourez, de jour comme de nuit, vous éliminez aussitôt un joueur de votre choix.', 'À votre mort.', 'Annoncez-vous si vous êtes accusé : peu de loups osent vous viser.'],
    ['cupidon', 'Cupidon', 'village', 1, 'base', '💘', 'La première nuit, vous liez deux joueurs (vous pouvez en faire partie). Si l’un meurt, l’autre meurt de chagrin. Un couple loup + villageois forme son propre camp : ils gagnent s’ils sont les deux derniers.', 'La première nuit.', 'Après la première nuit, vous êtes un villageois comme les autres.'],
    ['petite_fille', 'Petite fille', 'village', 2, 'base', '👧', 'Pendant le tour des loups, vous pouvez « entrouvrir les yeux » : vous voyez le prénom d’un loup au hasard, mais une fois sur quatre, les loups voient le vôtre.', 'Chaque nuit, pendant le tour des loups.', 'Espionner chaque nuit finit par se payer : choisissez vos nuits.'],
    ['voleur', 'Voleur', 'village', 2, 'base', '🎭', 'La première nuit, deux rôles sont restés sur la table : vous pouvez échanger le vôtre contre l’un d’eux. S’ils sont tous deux loups, vous devez en prendre un.', 'La première nuit.', 'La composition doit compter 2 rôles de plus que de joueurs.', { extra: 2 }],

    ['ancien', 'Ancien', 'village', 2, 'lune', '👴', 'Vous survivez à la première attaque des loups. Mais si le village vous élimine par le vote, tous les villageois perdent leurs pouvoirs.', 'Toujours.', 'Faites-vous connaître si le village doute de vous.'],
    ['bouc', 'Bouc émissaire', 'village', 2, 'lune', '🐐', 'En cas d’égalité au vote, c’est vous qui partez. En partant, vous choisissez qui aura le droit de voter le lendemain.', 'En cas d’égalité.', 'Choisissez des votants en qui vous avez confiance.'],
    ['idiot', 'Idiot du village', 'village', 1, 'lune', '🤪', 'Si le village vous élimine par le vote, on découvre votre rôle et on vous épargne, mais vous ne votez plus.', 'Au vote.', 'Votre rôle vous protège une fois : servez-vous-en pour piéger les loups.'],
    ['protecteur', 'Protecteur', 'village', 1, 'lune', '🛡️', 'Chaque nuit, vous protégez un joueur des loups (vous compris), jamais deux nuits de suite le même.', 'Chaque nuit, avant les loups.', 'Protéger la Voyante démasquée est un classique.'],
    ['charmeur', 'Charmeur', 'solitaire', 3, 'lune', '🪈', 'Chaque nuit, vous charmez deux joueurs. Vous gagnez seul quand tous les joueurs encore en vie sont charmés.', 'Chaque nuit.', 'Les charmés se reconnaissent : restez discret.'],
    ['medium', 'Médium', 'village', 3, 'lune', '🕯️', 'La nuit, vous posez une question à un joueur mort, qui répond oui ou non sur son téléphone.', 'Chaque nuit, s’il y a au moins un mort.', 'Une question précise (« Lina est-elle loup ? ») vaut mieux qu’une longue.'],
    ['corbeau', 'Corbeau', 'village', 1, 'lune', '🐦‍⬛', 'Chaque nuit, vous désignez un suspect : il commence le vote du lendemain avec 2 voix contre lui.', 'Chaque nuit.', 'Visez un joueur qui se tait trop.'],

    ['loup_blanc', 'Loup blanc', 'solitaire', 3, 'personnages', '🤍', 'Vous vous réveillez avec les loups, mais vous jouez pour vous : une nuit sur deux, vous pouvez dévorer un loup. Vous gagnez si vous êtes le dernier vivant.', 'Chaque nuit avec les loups, et seul une nuit sur deux.', 'Laissez les loups faire le ménage avant de vous retourner contre eux.', { meute: true }],
    ['grand_loup', 'Grand loup', 'loups', 2, 'personnages', '🐾', 'Tant qu’aucun loup n’est mort, vous dévorez seul une seconde victime chaque nuit.', 'Chaque nuit, après les loups.', 'Votre pouvoir disparaît au premier loup tué : protégez la meute.', { meute: true }],
    ['pere_loups', 'Père des loups', 'loups', 3, 'personnages', '🦴', 'Une fois dans la partie, vous transformez la victime des loups en loup au lieu de la tuer. Elle garde ses pouvoirs.', 'Chaque nuit, après les loups.', 'Transformer la Voyante ou la Sorcière renverse la partie.', { meute: true }],
    ['enfant_bois', 'Enfant des bois', 'village', 2, 'personnages', '🌿', 'La première nuit, vous choisissez un modèle. Tant qu’il vit, vous êtes villageois ; s’il meurt, vous devenez loup.', 'La première nuit.', 'Choisissez un modèle solide… ou fragile si vous rêvez de devenir loup.'],
    ['chien_loup', 'Chien-loup', 'village', 2, 'personnages', '🐕', 'La première nuit, vous choisissez votre camp : fidèle au village ou membre de la meute.', 'La première nuit.', 'Si vous rejoignez les loups, ils le sauront ; le village, non.'],
    ['soeurs', 'Les deux sœurs', 'village', 2, 'personnages', '👭', 'Vous êtes deux et vous vous connaissez. Certaines nuits, vous vous réveillez pour désigner chacune un suspect et voir le choix de l’autre.', 'La première nuit, puis une nuit sur deux.', 'Deux voix sûres : alliez-vous au vote.', { groupe: 2 }],
    ['freres', 'Les trois frères', 'village', 2, 'personnages', '👬', 'Vous êtes trois et vous vous connaissez. Certaines nuits, vous vous réveillez pour désigner chacun un suspect et voir le choix des autres.', 'La première nuit, puis une nuit sur deux.', 'Trois voix sûres : de quoi peser lourd au vote.', { groupe: 3 }],
    ['maitre_chien', 'Maître-chien', 'village', 2, 'personnages', '🦮', 'Chaque matin, votre chien aboie si l’un de vos deux voisins de table vivants est un loup. Tout le village l’entend.', 'Chaque matin.', 'L’ordre de la table compte : l’hôte le règle avant la partie.'],
    ['renard', 'Renard', 'village', 2, 'personnages', '🦊', 'Chaque nuit, vous flairez un joueur et ses deux voisins : vous apprenez s’il y a un loup parmi eux. S’il n’y en a aucun, vous perdez votre flair.', 'Chaque nuit, tant que vous avez votre flair.', 'Flairez au centre des groupes suspects.'],
    ['devouee', 'Dévouée', 'village', 3, 'personnages', '🙇', 'Quand le village élimine un joueur, vous pouvez prendre son rôle à sa place, avant qu’il soit révélé. Vous perdez alors le vôtre.', 'Après chaque vote.', 'Récupérer une Voyante ou une Sorcière vaut le sacrifice.'],
    ['ange', 'Ange', 'solitaire', 2, 'personnages', '😇', 'Vous gagnez seul si le village vous élimine au tout premier vote. Sinon, vous devenez un simple villageois.', 'Au premier vote.', 'Soyez suspect, mais pas trop.'],
    ['juge', 'Juge', 'village', 2, 'personnages', '⚖️', 'Une fois dans la partie, vous déclenchez un second vote le même jour, juste après le premier.', 'Pendant un vote.', 'Gardez-le pour un jour où le village hésite entre deux loups.'],
    ['chevalier', 'Chevalier', 'village', 2, 'personnages', '🗡️', 'Si les loups vous dévorent, vous blessez le premier loup à votre gauche : il meurt la nuit suivante.', 'À votre mort par les loups.', 'Placez-vous bien : l’ordre de la table compte.'],
    ['comedien', 'Comédien', 'village', 3, 'personnages', '🎬', 'Trois pouvoirs vous sont proposés en début de partie. Chaque nuit, vous en empruntez un, qui disparaît ensuite.', 'Chaque nuit, tant qu’il vous reste un pouvoir.', 'Gardez le meilleur pour le moment où il sera décisif.'],
    ['gourou', 'Gourou', 'solitaire', 3, 'personnages', '🌀', 'Le village est coupé en deux groupes (Soleil et Lune), connus de tous. Vous gagnez seul quand tous les joueurs de l’autre groupe sont morts.', 'Toujours.', 'Poussez les votes vers l’autre groupe sans vous trahir.'],
    ['honnete', 'Villageois honnête', 'village', 1, 'personnages', '🙋', 'Votre rôle est connu de tous dès le début : vous êtes le seul joueur dont on est sûr.', 'Toujours.', 'Servez d’arbitre : les autres vous écouteront.'],

    ['licorne', 'Licorne', 'village', 3, 'pacte', '🦄', 'Une fois, vous sauvez un joueur des loups. Chaque nuit, vous pouvez aussi doubler la voix d’un joueur au vote du lendemain.', 'Chaque nuit.', 'Doubler la voix d’un allié sûr fait basculer les votes serrés.'],
    ['pegase', 'Pégase', 'village', 3, 'pacte', '🐎', 'Une fois, vous éliminez un joueur la nuit. Chaque nuit, vous pouvez aussi priver un joueur de vote le lendemain.', 'Chaque nuit.', 'Privez de vote celui qui défend toujours les mêmes.'],
    ['sirene', 'Sirène', 'solitaire', 3, 'pacte', '🧜', 'Chaque nuit, vous envoûtez un joueur : le lendemain, sa voix suit automatiquement la vôtre. Vous gagnez si vous êtes encore en vie à la fin, quel que soit le vainqueur.', 'Chaque nuit.', 'Envoûtez quelqu’un qui votera contre vous sinon.'],
    ['louveteau', 'Louveteau', 'loups', 2, 'pacte', '🐺', 'Loup comme les autres. Si vous mourez, les loups dévorent deux victimes la nuit suivante.', 'Chaque nuit avec les loups.', 'Votre mort coûte cher au village : n’ayez pas peur d’être soupçonné.', { meute: true }],
    ['louve_chamane', 'Louve chamane', 'loups', 2, 'pacte', '🌘', 'Loup comme les autres. Chaque nuit, vous apprenez aussi si un joueur a un pouvoir.', 'Chaque nuit, avant les loups.', 'Indiquez à la meute qui a un pouvoir : c’est la cible idéale.', { meute: true }],
    ['phenix', 'Phénix', 'village', 2, 'pacte', '🔥', 'La première fois que vous mourez, vous renaissez de vos cendres au matin suivant.', 'À votre première mort.', 'Le village saura que vous êtes revenu : vous êtes au-dessus des soupçons.'],

    ['ventriloque', 'Ventriloque', 'village', 2, 'anniversaire', '🪆', 'Votre marionnette meurt à votre place la première fois qu’on vous attaque la nuit. Ensuite, vous ne parlez plus que par gestes jusqu’à la fin.', 'À la première attaque.', 'Mimer une accusation peut être très convaincant.'],
    ['singe', 'Singe curieux', 'village', 3, 'anniversaire', '🐒', 'Une seule nuit, vous regardez autant de rôles que vous voulez, l’un après l’autre… mais si vous tombez sur un loup, vous mourez au matin.', 'Une nuit, au choix.', 'Arrêtez-vous à temps : deux ou trois rôles suffisent souvent.'],
    ['colosse', 'Colosse', 'village', 2, 'anniversaire', '🗿', 'Si les loups vous attaquent, vous entraînez l’un d’eux dans la mort.', 'À l’attaque des loups.', 'Les loups vous éviteront s’ils vous devinent : restez discret.'],
    ['matriarche', 'Matriarche des loups', 'loups', 3, 'anniversaire', '👑', 'Loup comme les autres, votre voix compte double chez les loups. Chaque nuit, vous pouvez aussi annuler le pouvoir d’un joueur jusqu’au matin.', 'Chaque nuit, avant les loups.', 'Annulez le Protecteur la nuit où la meute vise sa cible.', { meute: true }],

    ['enqueteur', 'Enquêteur', 'village', 1, 'ailleurs', '🕵️', 'Chaque nuit, vous apprenez le camp d’un joueur (village, loups ou solitaire), pas son rôle exact.', 'Chaque nuit.', 'Certains loups paraissent innocents : recoupez vos résultats.'],
    ['chef_meute', 'Chef de meute', 'loups', 2, 'ailleurs', '🎩', 'Loup comme les autres, mais la Voyante vous voit Villageois et l’Enquêteur vous voit du village.', 'Chaque nuit avec les loups.', 'Vous pouvez vous laisser contrôler sans crainte.', { meute: true, vu: 'villageois', vuCamp: 'village' }],
    ['garde_corps', 'Garde du corps', 'village', 2, 'ailleurs', '💪', 'Chaque nuit, vous protégez un joueur. S’il est attaqué, vous mourez à sa place.', 'Chaque nuit, avant les loups.', 'Un sacrifice bien placé sauve la partie.'],
    ['justicier', 'Justicier', 'village', 2, 'ailleurs', '🔫', 'Deux fois dans la partie, vous pouvez éliminer un joueur la nuit. Si c’est un innocent du village, vous mourez de remords.', 'Chaque nuit.', 'Ne tirez qu’en étant presque sûr.'],
    ['rancunier', 'Rancunier', 'solitaire', 2, 'ailleurs', '😤', 'Vous recevez une cible au début de la partie. Vous gagnez (en plus du camp gagnant) si le village l’élimine par le vote.', 'Toujours.', 'Accusez votre cible sans en faire trop.'],
    ['tueur', 'Tueur solitaire', 'solitaire', 3, 'ailleurs', '🔪', 'Chaque nuit, vous éliminez un joueur. Les loups ne peuvent pas vous tuer. Vous gagnez si vous êtes le dernier en vie.', 'Chaque nuit.', 'Laissez village et loups s’affaiblir mutuellement.'],
    ['incendiaire', 'Incendiaire', 'solitaire', 3, 'ailleurs', '🛢️', 'Chaque nuit, vous aspergez un joueur, ou bien vous embrasez d’un coup tous ceux que vous avez aspergés. Vous gagnez si vous êtes le dernier en vie.', 'Chaque nuit.', 'Aspergez en silence, embrasez au bon moment.'],
    ['survivant', 'Survivant', 'solitaire', 1, 'ailleurs', '⛺', 'Vous gagnez si vous êtes encore en vie à la fin, quel que soit le vainqueur. Deux nuits au choix, vous vous protégez.', 'Chaque nuit, deux fois.', 'Soutenez le camp le plus fort.'],
    ['lasse', 'Le Lassé', 'solitaire', 1, 'ailleurs', '🥱', 'Vous gagnez (en plus du camp gagnant) si le village vous élimine par le vote, à n’importe quel moment.', 'Au vote.', 'Ayez l’air coupable, mais ne l’avouez jamais.'],
    ['maudit', 'Maudit', 'village', 2, 'ailleurs', '🌑', 'Villageois, mais si les loups vous attaquent, vous ne mourez pas : vous devenez loup.', 'À l’attaque des loups.', 'Le village ne saura pas que vous avez changé de camp.'],
    ['mal_aime', 'Mal-aimé', 'village', 1, 'ailleurs', '😔', 'Simple villageois, mais la Voyante vous voit loup et l’Enquêteur vous voit du camp des loups.', 'Toujours.', 'Si la Voyante vous accuse, défendez-vous calmement.', { vu: 'loup', vuCamp: 'loups' }],
    ['prince', 'Prince', 'village', 1, 'ailleurs', '🤴', 'Si le village vous élimine par le vote, votre rôle est révélé et vous restez en vie (une fois).', 'Au vote.', 'Comme l’Idiot, mais vous gardez votre voix.'],
    ['pacifiste', 'Pacifiste', 'village', 1, 'ailleurs', '🕊️', 'Vous votez toujours « grâce » : votre voix ne peut éliminer personne.', 'Au vote.', 'Votre parole compte plus que votre voix : débattez.'],
    ['apprentie', 'Apprentie voyante', 'village', 2, 'ailleurs', '📿', 'Quand la Voyante meurt, vous prenez sa place et découvrez un rôle chaque nuit.', 'Après la mort de la Voyante.', 'Ne vous révélez pas : vous êtes la relève.'],
    ['confrerie', 'Confrérie', 'village', 1, 'ailleurs', '🤝', 'Vous êtes deux ou trois et vous vous connaissez dès la première nuit.', 'La première nuit.', 'Défendez-vous entre membres : vous êtes sûrs les uns des autres.', { groupe: 3, min: 2 }],
    ['complice', 'Complice', 'loups', 2, 'ailleurs', '🤫', 'Vous connaissez les loups et gagnez avec eux, mais vous n’êtes pas un loup : vous ne dévorez pas et la Voyante vous voit Villageois.', 'La première nuit.', 'Faites-vous accuser à la place d’un loup.', { vu: 'villageois' }],
    ['coriace', 'Coriace', 'village', 1, 'ailleurs', '🦬', 'Si les loups vous attaquent, vous survivez jusqu’à la nuit suivante, puis vous mourez.', 'À l’attaque des loups.', 'Profitez de votre dernier jour pour dire ce que vous savez.'],
    ['malade', 'Malade', 'village', 1, 'ailleurs', '🤒', 'Si les loups vous dévorent, ils tombent malades : ils ne peuvent tuer personne la nuit suivante.', 'À l’attaque des loups.', 'Votre mort offre une nuit de répit au village.'],
    ['rebouteuse', 'Rebouteuse', 'village', 2, 'ailleurs', '🌙', 'Chaque nuit, vous condamnez un joueur au silence pendant le débat du lendemain.', 'Chaque nuit.', 'Faites taire le meilleur orateur des loups.'],
    ['empathe', 'Empathe', 'village', 2, 'ailleurs', '💗', 'Chaque matin, vous apprenez combien de vos deux voisins de table vivants sont des loups (0, 1 ou 2).', 'Chaque matin.', 'Quand vos voisins meurent, vos nouveaux voisins changent.'],
    ['fossoyeur', 'Fossoyeur', 'village', 2, 'ailleurs', '⚰️', 'Chaque nuit, vous apprenez le rôle exact du joueur éliminé par le vote du jour. Utile quand les rôles ne sont pas révélés.', 'Chaque nuit, après un vote.', 'Croisez vos informations avec celles de la Voyante.'],
    ['innocente', 'Innocente', 'village', 2, 'ailleurs', '🌸', 'La première fois qu’on vote contre vous, si le premier à voter contre vous est du village, c’est lui qui meurt.', 'Au vote.', 'Vous êtes un piège : laissez-vous accuser.'],
    ['tueur_loups', 'Tueur de loups', 'village', 2, 'ailleurs', '🎯', 'Une fois, pendant le débat, vous accusez publiquement un joueur : si c’est un loup, il meurt. Sinon, rien ne se passe.', 'Pendant un débat.', 'Une seule balle : attendez d’être sûr.'],
    ['ivrogne', 'Ivrogne', 'village', 3, 'ailleurs', '🍺', 'Vous croyez avoir un autre rôle du village… mais vos informations sont fausses. Vous ne le découvrez qu’à la fin.', 'Comme le rôle que vous croyez avoir.', 'Vous ne savez pas que vous êtes l’Ivrogne : ce rôle n’apparaît jamais sur votre téléphone pendant la partie.', { cache: true }],
    ['empoisonneuse', 'Empoisonneuse', 'loups', 3, 'ailleurs', '☠️', 'Vous connaissez les loups et gagnez avec eux, sans dévorer. Chaque nuit, vous empoisonnez un joueur : son pouvoir échoue jusqu’au matin.', 'Chaque nuit, avant tout le monde.', 'Empoisonnez la Voyante : elle verra un faux rôle.', { vu: 'villageois' }]
  ];

  const ROLES = {};
  for (const [id, nom, camp, niveau, famille, emoji, resume, quand, conseil, o] of L) {
    ROLES[id] = Object.assign({ id, nom, camp, niveau, famille, emoji, resume, quand, conseil,
      base: famille === 'base', meute: false, max: 1 }, o || {});
  }
  const BASE = Object.keys(ROLES).filter(k => ROLES[k].base);

  /** Rôle maison → même forme qu'un rôle du catalogue. pouvoir : aucun | voir_role | voir_camp | proteger | tuer | corbeau */
  const POUVOIRS = {
    aucun: 'Aucun pouvoir',
    voir_role: 'Découvre un rôle chaque nuit (comme la Voyante)',
    voir_camp: 'Découvre un camp chaque nuit (comme l’Enquêteur)',
    proteger: 'Protège un joueur chaque nuit (comme le Protecteur)',
    tuer: 'Élimine un joueur une fois dans la partie',
    corbeau: 'Ajoute 2 voix contre un suspect (comme le Corbeau)'
  };
  function roleMaison(r) {
    return { id: 'maison_' + r.id, nom: r.nom, camp: r.camp, niveau: 2, famille: 'maison', emoji: r.emoji || '✨',
      resume: r.texte, quand: r.pouvoir === 'aucun' ? 'Toujours.' : 'Chaque nuit.', conseil: '', base: false,
      meute: r.camp === 'loups' && !!r.meute, max: 5, pouvoir: r.pouvoir, maison: true };
  }

  /** Les 3 compositions proposées pour n joueurs : Découverte, Équilibrée, Chaos. premium = false → rôles de base. */
  function compositions(n, premium) {
    n = Math.max(5, Math.min(30, n | 0));
    const loups = Math.max(1, Math.round(n / 4.5));
    const remplir = (c) => {
      const t = Object.values(c).reduce((a, b) => a + b, 0) - (c.voleur ? 2 : 0);
      if (t < n) c.villageois = (c.villageois || 0) + (n - t);
      for (const k of Object.keys(c)) if (!c[k]) delete c[k];
      return c;
    };
    const prendre = (c, liste, place) => { for (const r of liste) { if (place() <= 0) break; c[r] = (c[r] || 0) + (ROLES[r].groupe || 1); } return c; };
    const libres = c => () => n - Object.entries(c).reduce((a, [k, v]) => a + (k === 'voleur' ? 0 : v), 0);

    const dec = { loup: loups };
    prendre(dec, ['voyante', 'sorciere', 'chasseur', 'cupidon'], libres(dec));
    const equ = { loup: loups };
    const chaos = {};
    if (premium) {
      prendre(equ, ['voyante', 'sorciere', 'protecteur', 'chasseur', 'cupidon', 'ancien', 'idiot', 'renard', 'corbeau', 'soeurs', 'chevalier', 'bouc'].slice(0, Math.max(3, n - loups - 2)), libres(equ));
      const fort = Math.max(1, loups - 1);
      Object.assign(chaos, { loup: fort, chef_meute: n >= 8 ? 1 : 0, louveteau: n >= 11 ? 1 : 0 });
      if (n >= 9) chaos.loup_blanc = 1;
      prendre(chaos, ['voyante', 'sorciere', 'charmeur', 'maudit', 'tueur_loups', 'medium', 'ivrogne', 'pegase', 'licorne', 'ange', 'innocente', 'empathe', 'juge', 'singe', 'rebouteuse', 'colosse', 'lasse', 'survivant', 'mal_aime', 'phenix'], libres(chaos));
    } else {
      prendre(equ, ['voyante', 'sorciere', 'chasseur', 'cupidon', 'petite_fille'], libres(equ));
      Object.assign(chaos, { loup: loups, voleur: n >= 6 ? 1 : 0 });
      prendre(chaos, ['voyante', 'sorciere', 'petite_fille', 'cupidon', 'chasseur'], libres(chaos));
    }
    return [
      { id: 'decouverte', nom: 'Découverte', texte: 'Les rôles les plus connus, idéal pour une première partie.', roles: remplir(dec) },
      { id: 'equilibree', nom: 'Équilibrée', texte: 'Plus de pouvoirs des deux côtés, pour des joueurs qui connaissent le jeu.', roles: remplir(equ) },
      { id: 'chaos', nom: 'Chaos', texte: premium ? 'Solitaires, faux semblants et rebondissements garantis.' : 'Le Voleur et des rôles qui changent tout.', roles: remplir(chaos) }
    ];
  }

  /** Contrôle d'une composition : { ok, cartes, attendu, messages[] } */
  function controler(roles, n, defs) {
    const d = defs || ROLES;
    const msg = [];
    let cartes = 0, meute = 0;
    for (const [id, nb] of Object.entries(roles || {})) {
      const r = d[id];
      if (!r) { msg.push('Rôle inconnu : ' + id); continue; }
      if (!(nb >= 0)) continue;
      cartes += nb;
      if (r.meute) meute += nb;
      if (r.groupe && nb && nb !== r.groupe && !(r.min && nb >= r.min && nb <= r.groupe)) msg.push(`${r.nom} : ${r.min ? r.min + ' à ' + r.groupe : r.groupe} joueurs.`);
      else if (!r.groupe && nb > r.max) msg.push(`${r.nom} : ${r.max} au plus.`);
    }
    const attendu = n + (roles && roles.voleur ? 2 : 0);
    if (cartes !== attendu) msg.push(`${cartes} rôle${cartes > 1 ? 's' : ''} pour ${n} joueur${n > 1 ? 's' : ''}${roles && roles.voleur ? ' (+2 avec le Voleur)' : ''} : il en faut ${attendu}.`);
    if (!meute) msg.push('Il faut au moins un loup qui dévore (Loup-garou, Grand loup…).');
    if (roles && roles.comedien && cartes) { /* ses 3 pouvoirs sont tirés à part : rien à compter */ }
    return { ok: !msg.length, cartes, attendu, messages: msg };
  }

  return { ROLES, CAMPS, FAMILLES, BASE, POUVOIRS, roleMaison, compositions, controler };
});
