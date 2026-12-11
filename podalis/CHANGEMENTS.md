# Podalis : PodoLogiciel (Movyx) change de nom (12 novembre 2026)

## À faire de ton côté

1. Remplace l'ancien dossier de l'écran par `podalis-web/`, et `podologiciel-api/` par `podalis-api/`.
2. Recopie ton `.env` (API) et ton `.env.local` (écran) depuis les anciens dossiers, puis `npm install` dans chacun.
   La base reste `podologiciel` : ton `.env` actuel marche tel quel, rien à migrer côté base.
3. Crée l'adresse contact@podalis.fr (ou dis-moi laquelle mettre à la place).
4. Sur les téléphones et tablettes où l'app était installée, supprime l'ancienne icône et réinstalle-la pour voir le nouveau logo
   (les systèmes gardent souvent l'ancienne icône en cache).

## Ce qui change

- **Nom** : « Podalis » partout. Ça couvre l'en-tête, la page d'accueil, la connexion, le mot de passe oublié, la double authentification,
  le tableau de bord, le titre des onglets, l'app installée, les PDF des bilans et des factures et l'administration.
  Côté API : la page, le manifest, les scripts de lancement et le nom affiché dans l'appli d'authentification.
- **Contact** : contact@movyx.com devient contact@podalis.fr.
- **Logo** (deux empreintes bleues sur fond bleu nuit) : il s'affiche à côté du nom dans l'en-tête, sur l'accueil, à la connexion et dans les PDF.
  Toutes les icônes sont refaites : favicon, 192, 512, maskable (Android), Apple, plus celles de l'API.
- **Couleurs reprises du logo** (`podalis-web/src/styles/global.css`) :
  - bleu nuit #09425F pour les accents et le nom de la marque ;
  - bleu empreinte #56ACDA, assombri en #1C6EA4 pour les boutons afin que le texte blanc reste lisible (AA) ;
  - bleu glacier #B5E0F1 pour les fonds doux.

  Le vert de l'ancien logo disparaît, sauf pour distinguer le pied droit dans les schémas.
  En mode sombre, le fond est bleu nuit et les boutons sont bleu empreinte avec un texte sombre.
- **Données conservées** : tout ce que le navigateur avait enregistré sous Movyx (connexion, réglages, anciennes factures locales)
  est repris automatiquement au premier lancement, sans avoir à se reconnecter.
  Côté API, la clé de chiffrement et les références Pennylane gardent volontairement l'ancien nom.
  Les données et les synchronisations existantes continuent donc de marcher.
- `podalis-web-construit/` contient l'écran déjà construit pour l'API locale (`http://localhost:4517/api`).
