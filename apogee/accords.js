/* accords.js — Apogée : accords mets-vins simples (lecture seule). Chaque plat : styles conseillés avec un poids (3 = idéal,
   2 = très bien, 1 = possible), appellations et régions qui lui vont particulièrement. Les styles sont ceux de garde.js. */
(function () {
  'use strict';
  const P = [
    // [id, nom, catégorie, { style: poids }, appellations conseillées, régions conseillées, conseil court]
    ['entrecote', 'Entrecôte ou côte de bœuf grillée', 'Viandes rouges', { 'r-puissant': 3, 'r-fruite': 2, 'r-elegant': 1 }, ['saint-estephe', 'cahors', 'madiran'], ['Bordeaux', 'Vallée du Rhône'], 'Un rouge charpenté tient tête au gras et au grillé.'],
    ['boeuf-bourguignon', 'Bœuf bourguignon ou daube', 'Viandes rouges', { 'r-elegant': 3, 'r-fruite': 2, 'r-puissant': 1 }, ['pommard', 'mercurey', 'gevrey-chambertin'], ['Bourgogne'], 'Le vin de la sauce, ou son grand frère.'],
    ['agneau', 'Gigot ou carré d’agneau', 'Viandes rouges', { 'r-puissant': 3, 'r-elegant': 2 }, ['pauillac', 'saint-julien', 'bandol'], ['Bordeaux', 'Provence'], 'Un Médoc ou un Bandol, l’accord classique.'],
    ['canard', 'Magret ou confit de canard', 'Viandes rouges', { 'r-puissant': 3, 'r-fruite': 2 }, ['madiran', 'cahors', 'pecharmant'], ['Sud-Ouest'], 'Le Sud-Ouest avec le Sud-Ouest.'],
    ['gibier', 'Gibier, civet', 'Viandes rouges', { 'r-puissant': 3, 'r-elegant': 2 }, ['cote-rotie', 'hermitage', 'gevrey-chambertin', 'pomerol'], [], 'Un rouge évolué aux notes de sous-bois.'],
    ['cassoulet', 'Cassoulet', 'Viandes rouges', { 'r-puissant': 3, 'r-fruite': 2 }, ['minervois', 'corbieres', 'cahors'], ['Languedoc', 'Sud-Ouest'], 'Un rouge du Sud généreux.'],
    ['burger', 'Burger, grillades, barbecue', 'Viandes rouges', { 'r-fruite': 3, 'r-puissant': 1, rose: 1 }, ['cotes-du-rhone', 'mendoza-malbec'], [], 'Un rouge fruité et souple.'],
    ['poulet', 'Poulet rôti', 'Volailles et viandes blanches', { 'r-leger': 2, 'r-elegant': 2, 'b-ample': 2 }, ['bourgogne', 'fleurie', 'chinon'], ['Beaujolais'], 'Un rouge léger ou un blanc rond.'],
    ['volaille-creme', 'Volaille à la crème, aux morilles', 'Volailles et viandes blanches', { 'b-ample': 3, jaune: 3 }, ['vin-jaune', 'meursault', 'arbois'], ['Jura'], 'Le vin jaune, accord de légende.'],
    ['veau', 'Veau, blanquette', 'Volailles et viandes blanches', { 'b-ample': 3, 'r-elegant': 1 }, ['meursault', 'pouilly-fuisse', 'savennieres'], [], 'Un blanc ample et beurré.'],
    ['porc', 'Rôti de porc, côtes de porc', 'Volailles et viandes blanches', { 'r-leger': 2, 'r-fruite': 2, 'b-ample': 1 }, ['morgon', 'saumur-champigny'], ['Beaujolais', 'Loire'], 'Un rouge fruité, servi frais.'],
    ['lapin', 'Lapin à la moutarde', 'Volailles et viandes blanches', { 'r-leger': 2, 'b-ample': 2, 'b-vif': 1 }, ['bourgogne', 'chinon'], ['Bourgogne'], 'Rouge léger ou blanc de Bourgogne.'],
    ['charcuterie', 'Charcuterie, apéritif dînatoire', 'Entrées et apéritif', { 'r-leger': 3, 'r-fruite': 2, rose: 1 }, ['beaujolais-villages', 'brouilly', 'chiroubles'], ['Beaujolais'], 'Un Beaujolais, sans hésiter.'],
    ['aperitif', 'Apéritif, toasts, gougères', 'Entrées et apéritif', { bulles: 3, 'b-vif': 2, rose: 1 }, ['champagne', 'cremant-de-bourgogne', 'cremant-de-loire'], ['Champagne'], 'Des bulles pour ouvrir l’appétit.'],
    ['foie-gras', 'Foie gras', 'Entrées et apéritif', { liquoreux: 3, 'b-aromatique': 1, mute: 1 }, ['sauternes', 'monbazillac', 'jurancon', 'alsace-vendanges-tardives'], [], 'Un liquoreux, ou un blanc sec et minéral pour changer.'],
    ['salade', 'Salade composée, cuisine d’été', 'Entrées et apéritif', { rose: 3, 'b-vif': 2 }, ['cotes-de-provence', 'tavel'], ['Provence'], 'Un rosé bien frais.'],
    ['quiche', 'Quiche, tarte salée', 'Entrées et apéritif', { 'b-vif': 2, 'b-ample': 2, 'r-leger': 1 }, ['alsace-pinot-blanc', 'macon'], ['Alsace'], 'Un blanc souple d’Alsace ou de Mâcon.'],
    ['huitres', 'Huîtres', 'Poissons et fruits de mer', { 'b-vif': 3, bulles: 2 }, ['muscadet', 'chablis', 'picpoul-de-pinet'], [], 'Un blanc vif et iodé.'],
    ['fruits-de-mer', 'Plateau de fruits de mer', 'Poissons et fruits de mer', { 'b-vif': 3, bulles: 1 }, ['muscadet', 'sancerre', 'entre-deux-mers'], ['Loire'], 'Un blanc sec, tendu.'],
    ['poisson-grille', 'Poisson grillé', 'Poissons et fruits de mer', { 'b-vif': 3, rose: 1, 'b-ample': 1 }, ['sancerre', 'pouilly-fume', 'cassis'], [], 'Un blanc sec et frais.'],
    ['poisson-sauce', 'Poisson au beurre blanc, en sauce', 'Poissons et fruits de mer', { 'b-ample': 3, 'b-vif': 1 }, ['meursault', 'savennieres', 'pessac-leognan'], [], 'Un blanc ample qui épouse la sauce.'],
    ['saumon', 'Saumon', 'Poissons et fruits de mer', { 'b-ample': 2, 'r-leger': 1, rose: 1, bulles: 1 }, ['chablis-premier-cru', 'alsace-pinot-gris', 'sancerre'], [], 'Un blanc rond, ou un pinot noir léger.'],
    ['sushi', 'Sushis, poisson cru', 'Poissons et fruits de mer', { 'b-vif': 2, bulles: 2, 'b-aromatique': 1 }, ['alsace-riesling', 'champagne'], [], 'Un riesling sec ou des bulles.'],
    ['paella', 'Paella', 'Poissons et fruits de mer', { rose: 2, 'r-fruite': 2, 'b-ample': 1 }, ['tavel', 'rioja-crianza'], [], 'Un rosé de repas ou un rouge espagnol.'],
    ['pizza', 'Pizza', 'Cuisine du monde et du quotidien', { 'r-fruite': 3, 'r-leger': 2, rose: 1 }, ['chianti', 'barbera', 'cotes-du-rhone'], ['Italie'], 'Un rouge italien simple et vif.'],
    ['pates', 'Pâtes à la bolognaise, lasagnes', 'Cuisine du monde et du quotidien', { 'r-fruite': 3, 'r-elegant': 1 }, ['chianti', 'chianti-classico', 'valpolicella'], ['Italie'], 'Un Chianti, tout simplement.'],
    ['risotto', 'Risotto aux champignons', 'Cuisine du monde et du quotidien', { 'b-ample': 2, 'r-elegant': 2 }, ['pouilly-fuisse', 'volnay', 'barbaresco'], [], 'Un blanc ample ou un pinot noir.'],
    ['champignons', 'Cèpes, plats aux champignons', 'Cuisine du monde et du quotidien', { 'r-elegant': 3, 'r-puissant': 1 }, ['pomerol', 'saint-emilion-grand-cru', 'volnay'], ['Bordeaux'], 'Un rouge évolué, notes de sous-bois.'],
    ['asiatique', 'Cuisine asiatique, plats épicés', 'Cuisine du monde et du quotidien', { 'b-aromatique': 3, rose: 1, 'b-vif': 1 }, ['alsace-gewurztraminer', 'alsace-pinot-gris'], ['Alsace'], 'Un blanc aromatique, éventuellement avec un peu de sucre.'],
    ['curry', 'Curry, cuisine indienne', 'Cuisine du monde et du quotidien', { 'b-aromatique': 3, 'r-fruite': 1 }, ['alsace-gewurztraminer', 'condrieu'], [], 'Gewurztraminer ou viognier.'],
    ['tajine', 'Tajine, couscous', 'Cuisine du monde et du quotidien', { 'r-fruite': 3, rose: 2 }, ['cotes-du-roussillon', 'corbieres', 'tavel'], ['Languedoc', 'Roussillon'], 'Un rouge du Sud, épicé et fruité.'],
    ['raclette', 'Raclette, fondue, tartiflette', 'Cuisine du monde et du quotidien', { 'b-vif': 3, 'r-leger': 1 }, ['savoie', 'roussette-de-savoie', 'chignin-bergeron'], ['Savoie'], 'Un blanc de Savoie, vif.'],
    ['choucroute', 'Choucroute', 'Cuisine du monde et du quotidien', { 'b-vif': 3, 'b-ample': 1 }, ['alsace-riesling', 'alsace-sylvaner'], ['Alsace'], 'Un riesling sec.'],
    ['chevre', 'Fromage de chèvre', 'Fromages', { 'b-vif': 3 }, ['sancerre', 'pouilly-fume', 'menetou-salon'], ['Loire'], 'Un sauvignon de Loire.'],
    ['comte', 'Comté, beaufort, pâtes dures', 'Fromages', { jaune: 3, 'b-ample': 2, 'r-leger': 1 }, ['vin-jaune', 'arbois', 'cotes-du-jura'], ['Jura'], 'Un blanc du Jura, de préférence oxydatif.'],
    ['bleu', 'Roquefort et bleus', 'Fromages', { liquoreux: 3, mute: 2 }, ['sauternes', 'banyuls', 'maury'], [], 'Le contraste sucré-salé.'],
    ['croute-lavee', 'Munster, maroilles, époisses', 'Fromages', { 'b-aromatique': 3, 'b-ample': 1 }, ['alsace-gewurztraminer'], ['Alsace'], 'Un gewurztraminer, même pour l’époisses.'],
    ['camembert', 'Camembert, brie', 'Fromages', { bulles: 2, 'r-leger': 2 }, ['champagne', 'cremant-de-loire', 'brouilly'], [], 'Des bulles ou un rouge très léger.'],
    ['chocolat', 'Dessert au chocolat', 'Desserts', { mute: 3 }, ['banyuls', 'maury', 'porto'], ['Roussillon'], 'Un vin doux naturel rouge.'],
    ['tarte-fruits', 'Tarte aux fruits', 'Desserts', { liquoreux: 2, bulles: 2, mute: 1 }, ['coteaux-du-layon', 'muscat-de-beaumes-de-venise', 'vouvray'], [], 'Un moelleux de Loire ou des bulles demi-sec.'],
    ['creme-brulee', 'Crème brûlée, desserts crémeux', 'Desserts', { liquoreux: 3, 'b-aromatique': 1 }, ['sauternes', 'jurancon', 'tokaji'], [], 'Un liquoreux, servi frais.']
  ];
  const PLATS = P.map(([id, nom, categorie, styles, appellations, regions, conseil]) => ({ id, nom, categorie, styles, appellations, regions, conseil }));
  const CATEGORIES = [...new Set(PLATS.map(p => p.categorie))];
  const STYLES = {
    'r-leger': 'rouge léger et fruité', 'r-fruite': 'rouge fruité et souple', 'r-elegant': 'rouge fin et élégant', 'r-puissant': 'rouge puissant et charpenté',
    'b-vif': 'blanc sec et vif', 'b-ample': 'blanc ample et rond', 'b-aromatique': 'blanc aromatique', jaune: 'vin jaune (oxydatif)',
    rose: 'rosé', bulles: 'effervescent', liquoreux: 'liquoreux', mute: 'vin doux naturel ou porto'
  };
  window.APOGEE_ACCORDS = Object.freeze({ PLATS, CATEGORIES, STYLES, parId: id => PLATS.find(p => p.id === id) || null });
})();
