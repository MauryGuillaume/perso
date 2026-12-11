<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 2227bde457cac389 -->
# Assiett' : repas et courses sur l'App Store — tout ce qu'il faut saisir

Dans l'ordre d'**App Store Connect** (appstoreconnect.apple.com). Chaque texte est prêt à copier.

## 1. Identifiant de l'app (developer.apple.com › Certificates, Identifiers & Profiles)
Identifiers › + › App IDs › App : Bundle ID **explicite** :
```text
fr.techview.assiett
```
(Xcode le crée tout seul avec la signature automatique ; il doit être le même que dans l'Atelier › App mobile.)
Capacité à cocher : **In-App Purchase** (cochée par défaut).

## 2. Nouvelle app (Apps › +)

| Champ | Réponse |
| --- | --- |
| Plateformes | iOS |
| Nom | Assiett' : repas et courses (27 / 30 caractères, unique sur tout l'App Store) |
| Langue principale | Français (France) |
| Identifiant de lot (Bundle ID) | `fr.techview.assiett` |
| UGS (SKU) | `fr.techview.assiett` |
| Accès utilisateur | Accès complet |

## 3. Informations sur l'app

| Champ | Réponse |
| --- | --- |
| Sous-titre | Menu de la semaine et courses (29 / 30 caractères) |
| Catégorie principale | Cuisine et boissons (Food & Drink) |
| Catégorie secondaire | Style de vie (Lifestyle) |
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
| Publicité | **Oui** |
| Contrôles parentaux, vérification de l'âge | Non |

Résultat attendu : **4+**.


## 4. Prix et disponibilité
Prix : **Gratuit** (0 €), l'offre payante passe par les abonnements (§ 6). Disponibilité : tous les pays, ou la France seulement si l'app ne vise qu'elle.

## 5. Confidentialité de l'app

URL de la politique de confidentialité :
```text
⟦https://assiett.ton-domaine.fr⟧/confidentialite.html
```
« Collectez-vous des données à partir de cette app ? » : **Oui**. Types à cocher, puis pour chacun :

| Catégorie › type | Utilisations | Liée à l'identité | Utilisée pour le suivi (tracking) |
| --- | --- | --- | --- |
| Coordonnées › Adresse e-mail | Fonctionnalité de l’app | Oui | Non |
| Coordonnées › Nom | Fonctionnalité de l’app | Oui | Non |
| Identifiants › ID utilisateur | Fonctionnalité de l’app | Oui | Non |
| Achats › Historique d’achat | Fonctionnalité de l’app | Oui | Non |
| Identifiants › Identifiant de l’appareil | Publicité de tiers | Non | Non |
| Données d’utilisation › Données publicitaires | Publicité de tiers | Non | Non |
| Contenu utilisateur › Autre contenu utilisateur | Fonctionnalité de l’app | Oui | Non |
| Contenu utilisateur › Photos ou vidéos | Fonctionnalité de l’app | Oui | Non |
| Données d’utilisation › Interaction avec le produit | Fonctionnalité de l’app | Oui | Non |

Rien d'autre : pas de mesure d'audience, de rapport de plantage ni de traceur hors AdMob dans le socle.

## 6. Version iOS 1.0 (fiche de la version)

**Captures d'écran** (`node outils/store-visuels.js`, dossier `store/visuels/app-store/`) :
- iPhone 6,9" : `iphone-6.9/*.png` (1320 × 2868), de 1 à 10. Apple les réduit pour les autres iPhone.
- iPad 13" : `ipad-13/*.png` (2064 × 2752), de 1 à 10 — obligatoires, l'app tourne aussi sur iPad.

