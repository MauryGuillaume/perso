# Baluchon

« Préparez le départ, votez les spots, équilibrez les parts. » Préparer un voyage à plusieurs (amis, EVJF / EVG, famille
élargie) : invitations par lien, sondage de dates, propositions votées (logements, activités… collées ou partagées depuis
une autre app), dépenses partagées et équilibrage. App construite sur le kit « App complète » 1.6.0 de l'Atelier de Blocs
(référence : `KIT.md` du kit). Cadrage validé le 27/11/2026.

## Démarrer

```bash
npm install
cp .env.example .env     # remplir DATABASE_URL ; DB_CREER_BASE=1 et INSCRIPTION_OUVERTE=1 sur ta machine
npm start                # crée la base et les tables, puis http://localhost:3000
```

Première connexion : identifiant `admin`, mot de passe `adminadmin`, à remplacer immédiatement.
**`INSCRIPTION_OUVERTE=1` est indispensable** chez l'hébergeur : les invités créent leur compte eux-mêmes.

## Tables

| Table | Rôle |
| --- | --- |
| `voyages` | Un voyage : titre, destination, dates (vides tant que le sondage n'est pas clos), lien d'invitation (`jeton_invitation`, masqué dans l'Atelier) |
| `membres` | Personnes d'un voyage, avec ou sans compte ; rôle `organisateur` ou `participant` propre au voyage ; jamais effacées (`parti_le`, anonymisées à la suppression du compte) |
| `sondages` | Sondage de dates : options `[{ id, debut, fin }]`, option retenue recopiée dans le voyage |
| `reponses` | Réponse d'un membre au sondage : `{ "o1": "oui" \| "si_besoin" \| "non" }` |
| `propositions` | Logements, activités, restos, transports à voter ; lien vers une autre app ou un autre site ; `votes` = compteur |
| `votes` | Qui a voté pour quelle proposition (un vote par membre) |
| `depenses` | Dépenses et remboursements ; `parts` = `[{ membre_id, montant }]` dont la somme égale le montant |
| `utilisateurs`, `sessions`, `jetons`, `journal`, `reglages`, `abonnements` | Socle du kit |

Montants en `numeric(12,2)`, en euros. Les soldes et virements (« qui doit combien à qui ») sont calculés à la volée, rien
n'est stocké. Plus tard (une migration chacune) : `etapes` (itinéraire et carte), `documents` (chiffrés), `messages`.

## Variables propres à l'app

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `FUSEAU` | `Europe/Paris` | Fuseau pour « voyage en cours / passé » et le compte à rebours |
| `MEMBRES_MAX` | `50` | Plafond technique de membres par voyage |

Réglages partagés (Atelier › Réglages) : `invitations_actives` (interrupteur général des liens), `message_accueil`.
Toutes les variables : `.env.example`.

## Routes de l'API

Toutes demandent un compte ; **aucune route publique**. Chaque route d'un voyage vérifie d'abord que le compte en est
membre actif (sinon 404, pour ne pas révéler qu'il existe).

| Route | Rôle |
| --- | --- |
| `GET /api/voyages` · `POST /api/voyages` | Mes voyages (mon solde, sondage à répondre) ; créer (on en devient organisateur) |
| `GET /api/voyages/:id` · `PATCH` · `DELETE` | Résumé ; modifier ; retirer (archive) — orga pour les deux derniers |
| `POST /api/voyages/:id/invitation` | `{ action: renouveler \| ouvrir \| fermer }` (orga) |
| `GET /api/invitations/:jeton` · `POST /api/invitations/:jeton` | Aperçu avant de rejoindre ; rejoindre `{ nom, membre_id? }` (reprendre une place sans compte) |
| `POST /api/voyages/:id/membres` | Ajouter un membre sans compte (orga) |
| `PATCH /api/membres/:id` · `DELETE /api/membres/:id` | Nom (soi) ou rôle (orga) ; retirer (orga) ou quitter (soi) |
| `POST /api/membres/:id/relier` | Relier une place sans compte à un membre avec compte : dépenses, parts, votes et réponses passent sur lui (orga) |
| `GET /api/voyages/:id/sondages` · `POST` | Sondages avec qui a répondu quoi ; créer (orga, 2 à 12 options) |
| `PUT /api/sondages/:id/reponse` · `POST /api/sondages/:id/clore` · `POST /api/sondages/:id/rouvrir` | Ma réponse ; clore et dater le voyage (orga) ; rouvrir (orga) |
| `GET /api/voyages/:id/propositions` · `POST` | Liste (`?type=`) avec les votants ; ajouter (type deviné d'après le lien) |
| `PATCH /api/propositions/:id` · `DELETE` | Modifier (auteur, orga), retenir / écarter (orga) ; retirer (auteur, orga) |
| `POST /api/propositions/:id/votes` · `DELETE` | Voter, retirer mon vote |
| `GET /api/voyages/:id/depenses` · `POST` | Liste, totaux par catégorie, mon solde ; ajouter (`mode: egal` + `membres`, ou `mode: montants` + `parts` ; `type: remboursement` + `vers_id`) |
| `PATCH /api/depenses/:id` · `DELETE` | Modifier, supprimer (qui l'a saisie, qui a payé, orga) |
| `GET /api/voyages/:id/equilibre` | Soldes et virements proposés (le moins de virements possible) |
| `GET /api/voyages/:id/depenses.csv` | Export CSV (séparateur `;`, Excel) |
| `GET /api/a-faire` | Sur tous mes voyages : sondages sans réponse, propositions non votées, à rembourser, on me doit |

## Liens d'entrée

- **Invitation** : `https://<app>/?invitation=<jeton>`. Le jeton est gardé (sessionStorage) pendant la connexion ou
  l'inscription, puis « Mes voyages » ouvre l'écran Rejoindre.
- **Partage depuis une autre app** (Airbnb, Booking…) : le manifeste déclare une cible de partage (`share_target`,
  `GET /?titre=…&texte=…&lien=…`). Une fois l'app installée sur l'écran d'accueil (Android), « Partager › Baluchon »
  propose de choisir le voyage, puis pré-remplit la proposition (le type est deviné d'après le site). Dans l'app mobile
  Capacitor, la même chose demandera une extension de partage (Atelier › App mobile). Sinon : copier-coller du lien.
  Les liens s'ouvrent dans un nouvel onglet ; l'app ne charge jamais leur contenu (CSP inchangée).

## Rôles et matrice des droits

Rôles du socle : `admin`, `vip`, `utilisateur`. **Aucun rôle métier de compte** : organisateur et participant sont propres
à chaque voyage (`membres.role`). Si plus aucun organisateur n'a de compte, le plus ancien membre avec compte le devient.

| Action | Participant | Organisateur | admin (Atelier) |
| --- | --- | --- | --- |
| Créer un voyage | ✅ | ✅ | ✅ |
| Voir le voyage, membres, sondage, propositions, dépenses | ✅ | ✅ | ✅ (Données) |
| Modifier le voyage, le retirer | ❌ | ✅ | ✅ |
| Partager le lien d'invitation | ✅ | ✅ | |
| Fermer / renouveler le lien | ❌ | ✅ | ✅ |
| Rejoindre par le lien (jusqu'à `MEMBRES_MAX`) | tout compte | | |
| Ajouter un membre sans compte, le relier à un compte, nommer organisateur, retirer un membre | ❌ | ✅ | ✅ |
| Changer son nom, quitter le voyage | ✅ | ✅ (pas le dernier organisateur) | |
| Créer, clore, rouvrir un sondage de dates | ❌ | ✅ | ✅ |
| Répondre au sondage | ✅ | ✅ | |
| Proposer ; modifier ou retirer sa proposition | ✅ | ✅ (toutes) | ✅ |
| Voter, retirer son vote | ✅ | ✅ | |
| Retenir / écarter une proposition | ❌ | ✅ | ✅ |
| Ajouter une dépense ou un remboursement | ✅ | ✅ | ✅ |
| Modifier / supprimer une dépense | celles saisies ou payées | toutes | ✅ |
| Voir l'équilibre, exporter le CSV | ✅ | ✅ | ✅ |
| Comptes, réglages, RGPD, journal, sauvegarde | ❌ | ❌ | ✅ |

`vip` : comme un utilisateur Premium (sans publicité), sans droit d'administration.

## Offre (charte commune)

| Palier | Prix TTC | Pub | Limites | Avantages |
| --- | --- | --- | --- | --- |
| Gratuit | 0 € | oui (bandeau du socle) | aucune | Tout Baluchon |
| Premium | 0,99 € / mois ou 7,99 € / an (−33 %), essai 7 jours | non | aucune | Sans publicité |

Pub et paiement éteints (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`) jusqu'à décision contraire.

## RGPD

- `membres` (par `compte_id`) : anonymisé (`nom` → « anonyme », `compte_id` vidé) pour que les comptes des autres restent justes.
- `voyages` (par `cree_par`) : créateur effacé. Conservation : tant que le voyage existe.
- La suppression du compte depuis l'app (socle) applique ces règles.

## Recette

- `node outils/verifier-app.js` : **Conforme** (30 règles ; la 30 rappelle les ⟦…⟧ de `store/store.json` à remplir).
- `node outils/recette-app.js postgres://…/postgres` : **Conforme** (34 scénarios).
- Sorties dans `recette/`.

## Stores

`store/store.json` rempli ; restent à compléter (⟦…⟧) : éditeur (nom, e-mail, adresse), copyright, adresse en ligne de
l'app, hébergeur, contact pour la revue. Puis `node outils/store-app.js`. Visuels générés dans `store/visuels/`.
