# Dozo

« Une dose de mieux par jour. » Chaque matin, une gélule à ouvrir et **un seul mini-défi** de 2 minutes, tiré dans
un catalogue de 226 défis rédigés à la main (8 univers). Le soir, on dit si c'est fait. Un pilulier de la semaine, une
série qui pardonne une pause par semaine, une collection de gélules, la boîte du mois, des cures de 7 et 21 jours et des
tribus qui reçoivent la même dose le même jour. Cadrage : `defi-quotidien/CADRAGE.md` (dossier du projet).

**Pas une app de santé** : des micro-actions du quotidien, sans effort intense ni privation ; « pas aujourd'hui » est
toujours possible.

App construite sur le kit « App complète » **1.6.0** de l'Atelier de Blocs (référence : `KIT.md` du kit). Ambiance
**Bien-être**, couleurs du logo (bleus `#0B53B9` / `#0A69D0`, jaune de la gélule en teinte) : `public/univers.css` et `UNIVERS.md`.

## Démarrer

```bash
npm install
cp .env.example .env     # remplir DATABASE_URL ; DB_CREER_BASE=1 sur ta machine ; INSCRIPTION_OUVERTE=1
npm run vapid            # affiche VAPID_PUBLIQUE et VAPID_PRIVEE à copier dans .env (notifications)
npm start                # crée la base, les tables et le catalogue, puis http://localhost:3000
```

Première connexion : identifiant `admin`, mot de passe `adminadmin`, à remplacer immédiatement.
En production : `INSCRIPTION_OUVERTE=1` (chacun crée son compte), `VAPID_PUBLIQUE`, `VAPID_PRIVEE` et `VAPID_CONTACT`
(notifications ; ne plus changer les clés ensuite). Les notifications web demandent HTTPS. Conseil : garder
`PUB_ACTIVE=0`, une pub casserait le « petit moment pour soi ».

## Tables

Toutes : `id uuid`, `cree_le`, `modifie_le` (déclencheur, sauf tables en ajout seul), clés étrangères indexées, `check`
pour les valeurs fermées, `comment on` en français. Supprimer un compte efface tout en cascade.

| Table | Rôle |
| --- | --- |
| `defis` | Catalogue : `code` stable, `univers` (lien, calme, corps, curiosite, maison, planete, audace, gratitude), `niveau` (1 légère, 2 normale, 3 forte), `texte`, `astuce`, `moment` (tous, semaine, weekend), `cure_id` / `cure_jour` pour les défis d'une cure, `actif` |
| `cures` | Cures de 7 ou 21 jours : anti-écrans, gratitude, maison zen, à deux, confiance |
| `doses` | Une par compte et par jour : défi, `statut` (tiree, acceptee, faite, passee), jokers utilisés, tribu ou cure d'origine, `secours`, ressenti (1 à 4), difficulté (facile, juste, difficile), note, photo souvenir (dans la base, 1,5 Mo max, masquée dans l'Atelier), partage avec la tribu |
| `cures_suivies` | Cure commencée : `debut_le`, terminée ou abandonnée ; une seule en cours par compte |
| `tribus`, `membres_tribu` | Tribus : nom, code d'invitation de 8 caractères, taille max fixée par l'offre du créateur (2 ou 10) ; membres avec leur prénom affiché |
| `tribus_jours` | Dose commune de chaque tribu, tirée par le premier membre qui ouvre sa gélule |
| `reactions` | ❤️ 😂 👏 sur la dose d'un autre membre (une par personne et par dose) |
| `preferences` | Heures du matin et du soir, niveau, univers évités, tribu du jour, notifications, accueil vu |
| `appareils_push` | Navigateurs abonnés aux notifications (adresse et clés masquées) |
| `notifications_envoyees` | Une notification par compte, jour et moment (matin, soir) ; effacées après 60 jours |
| `utilisateurs`, `sessions`, `journal`, `reglages`, `jetons`, `abonnements` | Socle du kit |

Le catalogue est dans `db/migrations/0002_catalogue.sql` (ajout seul). Il se modifie depuis l'Atelier (Données › defis :
corriger un texte, retirer un défi avec `actif = false`) ; pour en ajouter beaucoup, une nouvelle migration `0003_…`.

