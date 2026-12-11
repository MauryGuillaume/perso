# Réplique — ⚠ PROTOTYPE NON FONCTIONNEL

> **Cette version n'est pas une app utilisable : aucune IA n'est branchée.** Les réponses de l'interlocuteur, les
> corrections et le vocabulaire viennent d'un **simulateur** (répliques écrites à l'avance et quelques règles simples sur
> les fautes fréquentes). L'app l'affiche partout : bandeau « Prototype · Version non fonctionnelle » sur les écrans et
> pastille « Simulé » sur chaque réponse et correction simulée. **Ne pas publier sur les stores en l'état.**

« Parle à voix haute, progresse à chaque réplique ». Choisir une situation (hôtel, entretien, restaurant…), parler au
micro, l'interlocuteur répond à l'écrit et à l'oral, puis 3 corrections et le vocabulaire utile. Anglais, niveau A1 à C1.
App **100 % téléphone** (Capacitor), construite sur le kit « App complète » 1.6.0 de l'Atelier de Blocs (référence : KIT.md du kit).
Ambiance Bien-être, couleurs `#0F504B` / `#995B02`, tutoiement.

## Démarrer

```bash
npm install
cp .env.example .env     # remplir DATABASE_URL ; DB_CREER_BASE=1 sur ta machine
npm start                # crée la base et les tables, puis http://localhost:3000
```

Première connexion : identifiant `admin`, mot de passe `adminadmin`, à remplacer immédiatement.

## Brancher l'IA (ce qui manque pour que l'app fonctionne)

Tout passe par **une seule fonction**, `repondre()` dans `app/app.js`, appelée par `POST /api/conversations/:id/messages`.
Elle reçoit `{ texte, numero, niveau, humeur, situationCode, role, objectif, historique }` et renvoie toujours :

```js
{ reponse: 'texte anglais', corrections: [{ original, corrige, explication, categorie }] /* 3 */,
  vocabulaire: [{ mot, traduction, exemple }], conso: { entree, sortie } /* jetons */, simule: false }
```

