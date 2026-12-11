<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 2227bde457cac389 -->
# Assiett' : repas et courses sur Google Play — tout ce qu'il faut saisir

Dans l'ordre de la **Play Console** (play.google.com/console). Chaque texte est prêt à copier.
Identifiant de l'app (nom du paquet) : `fr.techview.assiett` — le même que dans l'Atelier › App mobile, il ne change plus une fois publié.

## 1. Créer l'application

| Champ | Réponse |
| --- | --- |
| Nom de l'application | Assiett' : repas et courses |
| Langue par défaut | Français (France) – fr-FR |
| Application ou jeu | Application |
| Application gratuite ou payante | Gratuite (les abonnements se vendent dans l'app) |
| Déclarations | Coche le règlement du programme pour les développeurs et les lois d'exportation des États-Unis |

## 2. Configurer votre application (Tableau de bord › « Configurer votre application »)

### Règles de confidentialité
URL :
```text
⟦https://assiett.ton-domaine.fr⟧/confidentialite.html
```

### Accès à l'application
« **Toutes ou certaines fonctionnalités sont soumises à des restrictions** » › Ajouter des instructions :

| Champ | Réponse |
| --- | --- |
| Nom des instructions | Compte de démonstration |
| Nom d'utilisateur, adresse e-mail ou numéro de téléphone | `demo@assiett.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans la console, **jamais dans ce dossier**) |
| Autres informations | le texte ci-dessous |

```text
Assiett' aide un foyer à planifier ses repas de la semaine et à faire ses courses. Toute l'app demande un compte : utilisez le compte de démonstration ci-dessus, qui contient déjà des recettes, un menu pour la semaine et une liste de courses. Le glisser-déposer se fait par la poignée ⠿ (ou en touchant une recette puis un repas). Les idées de l'IA envoient seulement la liste des restes et le budget au service d'IA, jamais l'identité de la personne.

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
Tranches d'âge à cocher : **13 à 15 ans, 16 et 17 ans, 18 ans et plus**.
« L'application peut-elle attirer involontairement des enfants ? » : Non (rien dans l'app ne vise les enfants).

### Applications d'actualités · Applications gouvernementales · COVID-19
Non · Non · Non (« Mon application n'est pas une application de santé publique COVID-19 »).

### Fonctionnalités financières
« Mon application ne propose aucune fonctionnalité financière ».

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
| URL de suppression du compte | `⟦https://assiett.ton-domaine.fr⟧/suppression-compte.html` |

Types de données à cocher, puis pour chacun :

| Catégorie › type | Collectée | Partagée | Traitement éphémère | Obligatoire ou facultative | Finalités |
| --- | --- | --- | --- | --- | --- |
| Informations personnelles › Adresse e-mail | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations personnelles › Nom | Oui | Non | Non | Facultative | Gestion du compte |
| Informations personnelles › ID utilisateur | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations financières › Historique des achats | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Appareil ou autres identifiants › Appareil ou autres identifiants | Oui | Oui (Google AdMob) | Non | Obligatoire | Publicité ou marketing |
| Activité dans les applis › Autre contenu généré par l’utilisateur | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli |
| Photos et vidéos › Photos | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Activité dans les applis › Interactions avec l’appli | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli |

Ne coche rien d'autre : l'app n'a ni mesure d'audience, ni rapport de plantage, ni traceur en dehors d'AdMob.
« Partagée » ne compte pas les sous-traitants qui travaillent pour toi (hébergeur, Stripe, RevenueCat) : seulement les données remises à un tiers pour son propre usage.

## 3. Fiche Play Store principale (Croissance › Présence sur le Play Store)

**Nom de l'application** (27 / 30 caractères)
```text
Assiett' : repas et courses
```
**Description courte** (80 / 80 caractères)
```text
Recettes, menu de la semaine et liste de courses partagée avec toute la famille.
```
**Description complète** (1584 / 4000 caractères)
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
| Catégorie | Cuisine et boissons (Food & Drink) |
| Tags | jusqu'à 5, à choisir dans la liste de la console (proches de : recettes, menu, semaine, courses, liste) |
| Adresse e-mail | ⟦contact@ton-domaine.fr⟧ |
| Site Web | ⟦https://assiett.ton-domaine.fr⟧ |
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
3. **Production** › Créer une version › même `.aab` › notes de version (139 / 500 caractères) :
```text
Première version d'Assiett' : recettes, menu de la semaine, liste de courses partagée en direct et idées avec ce qu'il reste dans le frigo.
```
4. Envoyer pour examen. La première revue prend souvent plusieurs jours.