## Comment la dose est choisie

1. Une **cure** en cours : le défi du jour de la cure.
2. Sinon, une **tribu du jour** choisie : la dose commune de la tribu (5 univers gratuits, dose légère, pour que tout le monde puisse la faire).
3. Sinon un tirage personnel : univers permis par l'offre et non évités, niveau du compte, jour de semaine ou de week-end,
   pas le même univers que la veille, pas un défi déjà eu depuis `jours_sans_repetition` (365) ; si tout est épuisé, les
   contraintes se relâchent une à une.

« Une autre » (joker) fait un nouveau tirage personnel (la dose sort de la tribu) ; pas de joker pendant une cure.
**Série** : jours faits d'affilée ; une pause (« pas aujourd'hui ») par semaine du lundi au dimanche ne la casse pas,
un jour sans dose la casse ; une **gélule de secours** rattrape un des 7 derniers jours. Après 3 doses « faciles »
d'affilée, l'app propose le niveau au-dessus (3 « difficiles » : en dessous).

## Variables propres à l'app

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `VAPID_PUBLIQUE` | | Clé publique des notifications (`npm run vapid`) ; vide = notifications désactivées |
| `VAPID_PRIVEE` | | Clé privée correspondante, secrète |
| `VAPID_CONTACT` | | Contact exigé par les services de notification (`mailto:…`) ; vide = `APP_URL` |
| `NOTIFICATIONS_ACTIVES` | `1` | 0 : aucune notification envoyée (préproduction, tests) |

Réglage (Atelier › Réglages) : `jours_sans_repetition` (365). Toutes les variables : `.env.example`.

## Notifications

Tâche toutes les 5 minutes (`app.demarrage`) : à l'heure du matin choisie par chaque compte, « Ta dose du jour est
prête 💊 » ; à l'heure du soir, un rappel doux si la dose n'est ni faite ni passée. Une seule fois par jour et par
moment, et seulement dans les 3 heures qui suivent l'heure choisie (rien à minuit après une panne). Chiffrement et
signature sans dépendance (`crypto` de Node : VAPID ES256, `aes128gcm`, RFC 8291 et 8292) ; le service worker
(`public/sw.js`) affiche la notification et ouvre l'écran Aujourd'hui au toucher.

## Routes de l'API

Toutes demandent un compte ; **aucune route publique**. Chaque compte ne voit que ses doses, et les doses partagées
des tribus dont il est membre.

| Méthode | Adresse | Rôle |
| --- | --- | --- |
| GET | `/api/aujourdhui` | Dose du jour, semaine, série, jokers, cure en cours, suggestion de niveau |
| POST | `/api/aujourdhui/ouvrir` | Ouvrir la gélule (tire la dose, une seule par jour) |
| POST | `/api/aujourdhui/autre` | Joker (limite `jokers_jour`) |
| POST | `/api/aujourdhui/accepter`, `/passer` | « Je le fais » ; « pas aujourd'hui » |
| POST | `/api/aujourdhui/fait` | C'est fait : ressenti, difficulté, note, photo (base64, limite `photos`), partage |
| GET | `/api/doses?mois=aaaa-mm` | Le mois (Gratuit : mois en cours et précédent, sinon 402), jours rattrapables |
| GET, PUT | `/api/doses/:id` | Une dose ; modifier son souvenir (`photo: null` la retire) |
| GET | `/api/doses/:id/photo` | Photo souvenir (auteur, ou membres de la tribu si partagée) |
| POST | `/api/doses/:id/reaction` | Réagir à la dose d'un membre de sa tribu |
| POST | `/api/secours` | Gélule de secours (limite `secours_30j`, journalisé) |
| GET | `/api/collection`, `/api/bilan?mois=` | Gélules gagnées ; boîte du mois |
| GET | `/api/cures` | Cures et cure en cours |
| POST | `/api/cures/:code/commencer` | **Premium** (`{ palier: 'premium' }`) ; `/api/cures/arreter` |
| GET, POST | `/api/tribus` | Mes tribus ; créer (limite `tribus`, taille `membres_tribu`) |
| POST | `/api/tribus/rejoindre` | Rejoindre avec le code |
| GET, PUT, DELETE | `/api/tribus/:id` | Fil du jour ; prénom / nom (créateur) ; quitter (la dernière personne l'efface) |
| GET, PUT | `/api/preferences` | Réglages (niveau au-dessus de 1 : limite `niveau_max`) |
| POST, DELETE | `/api/push` | Abonner / désabonner un appareil ; `POST /api/push/essai` |
| POST | `/api/demo/historique` | Remplit 5 semaines d'historique du compte connecté, pour les captures des stores et les essais ; **fermée en production** (404) |

## Écrans

Onglets **Aujourd'hui · Pilulier · Tribu · Réglages · Compte**. Bienvenue (3 questions, à la première ouverture),
Aujourd'hui (série, semaine, gélule qui s'ouvre en deux, carte du défi, je le fais / une autre / pas aujourd'hui,
c'est fait avec ressenti, difficulté, note et photo), Pilulier (calendrier du mois, gélule de secours, souvenirs),
Souvenir d'une dose, Collection, Boîte du mois (à partager), Cures, Tribus (créer, rejoindre, fil du jour,
réactions, inviter), Réglages (heures, univers, niveau, tribu du jour, notifications). Écrans Compte, Abonnement et
Dépannage du socle.

