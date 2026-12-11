<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 23962f3cb64bd288 -->
# Urbanio sur Google Play — tout ce qu'il faut saisir

Dans l'ordre de la **Play Console** (play.google.com/console). Chaque texte est prêt à copier.
Identifiant de l'app (nom du paquet) : `fr.techview.urbanio` — le même que dans l'Atelier › App mobile, il ne change plus une fois publié.

## 1. Créer l'application

| Champ | Réponse |
| --- | --- |
| Nom de l'application | Urbanio |
| Langue par défaut | Français (France) – fr-FR |
| Application ou jeu | Application |
| Application gratuite ou payante | Gratuite (les abonnements se vendent dans l'app) |
| Déclarations | Coche le règlement du programme pour les développeurs et les lois d'exportation des États-Unis |

## 2. Configurer votre application (Tableau de bord › « Configurer votre application »)

### Règles de confidentialité
URL :
```text
⟦https://urbanio.ton-domaine.fr⟧/confidentialite.html
```

### Accès à l'application
« **Toutes ou certaines fonctionnalités sont soumises à des restrictions** » › Ajouter des instructions :

| Champ | Réponse |
| --- | --- |
| Nom des instructions | Compte de démonstration |
| Nom d'utilisateur, adresse e-mail ou numéro de téléphone | `demo@urbanio.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans la console, **jamais dans ce dossier**) |
| Autres informations | le texte ci-dessous |

```text
Urbanio permet de créer des jeux de piste sur une carte et d'y jouer en équipes. Connectez-vous avec le compte de démonstration : il contient déjà des parcours et une partie en cours. Pour jouer sans compte : écran d'accueil, « Rejoindre une partie », code affiché dans l'onglet Parties. La validation d'une étape demande la position de l'appareil (seule la distance est conservée). Les parcours publics peuvent être signalés ; un modérateur traite chaque signalement.

La suppression du compte se trouve dans Compte › Supprimer mon compte.
```

Le compte de démo doit exister **dans l'app en ligne**, avec des données d'exemple, et ne pas expirer.

### Annonces
« Votre application contient-elle des annonces ? » : Non — le bandeau maison du socle ne fait que proposer l'offre payante de l'app ; si tu ajoutes AdMob (pub.admob), réponds Oui

### Classification du contenu
Adresse e-mail : `⟦contact@ton-domaine.fr⟧` · Catégorie : « **Toutes les autres types d'applications** » (utilitaire, productivité, communication…).

| Question (questionnaire IARC) | Réponse |
| --- | --- |
| Violence | Non |
| Éléments qui font peur | Non |
| Sexualité | Non |
| Langage | Non |
| Substances réglementées | Non |
| Jeux d’argent et de hasard | Non |
| Les utilisateurs peuvent interagir ou échanger du contenu | **Oui** |
| Partage de la position avec d’autres utilisateurs | Non |
| Accès non restreint à Internet | Non |
| Achats numériques | **Oui** |

Résultat attendu : calculé par le questionnaire selon les réponses « Oui ».

### Public cible et contenu
Tranches d'âge à cocher : **5 ans et moins, 6 à 8 ans, 9 à 12 ans, 13 à 15 ans, 16 et 17 ans, 18 ans et plus**.
⚠️ Des tranches de moins de 13 ans font entrer l'app dans le programme **Familles** : règles strictes (pas de pub personnalisée, SDK certifiés).

### Applications d'actualités · Applications gouvernementales · COVID-19
Non · Non · Non (« Mon application n'est pas une application de santé publique COVID-19 »).

### Fonctionnalités financières
« Mon application ne propose aucune fonctionnalité financière ».

### Applications de santé
« Mon application n'a pas de fonctionnalités de santé ».

### Identifiant publicitaire
Non, l'application n'utilise pas l'identifiant publicitaire.

### Sécurité des données

| Question | Réponse |
| --- | --- |
| L'application collecte-t-elle ou partage-t-elle des types de données requis ? | **Oui** |
| Toutes les données sont-elles chiffrées en transit ? | **Oui** (HTTPS imposé en production) |
| Quels moyens proposez-vous pour demander la suppression des données ? | **Les utilisateurs peuvent demander la suppression** : dans l'app (Compte › Supprimer mon compte) et à l'adresse ci-dessous |
| URL de suppression du compte | `⟦https://urbanio.ton-domaine.fr⟧/suppression-compte.html` |

Types de données à cocher, puis pour chacun :

| Catégorie › type | Collectée | Partagée | Traitement éphémère | Obligatoire ou facultative | Finalités |
| --- | --- | --- | --- | --- | --- |
| Informations personnelles › Adresse e-mail | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations personnelles › Nom | Oui | Non | Non | Facultative | Gestion du compte |
| Informations personnelles › ID utilisateur | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations financières › Historique des achats | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Position › Position exacte | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli |
| Photos et vidéos › Photos | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Activité dans les applis › Autre contenu généré par l’utilisateur | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli |
| Informations personnelles › Autres informations | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Activité dans les applis › Interactions avec l’appli | Oui | Non | Non | Facultative | Fonctionnalités de l’appli, Prévention des fraudes, sécurité et conformité |

Ne coche rien d'autre : l'app n'a ni mesure d'audience, ni rapport de plantage, ni traceur.
« Partagée » ne compte pas les sous-traitants qui travaillent pour toi (hébergeur, Stripe, RevenueCat) : seulement les données remises à un tiers pour son propre usage.

## 3. Fiche Play Store principale (Croissance › Présence sur le Play Store)

**Nom de l'application** (7 / 30 caractères)
```text
Urbanio
```
**Description courte** (72 / 80 caractères)
```text
Crée un jeu de piste dans ton quartier en 30 minutes et joue en équipes.
```
**Description complète** (1458 / 4000 caractères)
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
```

**Éléments graphiques** (générés par `node outils/store-visuels.js`, dossier `store/visuels/google-play/`) :

| Élément | Fichier | Exigence |
| --- | --- | --- |
| Icône de l'application | `icone-512.png` | PNG 512 × 512, 1 Mo au plus |
| Image de présentation | `banniere-1024x500.png` | PNG ou JPEG 1024 × 500, sans transparence |
| Captures d'écran du téléphone | `telephone/*.png` | 2 à 8, 1080 × 1920 |
| Captures pour tablette 7" et 10" | `tablette-10/*.png` | facultatif, 1600 × 2560 (les mêmes pour 7" et 10") |

## 4. Paramètres du Play Store

| Champ | Réponse |
| --- | --- |
| Catégorie | Divertissement (Entertainment) |
| Tags | jusqu'à 5, à choisir dans la liste de la console (proches de : jeu de piste, chasse au trésor, énigmes, rallye, anniversaire) |
| Adresse e-mail | ⟦contact@ton-domaine.fr⟧ |
| Site Web | ⟦https://urbanio.ton-domaine.fr⟧ |
| Téléphone | (facultatif) |

## 5. Abonnements (Monétiser › Produits › Abonnements)

Un abonnement par palier payant, avec un **forfait de base** par période (renouvellement automatique). Les identifiants
ne changent plus une fois créés. Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** :
c'est ce que le socle lit dans le webhook (`APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Durée | Prix | Essai gratuit | Droit RevenueCat (entitlement) · paquet |
| --- | --- | --- | --- | --- | --- |
| Premium mensuel | `premium_mensuel` | 1 mois | 5,00 € TTC / mois | 7 jours offerts | `premium` · `$rc_monthly` |
| Premium annuel | `premium_annuel` | 1 an | 45,00 € TTC / an | 7 jours offerts | `premium` · `$rc_annual` |

Prix : saisis le prix TTC en euros pour la France, laisse Google convertir pour les autres pays.

## 6. Versions

1. **Test interne** (Tests › Test interne) : importe le fichier `.aab` construit depuis l'Atelier (App mobile), ajoute ton adresse comme testeur.
2. **Test fermé** : obligatoire pour un **compte personnel** créé après novembre 2023 : **12 testeurs pendant 14 jours** avant de pouvoir demander l'accès à la production.
3. **Production** › Créer une version › même `.aab` › notes de version (107 / 500 caractères) :
```text
Première version d'Urbanio : éditeur d'étapes sur carte, jeu en équipes, validation GPS, mode anniversaire.
```
4. Envoyer pour examen. La première revue prend souvent plusieurs jours.
