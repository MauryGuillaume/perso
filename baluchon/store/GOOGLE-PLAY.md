<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 6cd5094f8f4de3f3 -->
# Baluchon sur Google Play — tout ce qu'il faut saisir

Dans l'ordre de la **Play Console** (play.google.com/console). Chaque texte est prêt à copier.
Identifiant de l'app (nom du paquet) : `fr.techview.baluchon` — le même que dans l'Atelier › App mobile, il ne change plus une fois publié.

## 1. Créer l'application

| Champ | Réponse |
| --- | --- |
| Nom de l'application | Baluchon |
| Langue par défaut | Français (France) – fr-FR |
| Application ou jeu | Application |
| Application gratuite ou payante | Gratuite (les abonnements se vendent dans l'app) |
| Déclarations | Coche le règlement du programme pour les développeurs et les lois d'exportation des États-Unis |

## 2. Configurer votre application (Tableau de bord › « Configurer votre application »)

### Règles de confidentialité
URL :
```text
⟦https://baluchon.ton-domaine.fr⟧/confidentialite.html
```

### Accès à l'application
« **Toutes ou certaines fonctionnalités sont soumises à des restrictions** » › Ajouter des instructions :

| Champ | Réponse |
| --- | --- |
| Nom des instructions | Compte de démonstration |
| Nom d'utilisateur, adresse e-mail ou numéro de téléphone | `demo@baluchon.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans la console, **jamais dans ce dossier**) |
| Autres informations | le texte ci-dessous |

```text
Baluchon aide un groupe (amis, famille) à préparer un voyage : invitations par lien, sondage de dates, propositions votées, dépenses partagées. Toute l'app demande un compte : utilisez le compte de démonstration ci-dessus, qui contient déjà un voyage avec des membres, un sondage, des propositions et des dépenses. Les liens des propositions s'ouvrent dans le navigateur ; l'app ne charge aucun contenu externe. Les paiements entre membres ne passent pas par l'app : elle calcule seulement qui doit combien.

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
| URL de suppression du compte | `⟦https://baluchon.ton-domaine.fr⟧/suppression-compte.html` |

Types de données à cocher, puis pour chacun :

| Catégorie › type | Collectée | Partagée | Traitement éphémère | Obligatoire ou facultative | Finalités |
| --- | --- | --- | --- | --- | --- |
| Informations personnelles › Adresse e-mail | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations personnelles › Nom | Oui | Non | Non | Obligatoire | Gestion du compte, Fonctionnalités de l’appli |
| Informations personnelles › ID utilisateur | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations financières › Historique des achats | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Activité dans les applis › Autre contenu généré par l’utilisateur | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli |
| Informations financières › Autres informations financières | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Activité dans les applis › Interactions avec l’appli | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |

Ne coche rien d'autre : l'app n'a ni mesure d'audience, ni rapport de plantage, ni traceur.
« Partagée » ne compte pas les sous-traitants qui travaillent pour toi (hébergeur, Stripe, RevenueCat) : seulement les données remises à un tiers pour son propre usage.

## 3. Fiche Play Store principale (Croissance › Présence sur le Play Store)

**Nom de l'application** (8 / 30 caractères)
```text
Baluchon
```
**Description courte** (78 / 80 caractères)
```text
Préparez le départ à plusieurs : dates, votes des spots et dépenses partagées.
```
**Description complète** (1295 / 4000 caractères)
```text
Baluchon rassemble tout ce qu'il faut pour partir à plusieurs : un week-end entre amis, un enterrement de vie de jeune fille ou de garçon, des vacances en famille élargie.

Invitez la bande par un simple lien, choisissez les dates ensemble, votez pour les logements et les activités, puis notez les dépenses : Baluchon calcule qui doit combien à qui.

CE QUE VOUS POUVEZ FAIRE
• Créer un voyage et inviter le groupe par un lien à coller dans votre discussion
• Lancer un sondage de dates : chacun répond oui, si besoin ou non, et vous voyez qui a répondu quoi
• Proposer des logements, activités et restos en collant un lien, ou en le partageant depuis l'app où vous l'avez trouvé
• Voter d'un appui et voir qui a voté pour quoi, comme dans un sondage de discussion
• Noter les dépenses, en parts égales ou en montants différents
• Savoir en un coup d'œil qui doit combien à qui, avec le moins de virements possible
• Ajouter un proche qui n'a pas l'app, et le relier plus tard à son compte
• Exporter les dépenses en tableau

GRATUIT OU PREMIUM
Tout Baluchon est gratuit, avec un bandeau publicitaire discret. Premium retire simplement la publicité.

VOS DONNÉES
Vos données restent les vôtres : elles ne sont jamais revendues, et vous pouvez supprimer votre compte depuis l'app, à tout moment.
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
| Catégorie | Voyages et infos locales (Travel & Local) |
| Tags | jusqu'à 5, à choisir dans la liste de la console (proches de : voyage, vacances, amis, evjf, evg) |
| Adresse e-mail | ⟦contact@ton-domaine.fr⟧ |
| Site Web | ⟦https://baluchon.ton-domaine.fr⟧ |
| Téléphone | (facultatif) |

## 5. Abonnements (Monétiser › Produits › Abonnements)

Un abonnement par palier payant, avec un **forfait de base** par période (renouvellement automatique). Les identifiants
ne changent plus une fois créés. Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** :
c'est ce que le socle lit dans le webhook (`APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Prix | Essai gratuit | Droit RevenueCat (entitlement) |
| --- | --- | --- | --- | --- |
| Premium mensuel | `premium_mensuel` | 0,99 € TTC / mois | 7 jours offerts | `premium` |
| Premium annuel | `premium_annuel` | 7,99 € TTC / an | 7 jours offerts | `premium` |

Prix : saisis le prix TTC en euros pour la France, laisse Google convertir pour les autres pays.

## 6. Versions

1. **Test interne** (Tests › Test interne) : importe le fichier `.aab` construit depuis l'Atelier (App mobile), ajoute ton adresse comme testeur.
2. **Test fermé** : obligatoire pour un **compte personnel** créé après novembre 2023 : **12 testeurs pendant 14 jours** avant de pouvoir demander l'accès à la production.
3. **Production** › Créer une version › même `.aab` › notes de version (122 / 500 caractères) :
```text
Première version de Baluchon : voyages, invitations par lien, sondage de dates, propositions et votes, dépenses partagées.
```
4. Envoyer pour examen. La première revue prend souvent plusieurs jours.
