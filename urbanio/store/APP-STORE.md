<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 23962f3cb64bd288 -->
# Urbanio sur l'App Store — tout ce qu'il faut saisir

Dans l'ordre d'**App Store Connect** (appstoreconnect.apple.com). Chaque texte est prêt à copier.

## 1. Identifiant de l'app (developer.apple.com › Certificates, Identifiers & Profiles)
Identifiers › + › App IDs › App : Bundle ID **explicite** :
```text
fr.techview.urbanio
```
(Xcode le crée tout seul avec la signature automatique ; il doit être le même que dans l'Atelier › App mobile.)
Capacité à cocher : **In-App Purchase** (cochée par défaut).

## 2. Nouvelle app (Apps › +)

| Champ | Réponse |
| --- | --- |
| Plateformes | iOS |
| Nom | Urbanio (7 / 30 caractères, unique sur tout l'App Store) |
| Langue principale | Français (France) |
| Identifiant de lot (Bundle ID) | `fr.techview.urbanio` |
| UGS (SKU) | `fr.techview.urbanio` |
| Accès utilisateur | Accès complet |

## 3. Informations sur l'app

| Champ | Réponse |
| --- | --- |
| Sous-titre | Jeux de piste dans ta ville (27 / 30 caractères) |
| Catégorie principale | Divertissement (Entertainment) |
| Catégorie secondaire | Voyages (Travel) |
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
⚠️ Une app pour les enfants va dans la catégorie Enfants : règles 1.3 et 5.1.4 (pas de pub ni d'analyse tierces).

## 4. Prix et disponibilité
Prix : **Gratuit** (0 €), l'offre payante passe par les abonnements (§ 6). Disponibilité : tous les pays, ou la France seulement si l'app ne vise qu'elle.

## 5. Confidentialité de l'app

URL de la politique de confidentialité :
```text
⟦https://urbanio.ton-domaine.fr⟧/confidentialite.html
```
« Collectez-vous des données à partir de cette app ? » : **Oui**. Types à cocher, puis pour chacun :

| Catégorie › type | Utilisations | Liée à l'identité | Utilisée pour le suivi (tracking) |
| --- | --- | --- | --- |
| Coordonnées › Adresse e-mail | Fonctionnalité de l’app | Oui | Non |
| Coordonnées › Nom | Fonctionnalité de l’app | Oui | Non |
| Identifiants › ID utilisateur | Fonctionnalité de l’app | Oui | Non |
| Achats › Historique d’achat | Fonctionnalité de l’app | Oui | Non |
| Localisation › Localisation précise | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › Photos ou vidéos | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › Autre contenu utilisateur | Fonctionnalité de l’app | Oui | Non |
| Coordonnées › Autres coordonnées | Fonctionnalité de l’app | Oui | Non |
| Données d’utilisation › Interaction avec le produit | Fonctionnalité de l’app | Oui | Non |

Rien d'autre : pas de mesure d'audience, de rapport de plantage ni de traceur dans le socle.

## 6. Version iOS 1.0 (fiche de la version)

**Captures d'écran** (`node outils/store-visuels.js`, dossier `store/visuels/app-store/`) :
- iPhone 6,9" : `iphone-6.9/*.png` (1320 × 2868), de 1 à 10. Apple les réduit pour les autres iPhone.
- iPad 13" : `ipad-13/*.png` (2064 × 2752), de 1 à 10 — obligatoires, l'app tourne aussi sur iPad.

**Texte promotionnel** (102 / 170 caractères, modifiable sans nouvelle version)
```text
Ton quartier devient un jeu : place tes énigmes sur la carte, donne un code aux équipes, c'est parti !
```
**Description** (1738 / 4000 caractères)
```text
Urbanio transforme ta ville en terrain d'aventures. Place des étapes sur la carte, écris tes énigmes, ajoute des indices, puis donne un code aux équipes : la partie commence.

CRÉER EN 30 MINUTES
• Touche la carte pour placer une étape, écris l'énigme et la réponse
• Ajoute jusqu'à 3 indices par étape, payés en points
• Choisis ce que voient les joueurs : le point exact, une zone ou seulement la distance
• Mode anniversaire : 6 étapes prêtes pour les 6–10 ans, un diplôme à imprimer et un lot à réclamer à l'arrivée

JOUER EN ÉQUIPES
• Chaque équipe rejoint la partie avec un code, sans créer de compte
• Le téléphone vérifie la position pour valider l'étape (la position n'est jamais gardée)
• Classement en direct pour l'organisateur et les équipes

PARTAGER
• Chaque parcours a son code : envoie-le à tes amis, ta classe ou ta famille
• Crée des cercles (école, famille, office de tourisme) pour préparer les parcours à plusieurs
• Publie tes plus beaux parcours : les joueurs les notent et peuvent signaler un problème

GRATUIT OU PREMIUM
L'offre Gratuite permet 3 parcours de 6 étapes et des parties à 2 équipes, avec un bandeau publicitaire discret. Premium (5 € par mois ou 45 € par an) ouvre jusqu'à 40 étapes, 20 équipes, la validation par photo et supprime la publicité.

TES DONNÉES
Tes parcours restent les tiens. Les photos des équipes sont effacées après 30 jours, et tu peux supprimer ton compte et tes données depuis l'app, à tout moment.

Abonnement Premium : renouvelé automatiquement, résiliable à tout moment dans les réglages de votre compte Apple.
Conditions d’utilisation : https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Confidentialité : ⟦https://urbanio.ton-domaine.fr⟧/confidentialite.html
```
**Mots-clés** (91 / 100 octets, séparés par des virgules, sans espace)
```text
jeu de piste,chasse au trésor,énigmes,rallye,anniversaire,équipe,balade,quartier,enfants
```
**URL d'assistance**
```text
⟦https://urbanio.ton-domaine.fr⟧/support.html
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
| Nom d'utilisateur | `demo@urbanio.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans App Store Connect, **jamais dans ce dossier**) |
| Prénom, nom | ⟦Prénom⟧ ⟦Nom⟧ |
| Téléphone | ⟦+33 6 00 00 00 00⟧ |
| E-mail | ⟦contact@ton-domaine.fr⟧ |

**Remarques** (1120 / 4000 caractères)
```text
Urbanio permet de créer des jeux de piste sur une carte et d'y jouer en équipes. Connectez-vous avec le compte de démonstration : il contient déjà des parcours et une partie en cours. Pour jouer sans compte : écran d'accueil, « Rejoindre une partie », code affiché dans l'onglet Parties. La validation d'une étape demande la position de l'appareil (seule la distance est conservée). Les parcours publics peuvent être signalés ; un modérateur traite chaque signalement.

Compte de démonstration : demo@urbanio.fr (mot de passe dans le champ prévu).

Suppression du compte : Compte › Supprimer mon compte (mot de passe demandé ; le compte et ses données sont effacés).

Confidentialité, conditions et aide : liens en bas de l’écran Compte et de l’écran Abonnement.

Abonnements : écran Abonnement (Compte › Voir les offres), achetés par les achats intégrés d’Apple (StoreKit, via RevenueCat), avec « Restaurer mes achats » sur le même écran. Le compte de démonstration est à l’offre gratuite : l’achat se teste avec un compte sandbox.

L’app communique avec son serveur en HTTPS ; toutes les fonctions demandent un compte.
```

### Conformité de l'exportation
Déjà répondu dans l'app : `ITSAppUsesNonExemptEncryption = false` (ajouté par l'Atelier, l'app n'utilise que le HTTPS).

## 7. Abonnements (Monétisation › Abonnements)

Un **groupe d'abonnements** « Urbanio Premium », puis un abonnement à renouvellement automatique par palier et période.
Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** (webhook : `APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Durée | Prix | Essai gratuit | Droit RevenueCat (entitlement) · paquet |
| --- | --- | --- | --- | --- | --- |
| Premium mensuel | `fr.techview.urbanio.premium.mensuel` | 1 mois | 5,00 € TTC / mois | 7 jours offerts | `premium` · `$rc_monthly` |
| Premium annuel | `fr.techview.urbanio.premium.annuel` | 1 an | 45,00 € TTC / an | 7 jours offerts | `premium` · `$rc_annual` |

Pour chacun : durée, prix (palier de prix le plus proche du TTC), nom affiché et description en français, **capture de
l'écran d'achat** (`#/abonnement`, dans les captures iPhone), offre d'introduction si essai gratuit. Le premier
abonnement s'envoie **avec** la première version de l'app (case « Achats intégrés et abonnements » de la version).
Dans l'app, sur iPhone, les liens « Conditions d'utilisation » (CLUF standard d'Apple) et « Confidentialité » sont sous les offres (règle 3.1.2).

## 8. Envoyer pour examen
Ajouter pour examen › Envoyer. Réponse en général sous 24 à 48 heures. Publication manuelle conseillée la première fois.
