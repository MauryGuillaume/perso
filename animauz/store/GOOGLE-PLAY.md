<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 787be5e9c960091e -->
# Animauz sur Google Play — tout ce qu'il faut saisir

Dans l'ordre de la **Play Console** (play.google.com/console). Chaque texte est prêt à copier.
Identifiant de l'app (nom du paquet) : `fr.techview.animauz` — le même que dans l'Atelier › App mobile, il ne change plus une fois publié.

## 1. Créer l'application

| Champ | Réponse |
| --- | --- |
| Nom de l'application | Animauz |
| Langue par défaut | Français (France) – fr-FR |
| Application ou jeu | Application |
| Application gratuite ou payante | Gratuite (les abonnements se vendent dans l'app) |
| Déclarations | Coche le règlement du programme pour les développeurs et les lois d'exportation des États-Unis |

## 2. Configurer votre application (Tableau de bord › « Configurer votre application »)

### Règles de confidentialité
URL :
```text
⟦https://animauz.ton-domaine.fr⟧/confidentialite.html
```

### Accès à l'application
« **Toutes ou certaines fonctionnalités sont soumises à des restrictions** » › Ajouter des instructions :

| Champ | Réponse |
| --- | --- |
| Nom des instructions | Compte de démonstration |
| Nom d'utilisateur, adresse e-mail ou numéro de téléphone | `demo@animauz.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans la console, **jamais dans ce dossier**) |
| Autres informations | le texte ci-dessous |

```text
Animauz est le carnet de santé des animaux de compagnie : une fiche par animal, les vaccins et traitements avec leur périodicité, des rappels par e-mail et notification, la courbe de poids, les documents (ordonnances, factures) et une fiche à partager temporairement avec un gardien. L'app ne donne aucun conseil médical : elle enregistre ce que le vétérinaire a prescrit et rappelle les dates. Toute l'app demande un compte : utilisez le compte de démonstration ci-dessus, qui contient déjà deux animaux avec leurs soins et leurs pesées. La fiche partagée s'ouvre sans compte par un lien temporaire (écran Partage d'un animal).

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
| Les utilisateurs peuvent interagir ou échanger du contenu | Non |
| Partage de la position avec d’autres utilisateurs | Non |
| Accès non restreint à Internet | Non |
| Achats numériques | **Oui** |

Résultat attendu : **PEGI 3** (tout public).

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
| URL de suppression du compte | `⟦https://animauz.ton-domaine.fr⟧/suppression-compte.html` |

Types de données à cocher, puis pour chacun :

| Catégorie › type | Collectée | Partagée | Traitement éphémère | Obligatoire ou facultative | Finalités |
| --- | --- | --- | --- | --- | --- |
| Informations personnelles › Adresse e-mail | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations personnelles › Nom | Oui | Non | Non | Facultative | Gestion du compte |
| Informations personnelles › ID utilisateur | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations financières › Historique des achats | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Activité dans les applis › Autre contenu généré par l’utilisateur | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli |
| Fichiers et documents › Fichiers et documents | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Photos et vidéos › Photos | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Appareil ou autres identifiants › Appareil ou autres identifiants | Oui | Non | Non | Facultative | Fonctionnalités de l’appli, Communications du développeur |

Ne coche rien d'autre : l'app n'a ni mesure d'audience, ni rapport de plantage, ni traceur.
« Partagée » ne compte pas les sous-traitants qui travaillent pour toi (hébergeur, Stripe, RevenueCat) : seulement les données remises à un tiers pour son propre usage.

## 3. Fiche Play Store principale (Croissance › Présence sur le Play Store)

**Nom de l'application** (7 / 30 caractères)
```text
Animauz
```
**Description courte** (75 / 80 caractères)
```text
Le carnet de santé de vos animaux : vaccins, traitements, poids et rappels.
```
**Description complète** (1499 / 4000 caractères)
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
| Tags | jusqu'à 5, à choisir dans la liste de la console (proches de : chien, chat, vaccin, vermifuge, veterinaire) |
| Adresse e-mail | ⟦contact@ton-domaine.fr⟧ |
| Site Web | ⟦https://animauz.ton-domaine.fr⟧ |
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
3. **Production** › Créer une version › même `.aab` › notes de version (27 / 500 caractères) :
```text
Première version d’Animauz.
```
4. Envoyer pour examen. La première revue prend souvent plusieurs jours.
