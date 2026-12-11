<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 22b091c3b7869c25 -->
# Doudouzzz : contes du soir sur l'App Store — tout ce qu'il faut saisir

Dans l'ordre d'**App Store Connect** (appstoreconnect.apple.com). Chaque texte est prêt à copier.

## 1. Identifiant de l'app (developer.apple.com › Certificates, Identifiers & Profiles)
Identifiers › + › App IDs › App : Bundle ID **explicite** :
```text
fr.techview.doudouzzz
```
(Xcode le crée tout seul avec la signature automatique ; il doit être le même que dans l'Atelier › App mobile.)
Capacité à cocher : **In-App Purchase** (cochée par défaut).

## 2. Nouvelle app (Apps › +)

| Champ | Réponse |
| --- | --- |
| Plateformes | iOS |
| Nom | Doudouzzz : contes du soir (26 / 30 caractères, unique sur tout l'App Store) |
| Langue principale | Français (France) |
| Identifiant de lot (Bundle ID) | `fr.techview.doudouzzz` |
| UGS (SKU) | `fr.techview.doudouzzz` |
| Accès utilisateur | Accès complet |

## 3. Informations sur l'app

| Champ | Réponse |
| --- | --- |
| Sous-titre | Son doudou, héros du soir (25 / 30 caractères) |
| Catégorie principale | Style de vie (Lifestyle) |
| Catégorie secondaire | Livres (Books) |
| Droits sur le contenu | « Non, elle ne contient pas, n'affiche pas et n'accède pas à du contenu de tiers » |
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
| Contenu généré par l’utilisateur | Aucun / Non |
| Messagerie et chat | Aucun / Non |
| Accès Web non restreint | Aucun / Non |
| Publicité | Non |
| Contrôles parentaux, vérification de l'âge | Non |

Résultat attendu : **4+**.
⚠️ Une app pour les enfants va dans la catégorie Enfants : règles 1.3 et 5.1.4 (pas de pub ni d'analyse tierces).

## 4. Prix et disponibilité
Prix : **Gratuit** (0 €), l'offre payante passe par les abonnements (§ 6). Disponibilité : tous les pays, ou la France seulement si l'app ne vise qu'elle.

## 5. Confidentialité de l'app

URL de la politique de confidentialité :
```text
⟦https://doudouzzz.onrender.com⟧/confidentialite.html
```
« Collectez-vous des données à partir de cette app ? » : **Oui**. Types à cocher, puis pour chacun :

| Catégorie › type | Utilisations | Liée à l'identité | Utilisée pour le suivi (tracking) |
| --- | --- | --- | --- |
| Coordonnées › Adresse e-mail | Fonctionnalité de l’app | Oui | Non |
| Coordonnées › Nom | Fonctionnalité de l’app | Oui | Non |
| Identifiants › ID utilisateur | Fonctionnalité de l’app | Oui | Non |
| Achats › Historique d’achat | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › Autre contenu utilisateur | Fonctionnalité de l’app | Oui | Non |
| Données d’utilisation › Interaction avec le produit | Fonctionnalité de l’app | Oui | Non |

Rien d'autre : pas de mesure d'audience, de rapport de plantage ni de traceur dans le socle.

## 6. Version iOS 1.0 (fiche de la version)

**Captures d'écran** (`node outils/store-visuels.js`, dossier `store/visuels/app-store/`) :
- iPhone 6,9" : `iphone-6.9/*.png` (1320 × 2868), de 1 à 10. Apple les réduit pour les autres iPhone.
- iPad 13" : `ipad-13/*.png` (2064 × 2752), de 1 à 10 — obligatoires, l'app tourne aussi sur iPad.

**Texte promotionnel** (95 / 170 caractères, modifiable sans nouvelle version)
```text
Ce soir, son doudou devient le héros d'un conte inventé rien que pour lui, lu d'une voix douce.
```
**Description** (1990 / 4000 caractères)
```text
Doudouzzz invente chaque soir un conte unique où ton enfant et son doudou sont les héros. Tu choisis le thème et la durée : l'histoire est écrite en quelques secondes, puis lue d'une voix douce, sur un écran sombre qui ne gêne pas l'endormissement.

LES PETITS SOUCIS DU JOUR
Peur du noir, cauchemar, dispute avec un copain, nouvelle école, grosse colère, jalousie du bébé… Choisis le souci du jour et son émotion : l'histoire aide ton enfant à l'apprivoiser, avec une astuce toute simple qu'il pourra réutiliser.

CE QUE TU PEUX FAIRE
• Créer le héros : son prénom, son âge et le nom de son doudou
• Choisir un thème : forêt enchantée, espace, mer, château, dinosaures…
• Choisir la durée : 3 ou 5 minutes, et 10 ou 15 minutes en Premium
• Écouter l'histoire lue d'une voix douce, avec l'écran nuit tout noir
• Lire toi-même, en grand, avec le mode parent
• Retrouver toutes les histoires et les favoris dans la bibliothèque

SON PRÉNOM RESTE À LA MAISON
Le prénom de ton enfant et celui de son doudou restent sur ton téléphone : ils ne sont jamais envoyés à nos serveurs ni au service d'intelligence artificielle. La bibliothèque est rangée sur ton téléphone, et tu peux l'enregistrer dans un fichier.

GRATUIT OU PREMIUM
L'offre Gratuite donne 2 histoires par semaine de 3 ou 5 minutes, pour un héros, avec un bandeau publicitaire discret jamais affiché pendant la lecture. Premium : histoires illimitées, 10 et 15 minutes, un souci écrit avec tes mots, toute la fratrie, sans publicité.

Les histoires sont écrites par une intelligence artificielle, avec des consignes strictes de douceur ; la date et la source sont indiquées sous chaque histoire. Tu peux supprimer ton compte depuis l'app, à tout moment.

Abonnement Premium : renouvelé automatiquement, résiliable à tout moment dans les réglages de votre compte Apple.
Conditions d’utilisation : https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Confidentialité : ⟦https://doudouzzz.onrender.com⟧/confidentialite.html
```
**Mots-clés** (77 / 100 octets, séparés par des virgules, sans espace)
```text
histoire,conte,coucher,enfant,dormir,lecture,doudou,soir,sommeil,peur du noir
```
**URL d'assistance**
```text
⟦https://doudouzzz.onrender.com⟧/support.html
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
| Nom d'utilisateur | `demo@doudouzzz.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans App Store Connect, **jamais dans ce dossier**) |
| Prénom, nom | ⟦Prénom⟧ ⟦Nom⟧ |
| Téléphone | ⟦+33 6 00 00 00 00⟧ |
| E-mail | ⟦contact@ton-domaine.fr⟧ |

**Remarques** (1234 / 4000 caractères)
```text
Doudouzzz écrit des contes du soir pour les enfants de 3 à 8 ans ; l'app s'adresse aux parents, qui la manipulent. Toute l'app demande un compte : utilisez le compte de démonstration ci-dessus. Créez un héros (prénom, âge, doudou), puis « Une histoire ce soir » : l'histoire s'écrit en une vingtaine de secondes, puis se lit à voix haute (bouton ▶), avec l'écran nuit et le mode parent. Le prénom et la bibliothèque restent sur l'appareil : le service d'IA ne reçoit que le thème, l'âge approximatif et le type de doudou. Si l'IA ne répond pas, un conte écrit à la main est servi.

Compte de démonstration : demo@doudouzzz.fr (mot de passe dans le champ prévu).

Suppression du compte : Compte › Supprimer mon compte (mot de passe demandé ; le compte et ses données sont effacés).

Confidentialité, conditions et aide : liens en bas de l’écran Compte et de l’écran Abonnement.

Abonnements : écran Abonnement (Compte › Voir les offres), achetés par les achats intégrés d’Apple (StoreKit, via RevenueCat), avec « Restaurer mes achats » sur le même écran. Le compte de démonstration est à l’offre gratuite : l’achat se teste avec un compte sandbox.

L’app communique avec son serveur en HTTPS ; toutes les fonctions demandent un compte.
```

### Conformité de l'exportation
Déjà répondu dans l'app : `ITSAppUsesNonExemptEncryption = false` (ajouté par l'Atelier, l'app n'utilise que le HTTPS).

## 7. Abonnements (Monétisation › Abonnements)

Un **groupe d'abonnements** « Doudouzzz : contes du soir Premium », puis un abonnement à renouvellement automatique par palier et période.
Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** (webhook : `APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Prix | Essai gratuit | Droit RevenueCat (entitlement) |
| --- | --- | --- | --- | --- |
| Premium mensuel | `fr.techview.doudouzzz.premium.mensuel` | 5,00 € TTC / mois | 7 jours offerts | `premium` |
| Premium annuel | `fr.techview.doudouzzz.premium.annuel` | 45,00 € TTC / an | 7 jours offerts | `premium` |

Pour chacun : durée, prix (palier de prix le plus proche du TTC), nom affiché et description en français, **capture de
l'écran d'achat** (`#/abonnement`, dans les captures iPhone), offre d'introduction si essai gratuit. Le premier
abonnement s'envoie **avec** la première version de l'app (case « Achats intégrés et abonnements » de la version).
Dans l'app, sur iPhone, les liens « Conditions d'utilisation » (CLUF standard d'Apple) et « Confidentialité » sont sous les offres (règle 3.1.2).

## 8. Envoyer pour examen
Ajouter pour examen › Envoyer. Réponse en général sous 24 à 48 heures. Publication manuelle conseillée la première fois.
