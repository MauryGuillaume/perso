# Réplique — cadrage avant développement (kit « App complète » 1.6.0)

> Code technique `replique`. « Parle à voix haute, progresse à chaque réplique ». À valider avant toute ligne de code.
> Les points **❓** attendent ta décision ; sans réponse, je pars sur ma proposition.
> Kit lu : `atelier-blocs/kits/app-complete/` (kit.json 1.6.0), `KIT.md` en entier, `modele/app/app.js`,
> `modele/db/migrations/0001_init.sql`, `modele/public/app-ecrans.js`, `noyau/offre.js` et `noyau/http.js` (pour le micro).

> **Décisions du 27/11/2026** : app **100 % téléphone** (rien sur le web : micro et voix par les extensions Capacitor natives,
> le clavier reste possible si le micro est refusé) ; **tutoiement** partout ; **logo fourni** par guillaume (icônes générées aux
> 4 tailles + 1024, `icone.svg` qui l'embarque) ; `univers.css` et `UNIVERS.md` générés par `ab-univers.js` (Bien-être, 4,7:1 minimum).
> Reste ouvert : ❓2 (modèle d'IA et quotas de l'offre).

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Micro dans le navigateur** | Le socle envoie `Permissions-Policy: microphone=()` (`noyau/http.js` l. 67) : sur le **web**, la dictée du navigateur est bloquée, et je n'ai pas le droit de toucher au noyau. Dans l'**app mobile**, l'extension Capacitor native (`@capacitor-community/speech-recognition`) n'est pas concernée. | **V1** : micro dans l'app mobile ; sur le web, saisie au clavier (même écran, même corrections), avec la phrase « Le micro est disponible dans l'app mobile ». **En parallèle** : évolution du kit 1.6.1 (variable `MICRO_WEB=1` qui ouvre `microphone=(self)`), à faire dans un fil à part si tu veux. |
| ❓2 | **Modèle d'IA et coût** | Coût estimé par **échange** (ta phrase + réponse courte + 3 corrections + vocabulaire, ≈ 500 jetons en sortie, historique en cache) : **Claude Opus 5.5 ≈ 1,1 c€**, **Claude Haiku 5.5 ≈ 0,03 c€** (≈ 40 fois moins). Une conversation de 10 échanges : ≈ 11 c€ contre ≈ 0,3 c€. | Variable `IA_MODELE`, par défaut `claude-opus-5-5` (meilleures corrections). **Le choix t'appartient** : avec Opus, les quotas du § 3 coûtent jusqu'à ≈ 3 € / mois par compte gratuit très actif et ≈ 20 € / mois par Premium au plafond, donc l'offre ne tient que si tu passes à `claude-haiku-5-5` ou si on divise les quotas par 5. Changeable à tout moment chez l'hébergeur, sans nouvelle version. |
| ❓3 | **Tu ou vous** | L'accroche tutoie (« Parle à voix haute »), l'exemple de l'ambiance vouvoie (« Comment vous sentez-vous ? »). | **Tutoiement partout**, cohérent avec l'accroche : « Comment tu te sens pour parler aujourd'hui ? ». |
| ❓4 | **Identité non jointe** | Ni `identite/icone*`, ni `univers.css`, ni `UNIVERS.md` dans le dossier partagé. | `univers.css` et `UNIVERS.md` **générés avec le module de l'Atelier** (`ab-univers.js`, ambiance `bienetre`, `#0F504B` / `#995B02`), contrastes contrôlés. Je dessine une icône (bulle de dialogue + onde de voix, vert sapin / ambre) aux 4 tailles, remplaçable par la tienne (mêmes noms). |
| 5 | Humeurs de l'accueil | L'ambiance Bien-être prévoit une question avec des pastilles `humeurs`. | La réponse **règle l'IA** pour la conversation : *Serein* (normal), *Timide* (phrases plus simples, l'IA relance avec douceur), *Pressé* (conversation courte, 5 échanges). Enregistrée sur la conversation. |
| 6 | Rôles métier | ⟦Rôles métier⟧ vide. | **Aucun rôle métier** (socle seul). Les situations prêtes se gèrent depuis l'Atelier (Données › Situations) par toi, l'admin. |
| 7 | Coût qui dérape | Point d'attention. | 5 garde-fous : quota par compte et par jour (offre), **plafond global** par jour pour toute l'app (`IA_ECHANGES_JOUR_MAX`), réponses courtes imposées (60 mots, `IA_JETONS_MAX`), conversation limitée à 20 échanges (historique borné), **interrupteur** `ia_active` dans Atelier › Réglages. Consommation réelle (jetons entrée / sortie) notée par compte et par jour. Première réplique de chaque situation écrite à l'avance : ouvrir une conversation ne coûte rien. |
| 8 | Données vocales | « Rien n'est enregistré, seulement le texte. » | L'audio ne passe **jamais** par le serveur : reconnaissance faite par le téléphone (ou le navigateur), lecture par la synthèse vocale de l'appareil (`speechSynthesis`, ou l'extension Capacitor `text-to-speech` si la WebView Android ne l'a pas). Seul le texte est envoyé et gardé. Dit dans la politique de confidentialité. |
| 9 | Appel de l'API Claude | Le kit déconseille toute dépendance en plus de `pg` (règle 04). | Comme pour Assiett' : appel direct `fetch` de l'API Messages, réponse en **JSON structuré** (réponse, 3 corrections, vocabulaire), refus et erreurs traduits en français. Clé seulement côté serveur. |
| 10 | Noms de colonnes | Ton modèle dit `compte`, `situation` ; le socle masque toute colonne contenant « jeton ». | Convention § 9 : `compte_id`, `situation_id` ; consommation IA dans `ia_entree` / `ia_sortie`. `comptes` = table `utilisateurs` du socle + une table `profils` (langue, niveau). Colonnes ajoutées *en italique*. |

