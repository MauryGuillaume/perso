<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 82e5ad4d082b5630 -->
# Relevo sur Google Play — tout ce qu'il faut saisir

Dans l'ordre de la **Play Console** (play.google.com/console). Chaque texte est prêt à copier.
Identifiant de l'app (nom du paquet) : `fr.techview.relevo` — le même que dans l'Atelier › App mobile, il ne change plus une fois publié.

## 1. Créer l'application

| Champ | Réponse |
| --- | --- |
| Nom de l'application | Relevo |
| Langue par défaut | Français (France) – fr-FR |
| Application ou jeu | Application |
| Application gratuite ou payante | Gratuite (les abonnements se vendent dans l'app) |
| Déclarations | Coche le règlement du programme pour les développeurs et les lois d'exportation des États-Unis |

## 2. Configurer votre application (Tableau de bord › « Configurer votre application »)

### Règles de confidentialité
URL :
```text
⟦https://relevo.ton-domaine.fr⟧/confidentialite.html
```

### Accès à l'application
« **Toutes ou certaines fonctionnalités sont soumises à des restrictions** » › Ajouter des instructions :

| Champ | Réponse |
| --- | --- |
| Nom des instructions | Compte de démonstration |
| Nom d'utilisateur, adresse e-mail ou numéro de téléphone | `demo@relevo.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans la console, **jamais dans ce dossier**) |
| Autres informations | le texte ci-dessous |

```text
Relevo aide les foyers à suivre leurs compteurs (électricité, gaz, eau, production solaire) à partir de relevés saisis à la main ou d'un fichier CSV exporté par l'utilisateur depuis son espace client. L'app ne se connecte à aucun compteur ni à aucun fournisseur. Toute l'app demande un compte : utilisez le compte de démonstration ci-dessus, qui contient déjà un logement, deux compteurs et plus d'un an de consommation. Les prix des tarifs sont indicatifs et présentés comme tels.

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
Tranches d'âge à cocher : **18 ans et plus**.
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
| URL de suppression du compte | `⟦https://relevo.ton-domaine.fr⟧/suppression-compte.html` |

Types de données à cocher, puis pour chacun :

| Catégorie › type | Collectée | Partagée | Traitement éphémère | Obligatoire ou facultative | Finalités |
| --- | --- | --- | --- | --- | --- |
| Informations personnelles › Adresse e-mail | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations personnelles › Nom | Oui | Non | Non | Facultative | Gestion du compte |
| Informations personnelles › ID utilisateur | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations financières › Historique des achats | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Informations personnelles › Adresse | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Informations personnelles › Autres informations | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Activité dans les applis › Autre contenu généré par l’utilisateur | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli |

Ne coche rien d'autre : l'app n'a ni mesure d'audience, ni rapport de plantage, ni traceur.
« Partagée » ne compte pas les sous-traitants qui travaillent pour toi (hébergeur, Stripe, RevenueCat) : seulement les données remises à un tiers pour son propre usage.

## 3. Fiche Play Store principale (Croissance › Présence sur le Play Store)

**Nom de l'application** (6 / 30 caractères)
```text
Relevo
```
**Description courte** (76 / 80 caractères)
```text
Vos relevés de compteurs, vos graphiques de conso et le tarif le moins cher.
```
**Description complète** (1443 / 4000 caractères)
```text
Relevo vous aide à suivre l'électricité, le gaz, l'eau et votre production solaire, sans tableur.

Notez l'index de vos compteurs en quelques secondes, ou importez le fichier de consommation téléchargé depuis votre espace client : Relevo calcule votre consommation par jour et par mois et la met en graphique.

CE QUE VOUS POUVEZ FAIRE
• Suivre vos compteurs : électricité, gaz, eau, production solaire
• Saisir un relevé en quelques secondes, avec un rappel quand vous oubliez
• Voir votre consommation par jour et par mois
• Comparer Base et Heures creuses et savoir combien vous pourriez économiser
• Importer votre courbe de charge ou votre consommation journalière (Premium)
• Comparer avec l'an dernier, corrigé de la météo : un hiver plus froid compte pour ce qu'il est (Premium)
• Simuler l'option Tempo (Premium)
• Être prévenu d'une consommation anormale ou d'une fuite d'eau la nuit (Premium)

POUR QUI
Tous les foyers, en particulier avec une pompe à chaleur, une voiture électrique ou des panneaux solaires.

GRATUIT OU PREMIUM
L'offre Gratuite suit un logement et trois compteurs, avec un bandeau publicitaire discret. Premium lève les limites, retire la publicité et ajoute l'import, la comparaison météo, Tempo et les alertes.

VOS DONNÉES
Vos relevés restent les vôtres : ils ne sont jamais revendus, et vous pouvez supprimer votre compte et toutes vos données depuis l'app, à tout moment. Les prix des tarifs sont indicatifs.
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
| Catégorie | Maison et habitat (House & Home) |
| Tags | jusqu'à 5, à choisir dans la liste de la console (proches de : electricite, compteur, linky, conso, heures creuses) |
| Adresse e-mail | ⟦contact@ton-domaine.fr⟧ |
| Site Web | ⟦https://relevo.ton-domaine.fr⟧ |
| Téléphone | (facultatif) |

## 5. Abonnements (Monétiser › Produits › Abonnements)

Un abonnement par palier payant, avec un **forfait de base** par période (renouvellement automatique). Les identifiants
ne changent plus une fois créés. Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** :
c'est ce que le socle lit dans le webhook (`APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Prix | Essai gratuit | Droit RevenueCat (entitlement) |
| --- | --- | --- | --- | --- |
| Premium mensuel | `premium_mensuel` | 2,49 € TTC / mois | 14 jours offerts | `premium` |
| Premium annuel | `premium_annuel` | 17,99 € TTC / an | 14 jours offerts | `premium` |

Prix : saisis le prix TTC en euros pour la France, laisse Google convertir pour les autres pays.

## 6. Versions

1. **Test interne** (Tests › Test interne) : importe le fichier `.aab` construit depuis l'Atelier (App mobile), ajoute ton adresse comme testeur.
2. **Test fermé** : obligatoire pour un **compte personnel** créé après novembre 2023 : **12 testeurs pendant 14 jours** avant de pouvoir demander l'accès à la production.
3. **Production** › Créer une version › même `.aab` › notes de version (113 / 500 caractères) :
```text
Première version de Relevo : relevés, graphiques, simulateur de tarifs, import CSV, comparaison météo et alertes.
```
4. Envoyer pour examen. La première revue prend souvent plusieurs jours.
