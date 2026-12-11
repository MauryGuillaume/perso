# Assiett'

« Qu'est-ce qu'on mange ce soir ? » Bibliothèque de recettes (les siennes, importées d'un site ou proposées par l'IA),
planning de la semaine glissé-déposé, liste de courses consolidée par rayon et partagée en direct avec le foyer, et
idées de repas par l'IA avec ce qu'il reste dans le frigo et le budget. Créneau : **les petits budgets** (coût estimé
par recette et par semaine, budget du foyer, anti-gaspillage).

App construite sur le kit « App complète » 1.6.0 de l'Atelier de Blocs (référence : `KIT.md` du kit). Ambiance
**Famille et souvenirs**, couleurs `#913926` (principale) et `#394E62` (accent) : `public/univers.css` et `UNIVERS.md`.

## Démarrer

```bash
npm install
cp .env.example .env     # remplir DATABASE_URL ; DB_CREER_BASE=1 sur ta machine ; INSCRIPTION_OUVERTE=1
npm start                # crée la base et les tables, puis http://localhost:3000
```

Première connexion : identifiant `admin`, mot de passe `adminadmin`, à remplacer immédiatement.
En ligne, mets `INSCRIPTION_OUVERTE=1` : chaque membre d'un foyer crée son propre compte puis rejoint le foyer par code.

## Tables

| Table | Rôle |
| --- | --- |
| `foyers` | Famille, couple ou colocation : nom, code d'invitation (6 caractères), budget courses de la semaine |
| `membres` | Un compte dans un foyer (un seul foyer par compte), rôle `proprietaire` ou `membre` |
| `recettes` | Titre, portions, temps, étapes, photo (en base, 2 Mo max), source, origine (`saisie`, `import`, `ia`), coût estimé, favori ; archivées, jamais effacées |
| `ingredients` | Nom, quantité, unité (liste fermée), rayon (deviné, modifiable) |
| `planning` | Plat posé sur un repas (jour, `midi` / `soir`, portions) ; plusieurs plats par repas |
| `courses` | Liste partagée : quantités consolidées, rayon, coché, qui a ajouté / coché, semaine d'origine |
| `frigo` | Ce qu'il reste (texte libre), pour les suggestions |
| `suggestions` | Journal des appels à l'IA : réponse, budget, consommation (suivi du coût), purgé après 12 mois |
| `utilisateurs`, `sessions`, `journal`, `reglages`, `jetons`, `abonnements` | Socle du kit |

Quand le dernier membre d'un foyer part (ou supprime son compte), le foyer et tout son contenu sont supprimés
(déclencheur `membres_depart`) ; si le propriétaire part, le plus ancien membre devient propriétaire.

## Variables propres à l'app

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | | **Secrète.** Clé de l'API Claude ; vide = suggestions désactivées (l'écran Frigo le dit) |
| `IA_MODELE` | `claude-opus-5-5` | Modèle des suggestions. `claude-haiku-5-5` coûte environ 40 fois moins cher |
| `IA_EFFORT` | `low` | Effort de réflexion (`low`, `medium`, `high`) |
| `IA_JETONS_MAX` | `4000` | Plafond de jetons par réponse |
| `IMPORT_DELAI_MS` | `8000` | Temps maximum pour lire une page de recette |

Toutes les variables : `.env.example`. Réglage partagé (Atelier › Réglages) : `rayons_ordre`, l'ordre des rayons en magasin.

L'appel à l'API Claude est écrit avec `fetch` (Node 18+) plutôt qu'avec le SDK `@anthropic-ai/sdk`, pour respecter la règle 04
du kit (aucune dépendance en plus de `pg`). Sortie structurée (schéma JSON), `fallbacks: "default"` en cas de refus. Seuls la
liste des restes, le budget et le nombre de portions sont envoyés : jamais le nom ni l'e-mail de la personne.

## Routes de l'API

Toutes demandent un compte ; **aucune route publique**. Chaque route agit sur le foyer du compte connecté.

