<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 13b1e1344298c9cc -->
# FlashEvent sur l'App Store — tout ce qu'il faut saisir

Dans l'ordre d'**App Store Connect** (appstoreconnect.apple.com). Chaque texte est prêt à copier.

## 1. Identifiant de l'app (developer.apple.com › Certificates, Identifiers & Profiles)
Identifiers › + › App IDs › App : Bundle ID **explicite** :
```text
fr.techview.flashevent
```
(Xcode le crée tout seul avec la signature automatique ; il doit être le même que dans l'Atelier › App mobile.)
Capacité à cocher : **In-App Purchase** (cochée par défaut).

## 2. Nouvelle app (Apps › +)

| Champ | Réponse |
| --- | --- |
| Plateformes | iOS |
| Nom | FlashEvent (10 / 30 caractères, unique sur tout l'App Store) |
| Langue principale | Français (France) |
| Identifiant de lot (Bundle ID) | `fr.techview.flashevent` |
| UGS (SKU) | `fr.techview.flashevent` |
| Accès utilisateur | Accès complet |

## 3. Informations sur l'app

| Champ | Réponse |
| --- | --- |
| Sous-titre | Les photos de tes invités (25 / 30 caractères) |
| Catégorie principale | Photo et vidéo (Photo & Video) |
| Catégorie secondaire | Style de vie (Lifestyle) |
| Droits sur le contenu | « Non, elle ne contient pas, n'affiche pas et n'accède pas à du contenu de tiers » — ⚠️ à revoir : l'app affiche des contenus publiés par les utilisateurs |
| Statut de commerçant (UE, DSA) | **Commerçant** si tu vends ou fais de la pub (c'est le cas) : adresse, téléphone et e-mail ci-dessous seront affichés sur la fiche européenne |
| Coordonnées affichées | ⟦Ton nom ou ta société⟧ · ⟦Adresse postale (obligatoire pour un compte organisation et pour vendre dans l'UE)⟧ · (téléphone) · ⟦contact@ton-domaine.fr⟧ |

### Classification par âge (Modifier › questionnaire)

| Question | Réponse |
| --- | --- |
| Violence de dessin animé ou fantastique / Violence réaliste | Aucun / Non |
| Thèmes d’horreur ou de peur | Aucun / Non |
| Contenu sexuel ou nudité / Thèmes suggestifs | Aucun / Non |
| Grossièretés ou humour cru | Aucun / Non |
| Consommation ou références à l’alcool, au tabac ou aux drogues | Aucun / Non |
| Jeux de hasard simulés / Jeux d’argent / Concours | Aucun / Non |
| Informations médicales ou thérapeutiques | Aucun / Non |
| Contenu généré par l’utilisateur | **Oui / Fréquent ou peu fréquent, selon l'app** |
| Messagerie et chat | Aucun / Non |
| Accès Web non restreint | Aucun / Non |
| Publicité | Non |
| Contrôles parentaux, vérification de l'âge | Non |

Résultat attendu : calculé par le questionnaire.


## 4. Prix et disponibilité
Prix : **Gratuit** (0 €), l'offre payante passe par les abonnements (§ 6). Disponibilité : tous les pays, ou la France seulement si l'app ne vise qu'elle.

## 5. Confidentialité de l'app

URL de la politique de confidentialité :
```text
⟦https://flashevent.onrender.com⟧/confidentialite.html
```
« Collectez-vous des données à partir de cette app ? » : **Oui**. Types à cocher, puis pour chacun :

| Catégorie › type | Utilisations | Liée à l'identité | Utilisée pour le suivi (tracking) |
| --- | --- | --- | --- |
| Coordonnées › Adresse e-mail | Fonctionnalité de l’app | Oui | Non |
| Coordonnées › Nom | Fonctionnalité de l’app | Oui | Non |
| Identifiants › ID utilisateur | Fonctionnalité de l’app | Oui | Non |
| Achats › Historique d’achat | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › Photos ou vidéos | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › Photos ou vidéos | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › E-mails ou messages texte | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › Autre contenu utilisateur | Fonctionnalité de l’app | Oui | Non |

Rien d'autre : pas de mesure d'audience, de rapport de plantage ni de traceur dans le socle.

## 6. Version iOS 1.0 (fiche de la version)

**Captures d'écran** (`node outils/store-visuels.js`, dossier `store/visuels/app-store/`) :
- iPhone 6,9" : `iphone-6.9/*.png` (1320 × 2868), de 1 à 10. Apple les réduit pour les autres iPhone.
- iPad 13" : `ipad-13/*.png` (2064 × 2752), de 1 à 10 — obligatoires, l'app tourne aussi sur iPad.

**Texte promotionnel** (114 / 170 caractères, modifiable sans nouvelle version)
```text
Pose un QR code sur les tables : les photos de tous tes invités arrivent dans un seul album, en qualité originale.
```
**Description** (1806 / 4000 caractères)
```text
FlashEvent : l'événement en un clin d'œil, toutes les photos en un lieu.

Tu crées ton événement en une minute, tu imprimes la carte avec son QR code et tu la poses sur les tables. Tes invités scannent, choisissent leurs photos et vidéos et les envoient en qualité originale depuis leur téléphone : pas d'application à installer, pas de compte à créer.

CE QUE TU PEUX FAIRE
• Créer un événement : mariage, anniversaire, baptême, voyage entre amis
• Imprimer la carte de table avec le QR code et le code d'accès
• Recevoir les photos en qualité originale, même par dizaines à la fois, avec reprise automatique si le réseau coupe
• Afficher un diaporama en direct sur un écran ou un vidéoprojecteur (Premium)
• Masquer une photo d'un geste, ou tout valider avant publication (Premium)
• Recueillir les mots doux de tes invités dans le livre d'or
• Télécharger tout l'album en un seul fichier ZIP

GRATUIT OU PREMIUM
L'offre Gratuite accueille un événement et jusqu'à 150 photos, gardées un mois, avec un bandeau publicitaire discret. Premium débloque les photos illimitées, les vidéos, le diaporama, la modération avant publication et garde l'album 12 mois. Un événement passé en Premium le reste jusqu'à son expiration.

TES SOUVENIRS RESTENT LES TIENS
L'album est privé : seules les personnes qui ont le code y accèdent. Les photos ne sont jamais revendues ni utilisées pour de la publicité, et l'album est effacé automatiquement à son expiration. Tu peux supprimer ton compte et tous tes albums depuis l'app, à tout moment.

Abonnement Premium : renouvelé automatiquement, résiliable à tout moment dans les réglages de votre compte Apple.
Conditions d’utilisation : https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Confidentialité : ⟦https://flashevent.onrender.com⟧/confidentialite.html
```
**Mots-clés** (87 / 100 octets, séparés par des virgules, sans espace)
```text
mariage,photos,invités,QR code,album,diaporama,anniversaire,baptême,souvenirs,partage
```
**URL d'assistance**
```text
⟦https://flashevent.onrender.com⟧/support.html
```
**URL marketing** (facultatif)
**Copyright**
```text
2026 ⟦Ton nom ou ta société⟧
```
**Build** : celui envoyé depuis Xcode (Product › Archive › Distribute App), visible dans TestFlight 15 à 30 minutes après.

### Informations pour la revue de l'app

| Champ | Réponse |
| --- | --- |
| Connexion requise | **Oui** |
| Nom d'utilisateur | `demo@flashevent.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans App Store Connect, **jamais dans ce dossier**) |
| Prénom, nom | ⟦Prénom⟧ ⟦Nom⟧ |
| Téléphone | ⟦+33 6 00 00 00 00⟧ |
| E-mail | ⟦contact@ton-domaine.fr⟧ |

**Remarques** (1188 / 4000 caractères)
```text
FlashEvent permet à un organisateur (mariage, anniversaire…) de recevoir les photos de ses invités. L'organisateur se connecte avec le compte de démonstration ci-dessus, qui contient déjà un événement. Les invités n'ont pas de compte : ils scannent le QR code de l'événement (écran Événement › carte de table), qui ouvre une page web où ils envoient leurs photos avec le code affiché. Les contenus envoyés sont modérés par l'organisateur (masquer, validation avant publication) et chaque invité peut signaler une photo ou un message.

Compte de démonstration : demo@flashevent.fr (mot de passe dans le champ prévu).

Suppression du compte : Compte › Supprimer mon compte (mot de passe demandé ; le compte et ses données sont effacés).

Confidentialité, conditions et aide : liens en bas de l’écran Compte et de l’écran Abonnement.

Abonnements : écran Abonnement (Compte › Voir les offres), achetés par les achats intégrés d’Apple (StoreKit, via RevenueCat), avec « Restaurer mes achats » sur le même écran. Le compte de démonstration est à l’offre gratuite : l’achat se teste avec un compte sandbox.

L’app communique avec son serveur en HTTPS ; toutes les fonctions demandent un compte.
```

### Conformité de l'exportation
Déjà répondu dans l'app : `ITSAppUsesNonExemptEncryption = false` (ajouté par l'Atelier, l'app n'utilise que le HTTPS).

## 7. Abonnements (Monétisation › Abonnements)

Un **groupe d'abonnements** « FlashEvent Premium », puis un abonnement à renouvellement automatique par palier et période.
Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** (webhook : `APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Prix | Essai gratuit | Droit RevenueCat (entitlement) |
| --- | --- | --- | --- | --- |
| Premium mensuel | `fr.techview.flashevent.premium.mensuel` | 9,99 € TTC / mois | — | `premium` |
| Premium annuel | `fr.techview.flashevent.premium.annuel` | 74,99 € TTC / an | — | `premium` |

Pour chacun : durée, prix (palier de prix le plus proche du TTC), nom affiché et description en français, **capture de
l'écran d'achat** (`#/abonnement`, dans les captures iPhone), offre d'introduction si essai gratuit. Le premier
abonnement s'envoie **avec** la première version de l'app (case « Achats intégrés et abonnements » de la version).
Dans l'app, sur iPhone, les liens « Conditions d'utilisation » (CLUF standard d'Apple) et « Confidentialité » sont sous les offres (règle 3.1.2).

## 8. Envoyer pour examen
Ajouter pour examen › Envoyer. Réponse en général sous 24 à 48 heures. Publication manuelle conseillée la première fois.
