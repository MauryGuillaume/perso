<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: e35576dd8d09ec24 -->
# Dozo sur Google Play — tout ce qu'il faut saisir

Dans l'ordre de la **Play Console** (play.google.com/console). Chaque texte est prêt à copier.
Identifiant de l'app (nom du paquet) : `fr.techview.dozo` — le même que dans l'Atelier › App mobile, il ne change plus une fois publié.

## 1. Créer l'application

| Champ | Réponse |
| --- | --- |
| Nom de l'application | Dozo |
| Langue par défaut | Français (France) – fr-FR |
| Application ou jeu | Application |
| Application gratuite ou payante | Gratuite (les abonnements se vendent dans l'app) |
| Déclarations | Coche le règlement du programme pour les développeurs et les lois d'exportation des États-Unis |

## 2. Configurer votre application (Tableau de bord › « Configurer votre application »)

### Règles de confidentialité
URL :
```text
⟦https://dozo.ton-domaine.fr⟧/confidentialite.html
```

### Accès à l'application
« **Toutes ou certaines fonctionnalités sont soumises à des restrictions** » › Ajouter des instructions :

| Champ | Réponse |
| --- | --- |
| Nom des instructions | Compte de démonstration |
| Nom d'utilisateur, adresse e-mail ou numéro de téléphone | `demo@dozo.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans la console, **jamais dans ce dossier**) |
| Autres informations | le texte ci-dessous |

```text
Dozo propose chaque jour un mini-défi de bien-être (une « dose ») : l'utilisateur touche une gélule pour la découvrir, puis indique s'il l'a faite. Ce n'est pas une app médicale : les défis sont des micro-actions du quotidien (écrire à un proche, boire un verre d'eau, ranger un tiroir). Toute l'app demande un compte : utilisez le compte de démonstration ci-dessus, qui a déjà cinq semaines d'historique. Écrans : Aujourd'hui (la gélule du jour), Pilulier (calendrier, collection, boîte du mois), Tribu (groupe privé par code d'invitation : la même dose pour tous, notes et photos visibles seulement par les membres), Réglages. Les tribus sont des groupes privés sur invitation, sans messagerie ni contenu public.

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
Tranches d'âge à cocher : **13 à 15 ans, 16 et 17 ans, 18 ans et plus**.
« L'application peut-elle attirer involontairement des enfants ? » : Non (rien dans l'app ne vise les enfants).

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
| URL de suppression du compte | `⟦https://dozo.ton-domaine.fr⟧/suppression-compte.html` |

Types de données à cocher, puis pour chacun :

| Catégorie › type | Collectée | Partagée | Traitement éphémère | Obligatoire ou facultative | Finalités |
| --- | --- | --- | --- | --- | --- |
| Informations personnelles › Adresse e-mail | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations personnelles › Nom | Oui | Non | Non | Facultative | Gestion du compte, Fonctionnalités de l’appli |
| Informations personnelles › ID utilisateur | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations financières › Historique des achats | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Activité dans les applis › Autre contenu généré par l’utilisateur | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli |
| Photos et vidéos › Photos | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Informations personnelles › Autres informations | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli, Personnalisation |
| Appareil ou autres identifiants › Appareil ou autres identifiants | Oui | Non | Non | Facultative | Fonctionnalités de l’appli, Communications du développeur |

Ne coche rien d'autre : l'app n'a ni mesure d'audience, ni rapport de plantage, ni traceur.
« Partagée » ne compte pas les sous-traitants qui travaillent pour toi (hébergeur, Stripe, RevenueCat) : seulement les données remises à un tiers pour son propre usage.

## 3. Fiche Play Store principale (Croissance › Présence sur le Play Store)

**Nom de l'application** (4 / 30 caractères)
```text
Dozo
```
**Description courte** (71 / 80 caractères)
```text
Chaque jour, une gélule, un mini-défi de 2 minutes. Seul ou entre amis.
```
**Description complète** (2089 / 4000 caractères)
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
| Catégorie | Style de vie (Lifestyle) |
| Tags | jusqu'à 5, à choisir dans la liste de la console (proches de : habitude, defi, routine, bien-etre, motivation) |
| Adresse e-mail | ⟦contact@ton-domaine.fr⟧ |
| Site Web | ⟦https://dozo.ton-domaine.fr⟧ |
| Téléphone | (facultatif) |

## 5. Abonnements (Monétiser › Produits › Abonnements)

Un abonnement par palier payant, avec un **forfait de base** par période (renouvellement automatique). Les identifiants
ne changent plus une fois créés. Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** :
c'est ce que le socle lit dans le webhook (`APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Prix | Essai gratuit | Droit RevenueCat (entitlement) |
| --- | --- | --- | --- | --- |
| Premium mensuel | `premium_mensuel` | 1,99 € TTC / mois | 7 jours offerts | `premium` |
| Premium annuel | `premium_annuel` | 14,99 € TTC / an | 7 jours offerts | `premium` |

Prix : saisis le prix TTC en euros pour la France, laisse Google convertir pour les autres pays.

## 6. Versions

1. **Test interne** (Tests › Test interne) : importe le fichier `.aab` construit depuis l'Atelier (App mobile), ajoute ton adresse comme testeur.
2. **Test fermé** : obligatoire pour un **compte personnel** créé après novembre 2023 : **12 testeurs pendant 14 jours** avant de pouvoir demander l'accès à la production.
3. **Production** › Créer une version › même `.aab` › notes de version (25 / 500 caractères) :
```text
Première version de Dozo.
```
4. Envoyer pour examen. La première revue prend souvent plusieurs jours.
