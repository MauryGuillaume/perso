<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 787be5e9c960091e -->
# Animauz sur l'App Store — tout ce qu'il faut saisir

Dans l'ordre d'**App Store Connect** (appstoreconnect.apple.com). Chaque texte est prêt à copier.

## 1. Identifiant de l'app (developer.apple.com › Certificates, Identifiers & Profiles)
Identifiers › + › App IDs › App : Bundle ID **explicite** :
```text
fr.techview.animauz
```
(Xcode le crée tout seul avec la signature automatique ; il doit être le même que dans l'Atelier › App mobile.)
Capacité à cocher : **In-App Purchase** (cochée par défaut).

## 2. Nouvelle app (Apps › +)

| Champ | Réponse |
| --- | --- |
| Plateformes | iOS |
| Nom | Animauz (7 / 30 caractères, unique sur tout l'App Store) |
| Langue principale | Français (France) |
| Identifiant de lot (Bundle ID) | `fr.techview.animauz` |
| UGS (SKU) | `fr.techview.animauz` |
| Accès utilisateur | Accès complet |

## 3. Informations sur l'app

| Champ | Réponse |
| --- | --- |
| Sous-titre | Vaccins, soins, poids, rappels (30 / 30 caractères) |
| Catégorie principale | Style de vie (Lifestyle) |
| Catégorie secondaire | Productivité (Productivity) |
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


## 4. Prix et disponibilité
Prix : **Gratuit** (0 €), l'offre payante passe par les abonnements (§ 6). Disponibilité : tous les pays, ou la France seulement si l'app ne vise qu'elle.

## 5. Confidentialité de l'app

URL de la politique de confidentialité :
```text
⟦https://animauz.ton-domaine.fr⟧/confidentialite.html
```
« Collectez-vous des données à partir de cette app ? » : **Oui**. Types à cocher, puis pour chacun :

| Catégorie › type | Utilisations | Liée à l'identité | Utilisée pour le suivi (tracking) |
| --- | --- | --- | --- |
| Coordonnées › Adresse e-mail | Fonctionnalité de l’app | Oui | Non |
| Coordonnées › Nom | Fonctionnalité de l’app | Oui | Non |
| Identifiants › ID utilisateur | Fonctionnalité de l’app | Oui | Non |
| Achats › Historique d’achat | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › Autre contenu utilisateur | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › Autre contenu utilisateur | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › Photos ou vidéos | Fonctionnalité de l’app | Oui | Non |
| Identifiants › Identifiant de l’appareil | Fonctionnalité de l’app, Marketing du développeur | Non | Non |

Rien d'autre : pas de mesure d'audience, de rapport de plantage ni de traceur dans le socle.

## 6. Version iOS 1.0 (fiche de la version)

**Captures d'écran** (`node outils/store-visuels.js`, dossier `store/visuels/app-store/`) :
- iPhone 6,9" : `iphone-6.9/*.png` (1320 × 2868), de 1 à 10. Apple les réduit pour les autres iPhone.
- iPad 13" : `ipad-13/*.png` (2064 × 2752), de 1 à 10 — obligatoires, l'app tourne aussi sur iPad.

**Texte promotionnel** (113 / 170 caractères, modifiable sans nouvelle version)
```text
Plus jamais un rappel de vaccin oublié : Animauz vous prévient avant chaque soin de votre chien ou de votre chat.
```
**Description** (1779 / 4000 caractères)
```text
Animauz : on s’en occupe. Le carnet de santé de votre chien, de votre chat ou de votre NAC, toujours dans votre poche.

Notez chaque vaccin, vermifuge, antiparasitaire ou traitement avec sa périodicité : Animauz calcule la date du prochain soin et vous prévient quelques jours avant, par e-mail et par notification. Fini les rappels de vaccin oubliés.

CE QUE VOUS POUVEZ FAIRE
• Une fiche par animal : espèce, race, date de naissance, numéro de puce ou de tatouage, vétérinaire, habitudes
• Vaccins et traitements avec périodicité : le prochain soin se calcule tout seul
• Rappels par e-mail et notification, le nombre de jours avant que vous choisissez
• Courbe de poids, avec l’écart depuis la dernière pesée
• Ordonnances, factures et analyses rangées par animal (photo ou PDF)
• Une fiche à partager avec la pension ou le pet-sitter, par un simple lien qui expire à la date choisie (Premium)

PAS DE CONSEIL MÉDICAL
Animauz rappelle, votre vétérinaire prescrit : l’app enregistre ce que votre vétérinaire a décidé et vous rappelle les dates. Elle ne donne aucun conseil de santé.

GRATUIT OU PREMIUM
L’offre Gratuite suit 2 animaux et 3 documents, avec la courbe de poids sur 6 mois et un bandeau publicitaire discret. Premium supprime les limites et la publicité, garde tout l’historique du poids et ouvre la fiche à partager.

VOS DONNÉES
Vos données restent les vôtres : elles ne sont jamais revendues, et vous pouvez supprimer votre compte et toutes vos données depuis l’app, à tout moment.

Abonnement Premium : renouvelé automatiquement, résiliable à tout moment dans les réglages de votre compte Apple.
Conditions d’utilisation : https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Confidentialité : ⟦https://animauz.ton-domaine.fr⟧/confidentialite.html
```
**Mots-clés** (91 / 100 octets, séparés par des virgules, sans espace)
```text
chien,chat,vaccin,vermifuge,veterinaire,carnet de sante,animaux,rappel,poids,nac,pet-sitter
```
**URL d'assistance**
```text
⟦https://animauz.ton-domaine.fr⟧/support.html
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
| Nom d'utilisateur | `demo@animauz.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans App Store Connect, **jamais dans ce dossier**) |
| Prénom, nom | ⟦Prénom⟧ ⟦Nom⟧ |
| Téléphone | ⟦+33 6 00 00 00 00⟧ |
| E-mail | ⟦contact@ton-domaine.fr⟧ |

**Remarques** (1280 / 4000 caractères)
```text
Animauz est le carnet de santé des animaux de compagnie : une fiche par animal, les vaccins et traitements avec leur périodicité, des rappels par e-mail et notification, la courbe de poids, les documents (ordonnances, factures) et une fiche à partager temporairement avec un gardien. L'app ne donne aucun conseil médical : elle enregistre ce que le vétérinaire a prescrit et rappelle les dates. Toute l'app demande un compte : utilisez le compte de démonstration ci-dessus, qui contient déjà deux animaux avec leurs soins et leurs pesées. La fiche partagée s'ouvre sans compte par un lien temporaire (écran Partage d'un animal).

Compte de démonstration : demo@animauz.fr (mot de passe dans le champ prévu).

Suppression du compte : Compte › Supprimer mon compte (mot de passe demandé ; le compte et ses données sont effacés).

Confidentialité, conditions et aide : liens en bas de l’écran Compte et de l’écran Abonnement.

Abonnements : écran Abonnement (Compte › Voir les offres), achetés par les achats intégrés d’Apple (StoreKit, via RevenueCat), avec « Restaurer mes achats » sur le même écran. Le compte de démonstration est à l’offre gratuite : l’achat se teste avec un compte sandbox.

L’app communique avec son serveur en HTTPS ; toutes les fonctions demandent un compte.
```

### Conformité de l'exportation
Déjà répondu dans l'app : `ITSAppUsesNonExemptEncryption = false` (ajouté par l'Atelier, l'app n'utilise que le HTTPS).

## 7. Abonnements (Monétisation › Abonnements)

Un **groupe d'abonnements** « Animauz Premium », puis un abonnement à renouvellement automatique par palier et période.
Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** (webhook : `APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Prix | Essai gratuit | Droit RevenueCat (entitlement) |
| --- | --- | --- | --- | --- |
| Premium mensuel | `fr.techview.animauz.premium.mensuel` | 1,99 € TTC / mois | 7 jours offerts | `premium` |
| Premium annuel | `fr.techview.animauz.premium.annuel` | 14,99 € TTC / an | 7 jours offerts | `premium` |

Pour chacun : durée, prix (palier de prix le plus proche du TTC), nom affiché et description en français, **capture de
l'écran d'achat** (`#/abonnement`, dans les captures iPhone), offre d'introduction si essai gratuit. Le premier
abonnement s'envoie **avec** la première version de l'app (case « Achats intégrés et abonnements » de la version).
Dans l'app, sur iPhone, les liens « Conditions d'utilisation » (CLUF standard d'Apple) et « Confidentialité » sont sous les offres (règle 3.1.2).

## 8. Envoyer pour examen
Ajouter pour examen › Envoyer. Réponse en général sous 24 à 48 heures. Publication manuelle conseillée la première fois.