## 1. Modèle de données

Toutes les tables : `id uuid primary key default gen_random_uuid()`, `cree_le timestamptz not null default now()`,
`modifie_le` + déclencheur `maj_modifie_le` sur les tables modifiables, `comment on` en français.
**Supprimer un compte supprime tout ce qui est à lui** (cascade) : la suppression depuis l'app marche.

### `profils` — réglages d'apprentissage d'un compte (ton `comptes(langue, niveau)`)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | **oui** | utilisateurs, cascade | (unique) | Un profil par compte, créé à la première ouverture |
| langue | text check (`en`) | oui | `en` | | | | Langue travaillée ; d'autres s'ajouteront par migration |
| niveau | text check (`A1`,`A2`,`B1`,`B2`,`C1`) | oui | `A2` | | | | Règle la longueur et le vocabulaire de l'IA |
| *vitesse_voix* | integer (50–150) | oui | 90 | | | | Vitesse de lecture à voix haute, en % |
| *lecture_auto* | boolean | oui | true | | | | Lire chaque réponse dès qu'elle arrive |

### `situations` — situations prêtes (gérées depuis l'Atelier)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| code | text (a-z, -) | oui | | oui | | (unique) | `hotel`, `restaurant`… |
| titre | text (1–60) | oui | | | | | « À l'hôtel » |
| description | text (≤ 200) | oui | | | | | Ce qu'on va vivre, en français |
| objectif | text (≤ 200) | oui | | | | | « Obtenir une chambre plus calme » |
| role_ia | text (≤ 200) | oui | | | | | Rôle joué par l'IA (en anglais) : « a friendly hotel receptionist » |
| ouverture | text (≤ 300) | oui | | | | | Première réplique de l'IA, écrite à l'avance (gratuite) |
| *icone* | text check (`hotel`,`repas`,`travail`,`avion`,`carte`,`libre`) | oui | | | | | Pictogramme de la carte |
| *ordre* | integer | oui | 0 | | | `(actif, ordre)` | Ordre d'affichage |
| *actif* | boolean | oui | true | | | | Masquer sans effacer |