**Texte promotionnel** (100 / 170 caractères, modifiable sans nouvelle version)
```text
Le menu de la semaine en 5 minutes, et la liste de courses partagée en direct avec toute la famille.
```
**Description** (1864 / 4000 caractères)
```text
Qu'est-ce qu'on mange ce soir ? Avec Assiett', la question est réglée pour toute la semaine, et sans exploser le budget.

Rangez vos recettes de famille, posez-les sur les repas de la semaine d'un simple glisser-déposer, et Assiett' prépare la liste de courses toute seule : les quantités sont additionnées, rangées par rayon, et toute la maison la coche en direct depuis le magasin.

CE QUE VOUS POUVEZ FAIRE
• Garder toutes vos recettes : ingrédients, étapes, portions, temps, photo du plat, coût estimé
• Importer une recette depuis un site de cuisine en collant son adresse
• Préparer le menu de la semaine, midi et soir, en glissant les recettes
• Ajuster les portions : les quantités se recalculent
• Obtenir une liste de courses consolidée par rayon (200 g + 300 g = 500 g)
• Cocher les articles à plusieurs, en direct : chacun voit ce qui est déjà dans le chariot
• Noter ce qu'il reste dans le frigo et recevoir 3 idées de repas qui respectent votre budget
• Partager le tout avec votre foyer grâce à un simple code d'invitation

PENSÉE POUR LES PETITS BUDGETS
Chaque recette peut porter son coût estimé, la semaine affiche son total face à votre budget, et les idées de l'IA utilisent d'abord ce qui reste pour éviter le gaspillage.

GRATUIT OU PREMIUM
Tout est gratuit, avec un bandeau publicitaire discret et 5 idées de l'IA par mois. Premium retire la publicité et donne 60 idées par mois.

VOS DONNÉES
Vos recettes et vos listes restent les vôtres : elles ne sont jamais revendues, et vous pouvez supprimer votre compte et toutes vos données depuis l'app, à tout moment.

Abonnement Premium : renouvelé automatiquement, résiliable à tout moment dans les réglages de votre compte Apple.
Conditions d’utilisation : https://www.apple.com/legal/internet-services/itunes/dev/stdeula/
Confidentialité : ⟦https://assiett.ton-domaine.fr⟧/confidentialite.html
```
**Mots-clés** (71 / 100 octets, séparés par des virgules, sans espace)
```text
recettes,menu,semaine,courses,liste,planning,batch,budget,famille,frigo
```
**URL d'assistance**
```text
⟦https://assiett.ton-domaine.fr⟧/support.html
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
| Nom d'utilisateur | `demo@assiett.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans App Store Connect, **jamais dans ce dossier**) |
| Prénom, nom | ⟦Prénom⟧ ⟦Nom⟧ |
| Téléphone | ⟦+33 6 00 00 00 00⟧ |
| E-mail | ⟦contact@ton-domaine.fr⟧ |

**Remarques** (1216 / 4000 caractères)
```text
Assiett' aide un foyer à planifier ses repas de la semaine et à faire ses courses. Toute l'app demande un compte : utilisez le compte de démonstration ci-dessus, qui contient déjà des recettes, un menu pour la semaine et une liste de courses. Le glisser-déposer se fait par la poignée ⠿ (ou en touchant une recette puis un repas). Les idées de l'IA envoient seulement la liste des restes et le budget au service d'IA, jamais l'identité de la personne.

Compte de démonstration : demo@assiett.fr (mot de passe dans le champ prévu).

Suppression du compte : Compte › Supprimer mon compte (mot de passe demandé ; le compte et ses données sont effacés).

Confidentialité, conditions et aide : liens en bas de l’écran Compte et de l’écran Abonnement.

Abonnements : écran Abonnement (Compte › Voir les offres), achetés par les achats intégrés d’Apple (StoreKit, via RevenueCat), avec « Restaurer mes achats » sur le même écran. Le compte de démonstration est à l’offre gratuite : l’achat se teste avec un compte sandbox.

Publicité : bannière Google AdMob en bas de l’écran pour l’offre gratuite, après le formulaire de consentement.

L’app communique avec son serveur en HTTPS ; toutes les fonctions demandent un compte.
```

### Conformité de l'exportation
Déjà répondu dans l'app : `ITSAppUsesNonExemptEncryption = false` (ajouté par l'Atelier, l'app n'utilise que le HTTPS).

## 7. Abonnements (Monétisation › Abonnements)

Un **groupe d'abonnements** « Assiett' : repas et courses Premium », puis un abonnement à renouvellement automatique par palier et période.
Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** (webhook : `APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Prix | Essai gratuit | Droit RevenueCat (entitlement) |
| --- | --- | --- | --- | --- |
| Premium mensuel | `fr.techview.assiett.premium.mensuel` | 1,99 € TTC / mois | 7 jours offerts | `premium` |
| Premium annuel | `fr.techview.assiett.premium.annuel` | 14,99 € TTC / an | 7 jours offerts | `premium` |

Pour chacun : durée, prix (palier de prix le plus proche du TTC), nom affiché et description en français, **capture de
l'écran d'achat** (`#/abonnement`, dans les captures iPhone), offre d'introduction si essai gratuit. Le premier
abonnement s'envoie **avec** la première version de l'app (case « Achats intégrés et abonnements » de la version).
Dans l'app, sur iPhone, les liens « Conditions d'utilisation » (CLUF standard d'Apple) et « Confidentialité » sont sous les offres (règle 3.1.2).

## 8. Envoyer pour examen
Ajouter pour examen › Envoyer. Réponse en général sous 24 à 48 heures. Publication manuelle conseillée la première fois.