1. Choisir le modèle (décision en attente : Claude Haiku 5.5 ≈ 0,03 c€ par échange, Claude Opus 5.5 ≈ 1,1 c€ ; avec
   Opus, diviser les quotas de l'offre par 5).
2. Chez l'hébergeur : `IA_MODE=claude`, `ANTHROPIC_API_KEY`, `IA_MODELE`.
3. `appelerClaude()` est **écrite mais jamais testée** (appel direct de l'API Messages, réponse en JSON structuré, effort
   `low`) : la tester avec une vraie clé, régler la consigne, puis ajouter Anthropic aux `soustraitants` de
   `store/store.json` et régénérer (`node outils/store-app.js`).
4. Retirer la mention « Prototype » : fonction `prototype()` de `public/app-ecrans.js` (elle ne s'affiche déjà plus sur
   l'écran de conversation quand `IA_MODE=claude`), `atelier-app.json` (`nom`, `description`, `prototype`, `fonctionnel`, `notes`) et ce README.
5. App mobile (Atelier › App mobile) : extensions `@capacitor-community/speech-recognition` (micro) et
   `@capacitor-community/text-to-speech` (voix ; sinon `speechSynthesis`). Sans l'extension micro, l'app propose le clavier.

Garde-fous du coût déjà en place : quota par compte et par jour (offre), plafond global `IA_ECHANGES_JOUR_MAX`, 20 échanges
au plus par conversation, première réplique écrite à l'avance (ouvrir une conversation ne coûte rien), interrupteur
`ia_active` dans Atelier › Réglages, consommation notée dans `usage` (`ia_entree`, `ia_sortie`).

## Tables

| Table | Rôle |
| --- | --- |
| `profils` | Langue, niveau (A1–C1), vitesse de voix, lecture auto ; un par compte |
| `situations` | 5 situations prêtes (hôtel, restaurant, entretien, aéroport, chemin), gérées depuis l'Atelier |
| `conversations` | Texte des échanges (jsonb), niveau, humeur ; **aucun son enregistré** |
| `corrections` | 3 corrections par échange (`simulee` = produite par le simulateur) |
| `vocabulaire` | Carnet de mots de chaque compte |
| `usage` | Échanges et jetons IA par compte et par jour (quota, coût) ; purgé après 13 mois |
| `utilisateurs`, `sessions`, `journal`, `reglages`, `jetons`, `abonnements` | Socle du kit |

Toutes les tables de l'app pointent vers `utilisateurs` en `on delete cascade` et figurent dans `rgpd` : la suppression du compte depuis l'app efface tout.

## Variables propres à l'app

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `IA_MODE` | `simulation` | **Prototype** : `simulation` (aucune IA) ou `claude` (non testé) |
| `ANTHROPIC_API_KEY` | | Clé de l'API Claude (secrète), seulement avec `IA_MODE=claude` |
| `IA_MODELE` | `claude-opus-5-5` | Modèle Claude (à choisir avant de brancher l'IA) |
| `IA_JETONS_MAX` | `1200` | Plafond de jetons par réponse |
| `IA_DELAI_MS` | `20000` | Temps maximum d'attente de l'IA |
| `IA_ECHANGES_JOUR_MAX` | `5000` | Plafond global d'échanges par jour pour toute l'app |
| `CONVERSATION_ECHANGES_MAX` | `20` | Échanges au plus par conversation (5 si « Pressé ») |
| `FUSEAU` | `Europe/Paris` | Changement de jour des quotas |

Réglages (Atelier › Réglages) : `ia_active` (interrupteur), `message_accueil`. Toutes les variables : `.env.example`.

## Routes (toutes avec compte ; aucune route publique)

| Route | Rôle |
| --- | --- |
| `GET/PUT /api/profil` | Niveau, vitesse de voix, lecture auto |
| `GET /api/situations` | Situations prêtes + `libreAutorisee` (Premium) |
| `GET /api/usage` | Quota du jour, dernière conversation à reprendre, message d'accueil |
| `GET/POST /api/conversations` | Historique (7 jours en Gratuit) ; nouvelle conversation (situation prête ou libre Premium) |
| `GET/DELETE /api/conversations/:id` | Conversation et ses corrections ; retirer (archive) |
| `POST /api/conversations/:id/messages` | **Relais vers l'IA** (simulateur dans ce prototype) : quota, plafond global, interrupteur |
| `POST /api/conversations/:id/terminer` | Fin et bilan |
| `GET /api/corrections` | Mes corrections (`?categorie=`) |
| `GET/POST /api/vocabulaire`, `PATCH/DELETE /api/vocabulaire/:id` | Carnet : liste, ajout (50 mots en Gratuit), appris, retirer |

## Rôles et droits

Rôles du socle seuls (`admin`, `vip`, `utilisateur`), aucun rôle métier. Chacun ne voit que ses données.

| Action | Gratuit | Premium | vip | admin |
| --- | --- | --- | --- | --- |
| Niveau, voix, 5 situations prêtes, corrections, micro | ✅ | ✅ | ✅ | ✅ |
| Échanges par jour | 10 | 100 | 100 | 100 |
| Situation libre | ❌ (invitation) | ✅ | ✅ | ✅ |
| Historique des corrections | 7 jours | tout | tout | tout |
| Carnet de vocabulaire | 50 mots | illimité | illimité | illimité |
| Supprimer son compte | ✅ | ✅ | ✅ | ✅ (sauf dernier admin) |
| Situations, consommation IA, interrupteur, comptes (Atelier) | ❌ | ❌ | ❌ | ✅ |
| Bandeau de pub (si `PUB_ACTIVE=1`, jamais en conversation) | oui | non | non | non |

## Offre

| Palier | Prix TTC | Pub | Limites | Avantages |
| --- | --- | --- | --- | --- |
| Gratuit | 0 € | oui | 10 échanges/jour, 50 mots, historique 7 jours | 5 situations, corrections, micro et voix |
| Premium | 4,99 €/mois ou 34,99 €/an, essai 7 jours | non | 100 échanges/jour | Situations libres, carnet illimité, tout l'historique |

Pub et paiement éteints (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`).

## Recette

- `node outils/verifier-app.js` : **Conforme** (règle 30 recommandée en attente : éditeur, adresse et contact ⟦…⟧ dans `store/store.json`).
- `node outils/recette-app.js postgres://…/postgres` : **Conforme** (34 scénarios).
- Sorties complètes : `recette/`.

## Stores

`store/store.json` rempli (catégorie Éducation, 16+, données déclarées), dossier généré par `node outils/store-app.js`,
visuels par `node outils/store-visuels.js` (les captures montrent le bandeau « Prototype »). Restent à remplir : éditeur,
adresse en ligne, contact (⟦…⟧). **Pas de publication tant que l'IA n'est pas branchée.**
