# Mémoires — cadrage avant développement (kit « App complète » 1.6.0)

> Code technique `memoires`. « Transformez la voix de vos aînés en livre imprimé ». À valider avant toute ligne de code.
> Les points **❓** attendent ta décision ; sans réponse, je pars sur ma proposition.
> Kit lu : `atelier-blocs/kits/app-complete/` (kit.json 1.6.0, identique à celui de `atelier-blocs-v1.38.2.zip`), `KIT.md` en
> entier, `modele/app/app.js`, `modele/db/migrations/0001_init.sql`, `modele/public/app-ecrans.js`, plus `noyau/http.js`
> (CSP, micro), `noyau/offre.js` (limites), `public/noyau.js` (écrans sans compte), `outils/verifier-app.js` (règle 23) et
> `atelier-blocs/ab-mobile.js` (extensions de l'app mobile).

## Décision de Guillaume (27/11, 14 h 08)

**L'app est sur le téléphone du proche**, celui qui crée le livre. Il pose les questions au grand-parent **en direct**
(à côté de lui) ou **par message** (SMS, WhatsApp…), et peut **saisir la réponse en texte**. Le grand-parent n'a ni
compte, ni lien, ni app : plus de page « conteur », plus de route publique, plus d'e-mail automatique.

## 0. Points à trancher

| # | Sujet | Constat | Ma proposition |
| --- | --- | --- | --- |
| ❓1 | **Enregistrer la voix en direct** | Le socle envoie `Permissions-Policy: microphone=()` (`noyau/http.js` l. 67) : le micro est bloqué dans le navigateur **et** dans l'app mobile de l'Atelier en mode « distant » (elle affiche les pages du serveur). L'Atelier n'ajoute pas d'extension d'enregistrement à l'app mobile (`ab-mobile.js`, liste fixe). | **La V1 marche tout de suite sans micro**, par 3 façons de répondre : ① **texte** tapé ou **dicté avec le clavier du téléphone** (gratuit, sur tous les téléphones), ② **import d'un audio** : note vocale reçue sur WhatsApp, enregistrement du dictaphone, ③ **enregistrement en direct** dans l'app, qui s'allume tout seul dès que le micro est permis. Pour le permettre : **évolution du kit 1.6.1** (variable `MICRO_WEB=1` qui passe à `microphone=(self)`), dans un fil à part, utile aussi à Réplique. Rien à recoder dans Mémoires ce jour-là. |
| ❓2 | **Poser par message** | Pas d'e-mail ni de lien pour le grand-parent. | Bouton **« Envoyer par message »** sur chaque question : ouvre le partage du téléphone (SMS, WhatsApp, Messenger…) avec la question prête (« Mamie, une question pour notre livre : … »). Quand la réponse arrive, le proche la **colle** (texte) ou **importe** la note vocale. La question passe à « posée le … par message ». Coût : 0 €. |
| ❓3 | **Périmètre de la V1** | Ta V1 : questions, réponse audio, transcription, export PDF. | **V1** = ta liste adaptée (questions posées en direct ou par message, réponses en texte ou en audio) + **banque d'environ 60 questions par thème** + **photos avec légende** (l'accueil « Famille » les met en avant, le livre aussi). **Plus tard** : contributions de la famille, mise en page avancée, commande du livre imprimé. La table `commandes` n'est **pas** créée en V1. |
| ❓4 | **Transcription** (coût) | Elle ne sert que pour les réponses audio. L'API Whisper d'OpenAI coûte ≈ 0,006 $/min ; il y a moins cher. La voix d'une personne âgée est une donnée personnelle. | Code compatible avec toute API au format « Whisper » (3 variables). **Par défaut éteinte** : le proche tape ou dicte le texte en réécoutant. **Je recommande Mistral (Voxtral, France)** ≈ 0,001 $/min, soit **≈ 0,20 € par livre** de 52 réponses audio de 4 min. Alternative à 0 € : palier gratuit de Groq (serveurs aux États-Unis, à déclarer). |
| ❓5 | **Stockage audio et photos** | S3 demande un compte (Cloudflare R2 : 10 Go gratuits, carte bancaire exigée) et une signature maison sans dépendance. | **V1 : fichiers dans la base PostgreSQL** (table `fichiers`). Une base gratuite de 0,5 Go tient **≈ 10 livres tout en audio**, bien plus si beaucoup de réponses sont en texte. Rien à configurer. **Quand l'app grossit** (l'Atelier affiche la taille de la base) : passage à R2. |
| ❓6 | **Export PDF** | Le kit déconseille toute dépendance en plus de `pg` (règle 04). | **PDF fait par le serveur, sans dépendance** (comme la lettre d'Abonnely) : A5, couverture, une histoire par question (question, texte validé, photos liées), puis les autres photos. Le fichier d'impression (polices intégrées, fond perdu) viendra avec la commande imprimée. |
| ❓7 | **Paiement du livre imprimé** | La règle 23 du kit refuse tout appel à `api.stripe.com` dans le code de l'app : le socle ne gère que les abonnements, pas un achat unique. | **Pas de commande intégrée en V1.** L'écran « Commander » explique comment faire imprimer le PDF (≈ 20 à 35 €). Plus tard, **quand l'app rapporte** : évolution du kit (achat unique Stripe) + API Lulu ou imprimeur français. |
| 8 | Rôles métier | ⟦Rôles métier⟧ vide ; le grand-parent n'a pas de compte. | **Aucun rôle métier.** Les contributeurs (plus tard) = une table `membres` par livre, comme dans Baluchon. |
| 9 | Tu ou vous | `UNIVERS.md` tutoie, l'accroche vouvoie. | L'app **tutoie** le proche (UNIVERS.md). Les questions sont écrites comme le proche parle à son grand-parent (« Raconte-moi ton premier métier »). |
| 10 | Noms de colonnes | Ton modèle : `livre`, `question`, `proprietaire`, `audio_url`, `url`, `envoyee_le`. | Convention du kit : `livre_id`, `question_id`, `proprietaire_id`, `audio_id` / `fichier_id` (❓5), `posee_le`. Colonnes ajoutées *en italique* ; `jeton_conteur` disparaît (plus de lien). |
| 11 | Identité | Logo en base64 WebP, `univers.css` et `UNIVERS.md` dans l'annexe. | Je décode le logo au début du développement et produis `icone.svg`, `icone-512/192/180.png` (+ 1024 pour les stores) sur fond `#EDCDB3` ; si le décodage échoue, je te le dis. `univers.css` et `UNIVERS.md` copiés tels quels, `theme-color` `#9D8067`. |

## 1. Modèle de données (V1)

Toutes les tables : `id uuid primary key default gen_random_uuid()`, `cree_le timestamptz not null default now()`,
`modifie_le` + déclencheur `maj_modifie_le` sur les tables modifiables, `comment on` en français, index sur chaque lien.
**Supprimer un compte supprime ses livres et tout ce qu'ils contiennent** (cascade) : la suppression depuis l'app marche.

### `livres`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| proprietaire_id | uuid | oui | | | utilisateurs, cascade | `(proprietaire_id)` | Le proche qui crée le livre |
| *titre* | text (1–100) | oui | | | | | « Les souvenirs de Mamie Jeanne » |
| conteur_nom | text (1–60) | oui | | | | | Prénom ou surnom du grand-parent |
| *rythme* | text check (`hebdo`,`quinzaine`,`libre`) | oui | `hebdo` | | | | Rappel « question de la semaine » ; `libre` = pas de calendrier |
| *debut_le* | date | oui | aujourd'hui | | | | Début du calendrier |
| *fin_prevue_le* | date | non | début + 1 an | | | | Date visée pour le livre (check ≥ début) |
| *archive_le* | timestamptz | non | | | | | Livre retiré (rien n'est effacé) |

### *`banque_questions`* — questions prêtes (lecture seule dans l'app, modifiables par toi dans l'Atelier)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| theme | text check (`enfance`,`jeunesse`,`amour`,`famille`,`travail`,`lieux`,`traditions`,`epoque`,`conseils`) | oui | | | | `(theme, ordre)` | |
| texte | text (1–300) | oui | | **oui** | | (unique) | « Quel est ton plus beau souvenir d'école ? » |
| ordre | integer | oui | 0 | | | | Ordre dans le thème |
| actif | boolean | oui | true | | | | Masquer une question sans l'effacer |

≈ 60 questions insérées par la migration (`on conflict do nothing`).

### `questions`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| livre_id | uuid | oui | | | livres, cascade | `(livre_id, ordre)` | |
| texte | text (1–300) | oui | | | | | Modifiable par le proche |
| *banque_id* | uuid | non | | | banque_questions, set null | `(banque_id)` | Question d'origine (évite les doublons) |
| *ordre* | integer | oui | 0 | | | | Ordre dans le livre et le calendrier |
| *prevue_le* | date | non | | | | `(livre_id, prevue_le)` | Semaine prévue par le rythme ; vide en rythme libre |
| posee_le | timestamptz | non | | | | | Remplace `envoyee_le` : posée en direct ou envoyée par message |
| *canal* | text check (`direct`,`message`) | non | | | | | Comment elle a été posée |
| *archive_le* | timestamptz | non | | | | | Question retirée |

### `reponses`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| question_id | uuid | oui | | | questions, cascade | `(question_id, cree_le)` | Plusieurs réponses possibles (« j'ai oublié quelque chose ») |
| *source* | text check (`texte`,`import`,`enregistrement`) | oui | `texte` | | | | Saisie, audio importé, enregistré dans l'app |
| audio_id | uuid | non | | | fichiers, set null | `(audio_id)` | Remplace `audio_url` (❓5) ; vide pour une réponse en texte |
| *duree_s* | integer ≥ 0 | oui | 0 | | | | Durée de l'audio |
| transcription | text (≤ 20 000) | non | | | | | Le texte de l'histoire (saisi, collé ou transcrit), puis corrigé |
| *transcription_statut* | text check (`aucune`,`en_cours`,`faite`,`echec`) | oui | `aucune` | | | | Pour les réponses audio |
| relue | boolean | oui | false | | | | Le proche a validé le texte : il entre dans le livre |
| *archive_le* | timestamptz | non | | | | | Réponse écartée du livre |

### `photos`
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| livre_id | uuid | oui | | | livres, cascade | `(livre_id, ordre)` | |
| fichier_id | uuid | oui | | | fichiers, cascade | `(fichier_id)` | Remplace `url` (❓5) |
| legende | text (≤ 300) | non | | | | | « Mariage à Quimper, 1962 » |
| *question_id* | uuid | non | | | questions, set null | `(question_id)` | Photo placée à côté d'une histoire |
| *ordre* | integer | oui | 0 | | | | |

### *`fichiers`* — audio et photos stockés en base (❓5)
| Colonne | Type | Oblig. | Défaut | Unique | Lien / on delete | Index | Description |
| --- | --- | --- | --- | --- | --- | --- | --- |
| livre_id | uuid | oui | | | livres, cascade | `(livre_id)` | Pour compter et effacer avec le livre |
| type | text check (`audio`,`photo`) | oui | | | | | |
| mime | text check (`audio/webm`, `audio/mp4`, `audio/aac`, `audio/ogg`, `audio/mpeg`, `audio/wav`, `image/jpeg`) | oui | | | | | Vérifié aussi sur les premiers octets ; les notes vocales WhatsApp (Opus/Ogg) passent |
| taille | integer > 0 | oui | | | | | Octets |
| contenu | bytea | oui | | | | | Masqué dans l'Atelier ; jamais renvoyé dans les listes |

Ta table `commandes` arrivera avec la commande imprimée (❓7), avec `montant numeric(12,2)` à la place de `montant_cts` (§ 9 du kit).

**RGPD** (`app.rgpd`) : `livres` (colonne `proprietaire_id`, action `supprimer` : la cascade emporte questions, réponses,
voix, textes et photos). Conservation : tant que le livre existe ; un livre retiré est effacé au bout de 12 mois (réglage).
Le prénom, la voix et les récits du grand-parent sont confiés par le proche : l'app le rappelle à la création du livre
(« demande-lui son accord ») et la politique de confidentialité le dit.

## 2. Rôles et matrice des droits

Socle : `admin`, `vip`, `utilisateur`. Pas de rôle métier. On ne voit que **ses** livres.

| Action | Utilisateur (propriétaire du livre) | admin (Atelier) | Palier |
| --- | --- | --- | --- |
| Créer un livre | ✅ | ✅ | Gratuit : 1 livre en cours |
| Voir, modifier, retirer son livre ; régler le rythme | ✅ | ✅ | |
| Choisir des questions dans la banque, écrire les siennes, ordonner le calendrier | ✅ | ✅ | |
| Poser une question en direct, ou l'envoyer par message (partage) | ✅ | ✅ | |
| Saisir, dicter ou coller une réponse en texte | ✅ | ✅ | |
| Importer une réponse audio (note vocale, dictaphone) | ✅ | ✅ | (`AUDIO_MINUTES_MAX` par fichier) |
| Enregistrer en direct dans l'app | ✅ dès que le micro est permis (❓1) | ✅ | |
| Écouter, relire, corriger le texte, valider pour le livre | ✅ | ✅ | |
| Transcription automatique d'une réponse audio | ✅ | ✅ | Gratuit : 10 par livre ; Premium : illimitée |
| Ajouter des photos et légendes, les lier à une histoire | ✅ | ✅ | Gratuit : 30 par livre |
| Aperçu du livre, export PDF | ✅ | ✅ | Gratuit : mention « Fait avec Mémoires » en dernière page |
| Commander le livre imprimé | plus tard (❓7) | | |
| Banque de questions, comptes, réglages, données, RGPD | ❌ | ✅ | |
| Bandeau de pub (si `PUB_ACTIVE=1`) | selon son palier (jamais sur l'écran « Poser ») | non | Gratuit seulement |

`vip` = tous les avantages Premium sans payer. Dans l'app, l'admin ne voit que ses propres livres ; le reste se gère depuis l'Atelier.

## 3. Offre

| Palier | Prix TTC | Pub | Limites | Avantages |
| --- | --- | --- | --- | --- |
| Gratuit | 0 € | oui | 1 livre en cours, 10 transcriptions auto par livre, 30 photos par livre | Questions, réponses texte et audio illimitées, relecture, PDF avec la mention « Fait avec Mémoires » |
| Premium | **2,99 € / mois** ou **24,99 € / an** (−30 %), essai 7 jours | non | aucune | Livres illimités, transcription auto illimitée, photos illimitées, PDF sans mention, sans publicité |

Les limites couvrent ce qui coûte (transcription, stockage). L'annuel colle à l'usage (un livre par an, cadeau de Noël ou de
fête des grands-mères). Pub et paiement éteints (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`) jusqu'à ce que tu les allumes.

## 4. Coûts, poste par poste (pour démarrer gratuit)

Hypothèse d'un livre tout en audio : 52 réponses de 4 min ≈ 3,5 h ≈ 50 Mo, plus 30 photos ≈ 9 Mo. En texte, presque rien.

| Poste | Démarrage | Coût quand ça grandit | Inévitable ? |
| --- | --- | --- | --- |
| Hébergement de l'app (Node) | 0 € (offre gratuite) | ≈ 5 à 7 € / mois | oui, au-delà des offres gratuites |
| Base PostgreSQL (données, audio, photos) | 0 € (0,5 Go ≈ 10 livres tout en audio) | ≈ 15 à 20 € / mois pour 10 Go, **ou** audio vers R2 : 0 € jusqu'à 10 Go puis ≈ 0,015 $/Go/mois | le stockage, oui |
| Transcription (❓4) | **0 €** (texte tapé ou dicté) | Mistral ≈ 0,20 € par livre ; Groq : 0 € dans son palier gratuit | non |
| Envoi des questions (❓2) | 0 € (partage SMS / WhatsApp du téléphone) | 0 € | non |
| Export PDF (❓6) | 0 € | 0 € | non |
| Impression (❓7) | 0 € (le client imprime son PDF où il veut) | ≈ 20 à 35 € par livre **payés par le client** + Stripe ≈ 1,5 % + 0,25 € | oui, mais refacturé |
| Stores | 0 € (l'app web s'installe sur le téléphone) | Google 25 $ une fois, Apple 99 $ / an pour l'app mobile | non |

**Total pour démarrer : 0 €.** Premier coût probable : l'hébergement ou la base, vers 10 livres actifs en audio.

## 5. Variables propres à l'app

| Variable | Type | Défaut | Rôle |
| --- | --- | --- | --- |
| `FUSEAU` | texte | `Europe/Paris` | « Question de la semaine » et dates du calendrier |
| `AUDIO_MINUTES_MAX` | entier | `20` | Durée maximale d'un audio importé ou enregistré (≈ 5 Mo) |
| `TRANSCRIPTION_URL` | url | | Adresse de l'API au format Whisper (`…/v1/audio/transcriptions`) ; vide = transcription éteinte |
| `TRANSCRIPTION_CLE` | texte, **secrète** | | Clé de cette API |
| `TRANSCRIPTION_MODELE` | texte | `voxtral-mini-latest` | Nom du modèle (`whisper-large-v3-turbo` chez Groq) |

Réglages partagés (Atelier › Réglages) : `transcription_active` (oui, interrupteur si le coût dérape), `livres_retires_mois`
(12), `message_accueil` (vide). À régler chez l'hébergeur : `INSCRIPTION_OUVERTE=1`, et `MICRO_WEB=1` quand le kit 1.6.1 existe.

## 6. Routes de l'API (toutes avec compte ; aucune route publique)

| Route | Rôle |
| --- | --- |
| `GET /api/livres` · `POST /api/livres` | Mes livres (histoires, à relire, question de la semaine) ; créer (limite `livres`) |
| `GET /api/livres/:id` · `PATCH /api/livres/:id` · `DELETE /api/livres/:id` | Détail ; modifier ; retirer (archive) |
| `GET /api/banque?theme=` | Banque de questions (sans celles déjà dans le livre) |
| `GET /api/livres/:id/questions` · `POST /api/livres/:id/questions` | Calendrier ; ajouter (texte libre ou `banque_ids[]`), semaines calculées par le rythme |
| `PATCH /api/questions/:id` · `DELETE /api/questions/:id` | Texte, ordre, semaine ; retirer |
| `POST /api/questions/:id/posee {canal}` | Marquer posée en direct ou par message |
| `POST /api/questions/:id/reponses` | Nouvelle réponse : `{ texte }` ou `{ audio (base64), mime, duree_s, source }` (25 Mo max) ; transcription lancée si active et dans la limite |
| `GET /api/reponses?livre=&a_relire=1` · `GET /api/reponses/:id` · `PATCH /api/reponses/:id` · `DELETE /api/reponses/:id` | Histoires à relire ; détail ; texte corrigé, `relue` ; écarter |
| `POST /api/reponses/:id/transcrire` | Transcription automatique (limite `transcriptions`) |
| `GET /api/fichiers/:id` | Lecture de l'audio ou d'une photo (propriétaire seulement, plages d'octets pour l'audio) |
| `GET /api/livres/:id/photos` · `POST /api/livres/:id/photos` · `PATCH /api/photos/:id` · `DELETE /api/photos/:id` | Photos (limite `photos`, JPEG réduit par le téléphone, 3 Mo max) |
| `POST /api/livres/:id/pdf` | Mise en page et PDF à télécharger (mention selon le palier) |

Chaque route d'un livre vérifie d'abord qu'il appartient au compte (sinon 404).

## 7. Écrans (onglets : Livres · À relire · Compte)

| Écran | Adresse | Contenu |
| --- | --- | --- |
| **Mes livres** (accueil) | `#/livres` | Grand titre ; `cercles` des grands-parents (photo ou initiales) + « Ajouter » (`ajout`) ; `photos` récentes ; carte « Question de la semaine pour Mamie Jeanne » avec « Poser maintenant » ; carte « 3 histoires à relire » |
| Nouveau livre | `#/livres/nouveau` | Titre, prénom du grand-parent, rythme ; puis choix des premières questions dans la banque |
| **Livre** | `#/livre/:id` | `segments` Questions · Histoires · Photos · Livre ; avancement (`progres` : 12 / 52 histoires) |
| Questions (calendrier) | `#/livre/:id/questions` | Liste par semaine (à poser, posée, répondue), réordonner, modifier ; ajout libre ou depuis la banque |
| Banque de questions | `#/livre/:id/banque` | Thèmes en `segments`, cases à cocher, « Ajouter au calendrier » |
| **Poser une question** (ta vue « Répondre ») | `#/question/:id` | Pensée pour être tenue devant le grand-parent : la question **en très gros**, puis 4 gros boutons : « Enregistrer » (si le micro est permis), « Écrire la réponse » (grand champ, dictée du clavier), « Importer un audio », « Envoyer par message » (partage). Sans pub (`pub: false`) |
| Relire une histoire | `#/histoire/:id` | Lecteur audio (si audio), texte modifiable, « Transcrire automatiquement », « Valider pour le livre », photos liées |
| Photos | `#/livre/:id/photos` | Grille `photos`, ajout (réduite à 1 600 px), légende, lier à une histoire |
| Aperçu du livre | `#/livre/:id/apercu` | Les pages telles qu'elles seront imprimées (histoires validées), « Télécharger le PDF » |
| Commander | `#/livre/:id/commander` | V1 : comment faire imprimer son PDF (format A5, conseils) ; « Commande intégrée bientôt » |
| **À relire** | `#/a-relire` | Toutes les réponses non validées, sur tous mes livres |
| Compte, Abonnement | socle | Inchangés |

## 8. Après la V1 (pour mémoire, rien n'est codé)

- **Enregistrement en direct** : s'allume dès que le kit 1.6.1 (`MICRO_WEB=1`) est en place (❓1).
- **Contributions de la famille** : table `membres` par livre (invitation par lien, comme Baluchon), photos et souvenirs ajoutés par chacun.
- **Commande imprimée** : évolution du kit pour un achat unique Stripe, API Lulu ou imprimeur français, table `commandes`, PDF d'impression, exemplaires tests.
- **Stockage R2** quand la base dépasse quelques Go.

## 9. Livraison prévue

`/mnt/project-files/memoires/` : `memoires-v1.0.0.zip` (app, README, `.env.example`, `atelier-app.json`), `identite/`,
`store/` (fiche remplie, documents, visuels), `captures/`, sorties **« Conforme »** de `verifier-app.js` et `recette-app.js`.
Store : catégorie `style-de-vie` (2ᵉ `livres`), public `tous`, `contenusPartages: false` ; données déclarées : prénom du
grand-parent (`infosPerso`), voix (`audio`), récits (`contenu`), photos (`photos`) ; sous-traitants : hébergeur, et
prestataire de transcription s'il est branché. Restera à toi dans `store.json` : éditeur, adresse en ligne, contact (⟦…⟧).
