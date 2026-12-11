<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 4e9f9e90f6e0264c -->
# Escouade sur l'App Store — tout ce qu'il faut saisir

Dans l'ordre d'**App Store Connect** (appstoreconnect.apple.com). Chaque texte est prêt à copier.

## 1. Identifiant de l'app (developer.apple.com › Certificates, Identifiers & Profiles)
Identifiers › + › App IDs › App : Bundle ID **explicite** :
```text
fr.techview.escouade
```
(Xcode le crée tout seul avec la signature automatique ; il doit être le même que dans l'Atelier › App mobile.)
Capacité à cocher : **In-App Purchase** (cochée par défaut).

## 2. Nouvelle app (Apps › +)

| Champ | Réponse |
| --- | --- |
| Plateformes | iOS |
| Nom | Escouade (8 / 30 caractères, unique sur tout l'App Store) |
| Langue principale | Français (France) |
| Identifiant de lot (Bundle ID) | `fr.techview.escouade` |
| UGS (SKU) | `fr.techview.escouade` |
| Accès utilisateur | Accès complet |

## 3. Informations sur l'app

| Champ | Réponse |
| --- | --- |
| Sous-titre | Défis de pas entre proches (26 / 30 caractères) |
| Catégorie principale | Forme et santé (Health & Fitness) |
| Catégorie secondaire | Réseaux sociaux (Social Networking) |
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
⟦https://escouade.onrender.com⟧/confidentialite.html
```
« Collectez-vous des données à partir de cette app ? » : **Oui**. Types à cocher, puis pour chacun :

| Catégorie › type | Utilisations | Liée à l'identité | Utilisée pour le suivi (tracking) |
| --- | --- | --- | --- |
| Coordonnées › Adresse e-mail | Fonctionnalité de l’app | Oui | Non |
| Coordonnées › Nom | Fonctionnalité de l’app | Oui | Non |
| Identifiants › ID utilisateur | Fonctionnalité de l’app | Oui | Non |
| Achats › Historique d’achat | Fonctionnalité de l’app | Oui | Non |
| Santé et forme › Forme physique | Fonctionnalité de l’app | Oui | Non |
| Données d’utilisation › Interaction avec le produit | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › Autre contenu utilisateur | Fonctionnalité de l’app | Oui | Non |
| Identifiants › Identifiant de l’appareil | Marketing du développeur | Non | Non |

Rien d'autre : pas de mesure d'audience, de rapport de plantage ni de traceur dans le socle.

## 6. Version iOS 1.0 (fiche de la version)

**Captures d'écran** (`node outils/store-visuels.js`, dossier `store/visuels/app-store/`) :
- iPhone 6,9" : `iphone-6.9/*.png` (1320 × 2868), de 1 à 10. Apple les réduit pour les autres iPhone.
- iPad 13" : `ipad-13/*.png` (2064 × 2752), de 1 à 10 — obligatoires, l'app tourne aussi sur iPad.

**Texte promotionnel** (108 / 170 caractères, modifiable sans nouvelle version)
```text
Lance un défi de pas à tes proches en 30 secondes : classement du jour, équipes, trophées et encouragements.
```
**Description** (2102 / 4000 caractères)
```text
Escouade transforme la marche en jeu entre proches. Crée un défi en quelques secondes, envoie le lien à ta bande et suivez le classement jour après jour. Vos proches sont votre meilleur entraîneur !

CRÉE TON DÉFI
• Choisis ce qui compte : pas, distance, minutes actives ou régularité (jours où tu atteins ton objectif)
• Fixe l’objectif, la durée (jusqu’à 3 mois) et la règle : le plus haut total gagne, ou tous ceux qui atteignent l’objectif
• Joue en solo ou en équipes
• Invite par un simple lien : tes proches créent leur compte et te rejoignent

SUIS LE CLASSEMENT
• Classement du jour et de toute la période, mis à jour pendant que tu regardes
• Podium, classement des équipes et ta place en un coup d’œil
• Ta série de jours à l’objectif et ta semaine sur l’écran d’accueil

ENCOURAGE TA BANDE
• Envoie un emoji à un participant : 👏 🔥 💪 🏆 😂 🚀
• Le fil du défi rassemble tous les encouragements
• Gagne des trophées : 10 000 pas, séries de 7 et 30 jours, marathon, podium, victoire…

TES PAS, SANS EFFORT
• L’app peut lire tes pas et ta distance du jour depuis les données de santé de ton téléphone, avec ton accord
• Ou saisis-les en un geste
• Des plafonds par jour et un bouton « Signaler » gardent la compétition loyale

DÉFIS DE LA SAISON
Rejoins les défis publics de la saison et mesure-toi à toute la communauté.

GRATUIT
Toutes les fonctions sont gratuites, avec un bandeau publicitaire discret. L’abonnement Premium retire la publicité.

TES DONNÉES
Escouade ne lit que le total de chaque jour (pas, distance, minutes actives) : jamais ta fréquence cardiaque, ta position ni le détail de tes heures. Ces totaux sont hébergés dans l’Union européenne, vus seulement par les participants de tes défis, effacés au bout de 13 mois, et jamais revendus. Tu peux tout effacer, ou supprimer ton compte, depuis l’app.

Abonnement Premium : renouvelé automatiquement, résiliable à tout moment dans les réglages de votre compte Apple.
Conditions d’utilisation : https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Confidentialité : ⟦https://escouade.onrender.com⟧/confidentialite.html
```
**Mots-clés** (79 / 100 octets, séparés par des virgules, sans espace)
```text
pas,podometre,marche,defi,classement,amis,famille,collegues,motivation,trophees
```
**URL d'assistance**
```text
⟦https://escouade.onrender.com⟧/support.html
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
| Nom d'utilisateur | `demo@escouade.app` |
| Mot de passe | celui du compte de démo (saisis-le dans App Store Connect, **jamais dans ce dossier**) |
| Prénom, nom | ⟦Prénom⟧ ⟦Nom⟧ |
| Téléphone | ⟦+33 6 00 00 00 00⟧ |
| E-mail | ⟦contact@ton-domaine.fr⟧ |

**Remarques** (1501 / 4000 caractères)
```text
Escouade permet de lancer des défis de pas entre proches. Toute l’app demande un compte : utilisez le compte de démonstration ci-dessus, qui participe déjà à des défis avec d’autres comptes.

Données de santé : avec l’accord de l’utilisateur (écran Réglages › Données de santé), l’app lit uniquement les totaux quotidiens de pas, de distance et de minutes d’exercice dans HealthKit / Health Connect, pour les classements des défis. Ces données ne servent ni à la publicité, ni au profilage, ne sont jamais vendues, et sont effacées au bout de 13 mois ou sur demande dans l’app. Sans autorisation, l’utilisateur saisit ses pas à la main.

Contenus entre utilisateurs : uniquement un pseudo, un emoji d’avatar et des réactions par emoji (pas de texte libre). Un bouton « Signaler » permet de contester le total d’un participant ; l’équipe le traite.

Compte de démonstration : demo@escouade.app (mot de passe dans le champ prévu).

Suppression du compte : Compte › Supprimer mon compte (mot de passe demandé ; le compte et ses données sont effacés).

Confidentialité, conditions et aide : liens en bas de l’écran Compte et de l’écran Abonnement.

Abonnements : écran Abonnement (Compte › Voir les offres), achetés par les achats intégrés d’Apple (StoreKit, via RevenueCat), avec « Restaurer mes achats » sur le même écran. Le compte de démonstration est à l’offre gratuite : l’achat se teste avec un compte sandbox.

L’app communique avec son serveur en HTTPS ; toutes les fonctions demandent un compte.
```

### Conformité de l'exportation
Déjà répondu dans l'app : `ITSAppUsesNonExemptEncryption = false` (ajouté par l'Atelier, l'app n'utilise que le HTTPS).

## 7. Abonnements (Monétisation › Abonnements)

Un **groupe d'abonnements** « Escouade Premium », puis un abonnement à renouvellement automatique par palier et période.
Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** (webhook : `APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Prix | Essai gratuit | Droit RevenueCat (entitlement) |
| --- | --- | --- | --- | --- |
| Premium mensuel | `fr.techview.escouade.premium.mensuel` | 1,99 € TTC / mois | 7 jours offerts | `premium` |
| Premium annuel | `fr.techview.escouade.premium.annuel` | 14,99 € TTC / an | 7 jours offerts | `premium` |

Pour chacun : durée, prix (palier de prix le plus proche du TTC), nom affiché et description en français, **capture de
l'écran d'achat** (`#/abonnement`, dans les captures iPhone), offre d'introduction si essai gratuit. Le premier
abonnement s'envoie **avec** la première version de l'app (case « Achats intégrés et abonnements » de la version).
Dans l'app, sur iPhone, les liens « Conditions d'utilisation » (CLUF standard d'Apple) et « Confidentialité » sont sous les offres (règle 3.1.2).

## 8. Envoyer pour examen
Ajouter pour examen › Envoyer. Réponse en général sous 24 à 48 heures. Publication manuelle conseillée la première fois.
