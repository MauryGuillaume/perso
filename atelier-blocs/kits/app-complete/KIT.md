# Kit « App complète » — référence complète

> **Version du kit : 1.7.0** (2026-12-10). Pour toute app avec des comptes et des données. Lis ce fichier en entier avant de coder.

## 1. Principe

L'app est construite sur un **socle prêt et testé** (dossier `modele/`). Ce socle fournit déjà tout ce qui revient dans
chaque app, et toujours de la même façon :

- **variables d'environnement** déclarées, typées et vérifiées au démarrage (§ 5) ;
- **base PostgreSQL créée automatiquement**, migrations appliquées dans l'ordre (§ 6), conventions d'une base optimisée (§ 9) ;
- **comptes** : première installation, connexion, rôles, mot de passe provisoire, sessions sûres (§ 10) ;
- **API d'administration** que l'Atelier de Blocs utilise pour gérer l'app (§ 12) : tableur des données, comptes,
  journal, RGPD, sauvegarde, réglages, état de la configuration et de la base ;
- **sécurité** : CSP stricte, protection CSRF, limite de requêtes, cookies HttpOnly, secrets jamais affichés ;
- **front** installable (PWA) avec ses écrans de compte et un admin de dépannage ;
- **charte commune des apps** (§ 17) : la **même charte graphique** partout (Inter, grand titre sans barre, ombres
  diffuses, onglets avec icône), chaque app ne choisissant que son **ambiance** et ses **2 couleurs**, les rôles `admin`, `vip` et `utilisateur` dans toutes les apps,
  la même offre (Gratuit avec pub, Premium sans pub), le même écran Abonnement et le même bandeau de pub, éteints
  tant que `PUB_ACTIVE` et `PAIEMENT_ACTIF` ne sont pas à 1 ;
- **publication sur Google Play et l'App Store** (§ 18) : suppression du compte dans l'app, pages publiques
  (confidentialité, aide, suppression du compte, conditions), fiches des deux stores, déclarations de confidentialité,
  classification, notes de revue et visuels aux bonnes tailles, générés à partir d'une seule fiche, `store/store.json`.

Le travail sur une nouvelle app se limite à **trois endroits** :

| Où | Quoi |
| --- | --- |
| `app/app.js` | Nom, variables propres, rôles métier, offre (paliers), tables (libellés), RGPD, réglages, routes de l'API métier |
| `db/migrations/` | Les tables de l'app (SQL), une migration par évolution |
| `public/app-ecrans.js` | Les écrans de l'app |
| `public/univers.css` | Les couleurs et l'ambiance de l'app (fournies par l'Atelier, § 17.1) |
| `store/store.json` | La fiche des stores : textes, catégorie, public, données collectées, compte de démo, captures (§ 18) |

Tout le reste (`serveur.js`, `noyau/`, `public/noyau.js`, `public/charte.css`, `public/socle.css`) se **copie tel quel et ne se modifie
jamais** : `outils/verifier-app.js` le contrôle par empreintes (règle 02). Si le socle ne permet pas quelque chose,
dis-le-moi au lieu de le modifier : c'est une évolution du kit.

## 2. Fichiers

| Fichier | Rôle | Modifier ? |
| --- | --- | --- |
| `serveur.js` | Point d'entrée : variables → base → routes → écoute | non |
| `noyau/env.js` | Variables d'environnement du socle, lecture `env.get('CLE')`, `.env.example` | non |
| `noyau/base.js` | Création de la base, migrations, requêtes paramétrées, transactions | non |
| `noyau/http.js` | Serveur HTTP sans dépendance : routes, rôles, sécurité, erreurs en français | non |
| `noyau/comptes.js` | Comptes, mots de passe (scrypt), sessions, installation | non |
| `noyau/admin.js` | API d'administration (Atelier et admin de dépannage) | non |
| `noyau/journal.js` | Journal des actions sensibles | non |
| `noyau/offre.js` | Offre commune : paliers, rôle vip, abonnements, pub, paiement Stripe et RevenueCat (§ 17) | non |
| `noyau/migrations/*.sql` | Tables du socle : `utilisateurs`, `sessions`, `journal`, `reglages`, `jetons`, `abonnements` | non |
| `noyau/empreintes.json` | Empreintes du socle, de `charte.css` et de `socle.css` (règle 02) | non |
| `app/app.js` | **Déclaration de l'app** (exemple « Suivi clients » à remplacer) | **oui** |
| `db/migrations/*.sql` | **Tables de l'app** | **oui** |
| `public/index.html` | Page unique (titre, couleur) | titre et `theme-color` seulement |
| `public/noyau.js`, `public/socle.css` | Socle du front : API, routeur, écrans de compte et d'abonnement, bandeau de pub, dépannage | non |
| `public/app-ecrans.js` | **Écrans de l'app** | **oui** |
| `public/univers.css` | **Couleurs et ambiance de l'app** : palette calculée depuis 2 couleurs, dégradés, réglages de l'ambiance (jetons) | **oui, en le régénérant dans l'Atelier** (§ 17.1, règles 24 à 26) |
| `public/polices/inter.woff2` | Police Inter de la charte commune (licence OFL dans `LICENCE-INTER.txt`) | non |
| `public/charte.css` | Composants communs (cartes, boutons, champs, pastilles…), qualité de lecture et fluidité | non |
| `UNIVERS.md` | Direction artistique de l'app : palette, icônes, illustrations, ton des textes | oui (fourni par l'Atelier) |
| `public/affichage.js` | Kit « Affichage FR » | selon ce kit |
| `public/sw.js`, `manifest.webmanifest`, icônes | PWA | nom, couleurs, icônes, `VERSION` |
| `.env.example` | Toutes les variables, sans secret (généré : `npm run env:exemple`) | régénérer |
| `atelier-app.json` | Fiche de l'app pour l'Atelier (`"kit": "app-complete"`) | oui |
| `store/store.json` | **Fiche des stores** (§ 18) | **oui** |
| `store/LISEZMOI.md`, `PUBLIER.md`, `GOOGLE-PLAY.md`, `APP-STORE.md` | Dossier de publication, généré par `outils/store-app.js` | non (régénérer) |
| `store/visuels/` | Icônes, bannière Play, captures, générés par `outils/store-visuels.js` | non (régénérer) |
| `public/confidentialite.html`, `support.html`, `suppression-compte.html`, `conditions.html`, `pages.css` | Pages publiques des stores, générées par `outils/store-app.js` | non (régénérer) |
| `outils/verifier-app.js`, `outils/recette-app.js`, `outils/schema-doc.js` | Recette (§ 13), pas livrés en production | non |
| `outils/store-app.js`, `outils/store-visuels.js` | Publication sur les stores (§ 18), pas livrés en production | non |

## 3. Démarrer

```bash
npm install
cp .env.example .env            # puis remplir DATABASE_URL (et DB_CREER_BASE=1 sur ta machine)
npm start
# [base] base « mon_app » créée — migrations appliquées
# [installation] Compte admin par défaut créé : identifiant « admin », mot de passe « adminadmin » — à changer…
# [serveur] Mon app v1.0.0 prête sur le port 3000 (developpement)
```

**Compte admin par défaut** : sur une base sans admin, le démarrage crée l'identifiant **`admin`** avec le mot de passe
**`adminadmin`**. À la première connexion, l'app impose de le remplacer par un vrai mot de passe (`MDP_MIN` caractères) ;
tant que ce n'est pas fait, l'Atelier affiche une alerte rouge dans « État ». L'email et le nom du compte se changent
ensuite depuis l'Atelier (Comptes). Change-le **dès la mise en ligne** : tant qu'il garde `adminadmin`, n'importe qui
connaissant le kit peut prendre la main.

Avec `ADMIN_DEFAUT=0`, pas de compte par défaut : à la première ouverture, l'assistant demande le code d'installation
(`INSTALL_CODE`, ou celui affiché dans les journaux), crée le compte admin puis le nom de l'app.

## 4. Ce que fait le socle au démarrage

1. Lit les variables (système > `.env` hors production > défaut), **s'arrête net** si une obligatoire manque ou est invalide,
   avec la liste de ce qui ne va pas.
2. Crée la base si `DB_CREER_BASE=1`, puis applique `noyau/migrations` puis `db/migrations` sous verrou, chaque fichier
   dans une transaction ; une migration déjà appliquée et modifiée ensuite est signalée.
3. Branche les routes : comptes, `/api/admin/*`, `/api/sante`, puis `app.routes`.
4. Annonce l'installation si aucun admin n'existe, appelle `app.demarrage` si présent, écoute sur `PORT`.
5. Arrêt propre sur SIGTERM/SIGINT (connexions fermées).

## 5. Variables d'environnement

### 5.1 Variables du socle (toujours présentes)

