<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 39ad830e4f618f1f -->
# Buzzup sur l'App Store — tout ce qu'il faut saisir

Dans l'ordre d'**App Store Connect** (appstoreconnect.apple.com). Chaque texte est prêt à copier.

## 1. Identifiant de l'app (developer.apple.com › Certificates, Identifiers & Profiles)
Identifiers › + › App IDs › App : Bundle ID **explicite** :
```text
fr.techview.buzzup
```
(Xcode le crée tout seul avec la signature automatique ; il doit être le même que dans l'Atelier › App mobile.)
Capacité à cocher : **In-App Purchase** (cochée par défaut).

## 2. Nouvelle app (Apps › +)

| Champ | Réponse |
| --- | --- |
| Plateformes | iOS |
| Nom | Buzzup (6 / 30 caractères, unique sur tout l'App Store) |
| Langue principale | Français (France) |
| Identifiant de lot (Bundle ID) | `fr.techview.buzzup` |
| UGS (SKU) | `fr.techview.buzzup` |
| Accès utilisateur | Accès complet |

## 3. Informations sur l'app

| Champ | Réponse |
| --- | --- |
| Sous-titre | Quiz en direct entre amis (25 / 30 caractères) |
| Catégorie principale | Divertissement (Entertainment) |
| Catégorie secondaire | Style de vie (Lifestyle) |
| Droits sur le contenu | « Non, elle ne contient pas, n'affiche pas et n'accède pas à du contenu de tiers » — ⚠️ à revoir : l'app affiche des contenus publiés par les utilisateurs |
| Statut de commerçant (UE, DSA) | **Commerçant** si tu vends ou fais de la pub (c'est le cas) : adresse, téléphone et e-mail ci-dessous seront affichés sur la fiche européenne |
| Coordonnées affichées | ⟦Ton nom ou ta société⟧ · ⟦Adresse postale (obligatoire pour un compte organisation et pour vendre dans l’UE)⟧ · (téléphone) · ⟦contact@ton-domaine.fr⟧ |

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
⟦https://buzzup.ton-domaine.fr⟧/confidentialite.html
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

**Texte promotionnel** (148 / 170 caractères, modifiable sans nouvelle version)
```text
Le quiz en direct qui réveille vos soirées. Un code à 4 chiffres, des questions en direct, un podium animé : la soirée quiz commence en 10 secondes.
```
**Description** (2046 / 4000 caractères)
```text
Le quiz en direct qui réveille vos soirées. Buzzup transforme n'importe quelle soirée en jeu télé. Tu lances une partie, tes amis rejoignent avec un code à 4 chiffres sur leur téléphone, sans rien installer ni créer de compte, et les questions arrivent en direct pour tout le monde.

COMMENT ÇA MARCHE
• Choisis un thème, la difficulté et le nombre de questions
• Affiche le code ou le QR code : chacun rejoint avec un pseudo et un avatar
• Les questions s'affichent en même temps chez tous les joueurs, avec un chrono
• Plus on répond vite, plus on gagne de points
• Le classement s'anime après chaque question, jusqu'au podium final

POUR VARIER LES PLAISIRS
• Jouez en équipes, de 2 à 4, avec le score moyen de chaque équipe
• Passez en mode buzzer : le premier qui buzze répond, gare aux erreurs
• Rejouez en un geste avec les mêmes joueurs
• Partagez l'image du podium à la fin de la partie

10 THÈMES, 3 000 QUESTIONS
Culture générale, Cinéma, Musique, Séries TV, Animé et manga, Sport, Histoire et Géographie, Jeux vidéo, People et Mode : 300 questions par thème, de facile à difficile, revues et enrichies régulièrement.

GRATUIT OU PREMIUM
L'offre Gratuite, sans publicité, donne accès à 3 thèmes (Culture générale, Cinéma, Musique) avec un échantillon de 50 questions et des parties de 10 questions. Premium ouvre les 10 thèmes et leurs 3 000 questions, des parties jusqu'à 30 questions et la création de vos propres quiz. Seul l'organisateur de la partie a besoin d'un compte ; les joueurs jouent gratuitement.

VOS DONNÉES
Pas de publicité et aucune donnée revendue. Les joueurs ne donnent qu'un pseudo. Les parties sont effacées automatiquement au bout de 90 jours, et vous pouvez supprimer votre compte et toutes vos données depuis l'app, à tout moment.

Abonnement Premium : renouvelé automatiquement, résiliable à tout moment dans les réglages de votre compte Apple.
Conditions d’utilisation : https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Confidentialité : ⟦https://buzzup.ton-domaine.fr⟧/confidentialite.html
```
**Mots-clés** (84 / 100 octets, séparés par des virgules, sans espace)
```text
quiz,jeu,soirée,amis,buzzer,culture générale,questions,équipe,famille,blind test
```
**URL d'assistance**
```text
⟦https://buzzup.ton-domaine.fr⟧/support.html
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

**Remarques** (1283 / 4000 caractères)
```text
Buzzup est un jeu de quiz en direct. L'organisateur se connecte avec le compte de démonstration (offre Premium), lance une partie depuis l'Accueil, puis les joueurs rejoignent SANS compte avec le code à 4 chiffres affiché, sur la page /jouer.html (ou en scannant le QR code). Pour tester seul : lancez une partie, ouvrez /jouer.html dans un autre navigateur ou appareil, saisissez le code et un pseudo, puis cliquez sur « Lancer » côté organisateur. L'organisateur peut exclure un joueur du salon à tout moment. Il n'y a ni publicité ni messagerie. L'abonnement Premium est hebdomadaire (4 € par semaine), sans essai gratuit.

Compte de démonstration : ⟦demo@ton-domaine.fr⟧ (mot de passe dans le champ prévu).

Suppression du compte : Compte › Supprimer mon compte (mot de passe demandé ; le compte et ses données sont effacés).

Confidentialité, conditions et aide : liens en bas de l’écran Compte et de l’écran Abonnement.

Abonnements : écran Abonnement (Compte › Voir les offres), achetés par les achats intégrés d’Apple (StoreKit, via RevenueCat), avec « Restaurer mes achats » sur le même écran. Le compte de démonstration est à l’offre gratuite : l’achat se teste avec un compte sandbox.

L’app communique avec son serveur en HTTPS ; toutes les fonctions demandent un compte.
```

### Conformité de l'exportation
Déjà répondu dans l'app : `ITSAppUsesNonExemptEncryption = false` (ajouté par l'Atelier, l'app n'utilise que le HTTPS).

## 7. Abonnements (Monétisation › Abonnements)

Un **groupe d'abonnements** « Buzzup Premium », puis un abonnement à renouvellement automatique par palier et période.
Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** (webhook : `APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Durée | Prix | Essai gratuit | Droit RevenueCat (entitlement) · paquet |
| --- | --- | --- | --- | --- | --- |
| Premium hebdo | `fr.techview.buzzup.premium.hebdo` | 1 semaine | 4,00 € TTC / semaine | — | `premium` · `$rc_weekly` |

Pour chacun : durée, prix (palier de prix le plus proche du TTC), nom affiché et description en français, **capture de
l'écran d'achat** (`#/abonnement`, dans les captures iPhone), offre d'introduction si essai gratuit. Le premier
abonnement s'envoie **avec** la première version de l'app (case « Achats intégrés et abonnements » de la version).
Dans l'app, sur iPhone, les liens « Conditions d'utilisation » (CLUF standard d'Apple) et « Confidentialité » sont sous les offres (règle 3.1.2).

## 8. Envoyer pour examen
Ajouter pour examen › Envoyer. Réponse en général sous 24 à 48 heures. Publication manuelle conseillée la première fois.