Données de départ (5, `on conflict do nothing`) : **À l'hôtel**, **Au restaurant**, **Entretien d'embauche**, **À l'aéroport**, **Demander son chemin**.

### `conversations`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | | utilisateurs, cascade | `(compte_id, cree_le desc)` | |
| situation_id | uuid | non | | | situations, restrict | `(situation_id)` | Situation prête… |
| *situation_libre* | text (10–300) | non | | | | | …ou décrite par l'utilisateur (Premium). `check` : l'une ou l'autre |
| langue | text check (`en`) | oui | `en` | | | | Copiée du profil au départ |
| niveau | text check (A1…C1) | oui | | | | | Niveau au moment de la conversation |
| *humeur* | text check (`serein`,`timide`,`presse`) | non | | | | | Réponse à la question de l'accueil |
| messages | jsonb (tableau) | oui | `[]` | | | | `[{ "de": "moi" | "ia", "texte": "…", "le": "…" }]` ; texte seulement |
| *echanges* | integer ≥ 0 | oui | 0 | | | | Nombre de répliques de l'utilisateur |
| *termine_le* | timestamptz | non | | | | | Fin (bouton « Terminer » ou 20 échanges) |
| *archive_le* | timestamptz | non | | | | | Retirée de l'historique par l'utilisateur |

### `corrections` — les 3 corrections données après chaque échange
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| conversation_id | uuid | oui | | | conversations, cascade | `(conversation_id, echange)` | |
| compte_id | uuid | oui | | | utilisateurs, cascade | `(compte_id, cree_le desc)` | Écran « Corrections » sur toutes les conversations |
| echange | integer ≥ 1 | oui | | | | | N° de la réplique corrigée |
| original | text (≤ 500) | oui | | | | | Ce que j'ai dit |
| corrige | text (≤ 500) | oui | | | | | La bonne façon de le dire |
| explication | text (≤ 300) | oui | | | | | En français, une phrase |
| categorie | text check (`grammaire`,`vocabulaire`,`tournure`,`naturel`) | oui | | | | | `naturel` : phrase juste, mais plus naturelle ainsi |

Pas de `modifie_le` : une correction ne se modifie pas.

### `vocabulaire` — mon carnet
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | | utilisateurs, cascade | `(compte_id, cree_le desc)` | |
| langue | text check (`en`) | oui | `en` | | | | |
| mot | text (1–80) | oui | | `(compte_id, langue, lower(mot))` | | (unique) | Mot ou expression |
| traduction | text (1–160) | oui | | | | | |
| exemple | text (≤ 300) | non | | | | | Phrase d'exemple (souvent tirée de la conversation) |
| conversation_id | uuid | non | | | conversations, set null | `(conversation_id)` | D'où vient le mot |
| *appris* | boolean | oui | false | | | | Coché par l'utilisateur |

### `usage` — échanges et consommation IA par compte et par jour
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| compte_id | uuid | oui | | `(compte_id, jour)` | utilisateurs, cascade | (unique) | |
| jour | date | oui | | | | `(jour)` | Jour à l'heure de Paris (`FUSEAU`) |
| echanges | integer ≥ 0 | oui | 0 | | | | Compte le quota du jour |
| *ia_entree* | integer ≥ 0 | oui | 0 | | | | Jetons envoyés à l'IA (suivi du coût dans l'Atelier) |
| *ia_sortie* | integer ≥ 0 | oui | 0 | | | | Jetons reçus |

Incrément atomique (`insert … on conflict do update`), contrôle du quota dans la même transaction.

**RGPD** (`app.rgpd`, action `supprimer`) : `profils`, `conversations` (et ses `corrections`), `corrections`, `vocabulaire`, `usage`.
Conservation : tant que le compte existe ; `usage` 13 mois (purge quotidienne dans `app.demarrage`).

