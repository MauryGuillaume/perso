# Trottine — Ressena change de nom (12 novembre 2026, version 1.2.0)

**Le dossier change de nom** : supprime `apps/ressena/` et copie `trottine/` à la place, dans `apps/trottine/`.
Garde ton `.env` (recopie-le depuis l'ancien dossier), puis `npm install`. Rien d'autre à faire : au démarrage,
la base est mise à jour toute seule (migration `0002_trottine.sql`).

- **Nom** : « Trottine » partout (ligne du haut, écran de connexion, titre de l'onglet, app installée, Mon compte,
  avertissement santé, paquet npm, fiche Atelier). Si ton `.env` contient `APP_NOM=Ressena`, vide-le ou mets `Trottine`.
- **Logo** : la semelle orange et bleue remplace le « R » ; toutes les icônes sont refaites depuis le logo
  (`icone.svg`, 180, 192, 512 maskable) sur fond blanc.
- **Couleurs reprises du logo** (`public/univers.css`, recalculé par l'Atelier avec ses contrôles de contraste) :
  orange #E8590C en couleur principale (ajusté en #DB5614, `theme-color` de l'app installée),
  bleu #1C8AD0 en accent pour les boutons, liens et onglet actif (ajusté en #0A6EAA pour le contraste AA).
  Fond légèrement chaud, mode sombre recalculé (boutons bleu clair). Ambiance Sport inchangée.
- **Données conservées** : comptes, plans, profils et séances restent dans la même base. Le nom enregistré dans
  les réglages (« Ressena ») passe à « Trottine », et les séances restées sur un téléphone sans réseau
  sous l'ancien nom sont reprises et envoyées à l'ouverture suivante de « Plan ».
- Couleurs et logo peuvent mettre jusqu'à une heure à changer sur un téléphone qui a ouvert l'app juste avant
  la mise à jour (cache du navigateur), puis tout est à jour.

Contrôle : `node outils/verifier-app.js` conforme sauf la règle 27 (fiche des stores `store/store.json`),
déjà absente en 1.1.0. Recette de bout en bout : conforme (34 scénarios).
