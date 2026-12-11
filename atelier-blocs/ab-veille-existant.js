/* ==========================================================================
   ab-veille-existant.js — veille technologique : ce qui existe déjà (v1.39)
   Pour chaque fiche du catalogue : les apps et sites concurrents, ce qui leur
   manque, et la différence à construire (nouvelles fonctions utiles ou autre
   façon d'aborder le besoin). Écrit à partir de la veille de décembre 2026 :
   à confirmer sur les stores ; « Vérifier à nouveau » dans la fiche relance une
   vérification par l'IA (avec recherche web quand le serveur local le permet).
   Chargé après ab-veille.js, ab-veille-idees.js et ab-veille-idees-139.js.
   ========================================================================== */
(function () {
  const V = AB.veille;
  const VERIFIE = '2026-12-10';
  /** c = [[nom, ce qu'il fait bien, ce qui lui manque, prix], …] */
  const E = (verdict, resume, c, angle, ajouts) => ({
    verdict, resume, angle, ajouts, verifie: VERIFIE, methode: 'catalogue', sources: [],
    concurrents: c.map(([nom, quoi, limite, prix]) => ({ nom, quoi, limite, prix: prix || '', url: '' }))
  });

  const EXISTANT = {
    /* ------------------------------------------------------------ très simples */
    'calculatrice-plus': E('sature', 'Toutes les calculatrices du monde, dont celle du téléphone, gratuite et préinstallée.', [
      ['Calculatrice Google / Apple', 'Préinstallée, rapide', 'Pas d’historique utile, pourcentages déroutants', 'Gratuit'],
      ['PCalc (iPhone)', 'Très complète, appréciée des pros', 'Interface technique, payante', '≈ 10 €'],
      ['HiPER Calc (Android)', 'Scientifique puissante', 'Chargée, publicité dans la version gratuite', 'Gratuit / ≈ 4 €'],
      ['Soulver / Numi', 'Calcul en phrases sur plusieurs lignes', 'Surtout sur ordinateur, en anglais', 'Payant']],
      'La calculatrice des calculs de la vie courante en français : on écrit « 80 € moins 30 % puis TVA » comme on le dit, et l’historique devient un brouillon qu’on garde.',
      ['Calcul en langage naturel français (remises, TVA, partage, prix au kilo)', 'Historique en « feuilles » nommées (travaux cuisine, soldes)', 'Prix au kilo / au litre pour comparer deux produits en magasin', 'Partage d’un calcul en image lisible']),
    'meteo-pluie': E('sature', 'Météo-France, Apple Météo, La Chaîne Météo et des dizaines d’apps de pluie à l’heure.', [
      ['Météo-France', 'Pluie dans l’heure officielle, vigilances', 'Chargée, publicité', 'Gratuit'],
      ['Apple Météo / Google', 'Préinstallée, alertes pluie', 'Peu fiable à l’échelle de la rue selon les avis', 'Gratuit'],
      ['Rain Alarm', 'Alerte pluie sur radar', 'Interface datée, en anglais', 'Gratuit / Pro'],
      ['La Chaîne Météo', 'Prévisions détaillées', 'Très chargée en publicité', 'Gratuit / abonnement']],
      'Pas une météo de plus : la réponse à « je pars à quelle heure pour ne pas être mouillé ? » sur MON trajet (vélo, marche, sortie d’école).',
      ['Fenêtres sèches sur un trajet enregistré (départ, durée, mode)', 'Notification « pars avant 17 h 40 ou après 18 h 20 »', 'Conseil tenue selon le mode (vélo : cape, enfants : bottes)', 'Widget phrase unique, zéro publicité']),
    'convertisseur': E('sature', 'Google convertit tout dans la barre de recherche ; des centaines d’apps de conversion.', [
      ['Recherche Google', 'Instantanée, devises à jour', 'En ligne seulement', 'Gratuit'],
      ['Unit Converter (Digitalchemy)', 'Très complet', 'Publicité, menus profonds', 'Gratuit / Pro'],
      ['XE Currency', 'Devises de référence, hors ligne', 'Uniquement devises', 'Gratuit'],
      ['Currency (Jeffrey Grossman)', 'Beau, simple', 'Uniquement devises, payant pour plus', 'Gratuit / ≈ 3 €']],
      'Le convertisseur du voyageur et du cuisinier hors ligne : il comprend ce qu’on photographie ou tape (prix, recette, taille) et répond dans les unités de chez soi.',
      ['Mode voyage : devise du pays détectée, conversion des prix en photo d’étiquette', 'Recettes américaines : tasses → grammes selon l’ingrédient', 'Tailles de vêtements par marque connue', 'Tout fonctionne en mode avion']),
    'minuteurs-cuisine': E('existe', 'Les minuteurs du téléphone et quelques apps de minuteurs multiples.', [
      ['Horloge iPhone (iOS 17+) / Android', 'Plusieurs minuteurs, préinstallée', 'Pas de préréglages cuisine ni d’enchaînements', 'Gratuit'],
      ['Assistant vocal (Siri, Google)', 'Minuteurs nommés à la voix', 'Gestion confuse dès 3 minuteurs', 'Gratuit'],
      ['MultiTimer / Kitchen Timer', 'Minuteurs multiples', 'Interfaces chargées ou anciennes', 'Gratuit / Pro']],
      'Un minuteur qui suit la recette et pas seulement le temps : il enchaîne les étapes et dit quoi faire quand il sonne.',
      ['Enchaînements « saisir 3 min → retourner → four 20 min » avec la consigne affichée', 'Synchronisation de plusieurs plats pour finir en même temps', 'Préréglages par aliment et par taille (œuf M, L)', 'Écran lisible de loin, mains sales : contrôle par la voix']),
    'boite-a-outils': E('sature', 'Les niveaux, règles et sonomètres sont nombreux, souvent pleins de publicité.', [
      ['Mesure (Apple)', 'Niveau et mesure en réalité augmentée, préinstallée', 'Pas de rapporteur ni sonomètre, iPhone seulement', 'Gratuit'],
      ['Smart Tools (Android)', 'Tout-en-un historique', 'Publicité, interface ancienne', 'Gratuit / Pro'],
      ['Bubble Level / Decibel X', 'Bons outils séparés', 'Une app par outil, abonnements', 'Gratuit / abonnement']],
      'La boîte à outils du bricoleur du dimanche, organisée par tâche (« accrocher un cadre », « poser une étagère ») plutôt que par outil.',
      ['Assistants par tâche : niveau + règle + rappel de la hauteur conseillée', 'Détecteur de câbles/métal avec le magnétomètre avant de percer', 'Mémo des mesures de la maison (fenêtres, pièces)', 'Sans publicité']),
    'habitudes-series': E('sature', 'Catégorie parmi les plus encombrées des stores.', [
      ['Habitica', 'Habitudes en jeu de rôle', 'Complexe pour démarrer', 'Gratuit / abonnement'],
      ['Streaks (iPhone)', 'Très soignée, widgets', 'iPhone seulement, payante', '≈ 6 €'],
      ['Loop Habit Tracker (Android)', 'Libre, sans compte', 'Android seulement, austère', 'Gratuit'],
      ['Fabulous', 'Coaching guidé', 'Abonnement cher, très insistant', '≈ 40 €/an']],
      'Les habitudes « à deux » : on suit une habitude avec un seul proche (pas un réseau social), qui voit juste si c’est fait et peut encourager.',
      ['Binôme d’habitude par lien (sans compte, code de partage)', 'Séries tolérantes (jours de repos, maladie)', 'Habitudes liées à un moment (après le café) plutôt qu’à une heure', 'Bilan mensuel en une image']),
    'notes-vocales': E('sature', 'Les apps de notes et les mémos vocaux transcrivent déjà, souvent avec l’IA.', [
      ['Dictaphone (iPhone) / Enregistreur (Pixel)', 'Transcription intégrée', 'Pas de rangement ni de tâches', 'Gratuit'],
      ['Otter.ai', 'Transcription de réunions', 'Anglais surtout, abonnement', 'Gratuit limité / abonnement'],
      ['AudioPen / Voicenotes', 'Notes vocales mises au propre par l’IA', 'En anglais d’abord, abonnement', 'Abonnement']],
      'Le carnet vocal qui transforme ce qu’on dit en action : rappel daté, ligne de liste de courses ou idée rangée, sans rien taper.',
      ['« Rappelle-moi jeudi d’appeler le garage » → rappel créé', 'Ajout direct dans une liste partagée (courses, cadeaux)', 'Fonctionne d’une main en marchant (gros bouton, montre)', 'Reconnaissance sur l’appareil par défaut']),
    'mots-de-passe': E('sature', 'Les gestionnaires de mots de passe et les navigateurs génèrent déjà des mots de passe.', [
      ['Bitwarden', 'Gestionnaire libre, générateur de phrases', 'Demande un compte et un coffre', 'Gratuit / ≈ 10 €/an'],
      ['Trousseau iCloud / Google', 'Intégré, génère automatiquement', 'Mots de passe illisibles, pas de pédagogie', 'Gratuit'],
      ['Have I Been Pwned (site)', 'Référence des fuites', 'Site en anglais', 'Gratuit']],
      'Un coach de sécurité pour ceux qui ne veulent pas d’un gestionnaire : il apprend à fabriquer et retenir 3 ou 4 phrases solides, et vérifie les fuites.',
      ['Méthode guidée pour une phrase mémorisable par site important', 'Contrôle « ce mot de passe a-t-il fuité ? » sans l’envoyer', 'Liste des comptes à sécuriser en priorité (banque, mail, impôts)', 'Mode « aider un parent » avec gros caractères']),
    'qr-codes': E('sature', 'La caméra du téléphone lit les QR codes ; les générateurs sont innombrables.', [
      ['Appareil photo iPhone / Google Lens', 'Lecture intégrée', 'Peu d’alerte sur les liens piégés', 'Gratuit'],
      ['QR Code Generator (Bitly…)', 'Création facile', 'Codes dynamiques qui cessent de marcher sans abonnement', 'Abonnement'],
      ['QR & Barcode Scanner (Gamma Play)', 'Très installée', 'Publicité envahissante', 'Gratuit']],
      'Le QR code « sans piège » : scanner qui démasque les arnaques (horodateurs, faux colis) et créateur de codes qui marchent pour toujours.',
      ['Analyse du lien avant ouverture (domaine, redirections, ressemblance avec une marque)', 'Codes statiques garantis sans abonnement', 'Modèles prêts : wifi invités, menu, carte de visite', 'Signalement local des arnaques vues']),
    'compte-a-rebours': E('existe', 'Plusieurs apps de compte à rebours avec widgets.', [
      ['Countdown Widget / Dreamdays', 'Widgets jolis', 'Publicité ou abonnement pour les thèmes', 'Gratuit / Pro'],
      ['Widgets du téléphone / agenda', 'Déjà installés', 'Pas de compte à rebours visuel', 'Gratuit']],
      'Le compte à rebours qui remplit l’attente : chaque jour, une petite chose à préparer ou à découvrir avant le grand jour.',
      ['Liste de préparation répartie sur les jours restants (vacances, naissance, mariage)', 'Calendrier de l’Avent personnalisé pour n’importe quel événement', 'Partage d’une carte animée à des proches', 'Comptes « depuis » (jours sans tabac) avec économies calculées']),
    'hydratation': E('sature', 'Beaucoup d’apps de rappel d’hydratation, souvent avec abonnement.', [
      ['WaterMinder', 'Soignée, montre', 'Abonnement pour l’essentiel', 'Abonnement'],
      ['Plant Nanny', 'Gamifiée (plante qui grandit)', 'Publicité, rappels répétitifs', 'Gratuit / Pro'],
      ['Drink Water Reminder', 'Simple', 'Publicité envahissante', 'Gratuit']],
      'L’hydratation des personnes à risque en canicule : un mode « aidant » qui rappelle à un parent âgé de boire et prévient la famille si rien n’est noté.',
      ['Objectif qui monte avec la vigilance canicule (Météo-France)', 'Très gros boutons, voix', 'Mode aidant : alerte à un proche si pas de verre noté avant midi', 'Conseils canicule officiels']),
    'respiration': E('sature', 'Respirelax+, Calm, Headspace, Petit BamBou : catégorie très fournie.', [
      ['Respirelax+', 'Cohérence cardiaque gratuite, française', 'Peu de suivi', 'Gratuit'],
      ['Petit BamBou', 'Méditation en français', 'Abonnement', '≈ 60 €/an'],
      ['Calm / Headspace', 'Contenus très riches', 'Abonnement cher, en anglais d’abord', '≈ 70 €/an'],
      ['Breathwrk', 'Exercices variés', 'Abonnement', 'Abonnement']],
      'La respiration « dans la situation » : un bouton par moment difficile (avant un oral, réveil la nuit, colère, trajet en avion), sans écran grâce à la vibration.',
      ['Exercices déclenchés par situation, durée adaptée', 'Guidage par vibration seule (yeux fermés, en public)', 'Raccourci écran verrouillé et montre', 'Gratuit, sans compte']),
    'tirage-au-sort': E('sature', 'Roues, dés et tirages au sort existent par dizaines.', [
      ['Wheel of Names (site)', 'Roue très connue', 'Site en anglais', 'Gratuit'],
      ['Picker Wheel / Tiny Decisions', 'Roues personnalisables', 'Publicité', 'Gratuit / Pro'],
      ['Team Shake', 'Équipes équilibrées', 'En anglais, ancienne', 'Payant']],
      'Le tirage au sort « juste » pour la famille et la classe : il se souvient de qui a déjà été tiré et équilibre les corvées dans la durée.',
      ['Mémoire des tirages (pas toujours le même pour la vaisselle)', 'Tours de rôle équitables sur la semaine', 'Équipes équilibrées par niveau et âge', 'Mode classe : tirage d’élèves sans répétition']),
    'potager-calendrier': E('existe', 'Quelques apps de potager, souvent anglaises ou payantes.', [
      ['Gardenize', 'Journal de jardin', 'Abonnement, en anglais d’abord', 'Gratuit / abonnement'],
      ['Planter (iPhone)', 'Plan du potager', 'Calendrier américain', 'Gratuit / Pro'],
      ['Mon Potager (sites, magazines)', 'Calendriers mensuels français', 'Non personnalisés à la région', 'Gratuit']],
      'Le calendrier du potager calé sur MA météo : semis et récoltes avancés ou retardés selon les gelées et la chaleur réelles de la commune.',
      ['Dates ajustées avec les températures locales (Open-Meteo)', 'Alerte gelée tardive pour protéger les semis', 'Associations de cultures sur un plan simple', 'Récoltes notées pour l’année suivante']),
    'pomodoro-focus': E('sature', 'Les minuteurs Pomodoro sont parmi les apps les plus copiées.', [
      ['Forest', 'Arbre qui pousse, très connu', 'Payant sur iPhone, publicité Android', '≈ 4 €'],
      ['Focus To-Do / Flora', 'Pomodoro + tâches', 'Chargées', 'Gratuit / Pro'],
      ['Mode Concentration (iOS/Android)', 'Intégré au système', 'Pas de séances ni de bilan', 'Gratuit']],
      'La concentration « pour l’examen » : on rentre la date et les chapitres, l’app découpe les séances et suit l’avancement réel jusqu’au jour J.',
      ['Plan de révision automatique jusqu’à la date d’examen', 'Séances liées à un chapitre, progression visible', 'Pauses actives proposées (étirements, eau)', 'Rapport de semaine simple pour soi ou un parent']),
    'metronome-accordeur': E('sature', 'Accordeurs et métronomes gratuits très nombreux et bien notés.', [
      ['GuitarTuna', 'Accordeur très populaire', 'Abonnement pour le reste', 'Gratuit / abonnement'],
      ['Pro Metronome / Soundbrenner', 'Métronomes avancés', 'Fonctions clés payantes', 'Gratuit / Pro'],
      ['Tunable / Cleartune', 'Accordeur + métronome', 'Payant', '≈ 4 €']],
      'Le compagnon de travail quotidien de l’instrument : métronome qui accélère tout seul quand le passage est maîtrisé et journal de pratique.',
      ['Montée de tempo progressive automatique (de 60 à 90 bpm)', 'Enregistrement d’un passage et comparaison avec la semaine passée', 'Journal de pratique et série de jours', 'Accordeur par instrument (ukulélé, violon, guitare)']),
    'carnet-lecture': E('sature', 'Goodreads, Babelio, StoryGraph et Livraddict couvrent le suivi de lecture.', [
      ['Babelio', 'Communauté française, critiques', 'Site d’abord, app limitée', 'Gratuit'],
      ['Goodreads', 'Énorme catalogue', 'Vieillissant, publicitaire, en anglais', 'Gratuit'],
      ['The StoryGraph', 'Statistiques, recommandations', 'En anglais', 'Gratuit / abonnement'],
      ['Livraddict / Bookly', 'Suivi de lecture', 'Communauté ou abonnement', 'Gratuit / abonnement']],
      'Le carnet de lecture privé et hors ligne, centré sur les citations et ce qu’on retient, sans réseau social ni algorithme.',
      ['Photo d’une page → citation extraite et rangée', 'Fiche « ce que je retiens » en 3 lignes', 'Bibliothèque familiale : qui a prêté quoi', 'Export papier/PDF du carnet de l’année']),
    'compteur-points': E('existe', 'Quelques compteurs de points, souvent génériques.', [
      ['Score Counter / Keeper', 'Compteurs multi-joueurs', 'Génériques, pas de règles de jeu', 'Gratuit'],
      ['BG Stats', 'Statistiques de jeux de société', 'Payant, orienté passionnés', '≈ 5 €'],
      ['Appli Tarot / Belote dédiées', 'Calculs d’un jeu précis', 'Une app par jeu', 'Gratuit']],
      'Le compteur qui connaît les règles des jeux français (Tarot, Belote, Yam’s, Skyjo, 6 qui prend) et calcule à la place des joueurs.',
      ['Feuilles de score par jeu avec calcul automatique (contrats du Tarot)', 'Historique des soirées et champion de l’année', 'Mode « pas de dispute » : règles officielles accessibles', 'Un seul téléphone posé sur la table, gros chiffres']),
    'lumiere-photo': E('existe', 'Apps spécialisées pour photographes, souvent pointues.', [
      ['PhotoPills', 'Référence des photographes', 'Complexe, payante', '≈ 11 €'],
      ['The Photographer’s Ephemeris', 'Soleil et lune sur carte', 'Technique, payante', 'Payant'],
      ['Golden Hour / Sun Seeker', 'Heure dorée', 'En anglais, limitées', 'Gratuit / Pro']],
      'L’heure dorée pour les photographes amateurs et les « instagrammeurs » : une alerte quand la lumière sera belle là où je suis, avec la météo des nuages.',
      ['Score de « belle lumière » ce soir (soleil + nuages)', 'Alerte 30 min avant', 'Spots proches orientés vers le coucher', 'Interface simple en français']),
    'liste-valise': E('existe', 'Quelques apps de listes de bagages.', [
      ['PackPoint', 'Liste selon météo et activités', 'En anglais, fonctions payantes', 'Gratuit / Pro'],
      ['Packr / Packing Pro', 'Listes détaillées', 'Payantes ou vieillissantes', 'Payant'],
      ['Notes / Rappels partagés', 'Gratuit, déjà là', 'À refaire à chaque voyage', 'Gratuit']],
      'La valise de famille : une liste par personne (enfants compris) qui se remplit selon la météo, la durée et le type de séjour, et qu’on coche à plusieurs.',
      ['Listes par membre de la famille, cases cochées par les enfants', 'Ce qu’on a oublié la dernière fois remonte en tête', 'Rappels avant départ (passeports, plantes, poubelles)', 'Hors ligne']),
    'cartes-revision': E('sature', 'Anki, Quizlet et leurs copies dominent les flashcards.', [
      ['Anki', 'Répétition espacée de référence', 'Austère, payant sur iPhone', 'Gratuit / ≈ 28 €'],
      ['Quizlet', 'Très connu des élèves', 'Abonnement pour l’essentiel', 'Abonnement'],
      ['Kartable / Brainscape', 'Contenus scolaires', 'Abonnement', 'Abonnement']],
      'Des cartes qui se fabriquent toutes seules à partir du cours photographié, puis la répétition espacée, sur le programme français.',
      ['Photo du cours → cartes question/réponse proposées', 'Programme du brevet et du bac par matière', 'Révision 10 min par jour adaptée à la date d’examen', 'Mode duel avec un ami']),
    'brossage-dents': E('existe', 'Quelques apps de brossage, souvent liées à une marque de brosse.', [
      ['Oral-B / Philips Sonicare apps', 'Liées aux brosses connectées', 'Nécessitent la brosse de la marque', 'Gratuit'],
      ['Brush DJ', 'Musique 2 minutes', 'En anglais, basique', 'Gratuit'],
      ['Disney Magic Timer (ancienne)', 'Personnages', 'Plus maintenue selon les avis', 'Gratuit']],
      'Le brossage en histoire : chaque soir un nouvel épisode de 2 minutes qui n’avance que si l’enfant brosse toutes les zones.',
      ['Histoire à épisodes qui donne envie de revenir', 'Zones guidées (haut, bas, fond) avec la caméra frontale en option', 'Calendrier d’autocollants', 'Aucune marque, aucun achat dans l’app pour l’enfant']),

    /* --------------------------------------------------------- intermédiaires */
    'randonnee-gpx': E('sature', 'Visorando, IGNrando, AllTrails, Komoot : marché très installé.', [
      ['Visorando', 'Randos françaises, communauté', 'Fonctions avancées payantes', 'Gratuit / ≈ 30 €/an'],
      ['IGNrando / Cartes IGN', 'Cartes IGN officielles', 'Interface lourde', 'Gratuit / abonnement'],
      ['Komoot', 'Itinéraires, navigation', 'Cartes par région payantes', 'Payant'],
      ['AllTrails', 'Énorme base', 'Abonnement, peu de France', 'Abonnement']],
      'La randonnée « en sécurité » pour les familles : itinéraires choisis selon les enfants, et un suivi partagé avec un proche resté en bas.',
      ['Niveau famille (âge des enfants, poussette, pauses)', 'Partage de position avec un proche, alerte si retard', 'Heure de retour conseillée selon la nuit et l’orage', 'Points d’eau et abris sur la carte']),
    'velos-libre-service': E('existe', 'Apps des opérateurs (Vélib’, Vélo’v) et agrégateurs.', [
      ['Apps officielles (Vélib’, Vélo’v…)', 'Disponibilités temps réel', 'Une app par ville', 'Gratuit'],
      ['Citymapper', 'Multimodal, vélos inclus', 'Grandes villes seulement', 'Gratuit / abonnement'],
      ['Geovelo', 'Itinéraires vélo sûrs', 'Pas centrée libre-service', 'Gratuit']],
      'Le trajet vélo en libre-service de bout en bout : garantir un vélo au départ ET une place à l’arrivée, avec la piste la plus sûre.',
      ['Prédiction de places libres à l’heure d’arrivée', 'Plan B automatique (station voisine)', 'Itinéraire par pistes protégées', 'Toutes les villes GBFS dans une seule app']),
    'prochains-passages': E('sature', 'Citymapper, Google Maps, Moovit et les apps des réseaux.', [
      ['Google Maps', 'Horaires temps réel partout', 'Pas centré sur mes arrêts du quotidien', 'Gratuit'],
      ['Citymapper / Moovit', 'Multimodal, alertes', 'Publicité ou abonnement, grandes villes', 'Gratuit / abonnement'],
      ['Apps des réseaux (RATP, TCL…)', 'Données officielles', 'Une app par ville', 'Gratuit']],
      'Pas d’itinéraire : juste mes 3 arrêts du quotidien, au bon moment de la journée, avec « pars maintenant » au lieu d’une liste d’horaires.',
      ['Arrêt affiché selon l’heure et le lieu (matin : maison, soir : travail)', 'Alerte « pars dans 4 min »', 'Widget et montre', 'Perturbations de mes lignes uniquement']),
    'tri-dechets': E('existe', 'Guide du tri Citeo et apps des collectivités.', [
      ['Guide du tri (Citeo)', 'Consignes officielles par commune', 'Recherche textuelle seulement', 'Gratuit'],
      ['Apps des collectivités', 'Jours de collecte', 'Une par territoire, qualité variable', 'Gratuit'],
      ['Yuka / Open Food Facts', 'Scan produits', 'Pas pensé pour le tri', 'Gratuit']],
      'Tri en photo : on montre l’objet, l’app dit dans quelle poubelle de MA commune, et où déposer ce qui ne va dans aucune (piles, ampoules, textiles).',
      ['Reconnaissance photo de l’objet ou de l’emballage', 'Points d’apport proches (verre, textile, déchetterie)', 'Rappel des jours de collecte', 'Défi famille : moins de déchets non triés']),
    'scan-aliments': E('sature', 'Yuka domine en France, avec Open Food Facts et ses copies.', [
      ['Yuka', 'Très connue, notation claire', 'Notation propriétaire contestée, abonnement', 'Gratuit / ≈ 15 €/an'],
      ['Open Food Facts', 'Données ouvertes, Nutri-Score', 'Interface moins grand public', 'Gratuit'],
      ['El Coco / Kwalito', 'Variantes (allergies…)', 'Moins connues', 'Gratuit / abonnement']],
      'Le scan pour un régime précis de la famille (allergie, sans gluten, diabète, enfant) : vert ou rouge pour NOUS, pas une note générale.',
      ['Profils par membre (allergies, intolérances, âge)', 'Feu vert/rouge selon les profils, raison en une ligne', 'Alternative compatible dans le même rayon', 'Données Open Food Facts, sans note propriétaire']),
    'parler-langue-ia': E('sature', 'Duolingo Max, Speak, Praktika et ChatGPT vocal se disputent le marché.', [
      ['Duolingo (Max)', 'Leader, conversations IA', 'Abonnement cher pour l’IA', 'Abonnement'],
      ['Speak / Praktika', 'Conversation IA', 'Abonnements élevés', '≈ 100 €/an'],
      ['ChatGPT / Gemini en vocal', 'Conversation libre', 'Pas de suivi pédagogique', 'Gratuit / abonnement']],
      'La conversation pour une situation réelle et datée : « dans 10 jours, entretien à Londres » ou « vacances en Italie », avec répétition des phrases utiles.',
      ['Scénarios liés à un objectif daté (voyage, entretien, belle-famille)', 'Fiche des phrases ratées à revoir', 'Mode mains libres en voiture', 'Prix bas grâce à une IA gratuite au départ']),
    'qualite-eau-robinet': E('rare', 'Les données existent (site du ministère de la Santé) mais peu d’apps les rendent lisibles.', [
      ['Site eaupotable.sante.gouv.fr', 'Résultats officiels par commune', 'Tableaux techniques, peu lisibles', 'Gratuit'],
      ['Apps de régies (Eau de Paris…)', 'Infos locales', 'Une seule ville', 'Gratuit'],
      ['Générations Futures (cartes PFAS)', 'Cartes militantes', 'Ponctuelles', 'Gratuit']],
      'L’eau de chez moi expliquée simplement : « buvable pour un nourrisson ? », nitrates, PFAS et calcaire avec ce que ça change concrètement.',
      ['Réponses par situation (bébé, femme enceinte, bouilloire, plantes)', 'Alerte quand un nouveau prélèvement est publié', 'Calcaire → conseils électroménager', 'Comparaison avec l’eau en bouteille']),
    'journal-intime-chiffre': E('sature', 'Day One, Journey, Daylio : journaling très fourni.', [
      ['Day One', 'Référence, chiffré de bout en bout', 'Abonnement', '≈ 35 €/an'],
      ['Journey', 'Multi-plateforme', 'Abonnement', 'Abonnement'],
      ['Daylio', 'Humeur en un geste', 'Pas de vrai texte', 'Gratuit / Pro'],
      ['Journal (Apple)', 'Préinstallé, suggestions', 'iPhone seulement', 'Gratuit']],
      'Le journal qui écrit pour ceux qui n’aiment pas écrire : une question par soir, réponse vocale, et chaque mois un résumé de ce qui a compté.',
      ['Une question du soir (pas une page blanche)', 'Réponse à la voix, transcrite et chiffrée', 'Résumé mensuel « ce qui m’a fait du bien »', 'Capsule « il y a un an »']),
    'papiers-echeances': E('existe', 'Coffres-forts numériques et apps de rappels administratifs.', [
      ['Digiposte', 'Coffre-fort La Poste', 'Peu de rappels d’échéances', 'Gratuit / abonnement'],
      ['France Identité / service-public.fr', 'Officiels', 'Ne préviennent pas de toutes les échéances', 'Gratuit'],
      ['Rappels du téléphone', 'Gratuits', 'À saisir soi-même, aucun délai conseillé', 'Gratuit']],
      'Les échéances de toute la famille en une frise : passeports des enfants avant les vacances, CT de la voiture, assurance, avec le lien direct pour renouveler.',
      ['Frise des 12 prochains mois par personne', 'Alerte adaptée au délai réel (passeport : 3 mois avant l’été)', 'Lien vers la démarche officielle', 'Tout reste sur l’appareil, photos chiffrées']),
    'menage-photos': E('existe', 'Apps de nettoyage de photos, souvent par abonnement agressif.', [
      ['Google Photos', 'Suggestions de nettoyage', 'Peu poussé, nuage', 'Gratuit / Google One'],
      ['Gemini Photos / Cleanup', 'Doublons et flous', 'Abonnements chers, avis sur des prélèvements', 'Abonnement'],
      ['Slidebox', 'Tri par balayage', 'iPhone surtout', 'Gratuit / Pro']],
      'Le ménage photo en 5 minutes par jour sans abonnement : on balaie les doublons et captures d’écran du jour, et on garde « les meilleures du mois ».',
      ['Séance quotidienne courte (20 photos)', 'Captures d’écran et photos de tickets détectées', 'Meilleures photos du mois proposées en album', 'Achat unique, analyse sur l’appareil']),
    'qualite-air-pollen': E('existe', 'Atmo, Recosanté et les apps pollen existent.', [
      ['Recosanté (gouvernement)', 'Air, pollen, UV officiels', 'Peu personnalisée', 'Gratuit'],
      ['Alertes Pollens (RNSA)', 'Pollens officiels', 'Données départementales', 'Gratuit'],
      ['Plume Labs / IQAir', 'Qualité de l’air', 'En anglais, abonnement', 'Gratuit / Pro']],
      'Le carnet d’allergie qui relie symptômes et pollens : on note comment on va en un geste, l’app trouve quels pollens nous gênent vraiment.',
      ['Note des symptômes en 2 secondes', 'Corrélation symptômes / pollens sur la saison', 'Alerte la veille pour MES pollens', 'Bilan à montrer à l’allergologue']),
    'traducteur-photo': E('sature', 'Google Lens, Traduction Apple et DeepL traduisent déjà en photo.', [
      ['Google Lens / Traduction', 'Traduction en photo instantanée', 'Traduction littérale, peu d’explication', 'Gratuit'],
      ['DeepL', 'Qualité de traduction', 'Photo moins pratique', 'Gratuit / abonnement'],
      ['Apple Traduire', 'Intégré', 'Langues limitées', 'Gratuit']],
      'Pas une traduction, une explication : le menu traduit avec ce qu’est vraiment le plat, les allergènes probables et comment le commander.',
      ['Plat expliqué (ingrédients, épicé, végétarien ?)', 'Alerte allergènes selon mon profil', 'Phrase à montrer au serveur dans sa langue', 'Mémo des plats goûtés pendant le voyage']),
    'budget-perso': E('sature', 'Bankin’, Linxo, Budget Insight et des dizaines d’apps.', [
      ['Bankin’', 'Agrégation bancaire', 'Publicité pour des offres, abonnement', 'Gratuit / abonnement'],
      ['Linxo', 'Agrégation, prévisions', 'Abonnement', 'Gratuit / abonnement'],
      ['YNAB', 'Méthode d’enveloppes', 'En anglais, cher', '≈ 100 €/an']],
      'Le budget sans connexion à la banque et sans tableau : chaque semaine, une seule question « combien il me reste pour vivre ? » et des enveloppes.',
      ['Reste à vivre de la semaine en un chiffre', 'Enveloppes simples (courses, sorties, imprévus)', 'Aucune connexion bancaire, rien ne quitte le téléphone', 'Défi « semaine sans dépense »']),
    'carnet-entretien-auto': E('existe', 'Apps de carnet d’entretien et des constructeurs.', [
      ['Apps constructeurs (MyRenault, MyPeugeot…)', 'Entretien selon le modèle', 'Une marque, véhicules récents', 'Gratuit'],
      ['Fuelio / Drivvo', 'Carburant et entretien', 'Interfaces chargées', 'Gratuit / Pro'],
      ['iDGARAGES / Vroomly', 'Devis garages', 'Orientés réservation', 'Gratuit']],
      'Le carnet qui fait gagner de l’argent à la revente : historique complet avec factures, prouvable, exporté en dossier pour l’acheteur.',
      ['Dossier de revente PDF (factures, contrôle technique)', 'Rappels selon kilométrage estimé', 'Comparaison prix d’entretien local', 'Plusieurs véhicules de la famille']),
    'inventaire-assurance': E('rare', 'Peu d’apps grand public en France pour l’inventaire du logement.', [
      ['Sortly / Encircle', 'Inventaire en photos', 'En anglais, pros', 'Abonnement'],
      ['Apps d’assureurs', 'Déclaration de sinistre', 'Pas d’inventaire préalable', 'Gratuit'],
      ['Tableur / photos', 'Gratuit', 'Jamais tenu à jour', 'Gratuit']],
      'L’inventaire en filmant chaque pièce : l’app repère les objets de valeur et prépare le dossier à envoyer à l’assureur le jour du sinistre.',
      ['Vidéo de la pièce → objets listés', 'Factures rattachées aux objets', 'Dossier sinistre prêt en un clic', 'Rappel annuel de mise à jour']),
    'garanties-factures': E('existe', 'Quelques coffres à factures et garanties.', [
      ['Digiposte', 'Coffre-fort', 'Pas de suivi des garanties', 'Gratuit / abonnement'],
      ['Apps de suivi de garanties (anglophones)', 'Dates de fin de garantie', 'Peu connues en France, sans droit français', 'Gratuit / Pro'],
      ['Boîte mail', 'Les factures y sont déjà', 'Introuvables le jour de la panne', 'Gratuit']],
      'Le coffre qui agit : quand un appareil tombe en panne, il dit si c’est encore garanti (légale, commerciale, carte bancaire) et prépare la demande.',
      ['Garantie légale de conformité calculée (2 ans)', 'Lettre de réclamation pré-remplie', 'Ajout par transfert du mail de commande', 'Indice de réparabilité et réparateurs proches']),
    'chasse-abonnements': E('existe', 'Applications de suivi d’abonnements et banques en ligne.', [
      ['Bankin’ / Linxo', 'Détectent les prélèvements', 'Connexion bancaire, abonnement', 'Gratuit / abonnement'],
      ['Rocket Money (US)', 'Résiliation assistée', 'États-Unis seulement', 'Abonnement'],
      ['Résilier.com / Lettres types', 'Résiliation', 'Payant ou générique', 'Payant']],
      'Le chasseur d’abonnements sans connexion bancaire : relevé en photo, échéances d’essais gratuits, et résiliation en 3 clics (loi « résiliation en 3 clics » de 2023).',
      ['Alerte avant la fin d’un essai gratuit', 'Lien direct vers la fonction de résiliation obligatoire', 'Économies annuelles affichées', 'Aucune donnée bancaire']),
    'prix-carburants': E('sature', 'Données publiques reprises par de nombreuses apps.', [
      ['Prix Carburants (gouvernement)', 'Données officielles', 'Interface simple', 'Gratuit'],
      ['Essence&CO / Gasoil Now / Zagaz', 'Prix et cartes', 'Publicité', 'Gratuit'],
      ['Waze / Google Maps', 'Prix intégrés', 'Couverture variable', 'Gratuit']],
      'Le plein au bon moment sur MON trajet : alerte quand une station sur le chemin du travail passe sous mon prix cible, avec l’économie réelle du détour.',
      ['Stations sur un trajet enregistré', 'Économie nette (détour compris)', 'Alerte prix cible', 'Historique de mes pleins et budget carburant']),
    'suivi-candidatures': E('existe', 'Teal, Huntr et tableurs ; France Travail propose aussi un suivi.', [
      ['Teal / Huntr', 'Suivi façon Kanban', 'En anglais, abonnement', 'Gratuit / abonnement'],
      ['France Travail (espace candidat)', 'Officiel', 'Peu pratique au quotidien', 'Gratuit'],
      ['Welcome to the Jungle / Indeed', 'Candidatures sur leur plateforme', 'Seulement leurs offres', 'Gratuit']],
      'Le suivi de candidatures qui relance au bon moment : rappel de relance à J+7, préparation de l’entretien et bilan de ce qui marche.',
      ['Relances datées avec message prêt', 'Préparation d’entretien depuis l’offre (questions probables)', 'Statistiques : quels CV et canaux répondent', 'Import d’une offre par lien']),

    /* --------------------------------------------------------------- complètes */
    'pret-objets-voisins': E('existe', 'Plusieurs plateformes de prêt et location entre particuliers.', [
      ['AlloVoisins', 'Services et location entre voisins, très connue', 'Abonnement pour répondre, location payante', 'Gratuit / abonnement'],
      ['Leboncoin (location)', 'Audience énorme', 'Pas fait pour le prêt gratuit', 'Gratuit'],
      ['Mutum (fermée) / Smiile', 'Prêt gratuit', 'Mutum a fermé : marché difficile à animer', 'Gratuit']],
      'Le prêt d’objets à l’échelle d’UN immeuble ou d’une rue, sur invitation, avec caution et rappel de retour : confiance entre voisins qui se croisent.',
      ['Groupes fermés par immeuble (code affiché dans le hall)', 'Rappel de retour et photo de l’état', 'Caution optionnelle', 'Kit de lancement : affiche QR pour l’ascenseur']),
    'liste-cadeaux': E('existe', 'Listes de naissance/mariage et cagnottes en ligne.', [
      ['Leetchi / Lydia cagnottes', 'Cagnottes', 'Pas de liste de cadeaux', 'Frais variables'],
      ['Listes d’envies des boutiques (Amazon…)', 'Faciles', 'Liées à une boutique, pas de réservation secrète', 'Gratuit'],
      ['Listes de naissance (Milirine…)', 'Naissance', 'Un seul événement, liées à des boutiques', 'Gratuit / commissions']],
      'Les listes de cadeaux de la famille toute l’année (Noël, anniversaires) où chacun réserve en secret, avec des cadeaux d’occasion et des « expériences ».',
      ['Réservation secrète (le destinataire ne voit rien)', 'Idées d’occasion et fait-main', 'Cagnotte commune pour un gros cadeau', 'Rappels d’anniversaires de la famille']),
    'agenda-famille': E('sature', 'FamilyWall, Cozi, TimeTree et les agendas partagés.', [
      ['FamilyWall', 'Agenda familial français', 'Abonnement pour l’essentiel', 'Gratuit / abonnement'],
      ['Cozi', 'Agenda + listes', 'Publicité, en anglais', 'Gratuit / Gold'],
      ['TimeTree / Google Agenda', 'Agendas partagés', 'Pas de corvées ni d’enfants', 'Gratuit']],
      'La charge mentale partagée pour de vrai : l’app répartit et rend visibles les tâches invisibles (rendez-vous médicaux, papiers, cadeaux) entre les parents.',
      ['Tâches invisibles listées et attribuées', 'Bilan équitable de la semaine', 'Récurrences (vaccins, inscriptions, rentrée)', 'Vue enfant simplifiée']),
    'covoiturage-activites': E('rare', 'Peu d’apps dédiées aux trajets d’activités entre parents.', [
      ['Groupes WhatsApp', 'Tout le monde y est', 'Désorganisé, oublis', 'Gratuit'],
      ['BlaBlaCar Daily', 'Covoiturage domicile-travail', 'Pas pour les enfants', 'Gratuit'],
      ['Klaxit / Karos', 'Covoiturage du quotidien', 'Trajets d’adultes', 'Gratuit']],
      'Le tour de rôle des parents pour le foot ou la danse : planning équitable, échanges de tours, et le parent sait quand son enfant est arrivé.',
      ['Tours équitables calculés', 'Échange de tour en un clic', 'Notification « bien arrivés »', 'Fiche enfant (allergies, contacts)']),
    'club-lecture': E('existe', 'Babelio, Goodreads groupes, Fable (US).', [
      ['Fable (US)', 'Clubs de lecture en ligne', 'En anglais', 'Gratuit / abonnement'],
      ['Babelio', 'Communauté française', 'Pas de clubs synchronisés', 'Gratuit'],
      ['Groupes Facebook / Discord', 'Communautés actives', 'Spoilers, pas de rythme', 'Gratuit']],
      'Le club de lecture entre amis, sans spoiler : chacun débloque la discussion d’un chapitre quand il l’a lu.',
      ['Discussions verrouillées par chapitre', 'Rythme de lecture commun', 'Vote du prochain livre', 'Rencontre mensuelle organisée']),
    'defis-sportifs-amis': E('existe', 'Strava et les apps de fitness proposent des défis.', [
      ['Strava', 'Défis, clubs', 'Orienté performance, abonnement', 'Gratuit / abonnement'],
      ['Apple Fitness / Google Fit', 'Partage d’activité', 'Écosystème fermé', 'Gratuit'],
      ['WeWard', 'Marche récompensée', 'Récompenses commerciales, publicité', 'Gratuit']],
      'Les défis entre amis de niveaux différents : on compare les progrès personnels, pas les performances, pour que le débutant puisse battre le sportif.',
      ['Score de progression relative', 'Défis d’équipe mixtes', 'Toutes activités (marche, vélo, natation)', 'Enjeu amical (le perdant paie le café)']),
    'souvenirs-famille': E('existe', 'Storyworth, Remento, Stories Of My Life.', [
      ['Storyworth', 'Une question par semaine, livre imprimé', 'En anglais, cher', '≈ 100 €'],
      ['Remento', 'Récits à la voix', 'En anglais', 'Payant'],
      ['Livres « Raconte-moi » (papier)', 'Simples', 'Rarement remplis', '≈ 20 €']],
      'Les souvenirs racontés à la voix par les grands-parents au téléphone, transcrits, illustrés par les photos de famille et imprimés en livre en français.',
      ['Appel guidé avec questions, enregistrement', 'Transcription et mise en forme', 'Photos ajoutées par les petits-enfants', 'Livre imprimé et version audio']),
    'voyage-groupe': E('existe', 'Tricount, Wanderlog, Splitwise, TripIt.', [
      ['Wanderlog', 'Planification collaborative', 'En anglais', 'Gratuit / Pro'],
      ['Tricount / Splitwise', 'Dépenses partagées', 'Seulement les comptes', 'Gratuit / Pro'],
      ['Groupes WhatsApp + Doodle', 'Habituels', 'Décisions interminables', 'Gratuit']],
      'Le voyage entre amis qui se décide : votes à échéance (dates, lieu, logement), budget commun et comptes, dans une seule app française.',
      ['Votes avec date limite et décision automatique', 'Budget max par personne respecté', 'Comptes partagés intégrés', 'Programme jour par jour hors ligne']),
    'quiz-direct': E('sature', 'Kahoot!, Quizizz, Jackbox et nombreux quiz.', [
      ['Kahoot!', 'Référence du quiz en direct', 'Payant pour les grands groupes', 'Gratuit / abonnement'],
      ['Jackbox Party', 'Jeux de soirée', 'Payant, sur console/PC', 'Payant'],
      ['QuizUp (fermé) / Trivia Crack', 'Quiz mobile', 'Pas entre amis en direct', 'Gratuit']],
      'Le quiz de soirée fait par les amis : chacun écrit 5 questions sur lui-même ou le groupe, et la partie se joue sur la télé du salon.',
      ['Questions personnelles écrites par les joueurs', 'Affichage sur la télé (lien), téléphones en manettes', 'Thèmes générés par l’IA en secours', 'Mode anniversaire / enterrement de vie']),
    'troc-vetements-enfants': E('sature', 'Vinted domine, avec Leboncoin et des friperies en ligne.', [
      ['Vinted', 'Leader, énorme catalogue', 'Frais, temps passé à vendre pièce par pièce', 'Frais acheteur'],
      ['Leboncoin', 'Lots locaux', 'Peu pratique pour les vêtements', 'Gratuit'],
      ['Bourses aux vêtements (associations)', 'Locales', 'Deux fois par an', 'Gratuit']],
      'Le troc en lots par taille entre parents d’une même école : on donne le sac de « 3 ans » et on récupère celui de « 4 ans », sans prix ni envoi.',
      ['Échange de lots par taille', 'Groupes par école ou crèche', 'Points plutôt qu’argent', 'Remise en main propre à la sortie d’école']),
    'course-a-pied': E('sature', 'Runna, Nike Run Club, Couch to 5K, Strava.', [
      ['Nike Run Club', 'Programmes gratuits guidés', 'En anglais d’abord', 'Gratuit'],
      ['Runna', 'Plans personnalisés', 'Abonnement cher', '≈ 120 €/an'],
      ['C25K', 'Débutants', 'Basique', 'Gratuit / Pro']],
      'La course pour ceux qui reprennent après une pause (grossesse, blessure, 40 ans passés) : un plan prudent qui s’adapte aux douleurs notées.',
      ['Plan de reprise adapté au profil', 'Douleur notée → séance allégée', 'Guidage audio en français', 'Pas de classement, pas de compétition']),
    'plantes-arrosage': E('sature', 'PictureThis, Planta, Pl@ntNet.', [
      ['Planta', 'Rappels d’arrosage', 'Abonnement', 'Abonnement'],
      ['PictureThis', 'Identification', 'Abonnement agressif selon les avis', 'Abonnement'],
      ['Pl@ntNet', 'Identification scientifique gratuite', 'Pas de soins', 'Gratuit']],
      'Les plantes pendant les vacances : un plan d’arrosage à confier au voisin, avec photos des plantes et rappels envoyés à lui directement.',
      ['Mode « je pars » : fiche pour le voisin par lien', 'Rappels envoyés au voisin', 'Photo de contrôle à son passage', 'Identification Pl@ntNet gratuite']),
    'frais-colocation': E('sature', 'Tricount, Splitwise et les apps de colocation.', [
      ['Tricount', 'Comptes partagés, français', 'Pas de corvées ni de bail', 'Gratuit / Pro'],
      ['Splitwise', 'Dépenses récurrentes', 'Limites en gratuit', 'Gratuit / Pro'],
      ['Flatastic', 'Colocation (corvées + dépenses)', 'Allemand, abonnement', 'Gratuit / Pro']],
      'La colocation de A à Z : entrée et sortie (état des lieux, caution, part du bail), en plus des comptes et des tâches.',
      ['Part de loyer et charges selon la taille des chambres', 'Entrée/sortie d’un colocataire et caution', 'Corvées tournantes', 'Charges réelles (électricité) réparties au prorata']),
    'carnet-animaux': E('existe', 'Apps de santé animale et des vétérinaires.', [
      ['Apps vétérinaires (Vetup…)', 'Rendez-vous, rappels', 'Liées à une clinique', 'Gratuit'],
      ['11pets / Pawprint', 'Carnet de santé', 'En anglais', 'Gratuit / Pro'],
      ['I-CAD (identification)', 'Officiel', 'Seulement l’identification', 'Gratuit']],
      'Le carnet partagé avec le pet-sitter et la famille : qui a nourri, qui a donné le médicament, et la fiche d’urgence pour la garde.',
      ['Journal partagé des soins', 'Fiche garde par lien', 'Rappels vaccins / vermifuges', 'Courbe de poids']),
    'repas-courses': E('sature', 'Jow, Mealime, Quitoque et les apps de menus.', [
      ['Jow', 'Menus + panier au drive', 'Liée aux enseignes partenaires', 'Gratuit'],
      ['Mealime / Paprika', 'Menus, recettes', 'En anglais', 'Gratuit / Pro'],
      ['Kits repas (Quitoque…)', 'Tout livré', 'Cher', 'Abonnement']],
      'Les menus à partir de ce qui reste dans le frigo et du budget de la semaine, pour une famille avec des goûts différents.',
      ['Menus anti-gaspi depuis le frigo photographié', 'Budget de la semaine respecté', 'Variantes enfant / végétarien', 'Liste de courses par rayon']),
    'album-evenement': E('existe', 'Apps d’albums partagés d’événements.', [
      ['Google Photos (albums partagés)', 'Gratuit, connu', 'Invités doivent installer / compte Google', 'Gratuit'],
      ['The Guest / Wedshoots', 'Photos de mariage', 'Mariage seulement', 'Gratuit / payant'],
      ['POV / Lense', 'Appareils jetables virtuels', 'En anglais', 'Payant par événement']],
      'L’album sans application ni compte pour les invités : un QR code sur la table, les photos remontent, l’organisateur modère et télécharge tout.',
      ['Envoi par QR sans installation', 'Modération et livre d’or', 'Diaporama en direct', 'Téléchargement HD en un ZIP']),
    'tableau-energie': E('existe', 'Apps des fournisseurs et Linky.', [
      ['Mon compte Enedis / fournisseurs', 'Consommation Linky', 'Peu de conseils', 'Gratuit'],
      ['Ecojoko', 'Boîtier de suivi en temps réel', 'Matériel payant', 'Payant'],
      ['Home Assistant', 'Domotique complète', 'Technique', 'Gratuit']],
      'L’énergie de la maison comparée aux foyers semblables, avec les 3 gestes qui rapportent le plus chez MOI et le moment où l’électricité est la moins chère.',
      ['Comparaison à des foyers semblables', 'Top 3 des économies personnalisées', 'Heures creuses et Tempo : quand lancer machines', 'Gaz, eau et électricité réunis'])
  };

  V.CATALOGUE.forEach(i => { if (!i.existant && EXISTANT[i.id]) i.existant = EXISTANT[i.id]; });
})();