## 2. Rôles et matrice des droits

Socle seul : `admin`, `vip`, `utilisateur`. Pas de rôle métier. Chacun ne voit que ses propres données.

| Action | utilisateur Gratuit | utilisateur Premium | vip | admin | Palier |
| --- | --- | --- | --- | --- | --- |
| Choisir son niveau (A1 à C1), sa vitesse de voix | ✅ | ✅ | ✅ | ✅ | |
| Converser sur une situation prête (5) | ✅ | ✅ | ✅ | ✅ | |
| Échanges avec l'IA par jour | 10 | 100 | 100 | 100 | limite `echanges_jour` |
| Situation libre (« Je décris ma situation ») | ❌ invitation | ✅ | ✅ | ✅ | limite `situations_libres` (0 en Gratuit) |
| Micro → texte, réponse lue à voix haute (app mobile) | ✅ | ✅ | ✅ | ✅ | |
| 3 corrections après chaque échange, bilan de fin | ✅ | ✅ | ✅ | ✅ | |
| Revoir ses corrections et conversations passées | 7 derniers jours | tout | tout | tout | limite `historique_jours` |
| Carnet de vocabulaire : ajouter, cocher « appris », retirer | ✅ 50 mots | ✅ illimité | ✅ | ✅ | limite `mots` |
| Retirer une conversation de l'historique | ✅ | ✅ | ✅ | ✅ | |
| Supprimer son compte | ✅ | ✅ | ✅ | ✅ (sauf dernier admin) | |
| Gérer les situations prêtes, voir la consommation IA, couper l'IA | ❌ | ❌ | ❌ | ✅ (Atelier) | |
| Comptes, réglages, dépannage | ❌ | ❌ | ❌ | ✅ | |
| Bandeau de pub (si `PUB_ACTIVE=1`) | oui (pas pendant la conversation) | non | non | non | |

## 3. Offre

| Palier | Prix TTC | Pub | Limites | Avantages |
| --- | --- | --- | --- | --- |
| Gratuit | 0 € | oui | 10 échanges / jour, 50 mots, historique 7 jours, situations prêtes seulement | Les 5 situations, niveau A1 à C1, corrections après chaque échange, micro et voix |
| Premium | **4,99 € / mois** ou **34,99 € / an** (−42 %), essai 7 jours | non | 100 échanges / jour (plafond de coût) | Situations libres, 10 fois plus d'échanges, carnet illimité, tout l'historique, sans publicité |

