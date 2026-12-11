<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: fe6267d213f9ee22 -->
# Chassly sur l'App Store — tout ce qu'il faut saisir

Dans l'ordre d'**App Store Connect** (appstoreconnect.apple.com). Chaque texte est prêt à copier.

## 1. Identifiant de l'app (developer.apple.com › Certificates, Identifiers & Profiles)
Identifiers › + › App IDs › App : Bundle ID **explicite** :
```text
fr.techview.chassly
```
(Xcode le crée tout seul avec la signature automatique ; il doit être le même que dans l'Atelier › App mobile.)
Capacité à cocher : **In-App Purchase** (cochée par défaut).

## 2. Nouvelle app (Apps › +)

| Champ | Réponse |
| --- | --- |
| Plateformes | iOS |
| Nom | Chassly (7 / 30 caractères, unique sur tout l'App Store) |
| Langue principale | Français (France) |
| Identifiant de lot (Bundle ID) | `fr.techview.chassly` |
| UGS (SKU) | `fr.techview.chassly` |
| Accès utilisateur | Accès complet |

## 3. Informations sur l'app

| Champ | Réponse |
| --- | --- |
| Sous-titre | Abonnements sous contrôle (25 / 30 caractères) |
| Catégorie principale | Finance (Finance) |
| Catégorie secondaire | Productivité (Productivity) |
| Droits sur le contenu | « Non, elle ne contient pas, n'affiche pas et n'accède pas à du contenu de tiers » |
| Statut de commerçant (UE, DSA) | **Commerçant** si tu vends ou fais de la pub (c'est le cas) : adresse, téléphone et e-mail ci-dessous seront affichés sur la fiche européenne |
| Coordonnées affichées | ⟦Ton nom ou ta société⟧ · ⟦Adresse postale⟧ · (téléphone) · ⟦contact@ton-domaine.fr⟧ |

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
| Publicité | **Oui** |
| Contrôles parentaux, vérification de l'âge | Non |

Résultat attendu : **4+**.


## 4. Prix et disponibilité
Prix : **Gratuit** (0 €), l'offre payante passe par les abonnements (§ 6). Disponibilité : tous les pays, ou la France seulement si l'app ne vise qu'elle.

## 5. Confidentialité de l'app

URL de la politique de confidentialité :
```text
⟦https://chassly.onrender.com⟧/confidentialite.html
```
« Collectez-vous des données à partir de cette app ? » : **Oui**. Types à cocher, puis pour chacun :

| Catégorie › type | Utilisations | Liée à l'identité | Utilisée pour le suivi (tracking) |
| --- | --- | --- | --- |
| Coordonnées › Adresse e-mail | Fonctionnalité de l’app, Marketing du développeur | Oui | Non |
| Coordonnées › Nom | Fonctionnalité de l’app | Oui | Non |
| Identifiants › ID utilisateur | Fonctionnalité de l’app | Oui | Non |
| Achats › Historique d’achat | Fonctionnalité de l’app | Oui | Non |
| Identifiants › Identifiant de l’appareil | Publicité de tiers | Non | Non |
| Données d’utilisation › Données publicitaires | Publicité de tiers | Non | Non |
| Informations financières › Autres informations financières | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › Autre contenu utilisateur | Fonctionnalité de l’app | Oui | Non |

Rien d'autre : pas de mesure d'audience, de rapport de plantage ni de traceur hors AdMob dans le socle.

## 6. Version iOS 1.0 (fiche de la version)

**Captures d'écran** (`node outils/store-visuels.js`, dossier `store/visuels/app-store/`) :
- iPhone 6,9" : `iphone-6.9/*.png` (1320 × 2868), de 1 à 10. Apple les réduit pour les autres iPhone.
- iPad 13" : `ipad-13/*.png` (2064 × 2752), de 1 à 10 — obligatoires, l'app tourne aussi sur iPad.

**Texte promotionnel** (106 / 170 caractères, modifiable sans nouvelle version)
```text
Découvrez combien vos abonnements vous coûtent vraiment par an, et soyez prévenu avant chaque prélèvement.
```
**Description** (1581 / 4000 caractères)
```text
Simple, rapide, toujours avec vous. Streaming, musique, box, forfait mobile, salle de sport… Chassly rassemble tous vos abonnements et vous montre ce qu'ils vous coûtent vraiment, par mois et par an.

AJOUTEZ VOS ABONNEMENTS EN QUELQUES SECONDES
• Choisissez dans le catalogue des services connus, le prix habituel est déjà rempli
• Ou ajoutez n'importe quel abonnement à la main
• Premium : importez le relevé CSV de votre banque, Chassly repère les prélèvements récurrents

SACHEZ OÙ PART VOTRE ARGENT
• Total mensuel et annuel
• Répartition par catégorie
• Les prochaines échéances et les fins d'essai gratuit

NE PAYEZ PLUS POUR RIEN
• Rappel par e-mail avant chaque prélèvement et chaque fin d'essai
• Lien direct vers la page de résiliation du service
• Premium : lettre de résiliation prête à envoyer, en PDF

GRATUIT OU PREMIUM
L'offre Gratuite suit jusqu'à 8 abonnements, avec un bandeau publicitaire discret. Premium (1,99 € par mois ou 14,99 € par an, 7 jours d'essai) : abonnements illimités, import de relevé, lettre de résiliation, délai de rappel réglable, sans publicité.

VOS DONNÉES
Chassly ne se connecte jamais à votre banque : le relevé importé est lu puis oublié, jamais conservé. Vos données ne sont pas revendues, et vous pouvez supprimer votre compte à tout moment depuis l'app.

Abonnement Premium : renouvelé automatiquement, résiliable à tout moment dans les réglages de votre compte Apple.
Conditions d’utilisation : https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Confidentialité : ⟦https://chassly.onrender.com⟧/confidentialite.html
```
**Mots-clés** (96 / 100 octets, séparés par des virgules, sans espace)
```text
abonnement,budget,dépenses,prélèvement,résiliation,streaming,rappel,essai gratuit,économies
```
**URL d'assistance**
```text
⟦https://chassly.onrender.com⟧/support.html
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
| Nom d'utilisateur | `demo@chassly.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans App Store Connect, **jamais dans ce dossier**) |
| Prénom, nom | ⟦Prénom⟧ ⟦Nom⟧ |
| Téléphone | ⟦+33 6 00 00 00 00⟧ |
| E-mail | ⟦contact@ton-domaine.fr⟧ |

**Remarques** (1112 / 4000 caractères)
```text
Chassly aide à suivre ses abonnements (streaming, box, téléphone, sport…) : coût mensuel et annuel, rappels par e-mail avant chaque prélèvement, liens et lettre de résiliation. L'app ne se connecte à aucune banque : l'import de relevé (Premium) lit un fichier CSV choisi par l'utilisateur. Le compte de démonstration contient déjà des abonnements.

Compte de démonstration : demo@chassly.fr (mot de passe dans le champ prévu).

Suppression du compte : Compte › Supprimer mon compte (mot de passe demandé ; le compte et ses données sont effacés).

Confidentialité, conditions et aide : liens en bas de l’écran Compte et de l’écran Abonnement.

Abonnements : écran Abonnement (Compte › Voir les offres), achetés par les achats intégrés d’Apple (StoreKit, via RevenueCat), avec « Restaurer mes achats » sur le même écran. Le compte de démonstration est à l’offre gratuite : l’achat se teste avec un compte sandbox.

Publicité : bannière Google AdMob en bas de l’écran pour l’offre gratuite, après le formulaire de consentement.

L’app communique avec son serveur en HTTPS ; toutes les fonctions demandent un compte.
```

### Conformité de l'exportation
Déjà répondu dans l'app : `ITSAppUsesNonExemptEncryption = false` (ajouté par l'Atelier, l'app n'utilise que le HTTPS).

## 7. Abonnements (Monétisation › Abonnements)

Un **groupe d'abonnements** « Chassly Premium », puis un abonnement à renouvellement automatique par palier et période.
Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** (webhook : `APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Prix | Essai gratuit | Droit RevenueCat (entitlement) |
| --- | --- | --- | --- | --- |
| Premium mensuel | `fr.techview.chassly.premium.mensuel` | 1,99 € TTC / mois | 7 jours offerts | `premium` |
| Premium annuel | `fr.techview.chassly.premium.annuel` | 14,99 € TTC / an | 7 jours offerts | `premium` |

Pour chacun : durée, prix (palier de prix le plus proche du TTC), nom affiché et description en français, **capture de
l'écran d'achat** (`#/abonnement`, dans les captures iPhone), offre d'introduction si essai gratuit. Le premier
abonnement s'envoie **avec** la première version de l'app (case « Achats intégrés et abonnements » de la version).
Dans l'app, sur iPhone, les liens « Conditions d'utilisation » (CLUF standard d'Apple) et « Confidentialité » sont sous les offres (règle 3.1.2).

## 8. Envoyer pour examen
Ajouter pour examen › Envoyer. Réponse en général sous 24 à 48 heures. Publication manuelle conseillée la première fois.
