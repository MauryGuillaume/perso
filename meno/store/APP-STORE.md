<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 7bad8bb4ce21b6bd -->
# Meno sur l'App Store — tout ce qu'il faut saisir

Dans l'ordre d'**App Store Connect** (appstoreconnect.apple.com). Chaque texte est prêt à copier.

## 1. Identifiant de l'app (developer.apple.com › Certificates, Identifiers & Profiles)
Identifiers › + › App IDs › App : Bundle ID **explicite** :
```text
fr.techview.meno
```
(Xcode le crée tout seul avec la signature automatique ; il doit être le même que dans l'Atelier › App mobile.)
Capacité à cocher : **In-App Purchase** (cochée par défaut).

## 2. Nouvelle app (Apps › +)

| Champ | Réponse |
| --- | --- |
| Plateformes | iOS |
| Nom | Meno (4 / 30 caractères, unique sur tout l'App Store) |
| Langue principale | Français (France) |
| Identifiant de lot (Bundle ID) | `fr.techview.meno` |
| UGS (SKU) | `fr.techview.meno` |
| Accès utilisateur | Accès complet |

## 3. Informations sur l'app

| Champ | Réponse |
| --- | --- |
| Sous-titre | Loups-garous, un rôle chacun (28 / 30 caractères) |
| Catégorie principale | Divertissement (Entertainment) |
| Catégorie secondaire | Style de vie (Lifestyle) |
| Droits sur le contenu | « Non, elle ne contient pas, n'affiche pas et n'accède pas à du contenu de tiers » — ⚠️ à revoir : l'app affiche des contenus publiés par les utilisateurs |
| Statut de commerçant (UE, DSA) | **Commerçant** si tu vends ou fais de la pub (c'est le cas) : adresse, téléphone et e-mail ci-dessous seront affichés sur la fiche européenne |
| Coordonnées affichées | ⟦Ton nom ou ta société⟧ · ⟦Adresse postale (obligatoire pour un compte organisation et pour vendre dans l’UE)⟧ · (téléphone) · ⟦contact@ton-domaine.fr⟧ |

### Classification par âge (Modifier › questionnaire)

| Question | Réponse |
| --- | --- |
| Violence de dessin animé ou fantastique / Violence réaliste | **Oui / Fréquent ou peu fréquent, selon l'app** |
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
⟦https://meno.ton-domaine.fr⟧/confidentialite.html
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

**Texte promotionnel** (155 / 170 caractères, modifiable sans nouvelle version)
```text
Chacun son rôle, chacun son téléphone. Meno mène la partie de loups-garous pour vous : rôles secrets, actions de nuit, votes du jour et récit à voix haute.
```
**Description** (2235 / 4000 caractères)
```text
Le jeu de rôle où tout le monde participe. Meno réinvente les soirées loups-garous : fini le téléphone qui passe de main en main et le meneur qui ne joue jamais. Chaque joueur reçoit son rôle en secret sur son propre téléphone, agit la nuit et vote le jour, pendant que Meno raconte la partie à voix haute.

COMMENT ÇA MARCHE
• Choisissez le nombre de joueurs : Meno propose trois compositions, toujours modifiables
• Vos amis rejoignent avec un code à 4 chiffres ou un QR code, sans compte ni installation
• Chacun découvre son rôle en secret et peut relire à tout moment ce qu'il doit faire
• La nuit, les rôles agissent sur leur téléphone ; le jour, tout le monde débat puis vote avec la liste des participants
• Meno compte les votes, annonce les morts et raconte l'histoire, avec voix et ambiance sonore

PLUS DE 60 RÔLES
Villageois, loups, voyante, sorcière, chasseur, cupidon et des dizaines de rôles plus rares : solitaires, pactes, personnages venus d'autres jeux de rôle du même style. Chaque rôle a sa fiche : son camp, quand il agit et un conseil pour bien le jouer.

À VOTRE RYTHME
• Durée des étapes de nuit, des rôles et des débats réglable
• Capitaine, vote public ou secret, révélation des rôles à la mort : à vous de choisir
• L'hôte peut mettre en pause, prolonger un débat ou passer une étape
• Créez vos propres compositions et vos rôles maison (Premium)

GRATUIT OU PREMIUM
L'offre Gratuite, sans publicité, propose les 8 rôles de base et des parties jusqu'à 8 joueurs. Premium, à 3 € par semaine, ouvre tous les rôles, les parties jusqu'à 30 joueurs, les compositions illimitées, les rôles maison et toutes les ambiances. Seul l'hôte a besoin d'un compte ; les joueurs jouent gratuitement.

VOS DONNÉES
Pas de publicité et aucune donnée revendue. Les joueurs ne donnent qu'un prénom. Leurs traces sont effacées automatiquement au bout de 7 jours, et vous pouvez supprimer votre compte et toutes vos données depuis l'app, à tout moment.

Abonnement Premium : renouvelé automatiquement, résiliable à tout moment dans les réglages de votre compte Apple.
Conditions d’utilisation : https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Confidentialité : ⟦https://meno.ton-domaine.fr⟧/confidentialite.html
```
**Mots-clés** (86 / 100 octets, séparés par des virgules, sans espace)
```text
loup-garou,jeu de rôle,soirée,amis,rôles,vote,bluff,meneur,famille,jeu de société
```
**URL d'assistance**
```text
⟦https://meno.ton-domaine.fr⟧/support.html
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
| Nom d'utilisateur | `⟦demo@ton-domaine.fr⟧` |
| Mot de passe | celui du compte de démo (saisis-le dans App Store Connect, **jamais dans ce dossier**) |
| Prénom, nom | ⟦Prénom⟧ ⟦Nom⟧ |
| Téléphone | ⟦+33 6 00 00 00 00⟧ |
| E-mail | ⟦contact@ton-domaine.fr⟧ |

**Remarques** (1404 / 4000 caractères)
```text
Meno est un jeu de rôle en groupe (type loups-garous) joué en présentiel, chacun sur son téléphone. L'hôte se connecte avec le compte de démonstration (offre Premium), touche « Nouvelle partie », puis les joueurs rejoignent SANS compte avec le code à 4 chiffres, sur la page /jouer.html (ou en scannant le QR code). Il faut au moins 5 joueurs : pour tester seul, ouvrez /jouer.html dans quatre autres navigateurs ou fenêtres privées. L'hôte peut retirer un joueur à tout moment. Il n'y a ni publicité ni messagerie : les échanges se font de vive voix autour de la table. La « violence » est fictive et suggérée (un personnage « meurt » et quitte la partie), sans image. L'abonnement Premium est hebdomadaire (3 € par semaine), sans essai gratuit.

Compte de démonstration : ⟦demo@ton-domaine.fr⟧ (mot de passe dans le champ prévu).

Suppression du compte : Compte › Supprimer mon compte (mot de passe demandé ; le compte et ses données sont effacés).

Confidentialité, conditions et aide : liens en bas de l’écran Compte et de l’écran Abonnement.

Abonnements : écran Abonnement (Compte › Voir les offres), achetés par les achats intégrés d’Apple (StoreKit, via RevenueCat), avec « Restaurer mes achats » sur le même écran. Le compte de démonstration est à l’offre gratuite : l’achat se teste avec un compte sandbox.

L’app communique avec son serveur en HTTPS ; toutes les fonctions demandent un compte.
```

### Conformité de l'exportation
Déjà répondu dans l'app : `ITSAppUsesNonExemptEncryption = false` (ajouté par l'Atelier, l'app n'utilise que le HTTPS).

## 7. Abonnements (Monétisation › Abonnements)

Un **groupe d'abonnements** « Meno Premium », puis un abonnement à renouvellement automatique par palier et période.
Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** (webhook : `APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Durée | Prix | Essai gratuit | Droit RevenueCat (entitlement) · paquet |
| --- | --- | --- | --- | --- | --- |
| Premium hebdo | `fr.techview.meno.premium.hebdo` | 1 semaine | 3,00 € TTC / semaine | — | `premium` · `$rc_weekly` |

Pour chacun : durée, prix (palier de prix le plus proche du TTC), nom affiché et description en français, **capture de
l'écran d'achat** (`#/abonnement`, dans les captures iPhone), offre d'introduction si essai gratuit. Le premier
abonnement s'envoie **avec** la première version de l'app (case « Achats intégrés et abonnements » de la version).
Dans l'app, sur iPhone, les liens « Conditions d'utilisation » (CLUF standard d'Apple) et « Confidentialité » sont sous les offres (règle 3.1.2).

## 8. Envoyer pour examen
Ajouter pour examen › Envoyer. Réponse en général sous 24 à 48 heures. Publication manuelle conseillée la première fois.
