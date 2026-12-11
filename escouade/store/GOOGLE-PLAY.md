<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 4e9f9e90f6e0264c -->
# Escouade sur Google Play — tout ce qu'il faut saisir

Dans l'ordre de la **Play Console** (play.google.com/console). Chaque texte est prêt à copier.
Identifiant de l'app (nom du paquet) : `fr.techview.escouade` — le même que dans l'Atelier › App mobile, il ne change plus une fois publié.

## 1. Créer l'application

| Champ | Réponse |
| --- | --- |
| Nom de l'application | Escouade |
| Langue par défaut | Français (France) – fr-FR |
| Application ou jeu | Application |
| Application gratuite ou payante | Gratuite (les abonnements se vendent dans l'app) |
| Déclarations | Coche le règlement du programme pour les développeurs et les lois d'exportation des États-Unis |

## 2. Configurer votre application (Tableau de bord › « Configurer votre application »)

### Règles de confidentialité
URL :
```text
⟦https://escouade.onrender.com⟧/confidentialite.html
```

### Accès à l'application
« **Toutes ou certaines fonctionnalités sont soumises à des restrictions** » › Ajouter des instructions :

| Champ | Réponse |
| --- | --- |
| Nom des instructions | Compte de démonstration |
| Nom d'utilisateur, adresse e-mail ou numéro de téléphone | `demo@escouade.app` |
| Mot de passe | celui du compte de démo (saisis-le dans la console, **jamais dans ce dossier**) |
| Autres informations | le texte ci-dessous |

```text
Escouade permet de lancer des défis de pas entre proches. Toute l’app demande un compte : utilisez le compte de démonstration ci-dessus, qui participe déjà à des défis avec d’autres comptes.

Données de santé : avec l’accord de l’utilisateur (écran Réglages › Données de santé), l’app lit uniquement les totaux quotidiens de pas, de distance et de minutes d’exercice dans HealthKit / Health Connect, pour les classements des défis. Ces données ne servent ni à la publicité, ni au profilage, ne sont jamais vendues, et sont effacées au bout de 13 mois ou sur demande dans l’app. Sans autorisation, l’utilisateur saisit ses pas à la main.

Contenus entre utilisateurs : uniquement un pseudo, un emoji d’avatar et des réactions par emoji (pas de texte libre). Un bouton « Signaler » permet de contester le total d’un participant ; l’équipe le traite.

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
⚠️ À remplir : coche les fonctionnalités de santé réelles de l'app (suivi, bien-être, médical…).

### Identifiant publicitaire
Non, l'application n'utilise pas l'identifiant publicitaire.

### Sécurité des données

| Question | Réponse |
| --- | --- |
| L'application collecte-t-elle ou partage-t-elle des types de données requis ? | **Oui** |
| Toutes les données sont-elles chiffrées en transit ? | **Oui** (HTTPS imposé en production) |
| Quels moyens proposez-vous pour demander la suppression des données ? | **Les utilisateurs peuvent demander la suppression** : dans l'app (Compte › Supprimer mon compte) et à l'adresse ci-dessous |
| URL de suppression du compte | `⟦https://escouade.onrender.com⟧/suppression-compte.html` |

Types de données à cocher, puis pour chacun :

| Catégorie › type | Collectée | Partagée | Traitement éphémère | Obligatoire ou facultative | Finalités |
| --- | --- | --- | --- | --- | --- |
| Informations personnelles › Adresse e-mail | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations personnelles › Nom | Oui | Non | Non | Obligatoire | Gestion du compte, Fonctionnalités de l’appli |
| Informations personnelles › ID utilisateur | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations financières › Historique des achats | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Santé et remise en forme › Informations sur la remise en forme | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli |
| Activité dans les applis › Interactions avec l’appli | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli, Prévention des fraudes, sécurité et conformité |
| Activité dans les applis › Autre contenu généré par l’utilisateur | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Appareil ou autres identifiants › Appareil ou autres identifiants | Oui | Non | Non | Facultative | Communications du développeur |

Ne coche rien d'autre : l'app n'a ni mesure d'audience, ni rapport de plantage, ni traceur.
« Partagée » ne compte pas les sous-traitants qui travaillent pour toi (hébergeur, Stripe, RevenueCat) : seulement les données remises à un tiers pour son propre usage.

## 3. Fiche Play Store principale (Croissance › Présence sur le Play Store)

**Nom de l'application** (8 / 30 caractères)
```text
Escouade
```
**Description courte** (80 / 80 caractères)
```text
Défis de pas entre amis, en famille ou entre collègues : classement et trophées.
```
**Description complète** (1823 / 4000 caractères)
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
| Catégorie | Santé et remise en forme (Health & Fitness) |
| Tags | jusqu'à 5, à choisir dans la liste de la console (proches de : pas, podometre, marche, defi, classement) |
| Adresse e-mail | ⟦contact@ton-domaine.fr⟧ |
| Site Web | ⟦https://escouade.onrender.com⟧ |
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
3. **Production** › Créer une version › même `.aab` › notes de version (177 / 500 caractères) :
```text
Première version d’Escouade : défis de pas, distance, minutes actives et régularité, invitation par lien, classement du jour, équipes, réactions, trophées et défis de la saison.
```
4. Envoyer pour examen. La première revue prend souvent plusieurs jours.