| Route | Rôle |
| --- | --- |
| `GET /api/foyer` · `PATCH /api/foyer` | Foyer, membres, code ; nom (propriétaire) et budget |
| `POST /api/foyer/code` | Nouveau code d'invitation (propriétaire) |
| `POST /api/foyer/rejoindre {code}` · `POST /api/foyer/quitter` · `DELETE /api/foyer/membres/:id` | Rejoindre, quitter, retirer un membre (propriétaire) |
| `GET /api/recettes?q=&favoris=1` · `POST /api/recettes` | Liste et recherche (titre ou ingrédient) ; création (ingrédients en objets ou en lignes « 200 g de farine ») |
| `GET /api/recettes/:id` · `PUT /api/recettes/:id` · `PATCH /api/recettes/:id {favori}` · `DELETE /api/recettes/:id` | Fiche, modification, favori, retrait (archive et retire les repas à venir) |
| `GET/PUT /api/recettes/:id/photo` | Photo (envoi JPEG / PNG / WebP en base64, 3 Mo max par requête) |
| `POST /api/recettes/import {url}` | Lit la page (JSON-LD schema.org `Recipe`), crée la recette, récupère la photo ; adresses privées refusées (SSRF), 3 Mo, `IMPORT_DELAI_MS` |
| `GET /api/planning/:semaine` · `PUT /api/planning/:semaine {repas}` · `POST /api/planning` | Semaine (n'importe quel jour → son lundi) ; remplace les repas de la semaine ; ajoute un plat |
| `GET /api/courses` · `POST /api/courses {nom}` · `PATCH /api/courses/:id {coche, rayon}` · `DELETE /api/courses/:id` · `POST /api/courses/vider` | Liste, ajout (« 2 kg de pommes » est lu), cocher, rayon, retirer, enlever les cochés |
| `POST /api/courses/generer?semaine=` `{depuis}` | Consolide le planning : quantités × portions / portions de la recette, g/kg et ml/cl/l additionnés, rayons ; remplace les articles générés non cochés de la semaine |
| `GET /api/courses/flux` | SSE : chaque changement de la liste du foyer arrive en direct (PostgreSQL `LISTEN/NOTIFY`, marche avec plusieurs instances) |
| `GET/POST /api/frigo` · `DELETE /api/frigo/:id` (ou `tout`) | Ce qu'il reste |
| `POST /api/suggestions {budget, portions}` | 3 idées de l'IA avec le frigo du foyer (limite du mois selon le palier) |

## Rôles et droits

Rôles du socle seulement (`admin`, `vip`, `utilisateur`) ; **aucun rôle métier**. Dans un foyer, la colonne
`membres.role` distingue le propriétaire (renomme le foyer, change le code, retire un membre) des membres.

| Action | utilisateur Gratuit | utilisateur Premium | vip | admin |
| --- | --- | --- | --- | --- |
| Recettes : voir, créer, modifier, photo, favori, retirer | ✅ illimité | ✅ | ✅ | ✅ |
| Importer depuis un site | ✅ illimité | ✅ | ✅ | ✅ |
| Planning, portions, liste de courses, direct, frigo | ✅ | ✅ | ✅ | ✅ |
| Suggestions de l'IA | 5 par mois | 60 par mois | 60 par mois | 60 par mois |
| Renommer le foyer, nouveau code, retirer un membre | propriétaire | propriétaire | propriétaire | propriétaire |
| Rejoindre, quitter un foyer, supprimer son compte | ✅ | ✅ | ✅ | ✅ (sauf dernier admin) |
| Bandeau de pub (si `PUB_ACTIVE=1`) | oui (sauf écran Courses) | non | non | non |
| Comptes, réglages, dépannage, Atelier | ❌ | ❌ | ❌ | ✅ |

## Offre

| Palier | Prix TTC | Pub | Limites | Avantages |
| --- | --- | --- | --- | --- |
| Gratuit | 0 € | oui | 5 suggestions de l'IA par mois | Recettes et imports illimités, planning, liste de courses partagée en direct |
| Premium | 1,99 € / mois ou 14,99 € / an, essai 7 jours | non | 60 suggestions de l'IA par mois | Sans publicité, 60 suggestions |

Pub et paiement éteints par défaut (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`).

## Recette

```bash
npm run verifier                                                  # Conforme
npm run recette -- postgres://postgres@localhost:5432/postgres    # Conforme
```

## Stores

Fiche : `store/store.json` (⟦…⟧ à compléter : éditeur, adresse en ligne, contact de revue, hébergeur).
`node outils/store-app.js` génère le dossier `store/` et les pages publiques ; `node outils/store-visuels.js postgres://…/postgres`
les icônes, la bannière et les captures (`store/visuels/`).