## Rôles et matrice des droits

Rôles du socle seulement : `admin`, `vip`, `utilisateur`. **Aucun rôle métier.**

| Action | utilisateur Gratuit | utilisateur Premium | vip | admin |
| --- | --- | --- | --- | --- |
| Ouvrir sa gélule, je le fais, pas aujourd'hui, c'est fait | ✅ | ✅ | ✅ | ✅ |
| Univers | 5 (Lien, Calme, Corps, Curiosité, Chez moi) | les 8 | les 8 | les 8 |
| Niveau de dose | légère | légère, normale, forte | idem Premium | idem Premium |
| Jokers « une autre » | 1 par jour | 3 par jour | 3 | 3 |
| Gélules de secours | 1 par 30 jours | 4 par 30 jours | 4 | 4 |
| Cures de 7 et 21 jours | ❌ → **Premium** | ✅ | ✅ | ✅ |
| Tribus | 1 tribu, duo (2) | 5 tribus, jusqu'à 10 | idem Premium | idem Premium |
| Historique, boîtes du mois | mois en cours et précédent | complet | complet | complet |
| Photos souvenirs | 10 | illimitées | illimitées | illimitées |
| Voir les notes et photos partagées de sa tribu, réagir | ✅ | ✅ | ✅ | ✅ |
| Supprimer son compte et toutes ses données | ✅ | ✅ | ✅ | sauf dernier admin |
| Comptes, réglages, catalogue, RGPD, journal | ❌ | ❌ | ❌ | ✅ (Atelier) |

## Offre

| Palier | Pub | Limites | Prix TTC |
| --- | --- | --- | --- |
| Gratuit | oui (bandeau du socle ; `PUB_ACTIVE=0` par défaut, conseillé) | voir la matrice | 0 € |
| Premium | non | aucune (3 jokers, 4 secours, tribus de 10) | 1,99 €/mois ou 14,99 €/an (−37 %), essai 7 jours |

Paiement éteint (`PAIEMENT_ACTIF=0`) : l'écran Abonnement affiche « Bientôt disponible » ; les comptes vip et les
abonnements offerts depuis l'Atelier marchent déjà.

## Recette

- `node outils/verifier-app.js` : **Conforme** (30 règles ; la 30 rappelle les ⟦…⟧ de `store/store.json` à remplir : éditeur, adresse en ligne, contact de revue).
- `node outils/recette-app.js postgres://…/postgres` : **Conforme** (34 scénarios).
- Essais propres à Dozo (PostgreSQL 16) : tirage, jokers, série et pause, secours, historique limité, tribus (même dose, duo complet, photos et réactions réservées aux membres), VIP (niveau forte, 3 jokers, cures, fin de cure, tribu de 10), notification d'essai et tâche du soir déchiffrées par un faux service push (signature VAPID vérifiée).
- `store/visuels/` : icônes, bannière et 8 captures aux tailles des stores (`node outils/store-visuels.js`).