| Variable | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `APP_ENV` | choix (developpement, production) | `developpement` | Environnement : « production » impose HTTPS, cookies sécurisés et toutes les variables obligatoires |
| `APP_URL` | url |  | Adresse publique de l’app (https://…), obligatoire en production **Obligatoire en production.** |
| `APP_NOM` | texte |  | Nom affiché de l’app (sinon celui de app/app.js ou du réglage partagé) |
| `PORT` | entier | `3000` | Port HTTP du serveur |
| `DATABASE_URL` | url |  | Connexion PostgreSQL : postgres://utilisateur:motdepasse@hote:5432/base **Obligatoire.** **Secrète.** |
| `DB_CREER_BASE` | booleen | `0` | 1 : créer la base si elle n’existe pas (serveur à toi) ; 0 chez un hébergeur qui la fournit |
| `DB_SSL` | booleen | `0` | 1 : connexion chiffrée à la base (base distante : Supabase, Neon, Scaleway…) |
| `DB_SSL_STRICT` | booleen | `1` | 0 seulement pour un certificat auto-signé |
| `DB_POOL_MAX` | entier | `10` | Connexions simultanées à la base |
| `ADMIN_API_KEY` | texte |  | Clé d’admin de l’Atelier de Blocs (générée par l’Atelier, 32 caractères minimum) : l’Atelier gère l’app avec elle **Obligatoire en production.** **Secrète.** |
| `ADMIN_DEFAUT` | booleen | `1` | 1 : sur une base sans admin, crée le compte « admin » / « adminadmin », à changer à la première connexion ; 0 : assistant d’installation avec INSTALL_CODE |
| `INSTALL_CODE` | texte |  | Code de première installation ; vide = un code est tiré au hasard et affiché dans les journaux du serveur **Secrète.** |
| `SESSION_HEURES` | entier | `12` | Durée d’une session sans activité, en heures |
| `MDP_MIN` | entier | `12` | Longueur minimale des mots de passe |
| `INSCRIPTION_OUVERTE` | booleen | `0` | 1 : chacun peut créer son compte ; 0 : comptes créés par un admin |
| `ORIGINES` | liste |  | Autres origines autorisées à appeler l’API (séparées par des virgules), en plus de APP_URL : https://…, capacitor://localhost (app mobile), null (aperçu de l’Atelier), * (toutes, ignoré en production) |
| `CSP_MEDIAS` | liste |  | Origines https du stockage de fichiers (S3, R2…) que l’écran peut appeler et afficher (`connect-src`, `img-src`, `media-src`), séparées par des virgules ; vide = aucune (§ 10.2) |
| `APPAREIL_PERMIS` | liste |  | Capteurs du téléphone que l’écran peut demander (`Permissions-Policy`) : `geolocation` (position), `camera` (caméra en direct), `microphone` ; vide = aucun (§ 10.3) |
| `QUESTION_SECRETE` | booleen | `1` | 1 : chaque compte choisit une question secrète, qui permet de changer un mot de passe oublié sans email (§ 10.4) ; 0 : mot de passe oublié réinitialisé par l’admin |
| `JETON_SECRET` | texte |  | Signature des jetons de connexion (front séparé, app mobile) ; vide = tirée au hasard à chaque démarrage. Obligatoire en production si l’app utilise les jetons **Secrète.** |
| `JETON_MINUTES` | entier | `15` | Durée du jeton d’accès, en minutes |
| `JETON_JOURS` | entier | `30` | Durée du jeton de renouvellement, en jours |
| `JOURNAL_MOIS` | entier | `12` | Durée de conservation du journal des actions sensibles (adresses IP comprises), en mois : les lignes plus anciennes sont effacées chaque jour ; elle figure dans la politique de confidentialité |
| `REQUETES_PAR_MINUTE` | entier | `300` | Limite de requêtes par adresse IP et par minute |
| `PUB_ACTIVE` | booleen | `0` | 1 : bandeau de publicité en bas de l’écran pour les paliers « avec pub » (Gratuit) ; 0 : aucune publicité |
| `ADMOB_BANNIERE_ANDROID` | texte |  | Identifiant du bloc d’annonces AdMob « bannière » Android (ca-app-pub-…/…) ; vide = bandeau maison (promotion de l’offre payante) |
| `ADMOB_BANNIERE_IOS` | texte |  | Identifiant du bloc d’annonces AdMob « bannière » iOS (ca-app-pub-…/…) ; vide = bandeau maison |
| `PAIEMENT_ACTIF` | booleen | `0` | 1 : les paliers payants peuvent s’acheter (Stripe sur le web, stores via RevenueCat sur mobile) ; 0 : écran Abonnement en « bientôt disponible » |
| `STRIPE_SECRET` | texte |  | Clé secrète Stripe (sk_live_… ou sk_test_…) pour l’abonnement sur le web **Secrète.** |
| `STRIPE_WEBHOOK_SECRET` | texte |  | Secret de signature du webhook Stripe (whsec_…), adresse : APP_URL/api/offre/stripe **Secrète.** |
| `STRIPE_PRIX` | liste |  | Facultatif : prix Stripe existants par palier et période (premium_mois=price_…,premium_an=price_…) ; sans lui, ou pour un palier dont le prix a été changé dans l’Atelier, le prix est créé à chaque achat au tarif en vigueur |
| `REVENUECAT_WEBHOOK_CLE` | texte |  | Valeur de l’en-tête Authorization du webhook RevenueCat (sans « Bearer »), adresse : APP_URL/api/offre/revenuecat **Secrète.** |
| `REVENUECAT_CLE_ANDROID` | texte |  | Clé publique du SDK RevenueCat pour Android (goog_…), achats dans l’app mobile |
| `REVENUECAT_CLE_IOS` | texte |  | Clé publique du SDK RevenueCat pour iOS (appl_…), achats dans l’app mobile |

Secrètes : `DATABASE_URL`, `ADMIN_API_KEY`, `INSTALL_CODE`, `JETON_SECRET`, `STRIPE_SECRET`, `STRIPE_WEBHOOK_SECRET`, `REVENUECAT_WEBHOOK_CLE`. Elles ne sont jamais affichées, journalisées ni renvoyées
par l'API : l'admin et l'Atelier voient seulement « définie » ou « absente ». En production, elles se saisissent dans les
variables de l'hébergeur, jamais dans un fichier livré. Le fichier `.env` est ignoré quand `APP_ENV=production`.

### 5.2 Variables propres à l'app

Elles se **déclarent** dans `app/app.js → variables`, avec le même format, puis se lisent par `env.get('CLE')` :

```js
variables: [
  { cle: 'RELANCE_JOURS', type: 'entier', defaut: '30', role: 'Jours sans contact avant relance' },
  { cle: 'STRIPE_SECRET', type: 'texte', secret: true, obligatoireEnProduction: true, role: 'Clé secrète Stripe' }
]
```

Types : `texte`, `entier`, `booleen` (1/0, oui/non), `url`, `choix` (avec `choix: [...]`), `liste` (virgules).
Options : `obligatoire`, `obligatoireEnProduction`, `secret`, `defaut`, `min` (longueur).
**Jamais de `process.env` ailleurs que dans `noyau/env.js`** (règle 05) : une variable non déclarée n'existe pas.
Après chaque ajout : `npm run env:exemple` pour régénérer `.env.example` (règle 08), et `npm run env:verifier` pour
voir l'état (secrets masqués).

## 6. La base : création et migrations

- `noyau/migrations/` : tables du socle (préfixe `socle-` dans `schema_migrations`). **Ne pas toucher.**
- `db/migrations/NNNN_nom.sql` : tables de l'app, `0001_init.sql` puis un fichier par évolution.
- Une migration appliquée ne se modifie plus jamais : toute évolution est un nouveau fichier.
- Rejouables (`if not exists`, `drop trigger if exists` puis `create trigger`), **sans `begin`/`commit`**.
- Une suppression (`drop table`, `drop column`), un `truncate` ou un changement de type va dans une migration à part,
  après sauvegarde, avec mon accord écrit dans le fichier : `-- accord : …` (règle 16).
- Les tables de l'app peuvent se lier au socle : `cree_par uuid references utilisateurs(id) on delete set null`.
- La fonction `maj_modifie_le()` est fournie par le socle pour les déclencheurs `modifie_le`.
- `npm run db:migrer` applique les migrations sans démarrer l'app.

## 7. API de l'app (`app/app.js → routes`)

```js
routes(r, { base, journal, env, erreur, offre }) {
  r.get('/api/clients', async (req, ctx) => ({ clients: await base.lignes('select … where nom ilike $1', ['%' + ctx.query.q + '%']) }));
  r.post('/api/clients', { role: 'commercial' }, async (req, ctx) => {
    if (!ctx.corps.nom) throw erreur(400, 'Le nom est obligatoire.');
    const client = await base.une('insert into clients (nom, cree_par) values ($1, $2) returning *', [ctx.corps.nom, ctx.utilisateur.id]);
    await journal(ctx, 'client_cree', client.id);
    return { client };
  });
}
```

- Méthodes `get`, `post`, `put`, `patch`, `delete` ; paramètres `/:id` dans `ctx.params`, requête dans `ctx.query`,
  corps JSON dans `ctx.corps` (1 Mo maximum), compte dans `ctx.utilisateur`.
- `role` : `'utilisateur'` (défaut : tout compte connecté, `vip` compris), `'admin'`, un rôle de `app.roles`, une liste, ou `'public'`
  (sans compte : à justifier dans le README, règle 13). L'admin passe partout.
- `palier` : `{ palier: 'premium' }` réserve la route aux comptes de ce palier ou plus (admin et vip compris) ; les autres
  reçoivent `402` avec `{ erreur, palier }`, et le front affiche l'invitation standard (§ 17.3). Une limite du palier
  (« 20 achats en Gratuit ») se contrôle avant l'ajout : `await offre.limite(ctx, 'achats', nombreActuel)`.
  Jamais de test `role === 'vip'` ni de calcul de palier maison (règle 23).
- Toutes les adresses sous `/api/`, sans reprendre celles du socle : `admin`, `session`, `installation`, `connexion`,
  `inscription`, `deconnexion`, `moi`, `sante`, `jetons`, `offre`, `mdp-oublie` (règle 12).
- **SQL toujours paramétré** (`$1`, `$2`…) ; un nom de table ou de colonne venu de l'extérieur passe par `base.ident()`
  après contrôle. Plusieurs écritures liées : `base.transaction(async c => { await c.query(…) })`.
- Erreurs : `throw erreur(statut, 'message en français')`. Les erreurs PostgreSQL courantes deviennent des messages
  clairs (valeur en double, lien impossible, format invalide, champ obligatoire, règle de la base).
- Actions sensibles (suppression, export, changement de droits) : `journal(ctx, 'action', cible, detail)`.

## 8. Écrans (`public/app-ecrans.js`)

```js
const { api, esc, toast, formulaire, ecran, aller } = window.appli;
ecran('#/clients', { titre: 'Clients', onglet: 'Clients' }, async vue => {
  const { clients } = await api('GET', '/api/clients');
  vue.innerHTML = `<ul class="liste">${clients.map(c => `<li>${esc(c.nom)}</li>`).join('')}</ul>`;
});
ecran('#/compte', { onglet: 'Compte' }, null);   // onglet vers l'écran « Mon compte » du socle
```

- `ecran(motif, { titre, onglet, role, pub }, fn)` : `onglet` ajoute l'écran à la barre du bas, `role` le réserve,
  `pub: false` retire le bandeau de pub de cet écran (plein écran, appareil photo).
- **Écran sans compte** (1.6.1) : `role: 'public'` ouvre l'écran sans être connecté (un jeu rejoint par un code, une
  galerie d'invité) ; `appli.utilisateur` vaut alors `null` et ses routes d'API sont aussi en `role: 'public'`, justifiées
  dans le README (règle 13). Les autres écrans mènent toujours à la connexion.
- Offre : `appli.offre()` (palier, limites, paliers), `appli.aPalier('premium')`, `appli.exiger('premium')` (affiche
  l'invitation standard si le compte n'a pas le palier). Un bouton Premium porte la pastille `pastille-offre`.
- `api(méthode, adresse, corps)` envoie l'en-tête `X-Appli` et le cookie, et lève une erreur avec le message du serveur.
- **Toute donnée venue de la base passe par `esc()`** avant `innerHTML` (règle 18) ; montants et dates par `fr.*`
  (kit « Affichage FR ») ; formulaires par `formulaire(form, async données => …)` (bouton bloqué, erreur affichée).
- Aucun `<script>` ni `style=` ni `onclick=` en ligne : la CSP les bloque (règle 17). Les classes de mise en page
  sont dans `socle.css`, les couleurs dans `charte.css`.
- Le socle gère déjà : installation, connexion, inscription (si ouverte), mot de passe provisoire imposé,
  « Mon compte » (avec l'offre du compte), « Abonnement », le bandeau de pub, l'invitation à passer à l'offre payante,
  « Dépannage » (admin) et la redirection vers la connexion quand la session expire.

## 9. Base de données optimisée : conventions

| Sujet | Règle |
| --- | --- |
| Noms | Minuscules avec `_`, en français ; tables au pluriel |
| Clé | `id uuid primary key default gen_random_uuid()` |
| Dates de ligne | `cree_le timestamptz not null default now()` partout ; `modifie_le` + déclencheur `maj_modifie_le` sur toute table modifiable |
| Types | `text` (+ `check (length(…) between …)`), `integer`/`bigint`, **`numeric(12,2)` pour l'argent**, `boolean`, `date`, **`timestamptz`** ; jamais `real`/`float`, jamais `timestamp` sans fuseau |
| Relations | `<table>_id uuid references <table>(id) on delete …` (cascade, set null ou restrict, choisi) **+ un index** |
| Valeurs fermées | `text not null default '…' check (statut in ('…', '…'))` : l'Atelier en fait une liste déroulante |
| Unicité | `unique`, ou index unique partiel (`where email is not null`) |
| Recherche | index sur ce qui est filtré ou trié souvent (`lower(nom)`, `(client_id, date_le desc)`) |
| Descriptions | `comment on table` partout, `comment on column` pour chaque colonne non évidente : l'Atelier les affiche |
| Suppression | Pas d'effacement de données métier : `archive_le timestamptz` ou `actif boolean` |
| Données de départ | `insert … on conflict do nothing` dans une migration ; jamais de mot de passe en dur |

Ces règles sont contrôlées deux fois : sur les fichiers (`verifier-app.js`, règle 15) et sur la vraie base
(`recette-app.js`, règles 12 et 13), et l'Atelier les affiche en continu dans « État » (§ 12).

## 10. Comptes, rôles et sécurité

- Mots de passe scrypt, `MDP_MIN` caractères minimum, mêlant lettres et chiffres ou symboles ; jamais stockés ni journalisés en clair.
- Session : jeton aléatoire dans un cookie `HttpOnly`, `SameSite=Lax`, `Secure` en production ; seule son empreinte est en base ;
  durée `SESSION_HEURES` prolongée à chaque activité ; changement de mot de passe ou de rôle = sessions fermées.
- 5 échecs de connexion (même email ou même adresse) = 15 minutes d'attente ; même message pour compte inconnu et mauvais mot de passe.
- Comptes créés par l'admin ou l'Atelier : mot de passe provisoire, changement imposé à la première connexion.
  Mot de passe oublié : par la question secrète (§ 10.4), sinon l'admin en génère un nouveau provisoire.
- Compte par défaut `admin` / `adminadmin` (§ 3) : changement de mot de passe imposé avant toute autre action,
  alerte dans l'Atelier tant qu'il garde ce mot de passe ; `ADMIN_DEFAUT=0` le supprime de la procédure.
- **Suppression de son compte** (exigée par l'App Store et Google Play) : écran Compte › « Supprimer mon compte »,
  `POST /api/moi/supprimer { mdp }`. Mot de passe vérifié comme à la connexion (essais limités) ; les données de
  `app/app.js → rgpd` sont effacées ou anonymisées comme pour une suppression RGPD, puis le compte, ses sessions et
  ses abonnements ; journalisé (`compte_supprime_par_soi`). Un abonnement Stripe en cours doit d'abord être résilié
  (409) ; un abonnement App Store / Google Play se résilie dans le téléphone (l'écran le rappelle). Le dernier admin
  ne peut pas se supprimer. Toute table de l'app qui pointe vers `utilisateurs` doit donc figurer dans `rgpd` ou avoir
  `on delete cascade` / `set null`.
- Rôles : `admin`, `vip`, `utilisateur` (socle, dans toutes les apps), plus les rôles métier de `app.roles` (§ 17.2).
  Le dernier admin ne peut pas être retiré ni supprimé.
- Écritures : en-tête `X-Appli`, jeton `Authorization: Bearer` ou corps JSON (`Content-Type: application/json`) obligatoire (CSRF : un
  formulaire d'un autre site ne peut envoyer aucun des trois). CORS limité à `APP_URL` et `ORIGINES`. Limite `REQUETES_PAR_MINUTE` par adresse.
- Taille des envois : 1 Mo par défaut ; une route qui reçoit plus (dessins, photos) le déclare : `r.patch('/api/x/:id', { limite: 25e6 }, fn)`.
- Erreurs renvoyées en `{ erreur, message }` (même texte), pour les fronts qui lisent l'une ou l'autre clé.

### 10.1 Front séparé ou app mobile : connexion par jetons

Quand l'écran n'est pas servi par l'app (front Vue/React/Vite sur une autre adresse, app mobile Capacitor, aperçu de
l'Atelier), le cookie de session ne suffit pas : l'écran envoie `Authorization: Bearer <jeton d'accès>`.

- Routes du socle : `POST /api/jetons` (`email`, `mdp` → `accessToken`, `refreshToken`, `utilisateur`),
  `POST /api/jetons/renouveler` (`refreshToken` → nouvelle paire ; l'ancien ne sert plus), `DELETE /api/jetons` (déconnexion).
- Jeton d'accès : JWT HS256 signé par `JETON_SECRET`, valable `JETON_MINUTES` ; à chaque requête le socle revérifie que le
  compte existe et est actif, applique le mot de passe provisoire et les rôles, comme pour la session.
- Jeton de renouvellement : aléatoire, à usage unique, `JETON_JOURS` ; seule son empreinte est en base (table `jetons`).
  Changement de mot de passe, de rôle, compte désactivé ou réinitialisé = jetons fermés.
- Si l'écran attend un autre contrat (ex. `/api/auth/login` → `{ status, tokens }`), l'app écrit ses routes avec les outils
  du socle : `comptes.verifierConnexion(ctx, email, mdp)`, `comptes.ouvrirJetons(ctx, u)`, `comptes.renouvelerJetons(ctx, jeton)`,
  `comptes.fermerJetons(id)`, `comptes.signerJeton(contenu, minutes)` / `comptes.lireJeton(jeton, sorte)` (étape 2FA, « voir en tant que »).
- Une route permise avec un mot de passe provisoire (profil, changement de mot de passe) le déclare : `{ mdpProvisoire: true }`.
- `ORIGINES` liste les adresses de l'écran : son site, `capacitor://localhost` et `https://localhost` (app mobile), `null` pour l'aperçu
  de l'Atelier ; `*` en développement seulement.
- En-têtes : CSP stricte (`'self'` uniquement), HSTS en production, `nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`.

### 10.2 Fichiers sur un stockage objet (S3, R2…) : `CSP_MEDIAS`

La CSP n'autorise que l'app elle-même (`'self'`). Une app qui envoie des fichiers **directement du navigateur vers un
stockage objet** (URL présignée, le serveur ne porte pas les fichiers) et qui les affiche depuis ce stockage déclare son
origine dans `CSP_MEDIAS` (ex. `https://mon-seau.s3.fr-par.scw.cloud`). Seules les origines `https` sont retenues, et
seulement pour `connect-src`, `img-src` et `media-src` : scripts, styles, cadres et formulaires restent limités à
`'self'`. Côté stockage : règle CORS qui autorise `PUT` et `GET` depuis `APP_URL` (en-tête `ETag` exposé pour les envois
en plusieurs morceaux). Vide (défaut) : rien ne change.

### 10.3 Position, caméra et micro : `APPAREIL_PERMIS`

Le socle envoie `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()` : la page (et l'app mobile de
l'Atelier, qui affiche les pages du serveur) ne peut demander ni la position, ni la caméra en direct, ni le micro. Une app
qui en a besoin les cite dans `APPAREIL_PERMIS` (ex. `geolocation` pour un jeu de piste, `microphone` pour une dictée) :
chacun passe à `=(self)`, pour l'app seule, jamais pour un cadre d'un autre site ; `payment` reste fermé. Le téléphone
demande ensuite l'autorisation à la personne, comme d'habitude. Une photo prise par `<input type="file" accept="image/*"
capture="environment">` n'a pas besoin de `camera` (c'est l'appareil photo du téléphone qui s'ouvre). Vide (défaut) : rien ne change.

### 10.4 Mot de passe oublié sans email : la question secrète

Avec `QUESTION_SECRETE=1` (défaut), aucun service d'email n'est nécessaire :

- Après sa première connexion (ou son inscription), chaque compte choisit une **question** (proposée dans une liste ou
  écrite par la personne) et sa **réponse** (écran `#/question-secrete`, aussi depuis Mon compte ; changer la question
  demande le mot de passe actuel). Seule l'**empreinte scrypt** de la réponse est gardée (colonne `utilisateurs.reponse_hash`,
  masquée dans l'Atelier), après mise en minuscules, sans accents, espaces ni ponctuation : « Médor » = « medor ».
- **« Mot de passe oublié ? »** sur l'écran de connexion (`#/mdp-oublie`) : l'email donne la question
  (`POST /api/mdp-oublie/question` ; un compte inconnu reçoit une question plausible, toujours la même, pour ne pas révéler
  quels comptes existent), puis la bonne réponse permet de choisir un nouveau mot de passe (`POST /api/mdp-oublie`
  `{ email, reponse, nouveau, confirmation }`) : sessions et jetons fermés, nouvelle session ouverte, journalisé
  (`mdp_reinitialise_par_question` ; `mdp_oublie_refuse` à chaque mauvaise réponse). 5 mauvaises réponses = 15 minutes d'attente.
- Routes du compte : `GET /api/moi/question` (la question, jamais la réponse), `PUT /api/moi/question { question, reponse, mdp }` ;
  `/api/session` et `/api/moi` renvoient `question: true|false`, `/api/session` aussi `questionSecrete` (option allumée).
- Une question secrète est moins forte qu'un lien envoyé par email : conseille une réponse que seule la personne connaît.
  `QUESTION_SECRETE=0` : l'écran de connexion renvoie à l'admin, comme avant.

## 11. RGPD

`app/app.js → rgpd` dit où se trouvent les données personnelles, table par table :

```js
rgpd: [{ table: 'clients', colonne: 'email', action: 'anonymiser', colonnes: ['nom', 'email', 'telephone'], conservation: '3 ans après le dernier contact' }]
```

- `colonne` : l'email de la personne, ou une colonne qui pointe vers `utilisateurs` (ex. `cree_par`).
- `action` : `anonymiser` (les `colonnes` sont vidées) ou `supprimer` (lignes effacées).
- `conservation` : durée écrite, reprise dans la politique de confidentialité (kit « Affichage FR »).
- L'Atelier fait l'**export** (toutes les données d'une personne, JSON) et la **suppression** (avec l'email recopié pour
  confirmer). Le compte de la personne est supprimé aussi ; tout est journalisé.

## 12. Gérer l'app depuis l'Atelier de Blocs

L'admin de l'app, c'est toi, depuis l'Atelier. Aucune connexion à la base à régler : l'Atelier passe par l'API
d'administration de l'app avec **l'adresse de l'app et sa clé `ADMIN_API_KEY`**.

1. Dans l'Atelier, fiche de l'app › **Gestion** › « Générer une clé ». L'Atelier la garde dans son serveur local
   (jamais dans le navigateur) et te dit où la coller chez l'hébergeur : variable `ADMIN_API_KEY`.
2. Saisis l'adresse de l'app (`APP_URL`), puis « Tester la connexion ».
3. Tu gères ensuite tout depuis l'Atelier :

| Onglet | Ce que tu fais |
| --- | --- |
| État | Version, base (taille, tables, lignes), migrations appliquées, variables (définie / absente, jamais la valeur d'un secret), alertes, contrôles d'optimisation |
| Données | Un tableur par table : chercher, filtrer, trier, modifier une cellule, ajouter, supprimer, exporter en CSV ; les liens s'affichent avec le nom de la ligne liée et se choisissent dans une liste |
| Comptes | Créer, changer le rôle, désactiver, générer un mot de passe provisoire, supprimer |
| Offre et prix | Prix TTC, périodes proposées (semaine, mois, trimestre, semestre, an) et jours d'essai de chaque palier payant, appliqués tout de suite par l'app en ligne (§ 17.3) ; retour aux prix du code en un clic |
| Journal | Qui a fait quoi et quand (connexions, comptes, modifications de données, RGPD) |
| RGPD | Export et suppression des données d'une personne |
| Sauvegarde | Export lisible de toutes les tables (sans mot de passe) |
| Réglages | Paramètres partagés de l'app (nom affiché, `app.reglages`) |

- Les tables du socle (`utilisateurs`, `journal`, `reglages`) se gèrent par leurs onglets ; `sessions` et
  `schema_migrations` sont cachées ; les colonnes sensibles (`mdp`, `hash`, `secret`, `token`, `jeton`) sont masquées.
- `app.tables` affine l'affichage : `libelle`, `affichage` (colonne qui nomme une ligne), `colonnesMasquees`,
  `colonnesLectureSeule`, `lectureSeule`.
- Chaque modification faite depuis l'Atelier est journalisée (acteur « Atelier »).
- Dans l'app, l'écran « Dépannage » (admin) reste minimal : état, variables, comptes, mot de passe provisoire.

Adresses : `GET /api/admin/etat`, `GET /api/admin/tables`, `GET|POST /api/admin/tables/:table`,
`PATCH|DELETE /api/admin/tables/:table/:id`, `GET /api/admin/tables/:table/choix`, `GET /api/admin/tables/:table/csv`,
`/api/admin/utilisateurs[/:id[/mdp]]`, `GET /api/admin/journal`, `GET /api/admin/rgpd`, `POST /api/admin/rgpd/supprimer`,
`GET /api/admin/sauvegarde`, `GET|PUT /api/admin/reglages`, `GET|PUT /api/admin/offre`. Accès : session admin, ou `Authorization: Bearer <ADMIN_API_KEY>`
(comparaison à temps constant, 5 essais faux = 15 minutes de blocage, la clé n'ouvre que ces adresses).

## 13. Recette

### 13.1 Sans lancer l'app : `node outils/verifier-app.js`

| N° | Règle | Niveau |
| --- | --- | --- |
| 01 | Fichiers du kit présents | obligatoire |
| 02 | Noyau intact (noyau/, serveur.js, public/noyau.js, public/socle.css, public/charte.css non modifiés) | obligatoire |
| 03 | package.json : script start, kitAppComplete, pg déclaré | obligatoire |
| 04 | Pas de dépendance en plus de pg (chaque ajout se justifie) | recommandé |
| 05 | process.env lu uniquement par noyau/env.js (sinon : déclarer dans app/app.js → variables, puis env.get) | obligatoire |
| 06 | app/app.js se charge | obligatoire |
| 07 | Variables de l’app déclarées : CLE_EN_MAJUSCULES, type connu, rôle écrit, pas de doublon avec le noyau | obligatoire |
| 08 | .env.example à jour (node noyau/env.js --exemple) et sans valeur secrète | obligatoire |
| 09 | .gitignore exclut .env et node_modules | obligatoire |
| 10 | Aucun secret écrit dans le code (mot de passe de base, clé privée, clé d’API) | obligatoire |
| 11 | app/app.js : nom, version, tables et rgpd qui existent dans les migrations | obligatoire |
| 12 | Routes de l’app sous /api/, sans prendre les adresses du noyau (admin, session, moi…) | obligatoire |
| 13 | Aucune route de l’app ouverte sans compte (role public) sans raison écrite dans KIT/README | recommandé |
| 14 | Migrations de l’app numérotées sans doublon, distinctes du socle | obligatoire |
| 15 | Base optimisée : clés, index des liens, timestamptz, numeric, descriptions (schema-doc.js) | obligatoire |
| 16 | Pas de suppression ni de changement de type sans « -- accord » écrit dans la migration | recommandé |
| 17 | Front compatible CSP : aucun script, style ou onclick en ligne, ni eval | obligatoire |
| 18 | Données de la base échappées dans les écrans : ${esc(…)} et non ${x.champ} | obligatoire |
| 19 | Service worker : l’API n’est jamais mise en cache | obligatoire |
| 20 | atelier-app.json : kit app-complete, même version que app/app.js, admin /api/admin | obligatoire |
| 21 | Rôles : admin, vip et utilisateur viennent du socle ; chaque rôle métier a un id, un libellé et une description de ses droits | obligatoire |
| 22 | Offre au format commun : gratuit d'abord, 3 paliers au plus, prix TTC mois/an et avantages des paliers payants, le plus haut sans pub | obligatoire |
| 23 | Pub, paiement et droits passent par le socle (aucun SDK de pub ou de paiement, aucun test du rôle vip dans le code de l'app) | obligatoire |
| 24 | Univers graphique propre à l'app, socle commun : tous les jetons présents, textes à 4,5:1, app colorée, texte à 16 px, animations ≤ 400 ms, rien en dur dans les écrans | obligatoire |
| 25 | theme-color de index.html = --primaire d'univers.css | recommandé |
| 26 | Couleurs douces par défaut (vives seulement si `--intensite: vive`), fond et cartes très clairs | recommandé |
| 27 | Fiche des stores complète (`store/store.json`) : textes dans les limites de Google Play et de l'App Store, catégorie, éditeur, adresse https, compte de démo | obligatoire |
| 28 | Déclarations des stores cohérentes avec l'app : contenu, données collectées (dont `app.rgpd`), publicité, captures | obligatoire |
| 29 | Dossier des stores et pages publiques à jour (`node outils/store-app.js`) | obligatoire |
| 30 | Prêt à publier : plus aucun ⟦…⟧ dans `store.json`, icônes, bannière et captures aux tailles des stores | recommandé |

### 13.2 De bout en bout : `node outils/recette-app.js postgres://…/postgres`

Sur un serveur PostgreSQL **de test** : l'outil crée une base jetable, lance l'app avec des variables de test, joue
les scénarios, arrête l'app et supprime la base.

| N° | Scénario | Niveau |
| --- | --- | --- |
| 01 | Refuse de démarrer si une variable obligatoire manque, en le disant | obligatoire |
| 02 | Démarre sur une base neuve : base créée, migrations du socle et de l’app appliquées | obligatoire |
| 03 | Santé et en-têtes de sécurité (CSP sans unsafe-inline, nosniff, DENY) | obligatoire |
| 04 | Première installation : code exigé, compte admin créé, cookie HttpOnly | obligatoire |
| 05 | Installation impossible une seconde fois | obligatoire |
| 06 | Écriture refusée sans en-tête X-Appli, jeton ni corps JSON (CSRF) | obligatoire |
| 07 | Connexion : même message pour compte inconnu et mauvais mot de passe, bonne connexion acceptée | obligatoire |
| 08 | Mot de passe trop court refusé | obligatoire |
| 09 | Clé de l’Atelier : acceptée sur l’admin, refusée si fausse et hors admin | obligatoire |
| 10 | Aucun secret renvoyé par l’état (clé, code, mot de passe de base) | obligatoire |
| 11 | Toutes les variables obligatoires définies | obligatoire |
| 12 | Base optimisée sur la vraie base (clés, index des liens, fuseaux, montants) | obligatoire |
| 13 | Tables décrites et datées (cree_le) | recommandé |
| 14 | Chaque table se lit dans le tableur de l’Atelier | obligatoire |
| 15 | Colonnes sensibles masquées (mots de passe, jetons) | obligatoire |
| 16 | Ajout incomplet refusé avec un message clair (colonnes obligatoires) | obligatoire |
| 17 | Le tableur exige une session admin ou la clé | obligatoire |
| 18 | Compte créé par l’admin : mot de passe provisoire, changement imposé, pas d’accès admin | obligatoire |
| 19 | Routes de l’app fermées sans connexion | obligatoire |
| 20 | Journal : installation, connexions refusées, comptes ; jamais de mot de passe | obligatoire |
| 21 | RGPD : export des données d’une personne, suppression avec confirmation | obligatoire |
| 22 | Sauvegarde lisible sans mot de passe ni session | obligatoire |
| 23 | Réglages partagés modifiables depuis l’Atelier | obligatoire |
| 24 | Le dernier admin ne peut pas être retiré | obligatoire |
| 25 | Redémarrage sur la même base sans rien réappliquer | obligatoire |
| 26 | Compte admin par défaut (admin / adminadmin) : créé, changement imposé (confirmation vérifiée), alerte dans l’Atelier jusqu’au changement | obligatoire |
| 27 | Connexion par jetons : accès par jeton, renouvellement à usage unique, jeton falsifié refusé, déconnexion | obligatoire |
| 28 | Offre commune éteinte par défaut : pas de pub, paiement fermé, webhooks non configurés refusés | obligatoire |
| 29 | Rôles : admin, vip et utilisateur toujours présents, plus les rôles métier de l'app | obligatoire |
| 30 | VIP : tous les avantages du palier le plus haut sans payer, sans pub, sans droit d'administration ; utilisateur au palier gratuit | obligatoire |
| 31 | Publicité : un seul bandeau, seulement pour les paliers avec pub (PUB_ACTIVE=1) | obligatoire |
| 32 | Abonnement offert depuis l'Atelier : palier donné tout de suite, retiré à l'expiration | obligatoire |
| 33 | Webhooks de paiement : signature Stripe et clé RevenueCat vérifiées, abonnement ouvert puis fermé | obligatoire |
| 34 | Suppression de son compte depuis l'app : mot de passe exigé, compte et données effacés, session fermée, abonnement Stripe à résilier d'abord, journalisé sans mot de passe | obligatoire |
| 35 | Capteurs du téléphone : tous fermés par défaut ; `APPAREIL_PERMIS` n'ouvre que la position, la caméra ou le micro demandés, à l'app seule | obligatoire |
| 36 | Question secrète : choisie par le compte, réponse jamais lisible, mot de passe changé avec la bonne réponse (majuscules et accents ignorés), sessions fermées, journalisé | obligatoire |

### 13.3 À la main

Parcours de chaque écran sur téléphone (390 px) et ordinateur ; chaque formulaire avec une erreur ; un compte de chaque rôle
(utilisateur, vip, chaque rôle métier) ; avec `PUB_ACTIVE=1` : le bandeau en Gratuit, rien en VIP ; l'écran Abonnement ; import du ZIP dans
l'Atelier puis Gestion › Tester la connexion › Données : chaque table s'ouvre, une cellule se modifie.

## 14. Mise en ligne

1. Hébergeur Node 18+ avec PostgreSQL (Scalingo, Render, Railway, Clever Cloud, un VPS…) ou base séparée (Neon, Supabase : `DB_SSL=1`).
2. Variables chez l'hébergeur : `APP_ENV=production`, `APP_URL`, `DATABASE_URL`, `ADMIN_API_KEY` (générée par l'Atelier),
   `DB_CREER_BASE=0` si la base est fournie, plus celles de l'app. `INSTALL_CODE` si tu veux choisir le code.
3. Commande de démarrage : `npm start`. Les migrations s'appliquent seules à chaque démarrage.
4. Première ouverture : connecte-toi avec `admin` / `adminadmin` et choisis ton mot de passe **tout de suite**
   (ou, avec `ADMIN_DEFAUT=0`, assistant d'installation).
5. Dans `public/sw.js`, change `VERSION` à chaque livraison.

## 15. Ce que contient le ZIP livré

L'app complète (sans `node_modules` ni `.env`), `package-lock.json`, `.env.example` à jour, `atelier-app.json`
(`"kit": "app-complete"`, `"admin": { "api": "/api/admin" }`), un README (rôle de l'app, tableau des tables, variables
propres, routes publiques justifiées, **tableau des rôles et de leurs droits, tableau des paliers de l'offre**), le
**dossier des stores** (`store/store.json` rempli, `store/*.md` et pages publiques générés ; `store/visuels/` si un
PostgreSQL de test était disponible) et la sortie des deux outils de recette : **« Conforme »**.

## 16. Pièges connus

- Modifier un fichier du socle « pour aller plus vite » : la règle 02 échoue et les mises à jour du kit deviennent impossibles.
- `process.env.X` dans le code de l'app : la variable n'est ni vérifiée, ni dans `.env.example`, ni visible dans l'Atelier.
- Oublier l'index d'une clé étrangère : rien ne se voit avec 10 lignes, tout ralentit avec 100 000.
- `innerHTML` avec une donnée non échappée : une fiche client peut injecter du code dans l'écran de l'admin.
- `DB_CREER_BASE=1` chez un hébergeur qui fournit la base : droit refusé, l'app ne démarre pas.
- Une colonne `not null` ajoutée sans `default` à une table remplie : la migration échoue et l'app ne démarre pas.
- La clé `ADMIN_API_KEY` donne tous les droits d'admin : elle ne va que chez l'hébergeur et dans l'Atelier, jamais ailleurs.
  Si elle a fuité : nouvelle clé dans l'Atelier, puis remplacement chez l'hébergeur.

## 17. Charte commune des apps

Toutes les apps de l'Atelier se gèrent de la même façon, ont la même qualité d'usage et **la même charte graphique**.
Ce qui change d'une app à l'autre : son nom, son logo, **son ambiance et ses 2 couleurs**, ses rôles métier, le contenu de
ses paliers et ses prix. Tout le reste est fourni par le socle et contrôlé par les outils de recette.

### 17.1 Le style : une charte commune, une ambiance et 2 couleurs par app

**La charte commune** (`public/charte.css` et `public/socle.css`, jamais modifiés) est la même dans toutes les apps :

- **police Inter** (fichier `public/polices/inter.woff2`, jamais de CDN), texte à 16 px au moins, contraste 4,5:1 de tous les textes ;
- **haut de l'écran sans barre colorée** : une ligne discrète (logo, nom de l'app, initiales du compte qui mènent au compte),
  puis le `<h1>` de l'écran en **grand titre** ; pour une app sans compte, un bouton Réglages (`barre-bouton`) à la place
  des initiales et un onglet « Réglages » à la place de « Compte » ;
- **cartes sans bordure posées sur une ombre diffuse**, qui se soulèvent au survol ; **champs sur fond grisé**, contour
  seulement au focus ; **bouton principal qui flotte** sur une lueur de sa couleur et se tasse à l'appui ;
- **onglets avec icône et libellé** (3 à 5, le dernier « Compte »), l'actif dans la couleur d'accent :
  `appli.ecran(motif, { onglet: 'Clients', icone: 'liste' })` (icônes : accueil, liste, agenda, stats, recherche, ajouter,
  document, coeur, photo, sport, reglages, compte, message, carte, panier, etoile ; sans `icone`, elle est devinée) ;
- **confort et fluidité** : boutons et champs de 44 px, focus visible, écrans qui entrent bloc après bloc, animations
  courtes (≤ 400 ms) et coupées si l'appareil demande moins d'animations.

**Ce qui est propre à l'app** (`public/univers.css` et `UNIVERS.md`) est fourni par l'Atelier (Nouvelle app › « Nom, logo
et charte ») :

1. **Une ambiance** selon le type d'app, déduite de sa description ou choisie :

| Ambiance (`--univers`) | Pour | Ce qu'elle règle | Haut de l'écran d'accueil |
| --- | --- | --- | --- |
| `gestion` | factures, abonnements, garanties, cabinet, outils pro | titres droits, arrondis nets (10 à 12 px), fond uni, animations rapides | chiffre clé de la période (`chiffre-cle`), filtre en `segments`, montants alignés (`montant`) |
| `sport` | séances, muscu, coaching, défis | titres en capitales italiques très grasses, boutons pilule en dégradé, petit rebond | série (`serie`), semaine (`semaine`), séance du jour avec `progres` et `btn btn-large` |
| `bienetre` | santé, rééducation, respiration, sommeil | titres plus légers, grands arrondis, beaucoup d'espace, animations lentes, fond voilé | question du jour avec `humeurs`, action principale dans une `bulle` qui respire |
| `famille` | animaux, enfants, souvenirs, maison, potager | titres très gras, arrondis généreux, petits rebonds, fond voilé | rangée de `cercles` (personnes, animaux, albums), `photos` mises en avant |

2. **2 couleurs** (principale et accent), celles du logo par défaut : **tout le reste est calculé** par l'Atelier (fond,
   cartes, textes, bordures, teintes, champs, dégradés, ombres, mode sombre si l'app le suit), avec un contraste de 4,5:1
   garanti.

| Jetons | Ce qu'ils règlent |
| --- | --- |
| `--primaire`, `--accent`, `--fond`, `--carte`, `--texte`, `--doux`, `--bordure`, `--teinte`, `--couleur-2`, `--couleur-3`, `--danger`, `--succes`, `--alerte`, `--sur-primaire`, `--sur-accent`, `--champ-fond` | La palette, calculée depuis les 2 couleurs |
| `--degrade-primaire`, `--degrade-accent`, `--degrade-teinte`, `--degrade-fond`, `--barre-fond`, `--btn-fond`, `--fond-page` | Les dégradés : logo et écrans d'accueil, boutons (selon l'ambiance), tuiles teintées, fond de page (selon l'ambiance) |
| `--ombre`, `--ombre-forte`, `--btn-ombre`, `--illustration` | Le relief (ombres diffuses communes) et l'illustration des écrans vides |
| `--police`, `--police-titres`, `--graisse-titres`, `--casse-titres`, `--lettrage-titres`, `--style-titres`, `--t-*` | La typographie (Inter partout, réglée par l'ambiance) |
| `--rayon`, `--rayon-btn`, `--rayon-champ`, `--rayon-pastille`, `--trait`, `--duree`, `--courbe`, `--e1` à `--e6` | Formes, rythme et espacements (base commune, réglée par l'ambiance) |
| `--motif`, `--motif-taille`, `--fond-motif` | Gardés pour les anciennes apps : `none` |

- `univers.css` se copie **tel quel** ; pour changer les couleurs ou l'ambiance, on le régénère dans l'Atelier (fiche de
  l'app › Discussion « Propose-moi 3 ambiances et couleurs », ou Nouvelle app). Une valeur peut changer, un nom de jeton
  jamais (règle 24). S'il contient un bloc `@media (prefers-color-scheme: dark)`, l'app suit le mode sombre de l'appareil.
- Les écrans n'utilisent que les classes de `charte.css` et `socle.css` : `carte`, `carte-teinte`, `carte-cliquable`,
  `chiffres` et `chiffre`, `btn`, `btn-secondaire`, `btn-discret`, `btn-large`, `champ`, `liste`, `ligne`, `pastille`,
  `pastille-2`, `pastille-3`, `sous-titre`, `chiffre-cle`, `segments`, `montant`, `serie`, `semaine`, `progres`, `humeurs`,
  `bulle`, `cercles`, `photos`, `actions`, `illustration`, `vide`… Un fichier CSS propre à l'app (`public/app.css`) est
  permis pour la mise en page de ses écrans, uniquement avec les jetons : aucune couleur, police ni ombre écrite en dur (règle 24).
- `UNIVERS.md` donne la direction à suivre dans tous les écrans : contenu du haut de l'accueil, style des icônes (une seule
  famille, SVG dans `public/icones/`, `currentColor`), illustrations (`public/illustrations/`, dans la palette), ton des textes.
- `theme-color` de `index.html` et du manifeste = `--primaire` (règle 25) ; `background_color` du manifeste = `--fond`.

### 17.2 Les rôles

| Rôle | Fourni par | Droits |
| --- | --- | --- |
| `admin` | socle | Tout : comptes, réglages, dépannage ; tous les avantages du palier le plus haut. Compte `admin` / `adminadmin` créé d'office. |
| `vip` | socle | Tous les avantages du palier payant le plus haut, **sans payer**, sans publicité ; aucun droit d'administration. Donné par l'admin (Atelier › Comptes ou Dépannage). |
| `utilisateur` | socle | Compte standard ; ses avantages dépendent de son palier (Gratuit ou abonnement). |
| rôles métier | `app.roles` | Ceux dont l'app a besoin (ex. `praticien`, `secretaire`, `commercial`) : `{ id, libelle, description }`, la description dit ce qu'il peut faire. |

Avant de coder, Claude présente la **matrice des droits** : une ligne par action (voir, créer, modifier, supprimer,
exporter… chaque objet métier), une colonne par rôle, et pour chaque fonction payante le palier qui l'ouvre.
Un rôle métier se combine avec le palier : un `commercial` gratuit voit la pub, un `commercial` abonné ne la voit plus.

### 17.3 L'offre et l'abonnement

```js
offre: {
  paliers: [
    { id: 'gratuit', libelle: 'Gratuit', pub: true, limites: { achats: 20 }, avantages: ['Rappels par e-mail'] },
    { id: 'premium', libelle: 'Premium', pub: false, prix: { mois: 1.99, an: 14.99 }, essaiJours: 7,
      avantages: ['Achats illimités', 'Export ZIP', 'Sans publicité'] }
  ],
  libellesLimites: { achats: ['achat par mois', 'achats par mois'] }   // 1.7.0 : « 20 achats par mois au maximum »
}
```

- `libellesLimites` (1.7.0, facultatif) : le texte de chaque limite sur l'écran Abonnement, `[singulier, pluriel]` ou un
  seul texte. Sans lui, la clé s'affiche telle quelle (« 6 etapes au maximum ») : donne un libellé à chaque limite.

- Toujours le même modèle « freemium » : `gratuit` (avec pub et des limites qui se ressentent), puis `premium` (sans pub,
  tout débloqué) et, seulement si l'app le justifie, `pro` au-dessus. 3 paliers au plus ; le plus haut est sans pub.
- Prix TTC en euros par période : `prix: { semaine, mois, trimestre, semestre, an }`, au moins une ; seules les périodes
  qui ont un prix sont proposées (`prix: { semaine: 4 }` = uniquement à la semaine). Habituellement mensuel et annuel,
  l'annuel coûtant environ 7 à 8 mois (−30 à −40 %). `essaiJours` (0 à 90) : essai gratuit au premier abonnement
  (Stripe ; sur mobile, l'essai se règle dans les stores).
- **Prix modifiables depuis l'Atelier** (kit 1.7.0) : Gestion › « Offre et prix » change, pour chaque palier payant, les
  prix, les périodes proposées et les jours d'essai. L'app en ligne les applique tout de suite, sans redéployer
  (`PUT /api/admin/offre`, gardés dans `reglages`, clé `offre_tarifs`, relus toutes les 15 s, journalisés
  `offre_modifiee`) ; les libellés, avantages, limites et la pub restent ceux du code. `app/app.js → offre` garde les prix
  « du code », que l'Atelier sait rétablir. Rien à coder dans l'app : l'écran Abonnement, l'invitation et le paiement
  lisent toujours l'offre en vigueur.
- Palier d'un compte : admin et vip → le plus haut ; sinon le meilleur abonnement en cours (`abonnements`, actif ou
  résilié mais pas échu) ; sinon `gratuit`. Un abonnement offert s'ajoute depuis l'Atelier (Données › `abonnements`,
  source `manuel`, `fin_le` vide = sans fin).
- Écran **Abonnement** (`#/abonnement`, socle, identique partout) : l'offre du compte, la bascule des périodes proposées
  (Hebdomadaire, Mensuel, Trimestriel, Semestriel, Annuel ; absente s'il n'y en a qu'une) avec la remise par rapport à la
  plus courte, une carte par palier (prix, avantages, limites), un seul bouton par carte, les mentions (prix TTC,
  renouvellement automatique, résiliation à tout moment, en quelques clics) et le lien « Gérer ou résilier ».
  Paiement éteint : « Bientôt disponible ».
- **Invitation** (socle, identique partout) : quand une route `{ palier }` ou une limite répond 402, une feuille monte du
  bas de l'écran avec les avantages du palier et un seul bouton « Voir l'offre … » ; sur un écran entier réservé, la carte
  « Cette fonction fait partie de l'offre … » remplace l'écran.
- Paiement (`PAIEMENT_ACTIF=1`) : sur le web, **Stripe Checkout** (`STRIPE_SECRET` ; le prix est créé à chaque achat
  au tarif en vigueur, périodicité comprise, sans rien créer dans Stripe ; `STRIPE_PRIX`, facultatif, fixe un prix Stripe
  existant pour un palier dont le tarif n'a pas été changé dans l'Atelier ; webhook
  `APP_URL/api/offre/stripe` signé par `STRIPE_WEBHOOK_SECRET`, événements `checkout.session.completed` et
  `customer.subscription.*`) et le portail Stripe pour résilier ; dans l'app mobile, **RevenueCat** (achats App Store et
  Google Play, obligatoires pour un abonnement numérique sur mobile) : extension `@revenuecat/purchases-capacitor`, un
  « entitlement » et un « offering » par palier, nommés comme le palier (`premium`), un paquet par période :
  `$rc_weekly`, `$rc_monthly`, `$rc_three_month`, `$rc_six_month`, `$rc_annual` (le prix affiché sur mobile est celui du
  store, lu dans le paquet ; un prix changé dans l'Atelier se reporte à la main dans App Store Connect et la Play Console), webhook `APP_URL/api/offre/revenuecat` avec l'en-tête Authorization = `REVENUECAT_WEBHOOK_CLE`. Le bouton
  « Restaurer mes achats » est présent sur mobile. Un abonnement pris sur un support vaut sur les autres (même compte).

### 17.4 La publicité

- Un seul format dans toutes les apps : **un bandeau en bas de l'écran**, au-dessus des onglets, pour les paliers
  `pub: true` seulement. Jamais d'interstitiel, de vidéo imposée ni de pub dans le contenu.
- Jamais sur les écrans du socle (connexion, inscription, mot de passe, compte, abonnement, dépannage), ni pour admin ou
  vip, ni sur un écran déclaré `pub: false`. Le bandeau porte la mention « Pub » et le lien « Retirer la pub » vers
  l'écran Abonnement.
- `PUB_ACTIVE=0` (défaut) : aucune pub. `PUB_ACTIVE=1` sur le web : bandeau « maison » qui présente l'offre payante
  (aucune régie, aucun traceur, pas de bandeau cookies supplémentaire). Dans l'app mobile avec `ADMOB_BANNIERE_ANDROID` /
  `ADMOB_BANNIERE_IOS` : bannière AdMob adaptative (extension `@capacitor-community/admob`), précédée du formulaire de
  consentement de Google (UMP), obligatoire en Europe.

### 17.5 Mise en route, dans l'ordre

1. Version 1 : `PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`. L'offre est déclarée, l'écran Abonnement affiche « Bientôt
   disponible », les comptes vip et les abonnements offerts marchent déjà.
2. Pub : `PUB_ACTIVE=1` (bandeau maison sur le web) ; puis, avec l'app mobile et un compte AdMob, les identifiants
   `ADMOB_BANNIERE_*`.
3. Paiement : compte Stripe (web) et/ou comptes développeur Apple et Google + RevenueCat (mobile), variables ci-dessus,
   puis `PAIEMENT_ACTIF=1`. L'Atelier signale dans « État » une variable de paiement manquante.

## 18. Publier sur Google Play et l'App Store

Tout ce que les deux stores demandent se prépare **avec l'app**, à partir d'une seule fiche : `store/store.json`.
Claude la remplit en même temps que l'app (textes, catégorie, données collectées, captures à faire) ; tu complètes les
⟦…⟧ (éditeur, adresse en ligne, contact) et tu relis. Les outils produisent le reste. L'app mobile elle-même (projet
Capacitor, icône de l'app, signature, build) se fait dans l'Atelier › Mes apps › App mobile.

### 18.1 Ce que le socle fournit

- **Suppression du compte depuis l'app** (§ 10) : App Store 5.1.1(v), Google Play « Suppression de compte ».
- **Pages publiques**, servies par l'app sans compte, avec les liens « Aide et contact · Confidentialité · Conditions
  d'utilisation » en bas des écrans Compte et Abonnement (sur iPhone, les conditions d'un abonnement sont le CLUF
  standard d'Apple) : `/confidentialite.html`, `/support.html`, `/suppression-compte.html`, `/conditions.html`.
- **Journal purgé** après `JOURNAL_MOIS` mois : la durée annoncée dans la politique de confidentialité est tenue.

### 18.2 `store/store.json`

| Clé | Contenu | Limite |
| --- | --- | --- |
| `identifiant` | Nom du paquet / Bundle ID, domaine inversé (`fr.techview.monapp`), le même que dans l'Atelier › App mobile ; ne change plus une fois publié | |
| `nom` | Nom sur les deux stores | 30 caractères |
| `sousTitre` | Sous-titre App Store | 30 |
| `descriptionCourte` | Description courte Google Play | 80 |
| `description` | Description complète (les deux stores) ; ne cite ni Android ni iPhone | 4000 |
| `motsCles` | Mots-clés App Store (liste), sans répéter le nom | 100 octets en tout |
| `textePromo`, `nouveautes` | Texte promotionnel App Store ; notes de version | 170 ; 500 |
| `categorie`, `categorie2` | Clé commune, traduite pour chaque store : `productivite`, `entreprise`, `finance`, `sante-forme`, `medical`, `style-de-vie`, `education`, `outils`, `cuisine`, `shopping`, `social`, `communication`, `voyage`, `sport`, `divertissement`, `actualites`, `photo`, `musique`, `navigation`, `livres`, `reference`, `meteo`, `maison`, `parents`, `auto`, `beaute`, `evenements`, `art-design` | |
| `appareils` | `iphone-ipad` (captures iPad et tablette exigées) ou `iphone` | |
| `editeur` | Nom, e-mail, site, téléphone, adresse, pays : fiche des stores, pages publiques, statut de commerçant (UE) | |
| `urls.app` | Adresse en ligne de l'app, **https** : les adresses des pages publiques en découlent | |
| `soustraitants` | Hébergeur, envoi d'e-mails… (Stripe, RevenueCat et AdMob sont ajoutés d'office selon l'offre) | |
| `public` | `age` : `tous`, `13+`, `16+` ou `18+` ; `enfants` | |
| `contenu` | `true` / `false` pour chaque question des classifications : `violence`, `peur`, `sexe`, `langage`, `drogues`, `jeuxArgent`, `medical`, `contenusPartages`, `messagerie`, `positionPartagee`, `navigateurWeb` | |
| `donnees` | Données que **l'app** collecte en plus du compte : `{ type, pourquoi, finalites, facultatif, conservation, partage }` (ci-dessous) | |
| `pub` | `admob` : `true` si l'app mobile affichera AdMob ; `personnalisee` : `false` (sinon autorisation de suivi ATT à ajouter) | |
| `revue` | `compteDemo` (identifiant, **jamais le mot de passe**), `notes` pour les équipes de revue, `contact` | notes : 4000 |
| `captures` | `offre` du compte de démo, `donnees` (appels d'API qui créent l'exemple), `ecrans` (2 à 8 : `route`, `legende`, `compte: "gratuit"`) | 8 écrans |
| `journalMois` | Si `JOURNAL_MOIS` n'est pas 12 | |

**Données** — `type` parmi `nom`, `email`, `telephone`, `adresse`, `identifiant`, `infosPerso`, `sensibles`, `finances`,
`paiement`, `achats`, `sante`, `forme`, `messages`, `photos`, `videos`, `audio`, `fichiers`, `agenda`, `contacts`,
`contenu`, `recherches`, `interactions`, `positionPrecise`, `positionApprox`, `plantages`, `performances`, `idAppareil` ;
`finalites` parmi `fonctionnement`, `compte`, `securite`, `analyse`, `communications`, `personnalisation`, `publicite`.
L'outil les traduit dans les catégories de « Sécurité des données » (Google) et de « Confidentialité de l'app » (Apple).
Le socle ajoute de lui-même l'e-mail, le nom et l'identifiant du compte, l'historique des achats (offre payante) et
l'identifiant publicitaire (AdMob). Chaque table de `app.rgpd` doit se retrouver dans `donnees` (règle 28).
`partage` ne liste que les tiers qui reçoivent des données **pour leur propre usage** (pas les sous-traitants).

**Captures** — le compte de démo est créé à l'offre `captures.offre`, puis chaque élément de `captures.donnees` est
envoyé à l'API de l'app avec sa session : `{ "garder": "c1", "methode": "POST", "chemin": "/api/clients", "corps": {…} }`.
`{{c1.client.id}}` reprend une valeur d'une réponse gardée, `{{jour-3}}` donne une date (aaaa-mm-jj, `{{jour+7}}`
aussi). Des données d'exemple réalistes, **sans marque connue** (Apple refuse les marques des autres dans les captures,
règle 5.2), et un écran `#/abonnement` avec `"compte": "gratuit"` quand l'app vend un abonnement (Apple demande la
capture de l'écran d'achat).

### 18.3 Les outils

| Commande | Ce qu'elle fait |
| --- | --- |
| `node outils/store-app.js` | Génère `store/LISEZMOI.md`, `PUBLIER.md` (la liste complète : comptes, mise en ligne, app mobile, envois), `GOOGLE-PLAY.md` et `APP-STORE.md` (chaque champ des deux consoles, dans leur ordre, textes prêts à copier avec leur compteur), et les pages publiques. Rien d'autre ne se modifie à la main : chaque fichier porte l'empreinte de ce qui l'a produit |
| `node outils/store-visuels.js postgres://…/postgres` | Sur un PostgreSQL **de test** : base jetable, app lancée, compte de démo et données d'exemple, puis `store/visuels/` : icône 512 et bannière 1024 × 500 (Play), icône 1024 sans transparence (App Store), captures iPhone 6,9" (1320 × 2868), iPad 13" (2064 × 2752), téléphone Android (1080 × 1920) et tablette (1600 × 2560), avec la légende et l'univers de l'app (`--brut` : sans cadre). Demande Playwright (`npm install --no-save playwright && npx playwright install chromium`) ; `--sans-captures` : icônes et bannière seules |
| `node outils/verifier-app.js` | Règles 27 à 30 (§ 13.1) |

### 18.4 Ce que l'outil déclare pour toi (à relire)

- **Google Play** : accès à l'app (compte de démo), annonces, classification IARC (PEGI 3 attendu si tout est `false`),
  public cible, sécurité des données (chiffrement en transit, suppression possible, URL de suppression), déclarations
  santé et fonctionnalités financières, identifiant publicitaire, fiche (textes, visuels), catégorie et contact,
  abonnements (`<palier>_hebdo`, `<palier>_mensuel`, `<palier>_trimestriel`, `<palier>_semestriel`, `<palier>_annuel`,
  selon les périodes proposées), test fermé de 12 testeurs pendant 14 jours pour un compte personnel.
- **App Store** : Bundle ID, informations (sous-titre, catégories, droits sur le contenu, statut de commerçant DSA),
  classification par âge (4+ attendu si tout est `false`), prix, confidentialité de l'app (types, usages, liés à
  l'identité, suivi), fiche de la version (captures, texte promotionnel, description avec les liens obligatoires des
  abonnements, mots-clés, URL d'assistance, copyright), informations de revue et remarques, abonnements
  (`<identifiant>.<palier>.mensuel`) avec les droits RevenueCat aux ids des paliers.

Ces textes décrivent ce que fait le socle et ce que dit `store.json` : si l'app ajoute un service tiers (mesure
d'audience, rapport de plantage, carte…), il se déclare dans `donnees` et `soustraitants`. La politique de
confidentialité et les conditions sont des modèles sérieux, pas un avis juridique : à faire relire pour une app sensible.

## 19. Historique des versions du kit

### 1.7.0 — périodes d'abonnement et prix modifiables depuis l'Atelier (Atelier v1.43)

Périodes **semaine, mois, trimestre, semestre, an** : `prix: { semaine: 4 }` suffit (au moins une période ; § 17.3).
`app.offre.libellesLimites` (§ 17.3) : l'écran Abonnement affiche « 6 étapes par parcours au maximum » au lieu de la clé
brute. `outils/store-visuels.js` lance l'app avec `QUESTION_SECRETE=0` : en 1.6.1, toutes les captures montraient l'écran
« Ta question secrète » du compte de démo au lieu des écrans de l'app (relancer l'outil si les captures datent de 1.6.1).
Prix, périodes et jours d'essai de chaque palier payant se changent depuis l'Atelier (Gestion › « Offre et prix ») et
s'appliquent à chaud : `GET|PUT /api/admin/offre`, gardés dans `reglages` (clé `offre_tarifs`), journalisés. Le paiement
Stripe crée le prix au tarif en vigueur à chaque achat (`STRIPE_PRIX` devient facultatif) ; RevenueCat : paquets
`$rc_weekly`, `$rc_three_month`, `$rc_six_month` en plus, période lue dans l'identifiant du produit, prix des stores
affiché sur mobile. Migration `noyau/migrations/0005_periodes.sql` (`abonnements.periode`). Écran Abonnement : bascule des
périodes proposées. `store-app.js` 1.5.0 : produits des stores par période ; `verifier-app.js` règle 22 ; `recette-app.js`
scénario 37. **Mettre à jour une app 1.6.x** : remplacer `noyau/offre.js`, `noyau/admin.js`, `noyau/empreintes.json`,
`public/noyau.js`, `public/socle.css`, `outils/verifier-app.js`, `outils/recette-app.js`, `outils/store-app.js`,
`outils/store-visuels.js` ;
ajouter `noyau/migrations/0005_periodes.sql` ; `kitAppComplete` à 1.7.0 ; changer `VERSION` dans `public/sw.js` ; relancer
`node outils/store-app.js`. Rien d'obligatoire dans `app/` (`prix: { mois, an }` reste valable) ; ajouter `libellesLimites` si l'offre a des limites.

### 1.6.1 — capteurs, question secrète, écrans sans compte (Atelier v1.41)

Variable du socle `APPAREIL_PERMIS` (§ 10.3) : la position, la caméra en direct et le micro, fermés jusque-là par la
`Permissions-Policy`, s'ouvrent un à un pour l'app seule (jeu de piste, dictée…). Mot de passe oublié sans email par une
**question secrète** (§ 10.4, `QUESTION_SECRETE=1` par défaut) : migration `noyau/migrations/0004_question_secrete.sql`
(colonnes `question_rappel` et `reponse_hash` de `utilisateurs`), routes `/api/moi/question` et `/api/mdp-oublie`, écrans
`#/question-secrete` et `#/mdp-oublie`, lien « Mot de passe oublié ? » sur la connexion. Écrans de l'app en
`role: 'public'` ouverts sans compte (§ 8). `verifier-app.js` : `mdp-oublie` réservée (règle 12) ; `recette-app.js` :
scénarios 35 et 36. **Mettre à jour une app 1.6.0** : remplacer `noyau/http.js`, `noyau/env.js`, `noyau/comptes.js`,
`noyau/empreintes.json`, `public/noyau.js`, `outils/verifier-app.js`, `outils/recette-app.js` ; ajouter
`noyau/migrations/0004_question_secrete.sql` ; `npm run env:exemple` ; `kitAppComplete` à 1.6.1 ; changer `VERSION` dans
`public/sw.js`. Rien à changer dans `app/` (les comptes existants choisiront leur question à leur prochaine connexion).

### 1.6.0 — charte commune (Atelier v1.32)

Une seule charte pour toutes les apps : police Inter (`public/polices/inter.woff2`), grand titre sans barre colorée,
cartes et champs épurés, ombres diffuses, bouton qui flotte, onglets avec icône (`icone` dans `appli.ecran`). Chaque app
choisit une ambiance (gestion, sport, bien-être, famille) et 2 couleurs ; `univers.css` est entièrement calculé par
l'Atelier (dégradés et mode sombre compris). Règle 24 : nouveaux jetons et contrastes du mode sombre ; règle 26 : ambiance connue.
**Mettre à jour une app 1.5.x** : remplacer `public/charte.css`, `public/socle.css`, `public/noyau.js`,
`noyau/empreintes.json`, `outils/verifier-app.js`, `outils/store-app.js` ; ajouter `public/polices/` ; dans `index.html`,
ajouter `<span class="barre-logo"><img src="/icone.svg" alt=""></span>` avant `barre-titre` ; ajouter
`'/polices/inter.woff2'` aux `FICHIERS` de `sw.js` et changer `VERSION` ; régénérer `public/univers.css` et `UNIVERS.md`
dans l'Atelier (fiche de l'app › Nom, logo et charte) ; ajouter `icone` aux onglets de `app-ecrans.js` ; revoir le haut
de l'écran d'accueil selon l'ambiance ; `kitAppComplete` à 1.6.0 ; puis `node outils/store-app.js` et `node outils/verifier-app.js`.

### 1.5.0 — 2026-11-03

Variable du socle `CSP_MEDIAS` (§ 10.2) : origines https d'un stockage objet ajoutées à `connect-src`, `img-src` et
`media-src` de la CSP, pour les envois directs vers S3 / R2 par URL présignée et l'affichage des fichiers depuis le
stockage. Vide par défaut : CSP inchangée. `noyau/http.js` (fonction `cspAvec`) et `noyau/env.js`. Mise à jour d'une
app 1.4.x : remplacer `noyau/http.js`, `noyau/env.js`, `noyau/empreintes.json` ; `npm run env:exemple` ;
`kitAppComplete` à 1.5.0. Rien à changer dans `app/`.

### 1.4.0 — 2026-10-30

Publication sur Google Play et l'App Store (§ 18). Socle : suppression de son compte depuis l'app (écran Compte ›
« Supprimer mon compte », `POST /api/moi/supprimer`), liens « Aide et contact · Confidentialité · Conditions
d'utilisation » en bas des écrans Compte et Abonnement, journal purgé après `JOURNAL_MOIS` mois (12 par défaut). Fiche
`store/store.json` et deux outils : `store-app.js` (dossier `store/` : liste de publication, chaque champ de la Play
Console et d'App Store Connect, sécurité des données, confidentialité de l'app, classifications, notes de revue,
abonnements ; pages publiques `confidentialite`, `support`, `suppression-compte`, `conditions`) et `store-visuels.js`
(icônes, bannière Play, captures aux tailles exactes des deux stores, mises en scène aux couleurs de l'univers).
`verifier-app.js` : règles 27 à 30 ; `recette-app.js` : scénario 34.
Mise à jour d'une app 1.3.x : remplacer `serveur.js`, `noyau/` (dont `empreintes.json`), `public/noyau.js` et `outils/`
par ceux du kit ; `npm run env:exemple` (nouvelle variable `JOURNAL_MOIS`) ; copier `store/store.json` du kit et le
remplir pour l'app ; `node outils/store-app.js` ; `kitAppComplete` à 1.4.0. Rien à changer dans `app/` (vérifier
seulement que chaque table qui pointe vers `utilisateurs` est dans `rgpd` ou en `on delete cascade`).

### 1.3.0 — 2026-10-30

Un univers graphique propre à chaque app (§ 17.1). La charte se sépare en deux : `public/charte.css` (composants communs,
désormais contrôlé par empreinte comme `socle.css`) et `public/univers.css` (jetons propres à l'app : palette complète,
polices des titres et du texte, formes, ombres, barre et boutons en dégradé ou pleins, motif, illustration des écrans
vides, rythme et densité), avec `UNIVERS.md` pour la direction artistique. Couleurs douces par défaut. Socle plus fluide :
entrée des écrans, retour au toucher des boutons, feuilles qui glissent, onglet actif en pastille, illustration dans les
listes vides ; classes `carte-teinte`, `carte-cliquable`, `btn-discret`, `pastille-2`, `pastille-3`, `illustration`.
Règle 24 réécrite (jetons présents, 14 paires de contraste à 4,5:1 y compris dans les dégradés, app colorée, texte à
16 px, animations ≤ 400 ms, aucune ressource externe, ordre des feuilles), règle 25 sur `univers.css`, nouvelle règle 26
(couleurs douces, recommandée). Mise à jour d'une app 1.2.x : remplacer `public/charte.css`, `public/socle.css`,
`noyau/empreintes.json`, `outils/verifier-app.js` ; ajouter `public/univers.css` (généré par l'Atelier : fiche de l'app ›
Discussion « Propose-moi 3 univers », ou Nouvelle app) ; dans `index.html`, `<link rel="stylesheet" href="/univers.css">`
avant `charte.css` et `theme-color` = `--primaire` ; ajouter `/univers.css` aux `FICHIERS` de `sw.js` et changer
`VERSION` ; `kitAppComplete` à 1.3.0. Rien à changer dans `app/`.

### 1.2.1 — 2026-10-26

Écran « Mot de passe » : le premier champ s'appelle toujours « Mot de passe actuel » (il affichait « Mot de passe
provisoire » au premier changement, y compris pour `admin` / `adminadmin`), et un troisième champ « Confirmer le nouveau
mot de passe » est vérifié pendant la saisie et à l'envoi. `POST /api/moi/mdp` accepte `confirmation` (facultatif pour
les fronts séparés et les apps mobiles ; s'il est envoyé, il doit être identique à `nouveau`, sinon 400). Écrans
d'accueil (connexion, inscription, installation, mot de passe imposé) mis en forme : bandeau aux couleurs de l'app avec
le logo et le nom, carte en relief, bouton pleine largeur, bouton « Afficher » dans les champs mot de passe ; uniquement
avec les variables de la charte. Scénario 26 complété. Mise à jour d'une app 1.2.0 : remplacer `noyau/comptes.js`,
`noyau/empreintes.json`, `public/noyau.js`, `public/socle.css`, `outils/recette-app.js`, et `kitAppComplete` à 1.2.1 dans
`package.json` ; rien à changer dans `app/`.

### 1.2 — 2026-10-23

Charte commune des apps (§ 17) : rôles `admin`, `vip` (tous les avantages du palier le plus haut sans payer) et
`utilisateur` fournis par le socle, rôles métier décrits ; offre en paliers (`app.offre`), table `abonnements`
(migration `noyau/migrations/0003_offre.sql`), option `{ palier }` des routes et `offre.limite()`, écran Abonnement,
invitation et bandeau de pub communs, paiement Stripe et RevenueCat par webhooks, AdMob sur mobile ; tout est éteint par
défaut (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`). Contrôles 21 à 25 (rôles, offre, pub et paiement par le socle, charte,
theme-color) et scénarios 28 à 33. Mise à jour d'une app 1.1 : remplacer `serveur.js`, `noyau/` (dont la nouvelle
migration), `public/noyau.js`, `public/socle.css`, `outils/` ; ajouter `offre` et la `description` des rôles dans
`app/app.js`, puis `npm run env:exemple`.

### 1.1 — 2026-10-22

Connexion par jetons pour les fronts séparés et les apps mobiles (§ 10.1) : jeton d'accès signé, jeton de renouvellement à
usage unique (table `jetons`, migration `noyau/migrations/0002_jetons.sql`), routes `/api/jetons`, outils pour les routes de
connexion de l'app. `ORIGINES` accepte `capacitor://localhost`, `null` et `*` (hors production). Corps JSON accepté comme
protection CSRF, option `limite` des routes appliquée, option `mdpProvisoire`, erreurs en `{ erreur, message }`.
Recette : 27 scénarios. Mise à jour d'une app 1.0 : remplacer `serveur.js`, `noyau/` (dont la nouvelle migration),
`outils/` et `noyau/empreintes.json` ; rien à changer dans `app/`.

### 1.0 — 2026-10-22

Première version : socle serveur (variables déclarées, base et migrations automatiques, comptes, sessions, sécurité,
journal), API d'administration pour l'Atelier (état, tableur, comptes, journal, RGPD, sauvegarde, réglages), front PWA
avec écrans de compte et dépannage, exemple « Suivi clients », compte admin par défaut `admin` / `adminadmin` à changer à la première connexion,
`verifier-app.js` (20 règles) et `recette-app.js` (26 scénarios). Testé sur Node 22 et PostgreSQL 16.
