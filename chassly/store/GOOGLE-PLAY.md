<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: fe6267d213f9ee22 -->
# Chassly sur Google Play — tout ce qu'il faut saisir

Dans l'ordre de la **Play Console** (play.google.com/console). Chaque texte est prêt à copier.
Identifiant de l'app (nom du paquet) : `fr.techview.chassly` — le même que dans l'Atelier › App mobile, il ne change plus une fois publié.

## 1. Créer l'application

| Champ | Réponse |
| --- | --- |
| Nom de l'application | Chassly |
| Langue par défaut | Français (France) – fr-FR |
| Application ou jeu | Application |
| Application gratuite ou payante | Gratuite (les abonnements se vendent dans l'app) |
| Déclarations | Coche le règlement du programme pour les développeurs et les lois d'exportation des États-Unis |

## 2. Configurer votre application (Tableau de bord › « Configurer votre application »)

### Règles de confidentialité
URL :
```text
⟦https://chassly.onrender.com⟧/confidentialite.html
```

### Accès à l'application
« **Toutes ou certaines fonctionnalités sont soumises à des restrictions** » › Ajouter des instructions :

| Champ | Réponse |
| --- | --- |
| Nom des instructions | Compte de démonstration |
| Nom d'utilisateur, adresse e-mail ou numéro de téléphone | `demo@chassly.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans la console, **jamais dans ce dossier**) |
| Autres informations | le texte ci-dessous |

```text
Chassly aide à suivre ses abonnements (streaming, box, téléphone, sport…) : coût mensuel et annuel, rappels par e-mail avant chaque prélèvement, liens et lettre de résiliation. L'app ne se connecte à aucune banque : l'import de relevé (Premium) lit un fichier CSV choisi par l'utilisateur. Le compte de démonstration contient déjà des abonnements.

La suppression du compte se trouve dans Compte › Supprimer mon compte.
```

Le compte de démo doit exister **dans l'app en ligne**, avec des données d'exemple, et ne pas expirer.

### Annonces
« Votre application contient-elle des annonces ? » : **Oui** (bannière Google AdMob dans l'app mobile)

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
⚠️ App de catégorie Finance : choisis ce qui correspond (souvent « Aucune » si l'app ne fait que suivre des dépenses, sans prêt, paiement ni crypto).

### Applications de santé
« Mon application n'a pas de fonctionnalités de santé ».

### Identifiant publicitaire
**Oui**, pour la publicité (AdMob). L'app mobile déclare la permission AD_ID.

### Sécurité des données

| Question | Réponse |
| --- | --- |
| L'application collecte-t-elle ou partage-t-elle des types de données requis ? | **Oui** |
| Toutes les données sont-elles chiffrées en transit ? | **Oui** (HTTPS imposé en production) |
| Quels moyens proposez-vous pour demander la suppression des données ? | **Les utilisateurs peuvent demander la suppression** : dans l'app (Compte › Supprimer mon compte) et à l'adresse ci-dessous |
| URL de suppression du compte | `⟦https://chassly.onrender.com⟧/suppression-compte.html` |

Types de données à cocher, puis pour chacun :

| Catégorie › type | Collectée | Partagée | Traitement éphémère | Obligatoire ou facultative | Finalités |
| --- | --- | --- | --- | --- | --- |
| Informations personnelles › Adresse e-mail | Oui | Non | Non | Obligatoire | Gestion du compte, Fonctionnalités de l’appli, Communications du développeur |
| Informations personnelles › Nom | Oui | Non | Non | Facultative | Gestion du compte |
| Informations personnelles › ID utilisateur | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations financières › Historique des achats | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Appareil ou autres identifiants › Appareil ou autres identifiants | Oui | Oui (Google AdMob) | Non | Obligatoire | Publicité ou marketing |
| Informations financières › Autres informations financières | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli |
| Fichiers et documents › Fichiers et documents | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |

Ne coche rien d'autre : l'app n'a ni mesure d'audience, ni rapport de plantage, ni traceur en dehors d'AdMob.
« Partagée » ne compte pas les sous-traitants qui travaillent pour toi (hébergeur, Stripe, RevenueCat) : seulement les données remises à un tiers pour son propre usage.

## 3. Fiche Play Store principale (Croissance › Présence sur le Play Store)

**Nom de l'application** (7 / 30 caractères)
```text
Chassly
```
**Description courte** (71 / 80 caractères)
```text
Vos abonnements, leur coût réel, et un rappel avant chaque prélèvement.
```
**Description complète** (1303 / 4000 caractères)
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
| Catégorie | Finance (Finance) |
| Tags | jusqu'à 5, à choisir dans la liste de la console (proches de : abonnement, budget, dépenses, prélèvement, résiliation) |
| Adresse e-mail | ⟦contact@ton-domaine.fr⟧ |
| Site Web | ⟦https://chassly.onrender.com⟧ |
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
Première version d'Chassly.
```
4. Envoyer pour examen. La première revue prend souvent plusieurs jours.
