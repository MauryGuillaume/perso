<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: e35576dd8d09ec24 -->
# Dozo sur l'App Store — tout ce qu'il faut saisir

Dans l'ordre d'**App Store Connect** (appstoreconnect.apple.com). Chaque texte est prêt à copier.

## 1. Identifiant de l'app (developer.apple.com › Certificates, Identifiers & Profiles)
Identifiers › + › App IDs › App : Bundle ID **explicite** :
```text
fr.techview.dozo
```
(Xcode le crée tout seul avec la signature automatique ; il doit être le même que dans l'Atelier › App mobile.)
Capacité à cocher : **In-App Purchase** (cochée par défaut).

## 2. Nouvelle app (Apps › +)

| Champ | Réponse |
| --- | --- |
| Plateformes | iOS |
| Nom | Dozo (4 / 30 caractères, unique sur tout l'App Store) |
| Langue principale | Français (France) |
| Identifiant de lot (Bundle ID) | `fr.techview.dozo` |
| UGS (SKU) | `fr.techview.dozo` |
| Accès utilisateur | Accès complet |

## 3. Informations sur l'app

| Champ | Réponse |
| --- | --- |
| Sous-titre | Une dose de mieux par jour (26 / 30 caractères) |
| Catégorie principale | Style de vie (Lifestyle) |
| Catégorie secondaire | Forme et santé (Health & Fitness) |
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
⟦https://dozo.ton-domaine.fr⟧/confidentialite.html
```
« Collectez-vous des données à partir de cette app ? » : **Oui**. Types à cocher, puis pour chacun :

| Catégorie › type | Utilisations | Liée à l'identité | Utilisée pour le suivi (tracking) |
| --- | --- | --- | --- |
| Coordonnées › Adresse e-mail | Fonctionnalité de l’app | Oui | Non |
| Coordonnées › Nom | Fonctionnalité de l’app | Oui | Non |
| Identifiants › ID utilisateur | Fonctionnalité de l’app | Oui | Non |
| Achats › Historique d’achat | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › Autre contenu utilisateur | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › Photos ou vidéos | Fonctionnalité de l’app | Oui | Non |
| Coordonnées › Autres coordonnées | Fonctionnalité de l’app, Personnalisation du produit | Oui | Non |
| Identifiants › Identifiant de l’appareil | Fonctionnalité de l’app, Marketing du développeur | Non | Non |

Rien d'autre : pas de mesure d'audience, de rapport de plantage ni de traceur dans le socle.

## 6. Version iOS 1.0 (fiche de la version)

**Captures d'écran** (`node outils/store-visuels.js`, dossier `store/visuels/app-store/`) :
- iPhone 6,9" : `iphone-6.9/*.png` (1320 × 2868), de 1 à 10. Apple les réduit pour les autres iPhone.
- iPad 13" : `ipad-13/*.png` (2064 × 2752), de 1 à 10 — obligatoires, l'app tourne aussi sur iPad.

**Texte promotionnel** (114 / 170 caractères, modifiable sans nouvelle version)
```text
Chaque jour, une gélule à ouvrir et un mini-défi de 2 minutes. Seul ou en tribu, une dose de mieux, sans pression.
```
**Description** (2366 / 4000 caractères)
```text
Dozo : une dose de mieux par jour.

Chaque matin, une gélule t’attend. Tu la touches, elle s’ouvre, et elle te donne un seul petit défi faisable dans la journée : envoyer un message à quelqu’un que tu n’as pas vu depuis longtemps, boire un verre d’eau au réveil, ranger un tiroir, apprendre un mot dans une autre langue, marcher 5 minutes sans téléphone. Le soir, tu dis si c’est fait. Rien à configurer, rien à planifier : Dozo choisit pour toi.

POURQUOI ÇA MARCHE
• Une seule chose par jour, et toute petite : 2 minutes suffisent
• La surprise donne envie d’ouvrir la gélule
• Une série qui pardonne : une pause par semaine ne la casse pas
• Pas de liste de tâches, pas de culpabilité

CE QUE TU TROUVES DANS DOZO
• Plus de 220 défis rédigés à la main dans 8 univers : Lien, Calme, Corps, Curiosité, Chez moi, Planète, Audace, Gratitude
• Je le fais, une autre (joker) ou pas aujourd’hui : c’est toi qui décides
• Ton pilulier de la semaine et du mois, ta série, tes souvenirs (une note, une photo)
• Une collection de gélules : une par univers, des dorées pour chaque semaine complète, des rares pour un mois entier
• La boîte du mois : ton bilan à partager
• Les tribus : un duo, une famille, des collègues qui reçoivent la même dose le même jour, avec un fil du jour et des réactions
• Une notification le matin quand ta dose est prête, un rappel doux le soir

GRATUIT OU PREMIUM
L’offre Gratuite donne une dose légère par jour dans 5 univers, un joker par jour, une gélule de secours par mois et un duo. Premium ouvre les 8 univers, le choix du niveau (légère, normale, forte), les cures de 7 et 21 jours (anti-écrans, gratitude, maison zen, à deux, confiance), 3 jokers, des tribus jusqu’à 10 personnes, l’historique complet et les photos souvenirs illimitées.

DOUX AVEC TOI
Dozo propose des micro-actions du quotidien, sans effort intense ni privation. Ce n’est pas une app médicale. Tu peux toujours passer une dose.

TES DONNÉES
Tes données restent les tiennes : elles ne sont jamais revendues, et tu peux supprimer ton compte et toutes tes données depuis l’app, à tout moment.

Abonnement Premium : renouvelé automatiquement, résiliable à tout moment dans les réglages de votre compte Apple.
Conditions d’utilisation : https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Confidentialité : ⟦https://dozo.ton-domaine.fr⟧/confidentialite.html
```
**Mots-clés** (91 / 100 octets, séparés par des virgules, sans espace)
```text
habitude,defi,routine,bien-etre,motivation,quotidien,gratitude,micro-habitude,serie,bonheur
```
**URL d'assistance**
```text
⟦https://dozo.ton-domaine.fr⟧/support.html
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
| Nom d'utilisateur | `demo@dozo.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans App Store Connect, **jamais dans ce dossier**) |
| Prénom, nom | ⟦Prénom⟧ ⟦Nom⟧ |
| Téléphone | ⟦+33 6 00 00 00 00⟧ |
| E-mail | ⟦contact@ton-domaine.fr⟧ |

**Remarques** (1363 / 4000 caractères)
```text
Dozo propose chaque jour un mini-défi de bien-être (une « dose ») : l'utilisateur touche une gélule pour la découvrir, puis indique s'il l'a faite. Ce n'est pas une app médicale : les défis sont des micro-actions du quotidien (écrire à un proche, boire un verre d'eau, ranger un tiroir). Toute l'app demande un compte : utilisez le compte de démonstration ci-dessus, qui a déjà cinq semaines d'historique. Écrans : Aujourd'hui (la gélule du jour), Pilulier (calendrier, collection, boîte du mois), Tribu (groupe privé par code d'invitation : la même dose pour tous, notes et photos visibles seulement par les membres), Réglages. Les tribus sont des groupes privés sur invitation, sans messagerie ni contenu public.

Compte de démonstration : demo@dozo.fr (mot de passe dans le champ prévu).

Suppression du compte : Compte › Supprimer mon compte (mot de passe demandé ; le compte et ses données sont effacés).

Confidentialité, conditions et aide : liens en bas de l’écran Compte et de l’écran Abonnement.

Abonnements : écran Abonnement (Compte › Voir les offres), achetés par les achats intégrés d’Apple (StoreKit, via RevenueCat), avec « Restaurer mes achats » sur le même écran. Le compte de démonstration est à l’offre gratuite : l’achat se teste avec un compte sandbox.

L’app communique avec son serveur en HTTPS ; toutes les fonctions demandent un compte.
```

### Conformité de l'exportation
Déjà répondu dans l'app : `ITSAppUsesNonExemptEncryption = false` (ajouté par l'Atelier, l'app n'utilise que le HTTPS).

## 7. Abonnements (Monétisation › Abonnements)

Un **groupe d'abonnements** « Dozo Premium », puis un abonnement à renouvellement automatique par palier et période.
Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** (webhook : `APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Prix | Essai gratuit | Droit RevenueCat (entitlement) |
| --- | --- | --- | --- | --- |
| Premium mensuel | `fr.techview.dozo.premium.mensuel` | 1,99 € TTC / mois | 7 jours offerts | `premium` |
| Premium annuel | `fr.techview.dozo.premium.annuel` | 14,99 € TTC / an | 7 jours offerts | `premium` |

Pour chacun : durée, prix (palier de prix le plus proche du TTC), nom affiché et description en français, **capture de
l'écran d'achat** (`#/abonnement`, dans les captures iPhone), offre d'introduction si essai gratuit. Le premier
abonnement s'envoie **avec** la première version de l'app (case « Achats intégrés et abonnements » de la version).
Dans l'app, sur iPhone, les liens « Conditions d'utilisation » (CLUF standard d'Apple) et « Confidentialité » sont sous les offres (règle 3.1.2).

## 8. Envoyer pour examen
Ajouter pour examen › Envoyer. Réponse en général sous 24 à 48 heures. Publication manuelle conseillée la première fois.
