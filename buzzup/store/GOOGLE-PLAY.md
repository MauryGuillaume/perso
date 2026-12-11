<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 39ad830e4f618f1f -->
# Buzzup sur Google Play — tout ce qu'il faut saisir

Dans l'ordre de la **Play Console** (play.google.com/console). Chaque texte est prêt à copier.
Identifiant de l'app (nom du paquet) : `fr.techview.buzzup` — le même que dans l'Atelier › App mobile, il ne change plus une fois publié.

## 1. Créer l'application

| Champ | Réponse |
| --- | --- |
| Nom de l'application | Buzzup |
| Langue par défaut | Français (France) – fr-FR |
| Application ou jeu | Application |
| Application gratuite ou payante | Gratuite (les abonnements se vendent dans l'app) |
| Déclarations | Coche le règlement du programme pour les développeurs et les lois d'exportation des États-Unis |

## 2. Configurer votre application (Tableau de bord › « Configurer votre application »)

### Règles de confidentialité
URL :
```text
⟦https://buzzup.ton-domaine.fr⟧/confidentialite.html
```

### Accès à l'application
« **Toutes ou certaines fonctionnalités sont soumises à des restrictions** » › Ajouter des instructions :

| Champ | Réponse |
| --- | --- |
| Nom des instructions | Compte de démonstration |
| Nom d'utilisateur, adresse e-mail ou numéro de téléphone | `⟦demo@ton-domaine.fr⟧` |
| Mot de passe | celui du compte de démo (saisis-le dans la console, **jamais dans ce dossier**) |
| Autres informations | le texte ci-dessous |

```text
Buzzup est un jeu de quiz en direct. L'organisateur se connecte avec le compte de démonstration (offre Premium), lance une partie depuis l'Accueil, puis les joueurs rejoignent SANS compte avec le code à 4 chiffres affiché, sur la page /jouer.html (ou en scannant le QR code). Pour tester seul : lancez une partie, ouvrez /jouer.html dans un autre navigateur ou appareil, saisissez le code et un pseudo, puis cliquez sur « Lancer » côté organisateur. L'organisateur peut exclure un joueur du salon à tout moment. Il n'y a ni publicité ni messagerie. L'abonnement Premium est hebdomadaire (4 € par semaine), sans essai gratuit.

La suppression du compte se trouve dans Compte › Supprimer mon compte.
```

Le compte de démo doit exister **dans l'app en ligne**, avec des données d'exemple, et ne pas expirer.

### Annonces
« Votre application contient-elle des annonces ? » : Non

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
| URL de suppression du compte | `⟦https://buzzup.ton-domaine.fr⟧/suppression-compte.html` |

Types de données à cocher, puis pour chacun :

| Catégorie › type | Collectée | Partagée | Traitement éphémère | Obligatoire ou facultative | Finalités |
| --- | --- | --- | --- | --- | --- |
| Informations personnelles › Adresse e-mail | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations personnelles › Nom | Oui | Non | Non | Obligatoire | Gestion du compte, Fonctionnalités de l’appli |
| Informations personnelles › ID utilisateur | Oui | Non | Non | Obligatoire | Gestion du compte, Fonctionnalités de l’appli, Prévention des fraudes, sécurité et conformité |
| Informations financières › Historique des achats | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Activité dans les applis › Autre contenu généré par l’utilisateur | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli |
| Activité dans les applis › Interactions avec l’appli | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli |

Ne coche rien d'autre : l'app n'a ni mesure d'audience, ni rapport de plantage, ni traceur.
« Partagée » ne compte pas les sous-traitants qui travaillent pour toi (hébergeur, Stripe, RevenueCat) : seulement les données remises à un tiers pour son propre usage.

## 3. Fiche Play Store principale (Croissance › Présence sur le Play Store)

**Nom de l'application** (6 / 30 caractères)
```text
Buzzup
```
**Description courte** (76 / 80 caractères)
```text
Le quiz en direct qui réveille vos soirées : un code et tout le monde joue !
```
**Description complète** (1767 / 4000 caractères)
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
| Tags | jusqu'à 5, à choisir dans la liste de la console (proches de : quiz, jeu, soirée, amis, buzzer) |
| Adresse e-mail | ⟦contact@ton-domaine.fr⟧ |
| Site Web | ⟦https://buzzup.ton-domaine.fr⟧ |
| Téléphone | (facultatif) |

## 5. Abonnements (Monétiser › Produits › Abonnements)

Un abonnement par palier payant, avec un **forfait de base** par période (renouvellement automatique). Les identifiants
ne changent plus une fois créés. Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** :
c'est ce que le socle lit dans le webhook (`APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Durée | Prix | Essai gratuit | Droit RevenueCat (entitlement) · paquet |
| --- | --- | --- | --- | --- | --- |
| Premium hebdo | `premium_hebdo` | 1 semaine | 4,00 € TTC / semaine | — | `premium` · `$rc_weekly` |

Prix : saisis le prix TTC en euros pour la France, laisse Google convertir pour les autres pays.

## 6. Versions

1. **Test interne** (Tests › Test interne) : importe le fichier `.aab` construit depuis l'Atelier (App mobile), ajoute ton adresse comme testeur.
2. **Test fermé** : obligatoire pour un **compte personnel** créé après novembre 2023 : **12 testeurs pendant 14 jours** avant de pouvoir demander l'accès à la production.
3. **Production** › Créer une version › même `.aab` › notes de version (120 / 500 caractères) :
```text
Première version de Buzzup : 10 thèmes à jouer seuls ou mélangés, 3 000 questions, équipes, buzzer et partage du podium.
```
4. Envoyer pour examen. La première revue prend souvent plusieurs jours.
