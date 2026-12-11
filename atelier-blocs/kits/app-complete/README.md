# Kit « App complète »

**Version 1.5** (2026-11-03) — kit de l'Atelier de Blocs.

Le point de départ de toute app avec des comptes et des données. Le dossier `modele/` est une **app qui tourne déjà** :
variables d'environnement vérifiées, base PostgreSQL créée automatiquement et optimisée, comptes et rôles, sécurité,
journal, RGPD, et une API d'administration qui permet de **gérer l'app depuis l'Atelier** (tableur des données,
comptes, journal, sauvegarde) sans jamais régler de connexion à la base. Claude n'écrit que le métier : `app/app.js`,
`db/migrations/` et `public/app-ecrans.js`.

Chaque app démarre avec un compte **`admin` / `adminadmin`**, à changer obligatoirement à la première connexion.

**Prête pour Google Play et l'App Store (v1.4)** : suppression du compte dans l'app, pages publiques (confidentialité,
aide, suppression du compte, conditions) et, à partir d'une seule fiche `store/store.json`, le dossier complet des deux
stores : chaque champ de la Play Console et d'App Store Connect, sécurité des données, confidentialité de l'app,
classifications, notes de revue, abonnements, icônes, bannière et captures aux tailles exactes (KIT.md § 18).

**Charte graphique commune (v1.6)** : toutes les apps ont la même charte (police Inter, grand titre sans barre, cartes
sur ombre diffuse, champs sur fond grisé, bouton qui flotte, onglets avec icône) ; chacune choisit une ambiance (gestion,
sport, bien-être, famille) et 2 couleurs, tout le reste est calculé par l'Atelier (`public/univers.css` et `UNIVERS.md`,
mode sombre possible) (KIT.md § 17.1).

**Position, caméra, micro et mot de passe oublié (v1.6.1)** : `APPAREIL_PERMIS` ouvre à l'app seule la position, la caméra
ou le micro (fermés par défaut) ; mot de passe oublié **sans email** par une question secrète choisie par chaque compte
(`QUESTION_SECRETE=1`) ; écrans en `role: 'public'` ouverts sans compte (KIT.md § 8, § 10.3, § 10.4).

**Prix et périodes modifiables depuis l'Atelier (v1.7.0)** : abonnements à la semaine, au mois, au trimestre, au semestre
ou à l'année ; dans l'Atelier, Gestion › « Offre et prix » change les prix, les périodes et l'essai gratuit de chaque palier,
appliqués tout de suite par l'app en ligne (paiement Stripe compris) ; libellés des limites sur l'écran Abonnement (KIT.md § 17.3).

**Charte commune (v1.2)** : toutes les apps ont les rôles `admin`, `vip` (tous les avantages payants
sans payer) et `utilisateur` plus leurs rôles métier, la même offre Gratuit (avec pub) / Premium (sans pub), le même
écran Abonnement et le même bandeau de pub. Pub et paiement sont éteints tant que `PUB_ACTIVE` et `PAIEMENT_ACTIF`
ne sont pas à 1 (KIT.md § 17).

| Fichier | Pour qui |
|---|---|
| `PROMPT.md` | **Prompt d'entrée** à donner à Claude (hors Atelier ; dans l'Atelier, le prompt généré contient déjà ce kit). |
| `KIT.md` | **Référence complète** : socle, variables, base, API, écrans, conventions, comptes, RGPD, Atelier, recette, mise en ligne. |
| `modele/` | L'app de départ, prête et testée (exemple « Suivi clients ») : à copier en entier, puis remplacer l'exemple. |
| `modele/outils/verifier-app.js` | Contrôle sans lancer l'app : 30 règles (socle intact, variables, base optimisée, front sûr, univers lisible et coloré, fiche des stores…). |
| `modele/outils/recette-app.js` | Recette de bout en bout sur une base jetable : 34 scénarios. |
| `modele/store/store.json` | Fiche des stores de l'exemple, à remplir pour chaque app. |
| `modele/outils/store-app.js` | Dossier des stores et pages publiques, générés depuis `store/store.json`. |
| `modele/outils/store-visuels.js` | Icônes, bannière Play et captures aux tailles des stores (Playwright, PostgreSQL de test). |

## Essai rapide (Node 18+ et PostgreSQL 13+)

```bash
cd modele && npm install
DATABASE_URL=postgres://postgres@localhost:5432/suivi_clients DB_CREER_BASE=1 npm start
# [base] base « suivi_clients » créée — 2 migration(s) appliquée(s)
# [installation] Compte admin par défaut créé : identifiant « admin », mot de passe « adminadmin »
# → http://localhost:3000 : connexion admin / adminadmin, puis choix du vrai mot de passe

node outils/verifier-app.js                                            # Conforme
node outils/recette-app.js postgres://postgres@localhost:5432/postgres # Conforme
node outils/store-app.js                                               # dossier store/ et pages publiques
node outils/store-visuels.js postgres://postgres@localhost:5432/postgres # store/visuels/ (Playwright)
```

Puis dans l'Atelier : fiche de l'app › **Gestion** › générer la clé, la mettre dans `ADMIN_API_KEY`, saisir l'adresse.

## Testé

Node 22, PostgreSQL 16, Chromium (téléphone 390 px) : installation, compte par défaut, connexion, mot de passe
provisoire, écrans de l'exemple, admin de dépannage, API d'administration complète, les deux outils de recette,
suppression du compte, dossier des stores et visuels (exemple et Abonnely).