Pub et paiement éteints (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`) jusqu'à ce que tu les allumes. Rappel ❓2 : ces quotas sont
pensés pour `claude-haiku-5-5` ; avec Opus 5.5, je les divise par 5 (2 et 20 par jour) ou tu montes le prix.

## 4. Variables propres à l'app

| Variable | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `ANTHROPIC_API_KEY` | texte, **secrète** | | Clé de l'API Claude ; vide = conversations désactivées (l'écran le dit) |
| `IA_MODELE` | texte | `claude-opus-5-5` | Modèle Claude (❓2 : `claude-haiku-5-5` ≈ 40 fois moins cher) |
| `IA_EFFORT` | choix (`low`, `medium`, `high`) | `low` | Réflexion du modèle : `low` suffit pour une réponse courte et coûte le moins |
| `IA_JETONS_MAX` | entier | `1200` | Plafond de jetons par réponse |
| `IA_DELAI_MS` | entier | `20000` | Temps maximum d'attente de l'IA |
| `IA_ECHANGES_JOUR_MAX` | entier | `5000` | Plafond global d'échanges par jour pour toute l'app (garde-fou du coût) |
| `CONVERSATION_ECHANGES_MAX` | entier | `20` | Échanges au plus par conversation (historique borné) |
| `FUSEAU` | texte | `Europe/Paris` | Fuseau du changement de jour des quotas |

Réglages partagés (Atelier › Réglages) : `ia_active` (interrupteur, oui par défaut), `message_accueil` (phrase sous la question du jour).

## 5. Routes de l'API (toutes avec compte ; aucune route publique)

| Route | Rôle |
| --- | --- |
| `GET /api/profil` · `PUT /api/profil` | Langue, niveau, vitesse de voix, lecture auto (profil créé s'il manque) |
| `GET /api/situations` | Situations prêtes actives + `libreAutorisee` |
| `GET /api/conversations` · `POST /api/conversations {situation_id \| situation_libre, humeur}` | Historique (limité au palier) ; nouvelle conversation, ouverte par la réplique écrite à l'avance (sans IA) |
| `GET /api/conversations/:id` · `DELETE /api/conversations/:id` | Une conversation avec ses corrections ; retirer (archive) |
| `POST /api/conversations/:id/messages {texte}` | **Relais vers l'API Claude** : quota, plafond global, interrupteur, puis réponse + 3 corrections + vocabulaire utile ; renvoie aussi le quota restant |
| `POST /api/conversations/:id/terminer` | Fin et bilan (corrections regroupées, mots proposés) — sans appel IA |
| `GET /api/corrections` | Mes corrections, par conversation (limité au palier) |
| `GET /api/vocabulaire` · `POST /api/vocabulaire` · `PATCH /api/vocabulaire/:id` · `DELETE /api/vocabulaire/:id` | Carnet : liste (`?q=`, `?appris=`), ajout (limite `mots`), « appris », retirer |
| `GET /api/usage` | Quota du jour : échanges faits, limite, restant |

## 6. Écrans (onglets : Parler · Corrections · Vocabulaire · Compte)

| Écran | Adresse | Contenu |
| --- | --- | --- |
| **Choisir une situation** (accueil) | `#/parler` | « Bonjour Prénom », question douce « Comment tu te sens pour parler aujourd'hui ? » en `humeurs` ; `bulle` qui respire « Reprendre : À l'hôtel » (ou « Commencer ») ; niveau en pastille (touche → réglage) ; « 8 répliques restantes aujourd'hui » ; cartes des 5 situations ; carte « Je décris ma situation » avec `pastille-offre` |
| Niveau et voix | `#/niveau` | Niveau A1 à C1 expliqué en une ligne chacun, vitesse de voix (essai « Écouter »), lecture auto ; proposé à la première ouverture |
| **Conversation** | `#/conversation/:id` | Sans pub. Objectif en haut, bulles IA / moi, grand bouton micro (app mobile) ou champ texte, « Réécouter » sur chaque réponse ; sous chaque réplique, carte repliable « 3 corrections » et mots utiles « + Carnet » ; « Terminer » |
| Bilan | `#/conversation/:id/bilan` | Corrections regroupées, mots proposés à garder, « Rejouer la situation » |
| **Corrections** | `#/corrections` | Par conversation, les corrections (avant → après, explication) ; filtre par catégorie |
| **Mon vocabulaire** | `#/vocabulaire` | Recherche, « À revoir » / « Appris », écouter un mot, ajouter à la main, retirer |
| Compte, **Abonnement** | socle | inchangés (l'offre et l'invitation 402 viennent du socle) |

## 7. Livraison prévue

`/mnt/project-files/replique/` : `replique-v1.0.0.zip` (app, README, `.env.example`, `atelier-app.json`), `identite/`,
`store/` (fiche remplie, documents, visuels), `captures/`, sorties **« Conforme »** de `verifier-app.js` et `recette-app.js`.
Store : catégorie `education` (2ᵉ `voyage`), public `16+`, données déclarées : contenu (conversations), interactions
(vocabulaire, usage), infos perso (niveau) ; Anthropic en sous-traitant. Restera à toi dans `store.json` : éditeur,
adresse en ligne, contact (⟦…⟧).
