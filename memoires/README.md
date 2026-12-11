# Mémoires

« Transformez la voix de vos aînés en livre imprimé ». Un proche crée un livre, choisit des questions et les pose à un
grand-parent **en direct** (la question s'affiche en très gros sur son téléphone) ou **par message** (SMS, WhatsApp…).
Les réponses sont gardées en **texte** (tapé, dicté, collé) ou en **audio** (note vocale importée, ou enregistrement dans
l'app dès que le kit autorise le micro), relues, illustrées de photos, puis réunies dans un **livre PDF** (format A5).

App construite sur le kit « App complète » 1.6.0 de l'Atelier de Blocs (référence : `KIT.md` du kit). Cadrage validé le
27/11/2026 (`CADRAGE.md` dans le dossier du projet). Le grand-parent n'a ni compte, ni lien, ni app.

## Démarrer

```bash
npm install
cp .env.example .env     # remplir DATABASE_URL ; DB_CREER_BASE=1 sur ta machine
npm start                # crée la base et les tables, puis http://localhost:3000
```

Première connexion : identifiant `admin`, mot de passe `adminadmin`, à remplacer immédiatement.
En ligne : `INSCRIPTION_OUVERTE=1` pour que chacun puisse créer son compte.

## Tables

| Table | Rôle |
| --- | --- |
| `livres` | Un livre par grand-parent : titre, prénom du conteur, rythme du calendrier (`hebdo`, `quinzaine`, `libre`), retiré (`archive_le`) |
| `banque_questions` | 58 questions prêtes en 9 thèmes (enfance, jeunesse, amour, famille, travail, lieux, traditions, époque, conseils), modifiables dans l'Atelier |
| `questions` | Questions d'un livre dans l'ordre, semaine prévue, posée le … en direct ou par message |
| `reponses` | Réponse en texte, audio importé ou enregistré ; texte (saisi ou transcrit), statut de transcription, `relue` = dans le livre |
| `photos` | Photos du livre, légende, histoire à côté de laquelle elles sont placées |
| `fichiers` | Audio et photos **stockés dans la base** (`bytea`, colonne masquée dans l'Atelier), type vérifié sur les premiers octets |
| `utilisateurs`, `sessions`, `journal`, `reglages`, `jetons`, `abonnements` | Socle du kit |

Liens : tout descend du livre en `on delete cascade` ; `livres.proprietaire_id → utilisateurs` en cascade, donc **supprimer
son compte efface ses livres** et tout leur contenu. RGPD (`app.rgpd`) : `livres` par `proprietaire_id`, action `supprimer`.
Un livre retiré est effacé définitivement au bout de `livres_retires_mois` mois (12), par une tâche quotidienne.

## Variables propres à l'app

| Variable | Défaut | Rôle |
| --- | --- | --- |
| `FUSEAU` | `Europe/Paris` | « Question de la semaine » et dates du calendrier |
| `AUDIO_MINUTES_MAX` | `20` | Durée maximale d'un audio ; la taille maximale en découle (≈ 1 Mo par minute) |
| `TRANSCRIPTION_URL` | | API de transcription au format Whisper (`…/v1/audio/transcriptions`) ; vide = transcription éteinte |
| `TRANSCRIPTION_CLE` | | Clé de cette API (**secrète**) |
| `TRANSCRIPTION_MODELE` | `voxtral-mini-latest` | Modèle : `voxtral-mini-latest` (Mistral, France), `whisper-large-v3-turbo` (Groq), `whisper-1` (OpenAI) |

Exemples : Mistral `TRANSCRIPTION_URL=https://api.mistral.ai/v1/audio/transcriptions` ; Groq
`https://api.groq.com/openai/v1/audio/transcriptions`. Le prestataire choisi est à ajouter aux sous-traitants de
`store/store.json` (la voix y est envoyée). Toutes les variables : `.env.example`.

Réglages partagés (Atelier › Réglages) : `transcription_active` (interrupteur général), `livres_retires_mois` (12),
`message_accueil` (phrase sous « Mes livres »).

## Routes de l'API (toutes avec compte, aucune route publique)

| Route | Rôle |
| --- | --- |
| `GET/POST /api/livres` · `GET/PATCH/DELETE /api/livres/:id` | Mes livres (compteurs, question de la semaine, photos récentes) ; créer (limite `livres`) ; modifier ; retirer |
| `GET /api/banque?theme=&livre=` | Banque de questions (sans celles déjà prises dans le livre) |
| `GET/POST /api/livres/:id/questions` | Calendrier ; ajouter (`texte` ou `banque_ids[]`) |
| `GET/PATCH/DELETE /api/questions/:id` · `POST /api/questions/:id/posee` | Détail et réponses ; texte, `deplacer: haut/bas` ; retirer ; posée en direct ou par message |
| `POST /api/questions/:id/reponses` | `{ texte, relue }` ou `{ contenu (base64), duree_s, source: import/enregistrement }` (32 Mo max) |
| `GET /api/reponses?livre=&a_relire=1` · `GET/PATCH/DELETE /api/reponses/:id` | Histoires ; détail ; texte et `relue` ; écarter (l'audio est effacé) |
| `POST /api/reponses/:id/transcrire` | Transcription automatique (limite `transcriptions`) |
| `GET /api/fichiers/:id` | Lecture d'un audio (plages d'octets) ou d'un fichier, propriétaire seulement |
| `GET/POST /api/livres/:id/photos` · `GET /api/photos/:id/image` · `PATCH/DELETE /api/photos/:id` | Photos (limite `photos`, JPEG réduit à 1 600 px par le téléphone) |
| `GET /api/livres/:id/apercu` · `POST /api/livres/:id/pdf` | Aperçu ; PDF A5 généré sans dépendance (`app/pdf.js`) |

Chaque route vérifie que l'objet appartient à un livre du compte, sinon 404.

## Rôles et matrice des droits

Rôles du socle `admin`, `vip`, `utilisateur` ; **aucun rôle métier**. Chacun ne voit que ses livres.

| Action | utilisateur | vip | admin | Palier |
| --- | --- | --- | --- | --- |
| Créer un livre | ✅ | ✅ | ✅ | Gratuit : 1 livre en cours |
| Questions (banque, libres, calendrier), poser en direct ou par message | ✅ | ✅ | ✅ | |
| Réponses en texte, audio importé ou enregistré ; relire, valider | ✅ | ✅ | ✅ | |
| Transcription automatique | ✅ | ✅ | ✅ | Gratuit : 10 par livre |
| Photos et légendes | ✅ | ✅ | ✅ | Gratuit : 30 par livre |
| Aperçu et PDF | ✅ | ✅ (sans mention) | ✅ (sans mention) | Gratuit : mention « Fait avec Mémoires » |
| Comptes, réglages, données, RGPD, banque de questions (Atelier) | ❌ | ❌ | ✅ | |
| Bandeau de pub (`PUB_ACTIVE=1`) | Gratuit seulement, jamais sur « Poser la question » | non | non | |

## Offre

| Palier | Prix TTC | Pub | Limites | Avantages |
| --- | --- | --- | --- | --- |
| Gratuit | 0 € | oui | 1 livre, 10 transcriptions et 30 photos par livre | Questions et réponses illimitées, relecture, PDF |
| Premium | 2,99 € / mois ou 24,99 € / an, essai 7 jours | non | aucune | Livres, transcriptions et photos illimités, PDF sans mention, sans pub |

Pub et paiement éteints (`PUB_ACTIVE=0`, `PAIEMENT_ACTIF=0`) tant qu'ils ne sont pas allumés.

## Ce qui n'est pas dans la V1 (et pourquoi)

- **Enregistrer dans l'app** : le socle envoie `Permissions-Policy: microphone=()`. Le bouton « Enregistrer » apparaît
  tout seul quand le micro est permis (évolution du kit 1.6.1, `MICRO_WEB=1`) ; d'ici là : texte, dictée du clavier, ou
  import d'une note vocale.
- **Commande du livre imprimé** : le kit n'accepte pas de paiement unique (règle 23). L'écran « Commander » explique comment
  faire imprimer le PDF.
- **Contributions de la famille**, **stockage S3/R2** (quand la base dépasse quelques Go).

## Recette

```bash
npm run verifier                                                 # Conforme
npm run recette -- postgres://postgres@localhost:5432/postgres   # Conforme
```

## Stores

`store/store.json` rempli ; `node outils/store-app.js` a généré `store/*.md` et les pages publiques ;
`node outils/store-visuels.js postgres://…` les visuels (`store/visuels/`). À compléter : les ⟦…⟧ de `store.json`
(éditeur, adresse en ligne, contact, hébergeur).
